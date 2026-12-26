// Sound: four pieces of music, each a gapless Web Audio loop (one plays at a time, with crossfades),
// plus one-shot effects. Nothing downloads until load() (main.js: after the first frame, so the page
// itself comes first; a tap loads at once); then the chosen piece and the effects. preloadRest() fetches
// the other pieces one by one in the background once the page is up. A switch to a piece that is not
// decoded yet starts at once from its short files (music-stream.js; from the downloaded bytes through an
// <audio> element when they are here already) and hands over to the gapless loop as soon as that is
// decoded. The first piece does the same, lined up with the intro clock. The first short file (~40 KB)
// is the first thing load() asks for. Browsers without AAC stream the full MP3 through an <audio> element.
// The audio context comes from unlock(); browsers only let it run after a tap or key press.
// On a slow line (slowLine() in load.js, no music LITE_AFTER_MS after it was wanted, or short files that run
// out) the music has the line to itself: it starts from its beginning unless the spot the intro clock
// wants is here, effects and the full file come one by one, only while LITE_AHEAD seconds of music are in
// hand, and the other pieces are not fetched ahead.

import { MusicStream, Pieces } from './music-stream.js';

export const TRACKS = [
  { id: 'theme', title: '火树银花', seconds: 166.13877551020408, start: 0.5 },
  { id: 'yuanye', title: '元夜', seconds: 145.12471655328798, start: 0.5 },
  { id: 'dengshi', title: '灯市', seconds: 147.85714285714286, start: 0.5 },
  { id: 'xueshan', title: '雪山星河', seconds: 152.38095238095238, start: 0.5 },
];
// `seconds` is the exact loop length (music/out/tracks.json; null would mean the decoded file's own
// duration). `start` is where the loop begins in the file: every piece carries 0.5 s of its own end
// before it and 0.5 s of its start after it, so the loop never touches the codec's noisy first and
// last frames (music/render.mjs, "wrap padding").

// Effects fetched and decoded up front: the reports a tapped shell needs at once ...
const EFFECTS = ['firework-burst-big', 'firework-burst-big-2', 'firework-burst-small', 'firework-burst-small-2', 'firework-crackle', 'ui-chime'];
// ... and the falls, crackles and hooves, once the first piece has downloaded (they would only
// slow it down). Others (firework-lift) load when first wanted: want() or play().
const EFFECTS_LATER = ['firework-fall', 'firework-strobe', 'firework-dragon', 'firework-pops', 'firework-split', 'pegasus-hoof', 'firecracker-string'];
const LATER_CAP_MS = 12000; // ... or after this long, whichever is first

const DEFAULT_VOLUME = 0.8; // 音乐 and 音效 both start at 80 until the listener moves a slider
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
const BRIDGE_IN = 0.2; // an <audio> bridge fades in like a decoded piece (time constant, s)
const HANDOVER = 0.03; // bridge -> decoded loop: a short crossfade of the same music at the same spot
const RANGE_CHUNK = 192 * 1024; // see _body
const SEEK_LEAD = 0.25; // a bridge's first seek into data not yet here aims this far ahead (s); later
// seeks aim ahead by as long as the last one took
const DRIFT_MAX = 0.06; // a start is aimed again while it is further off the intro clock than this (s)
const LITE_AFTER_MS = 7000;
const LITE_AHEAD = 30;
const SPARE = 8; // see spare()
const FULL_AHEAD = 10; // on any line the full file waits for this much music (s) in hand
const CATCH_UP_MS = 2500; // the spot the intro clock wants may take this long to come, then: the beginning
const LITE_CHUNK = 48 * 1024; // the full file comes in pieces of this size then
const PRELOAD_AFTER_MS = 6000; // background preload starts this long after the first piece plays
const PRELOAD_GAP_MS = 1500; // and leaves this much quiet time between pieces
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

// Default remains file playback. On-device synth activates only with ?synth (not ?synth=0) or on test.hungway.top.
export function synthWanted() {
  try {
    const qs = new URLSearchParams(location.search);
    if (qs.has('synth')) {
      const v = (qs.get('synth') || '').trim().toLowerCase();
      return v !== '0' && v !== 'false' && v !== 'off' && v !== 'no';
    }
    return location.hostname === 'test.hungway.top';
  } catch {
    return false;
  }
}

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

