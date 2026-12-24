// Sound: four pieces of music, each a gapless Web Audio loop (one plays at a time, with crossfades),
// plus one-shot effects. The chosen piece and the effects download right away, other pieces when they
// are wanted. The audio context comes from unlock(); browsers only let it run after a tap or key press.

export const TRACKS = [
  { id: 'theme', title: '火树银花', seconds: 166.13877551020408, start: 0.5 },
  { id: 'yuanye', title: '元夜', seconds: 141.89714285714285, start: 0.5 },
  { id: 'dengshi', title: '灯市', seconds: 136.25469387755103, start: 0.5 },
  { id: 'xueshan', title: '雪山星河', seconds: 151.92816326530613, start: 0.5 },
];
// `seconds` is the exact loop length (music/out/tracks.json; null would mean the decoded file's own
// duration). `start` is where the loop begins in the file: every piece carries 0.5 s of its own end
// before it and 0.5 s of its start after it, so the loop never touches the codec's noisy first and
// last frames (music/render.mjs, "wrap padding").

const EFFECTS = [
  'firework-lift',
  'firework-burst-big',
  'firework-burst-small',
  'firework-crackle',
  'firecracker-string',
  'lantern-ignite',
  'ui-chime',
];

const DEFAULT_VOLUME = 0.9;
const MUSIC_FULL = 1.0; // bus gain at volume 1; square law, so gain = FULL * v * v
const FX_FULL = 1.25;
const SLIDER_TC = 0.03; // volume changes glide (time constant, s) so a dragged slider never clicks
const DUCK_SHOW = 0.45; // music level while the fireworks show plays
const DUCK_SHELL = 0.65; // music level for a few seconds after a tapped shell
const DUCK_ATTACK = 0.25;
const DUCK_RELEASE = 0.9;
const XFADE_IN = 0.2; // switching pieces: about a 1 s crossfade
const XFADE_OUT = 0.33;
const MISSING_RECHECK_MS = 5000; // a file that was missing is asked for again after this long
const LEAD = 0.03; // a piece starts this far ahead (s), so its start is never scheduled in the past
const CLOCK_SETTLE = 0.06; // a start lined up with the page waits until the context clock has run this long (s)
const SEAM_XF = 0.02; // crossfade (s) into the wrap padding at the loop end, see sealLoop()
// Effects limiter. DynamicsCompressorNode adds its own makeup gain, (1 / curve(0 dB)) ^ 0.6 in the spec;
// the trim after it takes that back, so effects below the threshold play at exactly the bus gain.
const LIMIT = { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.2 };
const LIMIT_TRIM = Math.pow(10, (0.6 * (LIMIT.threshold - LIMIT.threshold / LIMIT.ratio)) / 20);

// A padded piece holds the same music twice around its loop point: just before loopEnd and just before
// loopStart (in the head padding). The codec's noise differs between the two copies, so the jump from
// loopEnd back to loopStart is a tiny step in that noise, heard as a faint tick. Fading the last
// SEAM_XF seconds of the loop into the copy before loopStart makes the jump land on identical samples.
// Both copies are the same music at the same phase, so the fade itself is inaudible.
export function sealLoop(buf, start, seconds) {
  const sr = buf.sampleRate;
  const len = seconds * sr; // loop length in samples (fractional after resampling)
  const end = (start + seconds) * sr;
  const k = Math.round(SEAM_XF * sr);
  if (!(start > 0) || !(seconds > 0) || start * sr < k + 2 || end > buf.length) return;
  const i0 = Math.max(0, Math.ceil(end) - k);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = i0; i < Math.ceil(end); i++) {
      const w = Math.min(1, (i - (end - k)) / k);
      if (w <= 0) continue;
      const x = i - len; // the same moment of the music in the head padding
      const j = Math.floor(x);
      const f = x - j;
      const other = d[j] * (1 - f) + d[j + 1] * f;
      d[i] = d[i] * (1 - w) + other * w;
    }
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const mod = (a, n) => ((a % n) + n) % n;
const NOTHING = { state: 'missing', ok: Promise.resolve(false), bytes: Promise.resolve(null) };
const WOKEN = Symbol('woken');

