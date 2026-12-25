// The start of a piece of music on any line: short files (audio/seg/, cut by music/segments.mjs) that are
// decoded one by one and joined on the audio clock. The first sound needs one file of ~40 KB, there is
// no <audio> element (iOS wants a tap for one, and it asks for the file in several round trips), and the
// loop in audio.js takes over at the same spot once the full file is here and decoded.

export const SEG_PAD = 0.15; // each file carries this much (s) of the music around it on both sides
const XF = 0.02; // crossfade (s) from one file to the next; both carry the same music there
const LEAD = 0.03;
const AHEAD = 45; // files are fetched until this much (s) is in hand
const SURE = 12; // it starts (again) with this much in hand, or sooner when the next file will be in time
const HOLD_MS = 5000; // ... or after waiting this long, with what there is
const BYTES_PER_S = 8300; // of the files (64 kbit/s)
const STALL_MS = 15000; // a download that brings nothing for this long is asked for again
const TRIES = 6;

// Where the files begin in a loop of this length (s): two short ones first, then 10 s each.
export function segMarks(loop) {
  const m = [0, 5];
  for (let t = 10; t < loop - 4; t += 10) m.push(t);
  m.push(loop);
  return m;
}

const mod = (a, n) => ((a % n) + n) % n;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The files of one piece: each fetched once, the compressed bytes stay (1.3 MB for all of them).
export class Pieces {
  constructor(base, id, loop) {
    this.base = `${base}seg/${id}-`;
    this.loop = loop;
    this.marks = segMarks(loop);
    this.n = this.marks.length - 1;
    this.bytes = new Array(this.n).fill(null);
    this.jobs = new Array(this.n).fill(null);
    this.rate = 0; // bytes/s of the last download
    this.missing = false;
    this.listeners = new Set();
  }

  // Which file has the spot `pos` (s into the loop).
  at(pos) {
    let k = this.n - 1;
    while (k > 0 && this.marks[k] > pos) k--;
    return k;
  }

  // Seconds downloaded from `pos` on without a gap; Infinity when all of it is here.
  ahead(pos) {
    let s = 0;
    const from = this.at(pos);
    for (let i = 0; i < this.n; i++) {
      const k = (from + i) % this.n;
      if (!this.bytes[k]) return i ? s - (pos - this.marks[from]) : 0;
      s += this.marks[k + 1] - this.marks[k];
    }
    return Infinity;
  }

  // Resolves with the bytes of file k, or null when it cannot be had.
  get(k) {
    if (!this.jobs[k])
      this.jobs[k] = this._load(k).then((b) => {
        this.bytes[k] = b;
        if (!b) this.jobs[k] = null;
        for (const fn of this.listeners) fn();
        return b;
      });
    return this.jobs[k];
  }

  // Files one after the other from `pos` until `seconds` are in hand.
  async fill(pos, seconds) {
    while (!this.missing && this.ahead(pos) < seconds) {
      let k = this.at(pos);
      while (this.bytes[k]) k = (k + 1) % this.n;
      if (!(await this.get(k))) return false;
    }
    return !this.missing;
  }

  async _load(k) {
    const url = `${this.base}${String(k).padStart(2, '0')}.m4a`;
    for (let i = 0; i < TRIES && !this.missing; i++) {
      if (i) await sleep(Math.min(4000, 400 * 2 ** i));
      const t = performance.now();
      let ctl = null;
      let timer = 0;
      const alive = () => {
        clearTimeout(timer);
        timer = setTimeout(() => ctl && ctl.abort(), STALL_MS);
      };
      try {
        ctl = typeof AbortController === 'function' ? new AbortController() : null;
        alive();
        const r = await fetch(url, { priority: 'high', ...(ctl ? { signal: ctl.signal } : {}) });
        if (r.status === 404 || /^text\/html/i.test(r.headers.get('content-type') || '')) {
          this.missing = true;
          break;
        }
        if (!r.ok) throw new Error(String(r.status));
        const b = await this._read(r, alive);
        this.rate = b.byteLength / Math.max(0.001, (performance.now() - t) / 1000);
        return b;
      } catch {
        /* a broken line: ask again */
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  }

  async _read(r, alive) {
    if (!r.body || !r.body.getReader) return r.arrayBuffer();
    const reader = r.body.getReader();
    const parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      parts.push(value);
      n += value.length;
    }
    const want = Number(r.headers.get('content-length')) || 0;
    if (!n || (want && n < want && !r.headers.get('content-encoding'))) throw new Error('short');
    const out = new Uint8Array(n);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out.buffer;
  }
}

// Plays Pieces into `out`. from(ahead): where the music is wanted `ahead` seconds from now (s into the
// loop), asked until it sounds. onstart: it can be heard (again); ondry: it ran out and waits for more;
// onfail: the files cannot be had or decoded.
export class MusicStream {
  constructor(ctx, out, pieces, { from, onstart = () => {}, ondry = () => {}, onfail = () => {} }) {
    Object.assign(this, { ctx, out, pieces, from, onstart, ondry, onfail });
    this.origin = null; // context time at which the loop's start (of this round) sounds; null: silent
    this.startAt = 0;
    this.pos = null; // where it waits, once it has sounded and run dry
    this.next = null; // the file to schedule next: { k, t }, t its start in context time
    this.srcs = new Set();
    this.bufs = new Map(); // decoded files that are about to play
    this.stopped = false;
    this.askedAt = performance.now();
    this._tick = this._tick.bind(this);
    pieces.listeners.add(this._tick);
    this.timer = setInterval(this._tick, 120);
    this._tick();
  }