// 'glt.mute' lists the muted sides ('music', 'fx' or 'music fx'); the volumes stay as they were.
const MUTE_KEY = 'glt.mute';
function readMuted() {
  try {
    const s = localStorage.getItem(MUTE_KEY) || '';
    return { music: /\bmusic\b/.test(s), fx: /\bfx\b/.test(s) };
  } catch {
    return { music: false, fx: false };
  }
}
function saveMuted(music, fx) {
  try {
    const s = [music && 'music', fx && 'fx'].filter(Boolean).join(' ');
    if (s) localStorage.setItem(MUTE_KEY, s);
    else localStorage.removeItem(MUTE_KEY);
  } catch {
    /* storage blocked */
  }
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
  // defer: wait for load() before downloading anything
  constructor(base = './audio/', { track = 0, defer = false, slow = () => false } = {}) {
    this.base = base;
    this._slow = slow; // asked once, when the downloads start
    this._lite = false;
    this.ext = prefersAAC() ? 'm4a' : 'mp3';
    this.ctx = null;
    this._track = Math.max(0, this._index(track));
    this._musicVol = readVolume('glt.music');
    this._fxVol = readVolume('glt.fx');
    const muted = readMuted();
    this._musicMuted = muted.music;
    this._fxMuted = muted.fx;
    try {
      localStorage.removeItem('glt.sound'); // the old on/off switch is gone
    } catch {
      /* storage blocked */
    }
    this._segs = new Map(); // piece index -> Pieces, its short files
    this._opening = null; // resolves when the first short files are here (or the full file is, or neither can be had)
    this._files = new Map(); // url -> { state, t, ok: Promise<bool>, bytes: Promise<ArrayBuffer|null>|null }
    this._fxBuffers = new Map(); // decoded effects stay; they are small
    this._fxJobs = new Map();
    // Music. A decoded piece is ~60 MB of floats, so only these hold one:
    this._voice = null; // the piece playing: { idx, buf, src, gain, at, offset, loop }; from a bridge: { idx, el or stream, gain, bridge }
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
    this._bridge = null; // a piece starting through an <audio> element: { idx, el, node, gain, url, live }
    this._preload = null; // background preload: { queue, ctl, idx } once preloadRest() has been called
    this._fg = new Set(); // urls downloading because they are wanted now (the preload steps aside)
    this._onrunning = null;
    this._reachedRunning = false;
    this._runningCalled = false;
    this._laterFx = false;
    this._loading = false;
    this._paused = false; // pauseMusic(): the music stopped by request (lock screen, Now Playing)
    this._resumeAt = 0; // where it stopped (s into the loop)
    this._listeners = new Set(); // onMusicChange()
    this._synthWanted = synthWanted();
    this._synthActive = this._synthWanted && typeof Worker === 'function';
    this._synthFailed = this._synthWanted && !this._synthActive;
    this._synthFallbackReason = this._synthFailed ? '不支持 Worker' : '';
    this._synthEngine = null;
    this._synthThrottle = 1;
    this._preloadWanted = false;
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        if (this.ctx && this._musicOn && !this._paused && this.ctx.state !== 'running') {
          try {
            const p = this.ctx.resume();
            if (p && p.then) p.then(() => this._stateChanged(), () => {});
          } catch {
            /* ignore */
          }
        }
        if (this._voice && this._voice.stream && this._voice.stream.onResume) this._voice.stream.onResume();
      });
    }
    if (!defer) this.load();
  }

  // Diagnostic snapshot for ?diag (short Chinese fields built in diag.js).
  get synthDiag() {
    const d = this._synthEngine ? this._synthEngine.diag() : null;
    const mode = this._synthActive ? 'synth' : this._synthFailed ? 'fallback' : 'file';
    const v = this._voice;
    const streamAhead = v && v.stream && v.bridge && v.bridge.synth ? v.stream.ahead() : null;
    const bufferedSec = d ? (d.done ? d.trackSec : streamAhead != null && Number.isFinite(streamAhead) ? streamAhead : d.bufferedSec) : null;
    return {
      wanted: this._synthWanted,
      active: this._synthActive,
      mode,
      trackId: TRACKS[this._track]?.id || '',
      avgSpeed: d ? d.avgSpeed : null,
      worstSpeed: d ? d.worstSpeed : null,
      ttfsMs: d ? d.ttfsMs : null,
      bufferedSec,
      renderedSec: d ? d.renderedSec : null,
      done: !!(d && d.done),
      trackSec: TRACKS[this._track]?.seconds || 0,
      underruns: d ? d.underruns : 0,
      fallback: this._synthFailed,
      fallbackReason: this._synthFallbackReason || (d ? d.fallbackReason : ''),
    };
  }

  // Start downloading: the chosen piece, the effects a tapped shell needs, and (once the piece is
  // in, or after LATER_CAP_MS) the rest of the effects. Safe to call again.
  load() {
    if (this._loading) return;
    this._loading = true;
    if (this._slow()) this._goLite();
    if (this._synthActive) {
      this._opening = this._initSynth().then((ok) => {
        if (!ok) return this._startFileOpening();
        if (this._lite) return this._loadInTurn();
        const later = () => {
          if (this._laterFx) return;
          this._laterFx = true;
          for (const name of EFFECTS_LATER) this.want(name);
        };
        setTimeout(later, LATER_CAP_MS);
        // Let worker.js (~40 KB) finish before fetching SFX on slow lines.
        this._synthEngine.waitFirst(TRACKS[this._track].id, 6000).then(() => {
          for (const name of EFFECTS) this._get(this._fxUrl(name));
          if (this.ctx) for (const name of EFFECTS) this._fxBuffer(name);
          setTimeout(later, 1500);
        });
      });
      this._kick();
      return;
    }
    this._opening = this._startFileOpening();
    this._kick();
  }

  _startFileOpening() {
    return this._open(this._track).then(() => {
      if (this._lite) return this._loadInTurn();
      const later = () => {
        if (this._laterFx) return;
        this._laterFx = true;
        for (const name of EFFECTS_LATER) this.want(name);
      };
      this._get(this._trackUrl(this._track)).bytes.then(later);
      setTimeout(later, LATER_CAP_MS);
      for (const name of EFFECTS) this._get(this._fxUrl(name));
      if (this.ctx) for (const name of EFFECTS) this._fxBuffer(name);
    });
  }

  async _initSynth() {
    if (!this._synthActive) return false;
    if (this._synthEngine) return !this._synthEngine.failed;
    try {
      const { SynthEngine } = await import('./synth/player.js');
      if (!this._synthActive) return false;
      this._synthEngine = new SynthEngine({
        throttle: this._synthThrottle,
        onfallback: (reason) => this._fallbackToFiles(reason),
      });
      if (this._synthEngine.failed) return false;
      this._synthEngine.ensureTrack(TRACKS[this._track].id);
      return true;
    } catch {
      this._fallbackToFiles('加载渲染模块失败');
      return false;
    }
  }

  _fallbackToFiles(reason) {
    if (!this._synthActive) return;
    this._synthActive = false;
    this._synthFailed = true;
    this._synthFallbackReason = reason || '现场渲染不可用';
    const b = this._bridge;
    if (b && b.synth && !b.voice) this._freeBridge(b);
    const v = this._voice;
    let resumePos = 0;
    if (v && v.bridge && v.bridge.synth) {
      if (v.stream && v.stream.playing) {
        resumePos = v.stream.position();
      } else {
        this._voice = null;
        this._freeBridge(v.bridge);
      }
    }
    if (this._musicOn && !this._paused && !this._startReq) {
      this._startReq = {
        t0: performance.now() - resumePos * 1000,
        fromStart: resumePos < 0.2,
        resolve() {},
      };
    }
    if (this._loading) this._opening = this._startFileOpening();
    if (this._preloadWanted) this.preloadRest();
    this._kick();
    this._changed();
  }

  // The first short files of the piece, before anything else; none when an earlier visit kept the full file.
  async _open(idx) {
    const P = this._pieces(idx);
    if (!P || (await this._cached(this._trackUrl(idx)))) return;
    await Promise.race([P.fill(0, this._lite ? LITE_AHEAD : 5), new Promise((r) => setTimeout(r, 20000))]);
  }

  // Resolves when the first `n` short files are in, or after `ms` (main.js: what else may use a slow line then).
  async first(ms, n = 1) {
    const until = performance.now() + ms;
    while (performance.now() < until) {
      if (this._synthActive) {
        if (this._synthEngine && this._synthEngine.hasFirst(TRACKS[this._track].id)) return;
        await new Promise((r) => setTimeout(r, 60));
        continue;
      }
      const P = this._pieces(this._track);
      const full = this._files.get(this._trackUrl(this._track));
      if (!P || (P.bytes[0] && P.bytes[n - 1]) || (full && full.buf)) return;
      await new Promise((r) => setTimeout(r, 80));
    }
  }

  // Resolves when the music can do without the line for a while, or after `ms`.
  async spare(ms) {
    const until = performance.now() + ms;
    const need = () => {
      if (this._synthActive) return !(this._synthEngine && this._synthEngine.hasFirst(TRACKS[this._track].id));
      const b = this._voice ? this._voice.bridge : this._bridge;
      return b && b.stream && b.stream.ahead() < SPARE;
    };
    while (need() && performance.now() < until) await new Promise((r) => setTimeout(r, 150));
  }

  // On a slow line: the effects one by one, while the music has enough in hand.
  _loadInTurn() {
    this._laterFx = true;
    (async () => {
      for (const name of [...EFFECTS, ...EFFECTS_LATER]) {
        while (!this._room()) await new Promise((r) => setTimeout(r, 500));
        await this._get(this._fxUrl(name)).bytes;
        if (this.ctx) this._fxBuffer(name);
      }
    })();
  }

  // The short files of a piece, or null where there are none (no AAC, or they could not be had).
  _pieces(idx) {
    if (this.ext !== 'm4a') return null;
    let P = this._segs.get(idx);
    if (!P) this._segs.set(idx, (P = new Pieces(this.base, TRACKS[idx].id, TRACKS[idx].seconds)));
    return P.missing ? null : P;
  }

  // From here on the music comes first (where there are short files: only AAC has them).
  _goLite() {
    this._lite = this.ext === 'm4a';
  }

  // The music is wanted and nothing is heard, or it ran out: the line is too slow for everything at once.
  _tooSlow() {
    const v = this._voice;
    if (this._lite || !this._musicOn || !this.running || (v && !v.stream) || this._decoded(this._track)) return;
    const full = this._files.get(this._trackUrl(this._track));
    if (full && full.done) return; // here already, only decoding
    this._goLite();
  }

  // On a slow line: may something else use it now? Yes while no music is wanted, and while the stream
  // has enough in hand (or the browser has stopped reading ahead by itself).
  _room() {
    return !this._lite || this._safe();
  }

  // Has the music enough in hand for a download that may take a while? (The full file asks on any line.)
  _safe() {
    if (this._synthActive) return !!(this._synthEngine && this._synthEngine.hasFirst(TRACKS[this._track].id));
    if (!this._musicOn || !this.running) return true;
    const b = this._voice ? this._voice.bridge : this._bridge;
    if (this._voice && !b) return true; // the decoded loop plays
    if (b && b.stream) return !!b.voice && b.stream.ahead() >= (this._lite ? LITE_AHEAD : FULL_AHEAD);
    if (!this._lite || (b && b.blob)) return true;
    return performance.now() - this._wantedAt > 15000; // nothing on its way: the full file must come
  }

  get slow() {
    return this._lite;
  }

  // Resolves when the music needs the line no more for a good while, or the decoded loop plays.
  async lineFree() {
    for (;;) {
      if (this._synthActive) {
        if (this._synthEngine && this._synthEngine.hasFirst(TRACKS[this._track].id)) return;
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      const v = this._voice;
      if (v && (v.stream ? v.stream.ahead() > 40 : !v.el || v.bridge.blob)) return;
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  // ---------------------------------------------------------------- context

  // Safe at page load (the context then waits, suspended) and in any tap, click or key handler.
  // gesture: false for the call at page load; a tap, click or key (the default) also starts the
  // downloads and, on browsers that only let media play from a gesture, readies the first piece's
  // <audio> bridge in case it has to stream.
  unlock(gesture = true) {
    if (gesture) this.load();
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
      if (this._loading && !this._lite) for (const name of this._laterFx ? [...EFFECTS, ...EFFECTS_LATER] : EFFECTS) this._fxBuffer(name);
      Promise.resolve().then(() => this._stateChanged()); // it may run already, if autoplay is allowed
      this._kick(); // decode the chosen piece now, so it can start the moment it is wanted
    }
    if (this.ctx.state !== 'running') {
      if (gesture) this._primeBridge();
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
    this._musicBus.gain.value = this._musicLevel();
    this._duck = ctx.createGain(); // its own node, so ducking never fights the volume slider
    this._duck.gain.value = 1;
    this._fxBus = ctx.createGain();
    this._fxBus.gain.value = this._fxLevel();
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
    this._paused = false;
    if (this._startReq) this._startReq.resolve(false); // a newer start replaces it
    const p = new Promise((resolve) => {
      this._wantedAt = performance.now();
      this._startReq = { t0, fromStart, resolve };
      this._kick();
    });
    setTimeout(() => !this._voice && this._tooSlow(), LITE_AFTER_MS);
    this._changed();
    return p;
  }

  // Stop the music (not the effects, not the mute) until playMusic(), setTrack() or startMusic().
  // The decoded piece stays, so it comes back at once, from where it stopped.
  pauseMusic() {
    if (this._paused) return;
    const v = this._voice;
    this._paused = true;
    this._musicOn = false;
    this._resumeAt = 0;
    if (this._startReq) this._startReq.resolve(false);
    this._startReq = null;
    this._cancelBridge(); // one on its way for a switch
    if (v && this.ctx) {
      this._resumeAt = v.el ? Math.max(0, v.el.currentTime - v.bridge.head) : this._position(v);
      if (v.buf) this._spare = { idx: v.idx, buf: v.buf };
      if (this._bridge && this._bridge.voice === v) this._bridge = null;
      this._fadeOut(v, 0.08);
      this._voice = null;
    }
    if (this._synthEngine) this._synthEngine.setPlaying(false);
    this._kick();
    this._changed();
  }

  // Carry on from where pauseMusic() stopped. Resolves true once it plays.
  playMusic() {
    if (!this._paused) return Promise.resolve(this._musicOn);
    return this.startMusic(performance.now() - this._resumeAt * 1000);
  }

  get musicPaused() {
    return this._paused;
  }

  // fn() after the piece, or whether it plays, changed (for the lock screen's Now Playing card).
  // Returns a function that unsubscribes.
  onMusicChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _changed() {
    for (const fn of this._listeners) {
      try {
        fn();
      } catch (e) {
        console.warn(e);
      }
    }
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
    if (this._paused) {
      // a piece chosen while paused plays, from its beginning, like any switch
      this._paused = false;
      this._musicOn = true;
    }
    this._changed();
    if (this._voice && this._voice.idx === idx && !this._startReq) {
      this._cancelBridge(); // a bridge on its way for an earlier choice
      this._kick(); // a decode on its way for an earlier choice gets dropped
      return Promise.resolve(true);
    }
    const p = new Promise((resolve) => {
      this._waiters.push({ idx, resolve });
    });
    if (this._synthActive && this._synthEngine) this._synthEngine.ensureTrack(TRACKS[idx].id);
    this._startBridge(idx); // synchronously: iOS only lets an <audio> element start inside the tap
    this._kick();
    return p;
  }

  trackStatus(i) {
    const idx = this._index(i);
    if (idx < 0) return Promise.resolve('missing');
    if (this._synthActive) return Promise.resolve('ready');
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
    if (!this._loading) return true; // load() kicks again
    const idx = this._track;
    const live = this._musicOn && this.running;
    const v = this._voice;
    if (this._synthActive) {
      if ((await this._waitFor(this._opening)) === WOKEN || idx !== this._track) return false;
      if (!this._synthActive || !this._synthEngine) return false; // fell back to files
      this._synthEngine.ensureTrack(TRACKS[idx].id);
      if (!live) {
        await this._waitFor(this._synthEngine.waitFirst(TRACKS[idx].id, 10000));
        if (idx !== this._track || !this._synthActive) return false;
        this._settle(idx, true);
        return true;
      }
      if (v && v.idx === idx && v.bridge && v.bridge.synth && !this._startReq) {
        this._settle(idx, true);
        return true;
      }
      if (this._startReq && this.ctx.currentTime < CLOCK_SETTLE) {
        await new Promise((r) => setTimeout(r, 15));
        return false;
      }
      this._startSynthStream(idx, this._startReq);
      return true;
    }
    const url = this._trackUrl(idx);
    if (this._isMissing(url)) return this._missing(idx);
    if (v && v.idx === idx && !v.bridge && !(live && this._startReq)) {
      this._settle(idx, true);
      return true;
    }
    if (live && this._startReq && !this._decoded(idx)) this._startBridge(idx, this._startReq); // heard while the full file downloads / decodes
    if ((await this._waitFor(this._opening)) === WOKEN || idx !== this._track) return false; // the short files go first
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
      if (live && this._voice && this._voice.buf) this._dropFading(); // (a bridge holds no decoded piece)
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
    if (this._bridge && !(old && old.bridge === this._bridge)) this._cancelBridge(); // never got going
    if (!req && old && old.bridge && old.idx === idx) {
      // the bridge plays this piece already: carry on from the same spot (LEAD ahead, when the loop starts)
      // (still in the head padding, where a streamed element starts: start the loop there too)
      const at = (old.stream ? old.stream.position() : old.el.currentTime - head) + LEAD;
      offset = at < 0 ? Math.max(-head, at) : mod(at, loop);
      fadeIn = HANDOVER;
      fadeOut = HANDOVER;
    }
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
    this._changed();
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
    if (v.stream) return v.stream.position();
    return mod(v.offset + Math.max(0, this.ctx.currentTime - v.at), v.loop);
  }

  _fadeOut(v, tc) {
    this._dropFading();
    const t = this.ctx.currentTime;
    glide(v.gain.gain, 0, t, tc);
    this._halt(v, tc * 6);
    this._fading = v;
  }

  // Stop a voice `after` seconds from now (a buffer voice, or a bridge's element) and let it go.
  _halt(v, after) {
    if (v.bridge) {
      setTimeout(() => this._release(v), after * 1000 + 30);
      return;
    }
    try {
      v.src.stop(this.ctx.currentTime + after);
    } catch {
      /* already stopped */
    }
    v.src.onended = () => this._release(v);
  }

  // Cut a piece that is still fading out (quickly, without a click) to make room for another.
  _dropFading() {
    const f = this._fading;
    if (!f) return;
    this._fading = null;
    const t = this.ctx.currentTime;
    glide(f.gain.gain, 0, t, 0.02);
    this._halt(f, 0.12);
    f.buf = null;
  }

  _release(v) {
    if (v.released) return;
    v.released = true;
    if (v.bridge) {
      this._freeBridge(v.bridge);
    } else {
      try {
        v.src.disconnect();
        v.gain.disconnect();
      } catch {
        /* already disconnected */
      }
    }
    v.buf = null;
    if (this._fading === v) this._fading = null;
  }

  // ---------------------------------------------------------------- the <audio> bridge

  // Start piece idx now (a switch while the music plays, or the music's start, `req`, when the piece isn't
  // decoded): through an <audio> element from the downloaded bytes if they are here, else from the short
  // files, else (no AAC) through an element that streams the full file. The decoded loop takes over when
  // it's ready.
  _startBridge(idx, req = null) {
    if (!this.ctx || !this._loading) return;
    if (this._synthActive) {
      if (!this._synthEngine || !this.running || !this._musicOn || (this._startReq && !req)) return;
      this._startSynthStream(idx, req);
      return;
    }
    let b = this._bridge;
    if (b && b.voice && b.voice !== this._voice) b = null; // fading out, not the live bridge
    if (b && b.idx !== idx) {
      this._cancelBridge();
      b = null;
    }
    if (b && (b.voice || b.req)) return; // on its way already
    if (!b) {
      if (!this.running || !this._musicOn || this._decoded(idx) || (this._startReq && !req)) return;
      const f = this._files.get(this._trackUrl(idx));
      if (!(f && f.buf) && this._pieces(idx)) return this._startStream(idx, req);
      b = this._makeBridge(idx);
      if (!b) return;
      this._playBridge(b);
    }
    if (req) {
      b.req = req;
      this._aimBridge(b);
    }
  }

  // Piece idx from its short files, at the spot `req` wants once that is here, else from its beginning.
  _startStream(idx, req) {
    const { ctx } = this;
    const P = this._pieces(idx);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this._musicBus);
    const b = { idx, url: null, el: null, stream: null, node: null, gain, blob: null, head: 0, voice: null, req };
    this._bridge = b;
    const t = performance.now();
    const from = (ahead) => {
      if (!req || req.fromStart) return 0;
      const pos = this._wanted(b, req, ahead);
      const here = P.ahead(pos);
      return here > 8 || (!this._lite && (here > 1.5 || performance.now() - t < CATCH_UP_MS)) ? pos : 0;
    };
    b.stream = new MusicStream(ctx, gain, P, {
      from,
      onstart: () => {
        if (this._bridge === b && !b.voice && !b.freed) this._goLive(b);
      },
      ondry: () => this._tooSlow(),
      onfail: () => {
        // no such files: the old way, an element or the decoded loop
        if (this._voice && this._voice.bridge === b) this._voice = null;
        b.voice = null;
        this._freeBridge(b);
        if (req && !this._startReq && this._musicOn && !this._voice) this._startReq = { t0: performance.now(), fromStart: true, resolve() {} };
        this._kick();
      },
    });
    return undefined;
  }

  _startSynthStream(idx, req) {
    const engine = this._synthEngine;
    if (!engine || !this.ctx || !this._synthActive) return;
    let b = this._bridge;
    if (b && b.voice && b.voice !== this._voice) b = null; // fading out, not the live bridge
    if (b && b.idx !== idx) {
      this._cancelBridge();
      b = null;
    }
    if (b && b.synth && (b.voice || b.req === req || (!req && !b.req))) return;
    if (b && b.synth && !b.voice) {
      this._cancelBridge();
      b = null;
    }
    const { ctx } = this;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this._musicBus);
    b = { idx, url: null, el: null, stream: null, node: null, gain, blob: null, head: 0, voice: null, req, synth: true };
    this._bridge = b;
    const id = TRACKS[idx].id;
    const loop = TRACKS[idx].seconds;
    const t = performance.now();
    const from = (ahead) => {
      if (!req || req.fromStart) return 0;
      const pos = this._wanted(b, req, ahead);
      const avail = engine.availableFrom(id, pos);
      return avail >= 0.6 || performance.now() - t < CATCH_UP_MS ? pos : 0;
    };
    b.stream = engine.createStream(ctx, gain, id, loop, {
      from,
      onstart: () => {
        if (this._bridge === b && !b.voice && !b.freed) this._goLive(b);
      },
      ondry: () => {},
      onfail: (reason) => {
        if (this._voice && this._voice.bridge === b) this._voice = null;
        b.voice = null;
        this._freeBridge(b);
        this._fallbackToFiles(reason);
      },
    });
  }

  // Inside a tap, before the context runs: an element that has started inside a gesture may play
  // later too (iOS), so the first piece's bridge is made and started now, silent (from memory or streamed).
  _primeBridge() {
    if (this._synthActive || !this._loading || this._voice || this._bridge || this._decoded(this._track)) return;
    // (bytes already here, from the cache: the bridge plays them from memory while they decode)
    const f = this._files.get(this._trackUrl(this._track));
    if (!(f && f.buf) && this._pieces(this._track)) return; // the short files need no element
    const b = this._makeBridge(this._track);
    if (b) this._playBridge(b);
  }

  _makeBridge(idx) {
    const ctx = this.ctx;
    if (typeof Audio !== 'function' || !ctx.createMediaElementSource) return null;
    const url = this._trackUrl(idx);
    if (this._isMissing(url)) return null;
    const f = this._files.get(url);
    const head = Math.max(0, TRACKS[idx].start || 0);
    let el, node, gain, blob = null;
    try {
      el = new Audio();
      el.preload = 'auto';
      el.loop = true;
      if (f && f.buf) blob = URL.createObjectURL(new Blob([f.buf], { type: this.ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg' }));
      // from memory it starts at the loop start; streamed it starts at 0 (a seek could have to wait for
      // the whole file where the host has no range requests), in the wrap padding, which is the music too
      el.src = blob ? `${blob}#t=${head}` : url;
      node = ctx.createMediaElementSource(el);
      gain = ctx.createGain();
      gain.gain.value = 0;
      node.connect(gain);
      gain.connect(this._musicBus);
    } catch {
      if (blob) URL.revokeObjectURL(blob);
      return null;
    }
    const b = { idx, url, el, node, gain, blob, head, voice: null, req: null, aims: 0 };
    this._bridge = b;
    if (!blob) this._share(url);
    if (blob)
      el.addEventListener('loadedmetadata', () => {
        if (el.currentTime < head - 0.05 && !b.req) el.currentTime = head; // where the fragment isn't honoured
      });
    el.addEventListener('seeked', () => {
      if (b.aimAt) b.seekLead = Math.min(1.5, (performance.now() - b.aimAt) / 1000);
      b.aimAt = 0;
    });
    const ready = () => this._bridgeReady(b);
    for (const ev of ['playing', 'seeked', 'canplay', 'canplaythrough', 'timeupdate', 'progress']) el.addEventListener(ev, ready);
    el.addEventListener('error', () => this._cancelBridge(b));
    // streamed for longer than the piece: jump back by exactly one loop, inside the wrap padding
    el.addEventListener('timeupdate', () => {
      const loop = TRACKS[idx].seconds;
      if (loop > 0 && el.currentTime >= head + loop) el.currentTime -= loop;
    });
    return b;
  }

  _playBridge(b) {
    try {
      const p = b.el.play();
      if (p && p.catch)
        p.catch((e) => {
          this._cancelBridge(b);
          if (e && e.name === 'NotAllowedError') this._nextTap();
        });
    } catch {
      this._cancelBridge(b);
    }
  }

  // The context may play but an element may not without a tap (some webviews): stream from the next one.
  _nextTap() {
    if (this._tapWait) return;
    this._tapWait = true;
    const go = () => {
      for (const type of ['touchend', 'click']) window.removeEventListener(type, go, true);
      this._tapWait = false;
      if (this._startReq && !this._voice) this._startBridge(this._track, this._startReq);
    };
    for (const type of ['touchend', 'click']) window.addEventListener(type, go, true);
  }

  // Where a start request wants the piece now, `ahead` s from now (s into the loop).
  _wanted(b, req, ahead = 0) {
    if (req.fromStart) return 0;
    const loop = TRACKS[b.idx].seconds > 0 ? TRACKS[b.idx].seconds : Math.max(1, (b.el.duration || 0) - b.head);
    return mod(Math.max(0, (this._heardAt(this.ctx.currentTime) - req.t0) / 1000 + ahead), loop);
  }

  // Line a streamed start up with the intro clock: seek a little ahead of it once the element knows
  // its length (then 'seeked' / 'playing' say when it is there).
  _aimBridge(b) {
    const el = b.el;
    if (el.readyState < 1) return; // the 'canplay' that follows calls _bridgeReady, which aims
    let lead = b.seekLead;
    if (lead == null) {
      const to = b.head + this._wanted(b, b.req);
      let here = false;
      for (let i = 0; i < el.buffered.length; i++) here = here || (el.buffered.start(i) <= to && to + 1 < el.buffered.end(i));
      lead = here ? 0.02 : SEEK_LEAD;
    }
    b.aims++;
    b.aimAt = performance.now();
    try {
      el.currentTime = b.head + this._wanted(b, b.req, lead);
    } catch {
      /* not seekable yet */
    }
  }

  // The element can be heard: it becomes the playing voice, with the same fade as a switch (or, for
  // the music's start, as a start). A start goes live only once the element sits near the intro clock.
  _bridgeReady(b) {
    if (this._bridge !== b || b.voice || b.freed) return;
    const el = b.el;
    if (this._track !== b.idx) {
      this._cancelBridge(b);
      return;
    }
    if (!this.running || !this._musicOn) return; // primed: waits for the context
    const req = b.req;
    if (!req && this._startReq) return; // _step aims it at the start first
    if (el.paused || el.seeking || el.readyState < 3) return;
    if (req) {
      if (!b.aims) {
        this._aimBridge(b);
        return;
      }
      const loop = TRACKS[b.idx].seconds || 1;
      const off = mod(el.currentTime - b.head - this._wanted(b, req) + loop / 2, loop) - loop / 2;
      if (Math.abs(off) > DRIFT_MAX) {
        if (b.aims < 4) this._aimBridge(b);
        else if (Math.abs(off) > 0.25) this._cancelBridge(b); // too slow, or no ranges here: the decoded loop will start
        return;
      }
    }
    this._goLive(b);
  }

  // The bridge sounds from now on: it is the voice.
  _goLive(b) {
    const { req, el, stream = null } = b;
    const t = this.ctx.currentTime;
    const old = this._voice;
    const late = req && (stream ? stream.position() : this._wanted(b, req)) > 0.5; // joins in the middle: fade in
    b.req = null;
    if (req && this._startReq === req) this._startReq = null;
    b.gain.gain.setTargetAtTime(1, t, req ? (late ? 0.6 : 0.02) : BRIDGE_IN);
    if (old) this._fadeOut(old, req ? 0.25 : XFADE_OUT);
    b.voice = { idx: b.idx, el, stream, gain: b.gain, bridge: b, buf: null };
    this._voice = b.voice;
    this._good = b.idx;
    if (req) req.resolve(true);
    this._settle(b.idx, true);
    this._kick();
    this._changed();
  }

  // Drop a bridge that never became the voice (a later choice, an error, the decoded loop was first).
  _cancelBridge(b = this._bridge) {
    if (!b || b.voice) {
      if (b && this._bridge === b) this._bridge = null;
      return;
    }
    this._freeBridge(b);
  }

  _freeBridge(b) {
    if (!b || b.freed) return;
    b.freed = true;
    if (this._bridge === b) this._bridge = null;
    if (b.stream) {
      b.stream.stop();
      b.gain.disconnect();
      return;
    }
    try {
      b.el.pause();
      b.el.removeAttribute('src');
      b.el.load();
    } catch {
      /* ignore */
    }
    try {
      b.node.disconnect();
      b.gain.disconnect();
    } catch {
      /* already disconnected */
    }
    if (b.blob) URL.revokeObjectURL(b.blob);
  }

  // ---------------------------------------------------------------- background preload

  // Fetch the other pieces one at a time, at low priority, once the first piece has been heard for
  // a while and the page is idle; never on a data-saver connection. A piece wanted now always goes
  // first: the preload stops its download and comes back to it later. Whole-file GETs, so a service
  // worker or the HTTP cache can keep them for the next visit; the bytes stay here for this one.
  preloadRest() {
    this._preloadWanted = true;
    if (this._synthActive || this._preload || this._lite) return;
    try {
      if (navigator.connection && navigator.connection.saveData) return;
    } catch {
      /* not supported */
    }
    this._preload = { entry: null };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const idle = () =>
      new Promise((r) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => r(), { timeout: 3000 }) : setTimeout(r, 200)));
    const busy = () => [...this._files.values()].some((f) => f.bytes && !f.done && !f.low);
    (async () => {
      while (!this._voice) await sleep(1000);
      await sleep(PRELOAD_AFTER_MS);
      for (let guard = 0; guard < 4 * TRACKS.length; guard++) {
        const from = this.playingTrack >= 0 ? this.playingTrack : this._track;
        let idx = -1;
        for (let k = 1; k < TRACKS.length && idx < 0; k++) {
          const i = (from + k) % TRACKS.length;
          const f = this._files.get(this._trackUrl(i));
          if (!(f && (f.buf || this._isMissing(this._trackUrl(i)) || (f.bytes && !f.done)))) idx = i;
        }
        if (idx < 0) break;
        while (busy()) await sleep(500);
        await idle();
        const e = this._get(this._trackUrl(idx), { low: true });
        this._preload.entry = e;
        await e.bytes;
        this._preload.entry = null;
        await sleep(e.aborted ? 3000 : PRELOAD_GAP_MS);
      }
    })();
  }

  // A download that is wanted now: the background one steps aside unless it is the same file.
  _yield(url) {
    const e = this._preload && this._preload.entry;
    if (!e || !e.low || e.url === url || e.done) return;
    e.aborted = true;
    if (this._files.get(e.url) === e) this._files.delete(e.url);
    try {
      e.ctl.abort();
    } catch {
      /* ignore */
    }
  }

  // ---------------------------------------------------------------- files

  // Download once and keep the compressed bytes (decoded pieces are dropped, these stay).
  _get(url, { low = false } = {}) {
    const f = this._files.get(url);
    if (f && f.state === 'missing' && !this._stale(f)) return NOTHING;
    if (!low) this._yield(url);
    if (f && f.bytes && f.state !== 'missing') {
      if (!low) f.low = false; // wanted now: no longer the preload's to give up
      return f;
    }
    const e = { url, state: 'pending', t: performance.now(), ok: null, bytes: null, buf: null, low, ctl: null, aborted: false, done: false, loaded: 0, total: 0 };
    // a bridge already streams this file: share the line with it from the start (see _share)
    e.chunky = !!(this._bridge && !this._bridge.blob && this._bridge.url === url);
    const init = {};
    try {
      e.ctl = new AbortController();
      init.signal = e.ctl.signal;
    } catch {
      /* not supported */
    }
    if (low) init.priority = 'low';
    // Music is asked for as a range (bytes=0-), which the service worker leaves to the page: its own
    // whole-file download for its cache could not be stopped from here, and while it writes the
    // browser's cache entry for the file, a bridge's range requests for it wait (cache lock). The
    // page keeps the finished file in the worker's cache itself (_keep) and looks there first.
    e.ranged = !url.includes('/sfx/');
    // where there are short files: piece by piece, while the music has enough in hand (_body)
    const shared = e.ranged && this.ext === 'm4a';
    const ask = () => (init.headers = { Range: shared ? `bytes=0-${this._chunk(0) - 1}` : 'bytes=0-' });
    if (e.ranged) ask();
    const net = async () => {
      while (shared && !this._safe()) await new Promise((r) => setTimeout(r, 300));
      if (shared) ask();
      return fetch(url, init).then((r) => (usable(r) ? r : null), () => null);
    };
    const res = e.ranged ? this._cached(url).then((hit) => (hit ? ((e.cached = true), hit) : net())) : net();
    e.ok = res.then((r) => {
      if (r) e.state = 'ready';
      else if (!e.aborted) this._markMissing(url, e);
      return !!r;
    });
    e.bytes = res
      .then((r) => (r ? this._body(e, r) : null))
      .catch(() => null)
      .then((b) => {
        e.done = true;
        if (e.aborted) return null;
        if (!b) this._markMissing(url, e);
        else e.buf = b;
        return b;
      });
    this._files.set(url, e);
    return e;
  }

  // Read a download as it comes in (e.loaded / e.total). Once e.chunky is set (a bridge streams the
  // same file) the rest comes in RANGE_CHUNK pieces: one long response would hold the line, and the
  // element's own range requests would only get through after it (HTTP/2 serves in order); between
  // short pieces they get their turn. Nothing already received is fetched again.
  async _body(e, r) {
    const range = /^bytes 0-\d+\/(\d+)$/.exec(r.headers.get('content-range') || '');
    const total = Number(range ? range[1] : r.headers.get('content-length')) || 0;
    e.total = total;
    if (!total || !r.body || !r.body.getReader || r.headers.get('content-encoding') || e.cached) return r.arrayBuffer();
    if (r.status === 206 && !/^bytes 0-\d+\/\d+$/.test(r.headers.get('content-range') || '')) return null;
    const reader = r.body.getReader();
    const parts = [];
    let got = 0;
    const pieces = r.status === 206; // a host that answers bytes=0- with 200 has no ranges: read on
    for (;;) {
      if (e.chunky && pieces && !this._lite) {
        // abort, not just stop reading: a service worker caching this response stops downloading too
        try {
          const ctl = new AbortController();
          const old = e.ctl;
          e.ctl = ctl;
          if (old) old.abort();
        } catch {
          /* ignore */
        }
        break;
      }
      let step;
      try {
        step = await reader.read();
      } catch {
        if (e.chunky) continue; // aborted for the switch above
        throw new Error('read');
      }
      const { done, value } = step;
      if (done) break;
      parts.push(value);
      got += value.length;
      e.loaded = got;
      // the recent rate (a part already in the browser's cache comes in at once and says nothing)
      const now = performance.now();
      if (!e.mark) e.mark = e.prev = { t: now, got };
      else if (now - e.mark.t > 700) {
        e.prev = e.mark;
        e.mark = { t: now, got };
      }
    }
    let rate = 0;
    while (got < total) {
      // the stream starts first: no piece while its bridge is still on the way (up to 8 s)
      for (let w = 0; w < 80; w++) {
        const b = this._bridge;
        if (!b || b.url !== e.url || b.voice || b.freed) break;
        await new Promise((res) => setTimeout(res, 100));
      }
      while (!this._safe()) await new Promise((res) => setTimeout(res, 300));
      const t = performance.now();
      const q = await fetch(e.url, { headers: { Range: `bytes=${got}-${Math.min(total, got + this._chunk(rate)) - 1}` }, signal: e.ctl ? e.ctl.signal : undefined });
      if (q.status === 200) return q.arrayBuffer(); // no ranges here: this is the whole file
      if (q.status !== 206) return null;
      const b = new Uint8Array(await q.arrayBuffer());
      if (!b.length) return null;
      parts.push(b);
      got += b.length;
      e.loaded = got;
      rate = b.length / Math.max(0.02, (performance.now() - t) / 1000);
    }
    if (parts.length === 1 && parts[0].byteLength === parts[0].buffer.byteLength) return parts[0].buffer;
    const out = new Uint8Array(got);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    if (e.ranged && !e.cached) this._keep(e.url, out.buffer, r.headers.get('content-type'));
    return out.buffer;
  }

  // How much of the full file to ask for at once: about a second's worth, small on a slow line.
  _chunk(rate) {
    if (this._lite) return LITE_CHUNK;
    return Math.round(Math.min(1024 * 1024, Math.max(RANGE_CHUNK, rate)));
  }

  // The service worker's cache for this build (sw.js: 'glt-' + the page's glt-build), or null.
  // Only the worker makes it (at install); the page never creates it, only reads and adds.
  _swCache() {
    try {
      const build = document.querySelector('meta[name="glt-build"]')?.content;
      if (!build || build === 'dev' || !self.caches || !navigator.serviceWorker) return null;
      return 'glt-' + build;
    } catch {
      return null;
    }
  }

  // A music file kept by an earlier visit (see _keep), as a Response, or null.
  _cached(url) {
    const name = this._swCache();
    if (!name) return Promise.resolve(null);
    const href = new URL(url, location.href).href;
    return caches
      .has(name)
      .then((ok) => (ok ? caches.open(name).then((c) => c.match(href)) : null))
      .then((r) => (r && r.ok ? r : null))
      .catch(() => null);
  }

  // Music comes in as ranges, which the service worker does not keep: keep the finished file in
  // the worker's cache here, under its plain URL, so the next visit has it (sw.js serves it too).
  _keep(url, buf, type) {
    try {
      const name = this._swCache();
      if (!name) return;
      const href = new URL(url, location.href).href;
      // a first visit may finish the file before its worker has installed: wait for it (not forever)
      const ready = Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 30000))]);
      ready
        .then(() => caches.has(name))
        .then((ok) => ok && caches.open(name))
        .then((c) => c && c.put(href, new Response(buf.slice(0), { status: 200, headers: { 'Content-Type': type || 'application/octet-stream', 'Content-Length': String(buf.byteLength) } })))
        .catch(() => {});
    } catch {
      /* no cache here */
    }
  }

  // A bridge streams `url`: if its whole-file download still has a while to go, switch it to pieces.
  _share(url) {
    const e = this._files.get(url);
    if (!e || e.done || !e.bytes || e.chunky) return;
    const p = e.prev;
    const now = performance.now();
    const rate = p && now - p.t > 300 ? (e.loaded - p.got) / ((now - p.t) / 1000) : e.loaded / Math.max(0.2, (now - e.t) / 1000); // bytes/s lately
    if (e.total && e.loaded && (e.total - e.loaded) / Math.max(rate, 1) < 1.5) return; // nearly in
    e.chunky = true;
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

  // Muting silences a side at its bus and keeps the volume; moving its slider unmutes it.
  get musicMuted() {
    return this._musicMuted;
  }
  get fxMuted() {
    return this._fxMuted;
  }

  setMusicVolume(v) {
    this._musicVol = clamp01(v);
    saveVolume('glt.music', this._musicVol);
    this.setMusicMuted(false);
  }

  setFxVolume(v) {
    this._fxVol = clamp01(v);
    saveVolume('glt.fx', this._fxVol);
    this.setFxMuted(false);
  }

  setMusicMuted(on) {
    this._musicMuted = !!on;
    saveMuted(this._musicMuted, this._fxMuted);
    if (this.ctx) glide(this._musicBus.gain, this._musicLevel(), this.ctx.currentTime, SLIDER_TC);
  }

  setFxMuted(on) {
    this._fxMuted = !!on;
    saveMuted(this._musicMuted, this._fxMuted);
    if (this.ctx) glide(this._fxBus.gain, this._fxLevel(), this.ctx.currentTime, SLIDER_TC);
  }

  _musicLevel() {
    return this._musicMuted ? 0 : MUSIC_FULL * this._musicVol * this._musicVol;
  }
  _fxLevel() {
    return this._fxMuted ? 0 : FX_FULL * this._fxVol * this._fxVol;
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

  // Fetch and decode an effect ahead of its first use (the ones in EFFECTS already are).
  want(name) {
    if (!this._room()) return; // load() brings them all in turn on a slow line
    this._get(this._fxUrl(name));
    if (this.ctx) this._fxBuffer(name);
  }

  // delay: seconds from now; gain: linear; rate: playback rate; pan: -1 (left) .. 1 (right);
  // offset: start this far into the file (s); duration: fade out over the last `fade` s of this
  // long (s of the file's time); lp: a low-pass corner (Hz) for distant, duller sounds.
  play(name, { delay = 0, gain = 1, rate = 1, pan = 0, offset = 0, duration = 0, fade = 0.3, lp = 0 } = {}) {
    if (!this.running || this._fxVol <= 0 || this._fxMuted) return Promise.resolve();
    const at = this.ctx.currentTime + Math.max(0, Number(delay) || 0);
    const o = { gain, rate, pan, offset, duration, fade, lp };
    const ready = this._fxBuffers.get(name);
    if (ready) {
      this._fire(ready, at, o);
      return Promise.resolve();
    }
    if (!this._room()) return Promise.resolve(); // not here yet, and the music needs the line
    return this._fxBuffer(name).then((buf) => {
      if (buf && this.running) this._fire(buf, Math.max(at, this.ctx.currentTime), o);
    });
  }

  _fire(buf, at, { gain, rate, pan, offset, duration, fade, lp }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    let tail = src;
    if (lp > 0 && lp < 18000) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      f.Q.value = 0.5;
      tail.connect(f);
      tail = f;
    }
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      tail.connect(p);
      tail = p;
    }
    tail.connect(g);
    g.connect(this._fxBus);
    src.onended = () => g.disconnect();
    const off = Math.min(Math.max(0, Number(offset) || 0), Math.max(0, buf.duration - 0.05));
    const r = rate || 1;
    if (off > 0) {
      // starting mid-file: a few ms of fade-in so it never clicks
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(gain, at + 0.012);
    } else {
      g.gain.setValueAtTime(gain, at);
    }
    if (duration > 0) {
      // `duration` and `fade` are in file seconds; heard ones are shorter at a higher rate
      const part = Math.min(duration, buf.duration - off);
      const len = part / r;
      const f = Math.min(Math.max(0.01, fade / r), len * 0.8);
      g.gain.setTargetAtTime(0, at + len - f, f / 3);
      src.start(at, off, part + 0.01);
    } else {
      src.start(at, off);
    }
  }
}