function prefersAAC() {
  const a = document.createElement('audio');
  return typeof a.canPlayType === 'function' && a.canPlayType('audio/mp4; codecs="mp4a.40.2"') !== '';
}

// A static host may answer a missing file with its index page; that is not audio.
const usable = (r) => r.ok && !/^text\/html/i.test(r.headers.get('content-type') || '');

function readVolume(key) {
  try {
    const s = localStorage.getItem(key);
    if (s !== null && s.trim() !== '' && Number.isFinite(Number(s))) return clamp01(s);
  } catch {
    /* storage blocked */
  }
  return DEFAULT_VOLUME;
}

function saveVolume(key, v) {
  try {
    localStorage.setItem(key, String(Math.round(v * 1000) / 1000));
  } catch {
    /* storage blocked */
  }
}

// Head for `value` from wherever the param is now, dropping anything it had planned.
function glide(param, value, t, tc) {
  const v = param.value;
  param.cancelScheduledValues(t);
  param.setValueAtTime(v, t);
  param.setTargetAtTime(value, t, tc);
}

export class Sound {
  constructor(base = './audio/', { track = 0 } = {}) {
    this.base = base;
    this.ext = prefersAAC() ? 'm4a' : 'mp3';
    this.ctx = null;
    this._track = Math.max(0, this._index(track));
    this._musicVol = readVolume('glt.music');
    this._fxVol = readVolume('glt.fx');
    try {
      localStorage.removeItem('glt.sound'); // the old on/off switch is gone
    } catch {
      /* storage blocked */
    }
    this._files = new Map(); // url -> { state, t, ok: Promise<bool>, bytes: Promise<ArrayBuffer|null>|null }
    this._fxBuffers = new Map(); // decoded effects stay; they are small
    this._fxJobs = new Map();
    // Music. A decoded piece is ~60 MB of floats, so only these hold one:
    this._voice = null; // the piece playing: { idx, buf, src, gain, at, offset, loop }
    this._fading = null; // the piece fading out during a crossfade
    this._spare = null; // the chosen piece, decoded before it is wanted: { idx, buf }
    this._good = -1; // the last piece that decoded, to fall back on
    this._musicOn = false; // startMusic() has been called
    this._startReq = null; // a start that waits for the context or a decode: { t0, fromStart, resolve }
    this._waiters = []; // setTrack() promises: { idx, resolve }
    this._pumping = false;
    this._dirty = false;
    this._wake = null;
    this._show = false;
    this._shellUntil = 0; // performance.now() ms
    this._onrunning = null;
    this._reachedRunning = false;
    this._runningCalled = false;
    this._get(this._trackUrl(this._track));
    for (const name of EFFECTS) this._get(this._fxUrl(name));
  }

  // ---------------------------------------------------------------- context