  get playing() {
    return this.origin !== null;
  }

  position() {
    if (this.origin === null) return this.pos === null ? this.from(0) : this.pos;
    if (this.ctx.currentTime < this.startAt) return this.pos; // about to start
    return mod(this.ctx.currentTime - this.origin, this.pieces.loop);
  }

  ahead() {
    return this.pieces.ahead(this.position());
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    this.pieces.listeners.delete(this._tick);
    for (const s of this.srcs) {
      try {
        s.src.stop();
        s.src.disconnect();
        s.gain.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.srcs.clear();
    this.bufs.clear();
  }

  _fail() {
    if (this.stopped) return;
    this.stop();
    this.onfail();
  }

  _tick() {
    if (this.stopped) return;
    const { pieces: P, ctx } = this;
    if (P.missing) return this._fail();
    const here = this.position();
    // downloads: one at a time until something is in hand, then two
    if (!this.filling && P.ahead(here) < AHEAD) {
      this.filling = true;
      let k = P.at(here);
      while (P.bytes[k]) k = (k + 1) % P.n;
      if (P.ahead(here) > 8) P.get((k + 1) % P.n);
      P.get(k).then((b) => {
        this.filling = false;
        if (b) this._tick();
        else if (P.missing) this._fail();
      });
    }
    if (!this.playing) this._begin(here);
    else this._schedule();
    if (this.playing && ctx.currentTime > this.next.t - 0.01) this._dry();
  }

  _enough(pos) {
    const P = this.pieces;
    const s = P.ahead(pos);
    if (s >= SURE) return true;
    if (s < 1.5) return false;
    const again = this.pos !== null; // it ran dry before: rather one longer wait than many short ones
    if (performance.now() - this.askedAt > (again ? 3 : 1) * HOLD_MS) return true;
    if (again) return false;
    // the next file comes in time, going by the last one
    let k = P.at(pos);
    while (P.bytes[k]) k = (k + 1) % P.n;
    return P.rate > 0 && ((P.marks[k + 1] - P.marks[k]) * BYTES_PER_S * 1.4) / P.rate < s;
  }

  _begin(pos) {
    const { pieces: P, ctx } = this;
    if (!this._enough(pos)) return;
    const k = P.at(pos);
    const buf = this._decoded(k);
    if (!buf) return;
    const at = ctx.currentTime + LEAD;
    if (this.pos === null) pos = this.from(LEAD);
    if (P.at(pos) !== k) return; // moved on to the next file meanwhile: look again
    this.origin = at - pos;
    this.startAt = at;
    this._play(k, buf, at, pos - P.marks[k], at + P.marks[k + 1] - pos);
    this.next = { k: (k + 1) % P.n, t: at + P.marks[k + 1] - pos };
    this.pos = pos;
    this._schedule();
    this.onstart();
  }

  // Files whose turn comes within a few seconds go onto the audio clock.
  _schedule() {
    const P = this.pieces;
    for (let i = 0; i < 2; i++) {
      const { k, t } = this.next;
      if (t - this.ctx.currentTime > 8) return;
      const buf = this._decoded(k);
      if (!buf || this.ctx.currentTime > t - XF) return;
      const end = t + P.marks[k + 1] - P.marks[k];
      this._play(k, buf, t, 0, end);
      if (k === 0) this.origin = t; // a new round
      this.next = { k: (k + 1) % P.n, t: end };
    }
  }

  // File k from `skip` seconds into it, at context time t; it hands over to the next one at `end`.
  _play(k, buf, t, skip, end) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    src.connect(gain);
    gain.connect(this.out);
    const h = XF / 2;
    const a = Math.max(ctx.currentTime, t - h);
    const g = gain.gain;
    g.setValueAtTime(0, a);
    g.linearRampToValueAtTime(1, a + XF);
    g.setValueAtTime(1, Math.max(a + XF, end - h));
    g.linearRampToValueAtTime(0, Math.max(a + XF, end - h) + XF);
    src.start(a, Math.max(0, SEG_PAD + skip + (a - t)));
    src.stop(end + XF);
    const s = { src, gain };
    this.srcs.add(s);
    src.onended = () => {
      this.srcs.delete(s);
      gain.disconnect();
    };
    this.bufs.delete(k);
  }

  // It ran out: wait at this spot until there is enough again.
  _dry() {
    const P = this.pieces;
    this.pos = P.marks[this.next.k];
    this.origin = null;
    this.askedAt = performance.now();
    this.ondry();
  }

  // The decoded file, or null while it is on its way.
  _decoded(k) {
    const have = this.bufs.get(k);
    if (have) return have.buf;
    const bytes = this.pieces.bytes[k];
    if (!bytes) return null;
    const job = { buf: null };
    this.bufs.set(k, job);
    const done = (buf) => {
      if (this.stopped) return;
      if (!buf) return this._fail();
      job.buf = buf;
      this._tick();
    };
    try {
      const p = this.ctx.decodeAudioData(bytes.slice(0), done, () => done(null));
      if (p && p.catch) p.catch(() => {});
    } catch {
      done(null);
    }
    return null;
  }
}
