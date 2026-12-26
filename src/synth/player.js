// On-device streaming music synthesis player (runs music/score + music/engine inside a Web Worker).
// Caches one active track in 16-bit stereo PCM (25.6–29.3 MB) so repeat loops need zero re-render,
// paces the Worker down once >= 20 s of lookahead is buffered, schedules click-free overlapping
// AudioBuffer slices (works cleanly at both 44.1 kHz and 48 kHz), and signals fallback on error
// or slow devices.

const SR = 44100;
const XF_N = 706; // ~16.01 ms overlap crossfade (keeps 44.1->48 kHz resampler edges at gain 0)
const XF = XF_N / SR;
const SLICE_N = 3 * SR; // 3.0 s per scheduled AudioBufferSourceNode
const LEAD = 0.03;
const SCHEDULE_AHEAD = 2.6; // keep ~2.6 s queued on ctx.currentTime
const PACE_AHEAD_S = 20; // throttle Worker once this much audio is ahead of playback
const IDLE_CAP_S = 24; // pause background rendering before playback starts once this much is cached
const READY_TIMEOUT_MS = 12000; // allows slow network to download 40 KB worker.js
const FIRST_CHUNK_MAX_MS = 5000; // pure Worker init+chunk0 render time (excludes network fetch)
const MIN_STEADY_SPEED = 1.25; // chunks 1+2 combined must exceed this, else fall back to audio files
const MAX_UNDERRUNS = 2;

const mod = (a, n) => ((a % n) + n) % n;

function workerHref() {
  const base = (typeof document !== 'undefined' && document.baseURI) || location.href;
  return new URL('src/synth/worker.js', base).href;
}