  // Safe at page load (the context then waits, suspended) and in any tap, click or key handler.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS: play with the silent switch on
      } catch {
        /* not supported */
      }
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
      } catch {
        try {
          this.ctx = new AC();
        } catch {
          return;
        }
      }
      this._build();
      this.ctx.addEventListener('statechange', () => this._stateChanged());
      // decode the short effects early so the first firework is not late
      for (const name of EFFECTS) this._fxBuffer(name);
      Promise.resolve().then(() => this._stateChanged()); // it may run already, if autoplay is allowed
      this._kick(); // decode the chosen piece now, so it can start the moment it is wanted
    }
    if (this.ctx.state !== 'running') {
      this._blip();
      try {
        const p = this.ctx.resume();
        if (p && p.then) p.then(() => this._stateChanged(), () => {});
      } catch {
        /* closed */
      }
    }
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  // Called once, when the context first runs (also if it is set after that moment).
  get onrunning() {
    return this._onrunning;
  }
  set onrunning(fn) {
    this._onrunning = typeof fn === 'function' ? fn : null;
    if (this._reachedRunning) Promise.resolve().then(() => this._callRunning());
  }

  _stateChanged() {
    if (!this.running) return;
    this._kick();
    if (!this._reachedRunning) {
      this._reachedRunning = true;
      this._callRunning();
    }
  }

  _callRunning() {
    if (this._runningCalled || !this._onrunning) return;
    this._runningCalled = true;
    this._onrunning();
  }

  // Older iOS only lets a context start if a sound starts inside the gesture: a silent one will do.
  _blip() {
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
  }

  // piece voices -> music volume -> duck -> out;  effects -> effects volume -> limiter -> trim -> out
  _build() {
    const ctx = this.ctx;
    this._musicBus = ctx.createGain();
    this._musicBus.gain.value = MUSIC_FULL * this._musicVol * this._musicVol;
    this._duck = ctx.createGain(); // its own node, so ducking never fights the volume slider
    this._duck.gain.value = 1;
    this._fxBus = ctx.createGain();
    this._fxBus.gain.value = FX_FULL * this._fxVol * this._fxVol;
    const lim = ctx.createDynamicsCompressor();
    for (const k of Object.keys(LIMIT)) lim[k].value = LIMIT[k];
    this._limiter = lim;
    this._fxTrim = ctx.createGain();
    this._fxTrim.gain.value = LIMIT_TRIM;
    this._musicBus.connect(this._duck);
    this._duck.connect(ctx.destination);
    this._fxBus.connect(lim);
    lim.connect(this._fxTrim);
    this._fxTrim.connect(ctx.destination);
    this._applyDuck(); // a duck asked for before the context existed
  }

  // ---------------------------------------------------------------- music

  get track() {
    return this._track;
  }

  // The piece that is audible now (or fading in), -1 before any plays.
  get playingTrack() {
    return this._voice ? this._voice.idx : -1;
  }

  // Loop the current piece. Unless fromStart, it lines up with a clock that started at t0
  // (performance.now()), so the theme's guzheng glissando at 0:06.15 lands when the lanterns ignite.
  // Waits for the context if it isn't running yet. Resolves true once the music plays.
  startMusic(t0 = performance.now(), { fromStart = false } = {}) {
    this._musicOn = true;
    if (this._startReq) this._startReq.resolve(false); // a newer start replaces it
    return new Promise((resolve) => {
      this._startReq = { t0, fromStart, resolve };
      this._kick();
    });
  }

  // Switch pieces with a ~1 s crossfade; the new piece starts from its beginning. Before the music
  // plays this only remembers the choice and fetches it. Fast clicks: only the last choice plays.
  // Resolves true when the piece is audible (or, before the music plays, ready), false if its file
  // is missing or a later choice replaced it.
  setTrack(i) {
    const idx = this._index(i);
    if (idx < 0) return Promise.resolve(false);
    const keep = [];
    for (const w of this._waiters) {
      if (w.idx === idx) keep.push(w);
      else w.resolve(false);
    }
    this._waiters = keep;
    this._track = idx;
    if (this._voice && this._voice.idx === idx && !this._startReq) {
      this._kick(); // a decode on its way for an earlier choice gets dropped
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      this._waiters.push({ idx, resolve });
      this._kick();
    });
  }

  trackStatus(i) {
    const idx = this._index(i);
    if (idx < 0) return Promise.resolve('missing');
    return this._exists(this._trackUrl(idx)).then((ok) => (ok ? 'ready' : 'missing'));
  }

  _index(i) {
    const n = Math.round(Number(i));
    return Number.isFinite(n) && n >= 0 && n < TRACKS.length ? n : -1;
  }

  _trackUrl(idx) {
    return `${this.base}${TRACKS[idx].id}.${this.ext}`;
  }

  // One worker moves the music toward what is wanted (which piece, playing or not), one step at a time.
  _kick() {
    if (this._wake) this._wake();
    if (this._pumping) {
      this._dirty = true;
      return;
    }
    this._pump();
  }

  // Wait for a download, but stop waiting as soon as something new is asked of the music: a slow
  // piece the user has already moved on from must not hold up the next one (it keeps downloading).
  _waitFor(p) {
    return new Promise((resolve) => {
      const wake = () => resolve(WOKEN);
      this._wake = wake;
      p.then((v) => {
        if (this._wake === wake) this._wake = null;
        resolve(v);
      });
    });
  }

  async _pump() {
    this._pumping = true;
    let settled = false;
    try {
      // each pass waits on a download or decode, or changes the state
      for (let n = 0; n < 40 && !settled; n++) {
        this._dirty = false;
        settled = (await this._step()) && !this._dirty;
      }
    } finally {
      this._pumping = false;
    }
    if (!settled) setTimeout(() => this._kick(), 50); // a long run of passes: let the page breathe, then go on
  }

  // Returns true when there is nothing left to do for now.
  async _step() {
    const idx = this._track;
    const url = this._trackUrl(idx);
    if (this._isMissing(url)) return this._missing(idx);
    const live = this._musicOn && this.running;
    const v = this._voice;
    if (v && v.idx === idx && !(live && this._startReq)) {
      this._settle(idx, true);
      return true;
    }
    if (!this.ctx) {
      // nothing can decode yet: just have the file here
      const ok = await this._waitFor(this._get(url).ok);
      if (ok === WOKEN || idx !== this._track) return false;
      if (!ok) return this._missing(idx);
      this._settle(idx, true);
      return true;
    }
    let buf = this._decoded(idx);
    if (!buf) {
      // memory: hold at most the piece playing plus the one coming in
      if (this._spare && this._spare.idx !== idx) this._spare = null;
      if (live) this._dropFading();
      const bytes = await this._waitFor(this._get(url).bytes);
      if (bytes === WOKEN || idx !== this._track) return false;
      if (!bytes) return this._missing(idx);
      buf = await this._decode(bytes);
      if (idx !== this._track) return false; // a later choice won; this buffer is dropped
      if (!buf) {
        this._markMissing(url);
        return this._missing(idx);
      }
      sealLoop(buf, TRACKS[idx].start || 0, TRACKS[idx].seconds);
      this._good = idx;
      this._spare = { idx, buf };
    }
    if (!(this._musicOn && this.running)) {
      this._settle(idx, true); // ready; it starts with startMusic() or when the context runs
      return true;
    }
    if (this._startReq && this.ctx.currentTime < CLOCK_SETTLE) {
      // a context that has just been resumed says 'running' ~0.1 s before its clock moves, and its
      // output timestamp needs a moment more to settle; a start lined up with the page clock waits
      await new Promise((r) => setTimeout(r, 15));
      return false;
    }
    this._spare = null;
    const req = this._startReq;
    this._startReq = null;
    this._startVoice(idx, buf, req);
    this._settle(idx, true);
    return false; // look once more: things may have changed meanwhile
  }

  // The wanted piece can't be had: say so and go back to the one playing (or the last good one).
  _missing(idx) {
    this._settle(idx, false);
    if (this._track !== idx) return false;
    const back = [this.playingTrack, this._good, 0].find((i) => i >= 0 && i !== idx && !this._isMissing(this._trackUrl(i)));
    if (back === undefined) {
      if (this._startReq) this._startReq.resolve(false);
      this._startReq = null;
      return true;
    }
    this._track = back;
    return false;
  }

  _settle(idx, ok) {
    const keep = [];
    for (const w of this._waiters) {
      if (w.idx === idx) w.resolve(ok);
      else keep.push(w);
    }
    this._waiters = keep;
  }

  _decoded(idx) {
    for (const v of [this._voice, this._fading, this._spare]) if (v && v.idx === idx && v.buf) return v.buf;
    return null;
  }

  _startVoice(idx, buf, req) {
    const ctx = this.ctx;
    const head = Math.min(Math.max(0, TRACKS[idx].start || 0), buf.duration);
    const seconds = TRACKS[idx].seconds;
    const loop = seconds > 0 ? Math.min(seconds, buf.duration - head) : buf.duration - head;
    const old = this._voice;
    let offset = 0;
    let fadeIn = XFADE_IN;
    let fadeOut = XFADE_OUT;
    if (req) {
      // where the clock will be when the piece is heard
      offset = req.fromStart ? 0 : mod(Math.max(0, (this._heardAt(ctx.currentTime + LEAD) - req.t0) / 1000), loop);
      // a repeated start while this piece already plays at that spot changes nothing
      if (old && old.idx === idx && Math.abs(mod(this._position(old) - offset + loop / 2, loop) - loop / 2) < 0.25) {
        req.resolve(true);
        return;
      }
      fadeIn = offset > 0.5 ? 0.6 : 0.02; // the music fades in by itself; only smooth a late start
      fadeOut = 0.25;
    }
    const at = ctx.currentTime + LEAD;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = head;
    src.loopEnd = head + loop;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain);
    gain.connect(this._musicBus);
    src.start(at, head + offset);
    gain.gain.setTargetAtTime(1, at, fadeIn);
    if (old) this._fadeOut(old, fadeOut);
    this._voice = { idx, buf, src, gain, at, offset, loop };
    this._good = idx;
    if (req) req.resolve(true);
  }

  // performance.now() at which context time `t` reaches the speakers (output latency included)
  _heardAt(t) {
    const ctx = this.ctx;
    try {
      const ts = ctx.getOutputTimestamp && ctx.getOutputTimestamp();
      if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts.performanceTime + (t - ts.contextTime) * 1000;
    } catch {
      /* not supported */
    }
    return performance.now() + (t - ctx.currentTime + (ctx.outputLatency || ctx.baseLatency || 0)) * 1000;
  }

  _position(v) {
    return mod(v.offset + Math.max(0, this.ctx.currentTime - v.at), v.loop);
  }

  _fadeOut(v, tc) {
    this._dropFading();
    const t = this.ctx.currentTime;
    glide(v.gain.gain, 0, t, tc);
    try {
      v.src.stop(t + tc * 6);
    } catch {
      /* already stopped */
    }
    v.src.onended = () => this._release(v);
    this._fading = v;
  }

  // Cut a piece that is still fading out (quickly, without a click) to make room for another.
  _dropFading() {
    const f = this._fading;
    if (!f) return;
    this._fading = null;
    const t = this.ctx.currentTime;
    glide(f.gain.gain, 0, t, 0.02);
    try {
      f.src.stop(t + 0.12);
    } catch {
      /* already stopped */
    }
    f.buf = null;
  }

  _release(v) {
    try {
      v.src.disconnect();
      v.gain.disconnect();
    } catch {
      /* already disconnected */
    }
    v.buf = null;
    if (this._fading === v) this._fading = null;
  }

  // ---------------------------------------------------------------- files

  // Download once and keep the compressed bytes (decoded pieces are dropped, these stay).
  _get(url) {
    const f = this._files.get(url);
    if (f && f.state === 'missing' && !this._stale(f)) return NOTHING;
    if (f && f.bytes && f.state !== 'missing') return f;
    const e = { state: 'pending', t: performance.now(), ok: null, bytes: null };
    const res = fetch(url).then((r) => (usable(r) ? r : null), () => null);
    e.ok = res.then((r) => {
      if (r) e.state = 'ready';
      else this._markMissing(url, e);
      return !!r;
    });
    e.bytes = res
      .then((r) => (r ? r.arrayBuffer() : null))
      .catch(() => null)
      .then((b) => {
        if (!b) this._markMissing(url, e);
        return b;
      });
    this._files.set(url, e);
    return e;
  }

  // Is the file there? Asks with HEAD, so checking a piece doesn't download it.
  _exists(url) {
    const f = this._files.get(url);
    if (f && !(f.state === 'missing' && this._stale(f))) return f.ok;
    const e = { state: 'pending', t: performance.now(), ok: null, bytes: null };
    e.ok = fetch(url, { method: 'HEAD' })
      .then((r) => (r.status === 405 || r.status === 501 ? this._get(url).ok : usable(r)), () => false)
      .then((ok) => {
        if (this._files.get(url) === e) {
          if (ok) e.state = 'ready';
          else this._markMissing(url, e);
        }
        return ok;
      });
    this._files.set(url, e);
    return e.ok;
  }

  _markMissing(url, entry = this._files.get(url)) {
    if (!entry || entry === NOTHING) return;
    entry.state = 'missing';
    entry.t = performance.now();
  }

  _isMissing(url) {
    const f = this._files.get(url);
    return !!f && f.state === 'missing' && !this._stale(f);
  }

  _stale(f) {
    return performance.now() - f.t > MISSING_RECHECK_MS;
  }

  _decode(bytes) {
    return new Promise((resolve) => {
      try {
        // decodeAudioData detaches what it gets: hand it a copy and keep the original
        const p = this.ctx.decodeAudioData(bytes.slice(0), resolve, () => resolve(null));
        if (p && p.catch) p.catch(() => resolve(null));
      } catch {
        resolve(null);
      }
    });
  }

  // ---------------------------------------------------------------- volume and ducking

  get musicVolume() {
    return this._musicVol;
  }
  set musicVolume(v) {
    this.setMusicVolume(v);
  }
  get fxVolume() {
    return this._fxVol;
  }
  set fxVolume(v) {
    this.setFxVolume(v);
  }

  setMusicVolume(v) {
    this._musicVol = clamp01(v);
    saveVolume('glt.music', this._musicVol);
    if (this.ctx) glide(this._musicBus.gain, MUSIC_FULL * this._musicVol * this._musicVol, this.ctx.currentTime, SLIDER_TC);
  }

  setFxVolume(v) {
    this._fxVol = clamp01(v);
    saveVolume('glt.fx', this._fxVol);
    if (this.ctx) glide(this._fxBus.gain, FX_FULL * this._fxVol * this._fxVol, this.ctx.currentTime, SLIDER_TC);
  }

  // The music steps back while the fireworks show plays.
  duckForShow(on) {
    this._show = !!on;
    this._applyDuck();
  }

  // ...and for a few seconds after a tapped shell; repeated calls extend it.
  duckForShell(seconds = 4) {
    const until = performance.now() + Math.max(0, Number(seconds) || 0) * 1000;
    if (until > this._shellUntil) this._shellUntil = until;
    this._applyDuck();
  }

  _applyDuck() {
    if (!this.ctx) return;
    const p = this._duck.gain;
    const t = this.ctx.currentTime;
    const base = this._show ? DUCK_SHOW : 1;
    const left = (this._shellUntil - performance.now()) / 1000;
    const level = left > 0 ? Math.min(base, DUCK_SHELL) : base;
    glide(p, level, t, level < p.value ? DUCK_ATTACK : DUCK_RELEASE);
    if (left > 0 && level < base) p.setTargetAtTime(base, t + left, DUCK_RELEASE); // lets go by itself
  }

  // ---------------------------------------------------------------- effects

  _fxUrl(name) {
    return `${this.base}sfx/${name}.${this.ext}`;
  }

  _fxBuffer(name) {
    let job = this._fxJobs.get(name);
    if (!job) {
      job = this._get(this._fxUrl(name))
        .bytes.then((b) => (b && this.ctx ? this._decode(b) : null))
        .then((buf) => {
          if (buf) this._fxBuffers.set(name, buf);
          return buf;
        });
      this._fxJobs.set(name, job);
    }
    return job;
  }

  // delay: seconds from now; gain: linear; rate: playback rate; pan: -1 (left) .. 1 (right)
  play(name, { delay = 0, gain = 1, rate = 1, pan = 0 } = {}) {
    if (!this.running || this._fxVol <= 0) return Promise.resolve();
    const at = this.ctx.currentTime + Math.max(0, Number(delay) || 0);
    const ready = this._fxBuffers.get(name);
    if (ready) {
      this._fire(ready, at, gain, rate, pan);
      return Promise.resolve();
    }
    return this._fxBuffer(name).then((buf) => {
      if (buf && this.running) this._fire(buf, Math.max(at, this.ctx.currentTime), gain, rate, pan);
    });
  }

  _fire(buf, at, gain, rate, pan) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(p);
      p.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(this._fxBus);
    src.onended = () => g.disconnect();
    src.start(at);
  }
}