export class SynthStream {
  constructor(ctx, out, engine, trackId, loop, { from, onstart = () => {}, ondry = () => {}, onfail = () => {} }) {
    Object.assign(this, { ctx, out, engine, trackId, loop, from, onstart, ondry, onfail });
    this.origin = null; // context time corresponding to sample 0 of current loop pass
    this.startAt = 0;
    this.pos = null;
    this.nextSample = 0;
    this.nextT = 0;
    this.totalScheduled = 0;
    this.hasPrev = false;
    this.srcs = new Set();
    this.stopped = false;
    this.drySince = 0;
    this.wasHidden = typeof document !== 'undefined' && document.hidden;
    this._tick = this._tick.bind(this);
    this._onVis = () => {
      if (typeof document !== 'undefined' && document.hidden) this.wasHidden = true;
      else this.onResume();
    };
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', this._onVis);
    }
    engine.attachStream(this);
    engine.ensureTrack(trackId);
    this.timer = setInterval(this._tick, 120);
    // Defer first tick to a microtask so caller finishes assigning `b.stream = createStream(...)` before onstart fires
    Promise.resolve().then(this._tick);
  }

  get playing() {
    return this.origin !== null;
  }

  position() {
    if (this.origin === null) return this.pos === null ? this.from(0) : this.pos;
    if (this.ctx.currentTime < this.startAt) return this.pos ?? 0;
    return mod(this.ctx.currentTime - this.origin, this.loop);
  }

  ahead() {
    const c = this.engine.cacheFor(this.trackId);
    if (!c) return 0;
    if (c.done) return Infinity;
    const posS = Math.floor(mod(this.position(), this.loop) * SR);
    return Math.max(0, (c.renderedSamples - posS) / SR);
  }

  onResume() {
    if (this.stopped) return;
    this._tick();
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    if (typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('visibilitychange', this._onVis);
    }
    this.engine.detachStream(this);
    for (const s of this.srcs) {
      try {
        s.src.onended = null;
        s.src.stop();
        s.src.disconnect();
        s.gain.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.srcs.clear();
  }

  _tick() {
    if (this.stopped) return;
    if (this.engine.failed) {
      this._fail(this.engine.fallbackReason);
      return;
    }
    const c = this.engine.cacheFor(this.trackId);
    if (!c || !c.L || !c.R) return;
    if (this.ctx.state !== 'running') return;
    if (!this.playing) {
      this._begin(c);
      return;
    }
    this._schedule(c);
    // Check if playback clock overtook our last scheduled boundary
    if (this.playing && this.ctx.currentTime > this.nextT - 0.015) {
      this._handleOverrun(c);
    }
    this.engine.maybeResumePacing();
  }

  _begin(c) {
    const pos = this.from(LEAD);
    const P = c.totalSamples;
    const posSample = Math.floor(mod(pos, this.loop) * SR) % P;
    const avail = c.done ? P : c.renderedSamples - posSample;
    // Wait until at least 0.65 s (~28600 samples, fits inside chunk 0's 32768 samples) is ready at posSample
    const need = this.drySince ? Math.min(P, 2 * SR) : 28000;
    if (avail < need) {
      if (this.drySince && performance.now() - this.drySince > 3500) {
        this._fail('缓冲超时');
      }
      return;
    }
    const at = this.ctx.currentTime + LEAD;
    this.startAt = at;
    this.origin = at - posSample / SR;
    this.pos = posSample / SR;
    this.nextSample = posSample;
    this.nextT = at;
    this.totalScheduled = 0;
    this.hasPrev = false;
    this.drySince = 0;
    this.wasHidden = false;
    this._schedule(c);
    this.onstart();
  }

  _schedule(c) {
    const { ctx } = this;
    const P = c.totalSamples;
    if (!P || !c.L || !c.R) return;
    while (this.nextT < ctx.currentTime + SCHEDULE_AHEAD) {
      let span;
      if (c.done) {
        span = Math.min(SLICE_N, P);
      } else {
        const avail = c.renderedSamples - this.nextSample;
        if (avail < XF_N * 3) break;
        span = Math.min(SLICE_N, avail - XF_N);
      }
      if (span <= 0) break;
      const bufLen = span + XF_N;
      const buf = ctx.createBuffer(2, bufLen, SR);
      const chL = buf.getChannelData(0);
      const chR = buf.getChannelData(1);
      const srcL = c.L;
      const srcR = c.R;
      const inv = 1 / 32768;
      let si = this.nextSample;
      for (let i = 0; i < bufLen; i++) {
        chL[i] = srcL[si] * inv;
        chR[i] = srcR[si] * inv;
        if (++si === P) si = 0;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      src.connect(g);
      g.connect(this.out);
      const t0 = this.nextT;
      const dur = span / SR;
      const t1 = t0 + dur;
      if (this.hasPrev) {
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(1, t0 + XF);
      } else if (this.nextSample > 0) {
        // Mid-track start / resume: tiny ramp avoids click
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(1, t0 + 0.008);
      } else {
        g.gain.setValueAtTime(1, t0);
      }
      g.gain.setValueAtTime(1, t1);
      g.gain.linearRampToValueAtTime(0, t1 + XF);
      const item = { src, gain: g };
      this.srcs.add(item);
      src.onended = () => {
        this.srcs.delete(item);
        try {
          src.disconnect();
          g.disconnect();
        } catch {
          /* ignore */
        }
      };
      src.start(t0);
      this.totalScheduled += span;
      this.nextSample = (this.nextSample + span) % P;
      this.nextT = this.startAt + this.totalScheduled / SR;
      this.hasPrev = true;
    }
  }

  _handleOverrun(c) {
    const P = c.totalSamples;
    const curPos = mod(this.ctx.currentTime - this.origin, this.loop);
    const curSample = Math.floor(curPos * SR) % P;
    const hiddenNow = typeof document !== 'undefined' && document.hidden;
    // If tab was backgrounded (timers throttled) and audio is cached at current position, silently re-anchor
    if ((this.wasHidden || hiddenNow || c.done) && (c.done || c.renderedSamples >= curSample + XF_N * 4)) {
      this.wasHidden = false;
      const at = this.ctx.currentTime + LEAD;
      this.startAt = at;
      this.origin = at - curSample / SR;
      this.pos = curSample / SR;
      this.nextSample = curSample;
      this.nextT = at;
      this.totalScheduled = 0;
      this.hasPrev = false;
      this._schedule(c);
      return;
    }
    // Genuine buffer underrun while actively rendering
    this.wasHidden = false;
    this.pos = this.nextSample / SR;
    this.origin = null;
    this.drySince = performance.now();
    this.engine.recordUnderrun();
    this.ondry();
    if (this.engine.underruns >= MAX_UNDERRUNS) {
      this._fail('播放跟不上');
    }
  }

  _fail(reason) {
    if (this.stopped) return;
    this.stop();
    this.onfail(reason);
  }
}

export class SynthEngine {
  constructor({ onfallback = () => {}, throttle = 1 } = {}) {
    this.onfallback = onfallback;
    this.throttle = Number(throttle) || 1;
    this.worker = null;
    this.jobSeq = 0;
    this.cache = null; // active rendering/cached track
    this.caches = new Map(); // trackId -> cache (evicted once no longer active or playing, keeping <= 1 steady track)
    this.activeTrackId = '';
    this.streams = new Set();
    this.playing = false;
    this.pausedForIdle = false;
    this.paceTimer = 0;
    this.readyTimer = 0;
    this.inFlight = false;
    this.failed = false;
    this.fallbackReason = '';
    this.underruns = 0;
    this.firstWaiters = new Map(); // trackId -> Set<fn>
    this.lastActiveMs = 0;
    this.lastAvgSpeed = null;
    this.lastWorstSpeed = null;
    this.lastTtfsMs = null;
    this._bootWorker();
  }

  _bootWorker() {
    try {
      this.worker = new Worker(workerHref());
    } catch {
      this._triggerFallback('Worker 启动失败');
      return;
    }
    this.worker.onmessage = (e) => this._onMessage(e.data);
    this.worker.onerror = () => this._triggerFallback('Worker 出错');
  }

  _triggerFallback(reason) {
    if (this.failed) return;
    this.failed = true;
    this.fallbackReason = reason || '渲染失败';
    clearTimeout(this.paceTimer);
    clearTimeout(this.readyTimer);
    this.inFlight = false;
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        /* ignore */
      }
      this.worker = null;
    }
    for (const set of this.firstWaiters.values()) {
      for (const fn of set) fn(false);
    }
    this.firstWaiters.clear();
    this.onfallback(this.fallbackReason);
  }

  cacheFor(trackId) {
    return this.caches.get(trackId) || null;
  }

  _evictUnused() {
    const keep = new Set();
    if (this.activeTrackId) keep.add(this.activeTrackId);
    for (const st of this.streams) keep.add(st.trackId);
    for (const id of [...this.caches.keys()]) {
      if (!keep.has(id)) this.caches.delete(id);
    }
  }

  hasFirst(trackId) {
    const c = this.cacheFor(trackId);
    return !!(c && c.renderedSamples >= 28000);
  }

  availableFrom(trackId, posSec) {
    const c = this.cacheFor(trackId);
    if (!c || !c.totalSamples) return 0;
    if (c.done) return Infinity;
    const s = Math.floor(Math.max(0, posSec) * SR);
    return Math.max(0, (c.renderedSamples - s) / SR);
  }

  waitFirst(trackId, timeoutMs = 8000) {
    if (this.failed) return Promise.resolve(false);
    if (this.hasFirst(trackId)) return Promise.resolve(true);
    return new Promise((resolve) => {
      let set = this.firstWaiters.get(trackId);
      if (!set) this.firstWaiters.set(trackId, (set = new Set()));
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        set.delete(finish);
        resolve(ok);
      };
      const t = setTimeout(() => finish(false), timeoutMs);
      set.add(finish);
    });
  }

  _notifyFirst(trackId) {
    const set = this.firstWaiters.get(trackId);
    if (!set) return;
    for (const fn of [...set]) fn(true);
    this.firstWaiters.delete(trackId);
  }

  setPlaying(on) {
    this.playing = !!on;
    if (this.playing) this.maybeResumePacing();
  }

  attachStream(stream) {
    this.streams.add(stream);
    this.playing = true;
    this.maybeResumePacing();
  }

  detachStream(stream) {
    this.streams.delete(stream);
    if (!this.streams.size) this.playing = false;
    this._evictUnused();
  }

  recordUnderrun() {
    this.underruns++;
    this.maybeResumePacing();
  }

  createStream(ctx, out, trackId, loop, opts) {
    return new SynthStream(ctx, out, this, trackId, loop, opts);
  }

  ensureTrack(trackId) {
    if (this.failed || !this.worker) return;
    const existing = this.caches.get(trackId);
    if (existing && (existing.done || this.activeTrackId === trackId)) {
      this.activeTrackId = trackId;
      this.cache = existing;
      this._evictUnused();
      this.maybeResumePacing();
      return;
    }
    clearTimeout(this.paceTimer);
    clearTimeout(this.readyTimer);
    this.paceTimer = 0;
    this.pausedForIdle = false;
    this.activeTrackId = trackId;
    const jobId = ++this.jobSeq;
    const entry = {
      jobId,
      trackId,
      totalSamples: 0,
      renderedSamples: 0,
      done: false,
      L: null,
      R: null,
      startWall: performance.now(),
      initRenderMs: 0,
      ttfsMs: null,
      chunkCount: 0,
      steadySamples: 0,
      steadyWallMs: 0,
      totalRenderMs: 0,
      worstChunkSpeed: Infinity,
      speedChecked: false,
    };
    this.cache = entry;
    this.caches.set(trackId, entry);
    this._evictUnused();
    this.inFlight = true;
    this.readyTimer = setTimeout(() => {
      if (this.cache && this.cache.jobId === jobId && this.cache.chunkCount === 0) {
        this._triggerFallback('渲染超时');
      }
    }, READY_TIMEOUT_MS);
    this.worker.postMessage({
      type: 'start',
      jobId,
      trackId,
      firstBlocks: 1,
      format: 'i16',
      throttle: this.throttle,
    });
  }

  _aheadSec() {
    const c = this.cache;
    if (!c) return 0;
    if (c.done) return Infinity;
    let playSample = 0;
    for (const st of this.streams) {
      if (st.trackId === c.trackId && st.playing) {
        playSample = Math.floor(mod(st.position(), st.loop) * SR);
        break;
      }
    }
    return Math.max(0, (c.renderedSamples - playSample) / SR);
  }

  maybeResumePacing() {
    if (this.failed || !this.worker || !this.cache || this.cache.done || this.inFlight) return;
    const ahead = this._aheadSec();
    if (!this.playing && ahead >= IDLE_CAP_S) {
      this.pausedForIdle = true;
      return;
    }
    if (this.pausedForIdle) {
      this.pausedForIdle = false;
      this._scheduleNext();
    } else if (ahead < PACE_AHEAD_S - 5 && this.paceTimer) {
      clearTimeout(this.paceTimer);
      this.paceTimer = 0;
      this._requestNext();
    }
  }

  _scheduleNext() {
    if (this.failed || !this.worker || !this.cache || this.cache.done || this.inFlight) return;
    const c = this.cache;
    // Burst the first 3 chunks (0, 1, 2 -> ~5.2 s) immediately for fast start and clean speed probe
    if (c.chunkCount < 3) {
      this._requestNext();
      return;
    }
    const ahead = this._aheadSec();
    if (!this.playing && ahead >= IDLE_CAP_S) {
      this.pausedForIdle = true;
      return;
    }
    if (ahead < PACE_AHEAD_S) {
      this._requestNext();
      return;
    }
    // Enough lookahead buffered: throttle to ~22% duty cycle so mobile SoC stays cool
    const delay = Math.min(1800, Math.max(300, Math.round(this.lastActiveMs * 3.5)));
    clearTimeout(this.paceTimer);
    this.paceTimer = setTimeout(() => {
      this.paceTimer = 0;
      this._requestNext();
    }, delay);
  }

  _requestNext() {
    if (this.failed || !this.worker || !this.cache || this.cache.done || this.inFlight) return;
    this.inFlight = true;
    const blocks = this.cache.chunkCount === 1 ? 2 : 4;
    this.worker.postMessage({ type: 'next', jobId: this.cache.jobId, blocks });
  }

  _onMessage(m) {
    if (!m || !this.cache || m.jobId !== this.cache.jobId) return;
    if (m.type === 'error') {
      this._triggerFallback('渲染出错');
      return;
    }
    const c = this.cache;
    if (m.type === 'ready') {
      c.totalSamples = m.trackSamples;
      c.initRenderMs = Number(m.initMs) || 0;
      c.L = new Int16Array(m.trackSamples);
      c.R = new Int16Array(m.trackSamples);
      return;
    }
    if (m.type === 'chunk') {
      this.inFlight = false;
      const now = performance.now();
      const iL = new Int16Array(m.bufL);
      const iR = new Int16Array(m.bufR);
      if (c.L && c.R) {
        c.L.set(iL, m.startSample);
        c.R.set(iR, m.startSample);
      }
      c.renderedSamples = Math.max(c.renderedSamples, m.startSample + m.length);
      c.done = !!m.done;
      c.chunkCount++;
      c.totalRenderMs += m.renderMs;
      this.lastActiveMs = m.renderMs;
      const chunkSec = m.length / SR;
      const chunkSpeed = chunkSec / Math.max(0.001, m.renderMs / 1000);
      if (chunkSec > 0.5 && chunkSpeed < c.worstChunkSpeed) c.worstChunkSpeed = chunkSpeed;
      if (c.chunkCount === 1) {
        clearTimeout(this.readyTimer);
        this.readyTimer = 0;
        c.ttfsMs = Math.round(now - c.startWall);
        this.lastTtfsMs = c.ttfsMs;
        this._notifyFirst(c.trackId);
        // Gate on pure Worker compute time (init + chunk 0) so slow networks never falsely trigger CPU fallback
        if (c.initRenderMs + m.renderMs > FIRST_CHUNK_MAX_MS) {
          this._triggerFallback('首段过慢');
          return;
        }
      } else {
        c.steadySamples += m.length;
        c.steadyWallMs += m.renderMs;
      }
      const avg = c.steadyWallMs > 0
        ? (c.steadySamples / SR) / (c.steadyWallMs / 1000)
        : (c.renderedSamples / SR) / Math.max(0.001, (now - c.startWall) / 1000);
      this.lastAvgSpeed = avg;
      this.lastWorstSpeed = Number.isFinite(c.worstChunkSpeed) ? c.worstChunkSpeed : avg;

      // Speed gate after chunk 2 (chunks 1+2 = ~4.46 s of steady synthesis, excluding init)
      if (!c.speedChecked && (c.chunkCount >= 3 || c.done) && c.steadyWallMs > 0) {
        c.speedChecked = true;
        const probeSpeed = (c.steadySamples / SR) / (c.steadyWallMs / 1000);
        if (probeSpeed < MIN_STEADY_SPEED) {
          this._triggerFallback('算力偏慢');
          return;
        }
      }

      for (const st of this.streams) {
        if (st.trackId === c.trackId) st._tick();
      }
      if (!c.done) this._scheduleNext();
    }
  }

  diag() {
    const c = this.cache;
    return {
      avgSpeed: this.lastAvgSpeed,
      worstSpeed: this.lastWorstSpeed,
      ttfsMs: this.lastTtfsMs,
      bufferedSec: c ? (c.done ? c.totalSamples / SR : this._aheadSec()) : 0,
      renderedSec: c ? c.renderedSamples / SR : 0,
      trackSec: c && c.totalSamples ? c.totalSamples / SR : 0,
      done: !!(c && c.done),
      underruns: this.underruns,
      fallbackReason: this.fallbackReason,
    };
  }
}
