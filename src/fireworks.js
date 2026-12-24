// Fireworks layer for 火树银花 · 星河灯树.
//
// Sparks are written once into a ring buffer (launch data only) and animated analytically on
// the GPU from u_time (see fireworks-shaders.js), so per-frame CPU work does not depend on the
// spark count. New bursts upload only the ranges they touched.
//
//   const fw = new Fireworks({ dpr });
//   scene.add(fw.object);
//   fw.update(time, camera, pixelScale);   // every frame
//   fw.launch({ to: new THREE.Vector3(4, 11, -8), type: 'willow' });
//   fw.playShow();
import * as THREE from 'three';
import { FW_VS, FW_FS } from './fireworks-shaders.js';

const STRIDE = 24;
const M_STREAK = 0;
const M_GLITTER = 1;
const M_STROBE = 2;
const M_TEXT = 3;
const M_FLASH = 4;
const M_CRACKLE = 5;
const M_ROCKET = 6;
const M_CROSS = 7;

const GRAVITY = 4.0;
const TEXT_FLY = 0.72; // keep in sync with the shader
const TEXT_HOLD = 2.6;
const TEXT_FALL = 2.0;
const LOOKAHEAD = 0.12;
const TREE = new THREE.Vector3(0, 4.8, 0); // orbit target of the main page
const TREE_TOP = new THREE.Vector3(0, 10, 0);
const BURST_R = 4.6; // typical burst radius at scale 1, for keeping shells in frame
// Same face as the page title (思源宋体 600), so the sky text matches the heading.
const FONT_FAMILY = 'Noto Serif SC';
const FONT_WEIGHT = 600;
const FONT_STACK = `"${FONT_FAMILY}", "Songti SC", "STSong", "SimSun", serif`;

export const FIREWORK_TYPES = ['peony', 'chrysanthemum', 'willow', 'ring', 'crossette', 'strobe', 'brocade', 'palm', 'crackle'];

// 鎏金灯火: champagne gold, warm white, silver, soft amber, then pastel lantern hues.
export const GILDED_PALETTE = [
  [2.3, 1.62, 0.8],
  [2.25, 1.98, 1.62],
  [1.8, 1.9, 2.15],
  [2.45, 1.22, 0.42],
  [1.05, 2.05, 1.5],
  [2.4, 1.3, 0.86],
  [1.1, 1.62, 2.45],
];

const GOLD = [2.3, 1.52, 0.66];
const CHARCOAL = [2.05, 1.02, 0.3];
const WILLOW_HEAD = [2.2, 1.28, 0.44];
const BROCADE_HEAD = [2.5, 1.85, 0.95];
const SILVER = [1.95, 2.05, 2.35];
const SILVER_DUST = [1.85, 1.92, 2.1];
const HOT_WHITE = [2.4, 2.25, 2.0];
const ROCKET_HEAD = [2.4, 1.75, 1.0];
const ROCKET_DUST = [2.2, 1.3, 0.5];
const CRACKLE_WHITE = [3.0, 2.75, 2.3];
const TEXT_GOLD = [2.35, 1.6, 0.74];
const TEXT_WHITE = [2.3, 2.02, 1.6];

const TYPE_WEIGHTS = [
  ['peony', 1.2],
  ['chrysanthemum', 1.1],
  ['willow', 0.9],
  ['ring', 0.7],
  ['crossette', 0.7],
  ['strobe', 0.6],
  ['brocade', 0.9],
  ['palm', 0.6],
];
const AMBIENT_TYPES = ['peony', 'peony', 'chrysanthemum', 'willow', 'ring', 'strobe', 'brocade', 'crossette'];

// Show: [launch time, type, u, v, depth behind the tree, scale, colour]
// u, v: where the burst centre sits on screen (NDC, -1..1); every shell is kept fully in frame.
// Colour is a palette index (or omitted for the type's own colour).
const SHOW = [
  [0.0, 'peony', -0.48, 0.42, 9, 0.82, 0],
  [1.1, 'chrysanthemum', 0.5, 0.46, 11, 0.86, 1],
  [2.3, 'ring', -0.08, 0.6, 15, 0.86, 4],
  [3.3, 'strobe', 0.64, 0.26, 9, 0.78],
  [3.9, 'crossette', -0.64, 0.3, 10, 0.86, 0],
  [5.0, 'peony', -0.34, 0.56, 12, 0.95, 5],
  [5.12, 'peony', 0.34, 0.56, 12, 0.95, 6],
  [6.2, 'palm', 0.02, 0.46, 13, 1.0],
  [7.3, 'brocade', -0.55, 0.42, 12, 0.95],
  [7.7, 'brocade', 0.55, 0.42, 12, 0.95],
  [8.8, 'chrysanthemum+crackle', 0.04, 0.58, 15, 1.05, 2],
  [9.9, 'peony', -0.74, 0.22, 10, 0.75, 3],
  [10.1, 'peony', 0.74, 0.22, 10, 0.75, 4],
  [10.3, 'strobe', -0.36, 0.64, 13, 0.8],
  [10.5, 'crossette', 0.4, 0.62, 13, 0.8, 1],
  [10.7, 'ring', 0.0, 0.66, 16, 0.9, 6],
  [10.9, 'peony', -0.52, 0.44, 11, 0.85, 5],
  [11.1, 'peony', 0.52, 0.44, 11, 0.85, 0],
  [11.45, 'willow', -0.5, 0.5, 13, 1.0],
  [11.6, 'willow', 0.5, 0.5, 13, 1.0],
  [11.8, 'willow+crackle', 0.0, 0.58, 16, 1.12],
];
const SHOW_TEXT_AT = 12.9;
const SHOW_TEXT_FLIGHT = 1.3;
const SHOW_TEXT = '新春快乐';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toVec3(v, out) {
  if (!v) return null;
  if (v.isVector3) return out.copy(v);
  if (Array.isArray(v)) return out.set(v[0], v[1], v[2]);
  return out.set(v.x, v.y, v.z);
}

function isCool(c) {
  return c[2] > c[0] * 0.92;
}

function newSpec() {
  return {
    px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, k: 1,
    r: 1, g: 1, b: 1, life: 1,
    mode: 0, seed: 0, n: 1,
    trail: 0, size: 0.05, gs: 1, flick: 0,
    x0: 0, x1: 0, x2: 0, x3: 0,
    t0: 0,
  };
}

export class Fireworks {
  constructor({ capacity = 90000, dpr = 1, seed, density = 1 } = {}) {
    this.capacity = Math.max(2000, capacity | 0);
    this.dpr = dpr;
    this.density = density;
    this._rand = mulberry32(seed ?? (Math.random() * 2 ** 31) | 0);
    this.palette = GILDED_PALETTE.map((c) => c.slice());

    this.array = new Float32Array(this.capacity * STRIDE);
    this.buffer = new THREE.InterleavedBuffer(this.array, STRIDE);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    const attr = (name, size, offset) => geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, size, offset));
    attr('position', 3, 0);
    attr('aV', 4, 3);
    attr('aC', 4, 7);
    attr('aM', 4, 11);
    attr('aP', 4, 15);
    attr('aX', 4, 19);
    attr('aT', 1, 23);
    geo.setDrawRange(0, 0);
    this.geometry = geo;

    this.uniforms = {
      u_time: { value: 0 },
      u_pixelScale: { value: 800 },
      u_res: { value: new THREE.Vector2(1280, 720) },
      u_g: { value: GRAVITY },
      u_gain: { value: 1 },
      u_px: { value: new THREE.Vector4() },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: FW_VS,
      fragmentShader: FW_FS,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    this.object = new THREE.Points(geo, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 10;
    this._maxPoint = 256;
    this.object.onBeforeRender = (renderer) => {
      if (this._hwChecked) return;
      this._hwChecked = true;
      const gl = renderer.getContext();
      const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
      if (range && range[1]) {
        this._maxPoint = range[1];
        this._applyDpr();
      }
    };
    this._applyDpr();

    this.now = 0;
    this._epoch = null;
    this._cursor = 0;
    this._rangeStart = 0;
    this._high = 0;
    this._busyUntil = -Infinity;
    this._queue = [];
    this._pending = [];
    this._listeners = {};
    this._ambient = false;
    this._nextAmbient = 0;
    this._showEnd = -Infinity;
    this._camera = null;
    this._camPos = new THREE.Vector3(0, 7.5, 20);
    this._fwd = new THREE.Vector3(0, 0, -1);
    this._right = new THREE.Vector3(1, 0, 0);
    this._camDistH = 20;
    this._tanHalf = Math.tan(THREE.MathUtils.degToRad(20));
    this._aspect = 1.6;
    this._S = newSpec();
    this._C = newSpec();
    this._d = new THREE.Vector3();
    this._u = new THREE.Vector3();
    this._w = new THREE.Vector3();
    this._p = new THREE.Vector3();
    this._cp = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._vEnd = new THREE.Vector3();
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._fonts = new Map();
    this.fontReady = this.preloadFont(SHOW_TEXT);
  }

  // ------------------------------------------------------------------ public API

  setDpr(dpr) {
    this.dpr = dpr;
    this._applyDpr();
  }

  setPalette(colors) {
    const list = (colors || []).map((c) => this._toColor(c)).filter(Boolean);
    this.palette = list.length ? list : GILDED_PALETTE.map((c) => c.slice());
  }

  setAmbient(on) {
    this._ambient = !!on;
    this._nextAmbient = this.now + 1.5 + this._rand() * 3;
  }

  on(name, fn) {
    (this._listeners[name] ||= []).push(fn);
    return () => this.off(name, fn);
  }

  off(name, fn) {
    const l = this._listeners[name];
    if (l) this._listeners[name] = l.filter((f) => f !== fn);
  }

  update(time, camera, pixelScale) {
    if (this._epoch === null) this._epoch = time;
    this.now = time;
    if (camera) {
      this._camera = camera;
      this._camPos.setFromMatrixPosition(camera.matrixWorld);
      if (pixelScale) {
        const bh = pixelScale * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        this.uniforms.u_res.value.set(bh * camera.aspect, bh);
      }
    }
    if (pixelScale) this.uniforms.u_pixelScale.value = pixelScale;
    if (this._pending.length) {
      const list = this._pending;
      this._pending = [];
      for (const [fn, a, b] of list) this[fn](a, b);
    }
    while (this._queue.length && this._queue[0].at <= time + LOOKAHEAD) this._runItem(this._queue.shift());
    if (this._ambient && time >= this._nextAmbient) {
      if (time > this._showEnd - 2) this._ambientShell();
      this._nextAmbient = time + 5 + this._rand() * 7;
    }
    // Keep shader times small (float precision): restart the epoch whenever everything is dead.
    if (time - this._epoch > 300 && time > this._busyUntil + 0.25) {
      this._epoch = time;
      this._cursor = 0;
      this._rangeStart = 0;
      this._high = 0;
      this.geometry.setDrawRange(0, 0);
    }
    this.uniforms.u_time.value = time - this._epoch;
  }

  // A rocket rises from `from` (default: the ground below `to`, kept clear of the tree) and bursts at `to`.
  launch(opts = {}) {
    if (this._epoch === null) {
      this._pending.push(['launch', opts]);
      return null;
    }
    const { type, crackle } = this._parseType(opts.type);
    const to = opts.to ? toVec3(opts.to, new THREE.Vector3()) : this._randomSky(new THREE.Vector3());
    const from = opts.from ? toVec3(opts.from, new THREE.Vector3()) : this._groundBelow(to, new THREE.Vector3());
    const delay = opts.delay || 0;
    const gain = opts.gain ?? 1;
    const T = opts.flight ?? this._flightTime(from, to);
    const vEnd = this._rocket(from, to, this.now + delay, T, gain, type === 'palm');
    this._fire('launch', { position: from.clone(), to: to.clone(), delay, flight: T, type, ambient: !!opts.ambient });
    const info = this._burstAt(to, type, {
      colors: opts.colors,
      scale: opts.scale ?? this._fitScale(),
      gain,
      crackle: crackle || !!opts.crackle,
      delay: delay + T,
      inherit: vEnd,
      ambient: !!opts.ambient,
    });
    this._flush();
    return { position: to, burstDelay: delay + T, duration: delay + T + info.life };
  }

  // A burst without a rocket.
  burst(opts = {}) {
    if (this._epoch === null) {
      this._pending.push(['burst', opts]);
      return null;
    }
    const { type, crackle } = this._parseType(opts.type);
    const at = opts.at ? toVec3(opts.at, new THREE.Vector3()) : this._randomSky(new THREE.Vector3());
    const delay = opts.delay || 0;
    const info = this._burstAt(at, type, {
      colors: opts.colors,
      scale: opts.scale ?? this._fitScale(),
      gain: opts.gain ?? 1,
      crackle: crackle || !!opts.crackle,
      delay,
      inherit: null,
      ambient: !!opts.ambient,
    });
    this._flush();
    return { position: at, burstDelay: delay, duration: delay + info.life };
  }

  // Tap-to-launch: burst somewhere along the tap ray, in the sky behind / around the tree.
  launchAtScreen(ndcX, ndcY, camera = this._camera, opts = {}) {
    if (!camera) return null;
    camera.updateMatrixWorld();
    const scale = opts.scale ?? (0.78 + 0.25 * this._rand()) * this._fitScale();
    const o = this._tmpA.setFromMatrixPosition(camera.matrixWorld);
    let s = clamp(o.distanceTo(TREE) + 5, 14, 30);
    // keep the burst near the tap but on screen
    const ry = (BURST_R * scale) / (s * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const mx = Math.max(0.3, 0.95 - ry / camera.aspect);
    const d = this._tmpB.set(clamp(ndcX, -mx, mx), Math.min(ndcY, Math.max(0.9 - ry, 0.3)), 0.5).unproject(camera).sub(o).normalize();
    const yMin = 6.2;
    if (o.y + d.y * s < yMin && d.y > 1e-3) s = clamp((yMin + 0.8 - o.y) / d.y, s, 30);
    const to = new THREE.Vector3().copy(o).addScaledVector(d, s);
    if (to.y < yMin) to.y = yMin + this._rand() * 1.2;
    return this.launch({ to, type: opts.type, colors: opts.colors, scale, delay: opts.delay });
  }

  // Text firework. Resolves to the total duration (s) once the glyph sparks are written.
  async text(str, opts = {}) {
    if (this._epoch === null) {
      this._pending.push(['text', str, opts]);
      return 0;
    }
    const cam = opts.camera || this._camera;
    const delay = opts.delay || 0;
    const right = new THREE.Vector3(1, 0, 0);
    const up = new THREE.Vector3(0, 1, 0);
    const back = new THREE.Vector3(0, 0, 1);
    const camPos = new THREE.Vector3().copy(this._camPos);
    if (cam) {
      cam.updateMatrixWorld();
      cam.matrixWorld.extractBasis(right, up, back);
      camPos.setFromMatrixPosition(cam.matrixWorld);
    }
    const centre = opts.center ? toVec3(opts.center, new THREE.Vector3()) : this._textCentre(cam, new THREE.Vector3());
    const start = this.now + delay;
    let tBurst = start;
    if (opts.rocket !== false) {
      const from = this._groundBelow(centre, new THREE.Vector3());
      const T = opts.flight ?? this._flightTime(from, centre);
      this._rocket(from, centre, start, T, 1, false);
      this._fire('launch', { position: from, to: centre.clone(), delay, flight: T, type: 'text', ambient: false });
      tBurst += T;
    }
    const dist = centre.distanceTo(camPos);
    // width / height (world units) are added once the glyphs are laid out, below
    const burstInfo = { position: centre.clone(), type: 'text', scale: 1, delay: tBurst - this.now, distance: dist };
    this._fire('burst', burstInfo);
    this._flush();

    const g = await this._glyphPoints(String(str), opts.points ?? 2400);
    if (!g) return 0;
    let height = opts.height;
    if (!height) {
      const tanH = cam ? Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) : this._tanHalf;
      const asp = cam ? cam.aspect : this._aspect;
      const visH = 2 * dist * tanH;
      const wFrac = asp < 0.8 ? 0.68 : 0.8;
      height = Math.min(visH * 0.155, (2 * dist * tanH * asp * wFrac) / (g.wPx / g.hPx), 3.2);
    }
    const s = height / g.hPx;
    burstInfo.width = g.wPx * s;
    burstInfo.height = height;
    const spacing = g.step * s;
    const size = clamp(spacing * 0.85, 0.03, 0.07);
    const colA = opts.colors?.[0] ? this._toColor(opts.colors[0]) : TEXT_GOLD;
    const colB = opts.colors?.[1] ? this._toColor(opts.colors[1]) : TEXT_WHITE;
    const gain = opts.gain ?? 1;
    const halfW = (g.wPx * s) / 2;
    const r = this._rand;
    const pts = g.pts;
    for (let i = 0; i < pts.length; i += 2) {
      const u = (pts[i] - g.cx) * s;
      const v = -(pts[i + 1] - g.cy) * s;
      const S = this._spec(tBurst);
      S.mode = M_TEXT;
      S.px = centre.x;
      S.py = centre.y;
      S.pz = centre.z;
      S.vx = centre.x + right.x * u + up.x * v;
      S.vy = centre.y + right.y * u + up.y * v;
      S.vz = centre.z + right.z * u + up.z * v;
      S.k = 1.25;
      const m = 0.38 + 0.4 * r() + 0.1 * (v / height);
      S.r = (colA[0] + (colB[0] - colA[0]) * m) * gain;
      S.g = (colA[1] + (colB[1] - colA[1]) * m) * gain;
      S.b = (colA[2] + (colB[2] - colA[2]) * m) * gain;
      const hold = TEXT_HOLD + 0.22 * r() + 0.22 * (u / halfW + 1) * 0.5;
      S.life = TEXT_FLY + hold + TEXT_FALL * (0.85 + 0.15 * r());
      S.trail = 0.06;
      S.size = size;
      S.gs = 0.55;
      S.flick = 0.55;
      S.x0 = (r() - 0.5) * 0.35;
      S.x1 = 0.08 + r() * 0.3;
      S.x2 = (r() - 0.5) * 0.35;
      S.x3 = hold;
      this._emit(S);
    }
    // A light gold shell around the text so the reveal still reads as a firework.
    const c = this._ctx(centre, tBurst, Math.max(0.6, halfW / 5.2), [GOLD, HOT_WHITE], 0.5 * gain, false, null, 0.55);
    this._textAccent(c, halfW * 1.15);
    this._flash(c, GOLD, 1.1);
    this._flush();
    return tBurst - this.now + TEXT_FLY + TEXT_HOLD + 0.45 + TEXT_FALL;
  }

  // ~20 s choreographed show ending with a text firework (default 新春快乐).
  // opts: { text, textOptions } (textOptions as for text(), e.g. center / height / colors).
  // Returns the duration in seconds.
  playShow(opts = {}) {
    const duration = SHOW_TEXT_AT + SHOW_TEXT_FLIGHT + TEXT_FLY + TEXT_HOLD + 0.45 + TEXT_FALL;
    if (this._epoch === null) {
      this._pending.push(['playShow', opts]);
      return duration;
    }
    this.stopShow();
    const t0 = this.now;
    for (const it of SHOW) {
      this._enqueue({ at: t0 + it[0], show: true, kind: 'shell', type: it[1], u: it[2], v: it[3], d: it[4], scale: it[5], color: it[6] });
    }
    this._enqueue({ at: t0 + SHOW_TEXT_AT, show: true, kind: 'text', text: opts.text || SHOW_TEXT, textOptions: opts.textOptions });
    this._showEnd = t0 + duration;
    return duration;
  }

  stopShow() {
    this._queue = this._queue.filter((it) => !it.show);
    this._showEnd = -Infinity;
  }

  get showPlaying() {
    return this.now < this._showEnd;
  }

  preloadFont(str = SHOW_TEXT) {
    return this._ensureFont(str);
  }

  // A point in the sky by screen position: (u, v) in NDC of the current view (-1..1), on the
  // camera-facing vertical plane d units behind the tree. Kept within 17 units of the tree
  // sideways and at least 5.5 units above the ground.
  skyPoint(u, v, d = 12, out = new THREE.Vector3()) {
    return this._showPos(u, v, d, out);
  }

  stats() {
    return {
      capacity: this.capacity,
      used: this._high,
      cursor: this._cursor,
      busyFor: Math.max(0, this._busyUntil - this.now),
      queued: this._queue.length,
    };
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this._queue.length = 0;
    this._listeners = {};
  }

  // ------------------------------------------------------------------ scheduling

  _enqueue(item) {
    this._queue.push(item);
    this._queue.sort((a, b) => a.at - b.at);
  }

  _runItem(it) {
    const delay = it.at - this.now;
    if (it.kind === 'text') {
      this.text(it.text, { flight: SHOW_TEXT_FLIGHT, ...it.textOptions, delay });
      return;
    }
    const scale = it.scale * this._fitScale();
    const to = this._framedPos(it.u, it.v + this._skyLift(), it.d, scale, new THREE.Vector3());
    const colors = it.color === undefined ? undefined : [this.palette[it.color % this.palette.length]];
    this.launch({ to, type: it.type, scale, colors, delay });
  }

  _ambientShell() {
    this._frame();
    const r = this._rand;
    const ang = Math.atan2(this._fwd.z, this._fwd.x) + (r() - 0.5) * 1.9;
    const R = 35 + 25 * r();
    const to = new THREE.Vector3(Math.cos(ang) * R, 5.5 + 6 * r(), Math.sin(ang) * R);
    const type = AMBIENT_TYPES[Math.floor(r() * AMBIENT_TYPES.length)];
    const scale = 0.55 + 0.25 * r();
    if (r() < 0.6) this.launch({ to, type, scale, gain: 0.7, ambient: true });
    else this.burst({ at: to, type, scale, gain: 0.7, ambient: true });
  }

  // ------------------------------------------------------------------ camera frame helpers

  _frame() {
    const cam = this._camera;
    if (cam) {
      cam.updateMatrixWorld();
      this._camPos.setFromMatrixPosition(cam.matrixWorld);
      this._tanHalf = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
      this._aspect = cam.aspect;
    }
    const f = this._fwd;
    f.set(TREE.x - this._camPos.x, 0, TREE.z - this._camPos.z);
    const len = f.length();
    if (len < 1e-3) f.set(0, 0, -1);
    else f.divideScalar(len);
    this._right.set(-f.z, 0, f.x);
    this._camDistH = len || 20;
  }

  // Unit ray from the camera through NDC (u, v). Call _frame() first.
  _viewRay(u, v, out) {
    if (this._camera) return out.set(u, v, 0.5).unproject(this._camera).sub(this._camPos).normalize();
    const t = this._tanHalf;
    return out.copy(this._fwd).addScaledVector(this._right, u * t * this._aspect).add(this._tmpB.set(0, v * t, 0)).normalize();
  }

  _showPos(u, v, d, out) {
    this._frame();
    const f = this._fwd;
    const o = this._camPos;
    const dir = this._viewRay(u, v, this._tmpA);
    // camera-facing vertical plane through TREE + f*d
    const denom = dir.x * f.x + dir.z * f.z;
    const reach = (TREE.x + f.x * d - o.x) * f.x + (TREE.z + f.z * d - o.z) * f.z;
    const s = denom > 0.05 ? reach / denom : this._camDistH + d;
    out.copy(o).addScaledVector(dir, Math.min(s, 120));
    const lat = (out.x - TREE.x) * this._right.x + (out.z - TREE.z) * this._right.z;
    if (Math.abs(lat) > 17) out.addScaledVector(this._right, Math.sign(lat) * 17 - lat);
    out.y = clamp(out.y, 5.5, 30);
    return out;
  }

  // Like _showPos, but moves (u, v) inwards so a burst of this scale stays on screen.
  _framedPos(u, v, d, scale, out) {
    this._frame();
    const ry = (BURST_R * scale) / ((this._camDistH + d) * this._tanHalf);
    const rx = ry / this._aspect;
    const mx = Math.max(0, 0.95 - rx);
    const top = 0.9 - ry;
    return this._showPos(clamp(u, -mx, mx), Math.min(v, Math.max(top, -0.2)), d, out);
  }

  // How far (NDC) to raise shells when the tree top sits low in the frame (portrait views).
  _skyLift() {
    if (!this._camera) return 0;
    this._frame();
    const top = this._tmpB.copy(TREE_TOP).project(this._camera).y;
    return clamp((0.78 - top) * 0.7, 0, 0.26);
  }

  _fitScale() {
    this._frame();
    const halfW = (this._camDistH + 12) * this._tanHalf * this._aspect;
    return clamp(halfW / 13, 0.62, 1);
  }

  _randomSky(out) {
    const r = this._rand;
    return this._framedPos((r() - 0.5) * 1.4, 0.22 + 0.38 * r() + this._skyLift(), 8 + 6 * r(), this._fitScale(), out);
  }

  // Default text centre: upper middle of the view (above the tree when the view has room there,
  // as in portrait), at the depth of the tree axis so the slow orbit does not slide it sideways.
  _textCentre(cam, out) {
    if (!cam) return out.set(0, 11, -6);
    cam.updateMatrixWorld();
    const top = this._tmpB.copy(TREE_TOP).project(cam).y;
    const v = top < 0.62 ? Math.min(top + 0.18, 0.76) : 0.66;
    const o = this._tmpA.setFromMatrixPosition(cam.matrixWorld);
    const dir = this._tmpB.set(0, v, 0.5).unproject(cam).sub(o).normalize();
    return out.copy(o).addScaledVector(dir, o.distanceTo(TREE));
  }

  _groundBelow(to, out) {
    const r = this._rand;
    out.set(to.x + (r() - 0.5) * 1.4, -0.3, to.z + (r() - 0.5) * 1.4);
    const h = Math.hypot(out.x, out.z);
    if (h < 4.2) {
      this._frame();
      if (h < 0.5) out.set(this._fwd.x * 4.2, -0.3, this._fwd.z * 4.2);
      else out.set((out.x * 4.2) / h, -0.3, (out.z * 4.2) / h);
    }
    return out;
  }

  _flightTime(from, to) {
    return clamp(0.82 + 0.036 * Math.max(0, to.y - from.y) + 0.008 * Math.hypot(to.x - from.x, to.z - from.z), 1.0, 1.85);
  }

  // ------------------------------------------------------------------ ring buffer

  _applyDpr() {
    const d = this.dpr;
    this.uniforms.u_px.value.set(0.85 + 0.45 * d, 0.55 + 1.7 * d, Math.min(this._maxPoint, 96 * d), d);
  }

  _spec(t0) {
    const S = this._S;
    S.px = S.py = S.pz = 0;
    S.vx = S.vy = S.vz = 0;
    S.k = 1;
    S.r = S.g = S.b = 1;
    S.life = 1;
    S.mode = M_STREAK;
    S.seed = this._rand();
    S.n = 1;
    S.trail = 0;
    S.size = 0.05;
    S.gs = 1;
    S.flick = 0;
    S.x0 = S.x1 = S.x2 = S.x3 = 0;
    S.t0 = t0;
    return S;
  }

  _reserve(n) {
    if (this._cursor + n > this.capacity) {
      this._flush();
      this._cursor = 0;
      this._rangeStart = 0;
    }
    const i = this._cursor;
    this._cursor += n;
    if (this._cursor > this._high) this._high = this._cursor;
    return i;
  }

  _emit(S) {
    const n = Math.min(S.n, this.capacity);
    const i0 = this._reserve(n);
    const a = this.array;
    const t0 = S.t0 - this._epoch;
    for (let s = 0; s < n; s++) {
      const o = (i0 + s) * STRIDE;
      a[o] = S.px;
      a[o + 1] = S.py;
      a[o + 2] = S.pz;
      a[o + 3] = S.vx;
      a[o + 4] = S.vy;
      a[o + 5] = S.vz;
      a[o + 6] = S.k;
      a[o + 7] = S.r;
      a[o + 8] = S.g;
      a[o + 9] = S.b;
      a[o + 10] = S.life;
      a[o + 11] = S.mode;
      a[o + 12] = S.seed;
      a[o + 13] = s;
      a[o + 14] = n;
      a[o + 15] = S.trail;
      a[o + 16] = S.size;
      a[o + 17] = S.gs;
      a[o + 18] = S.flick;
      a[o + 19] = S.x0;
      a[o + 20] = S.x1;
      a[o + 21] = S.x2;
      a[o + 22] = S.x3;
      a[o + 23] = t0;
    }
    const end = S.t0 + S.life + S.trail + 0.1;
    if (end > this._busyUntil) this._busyUntil = end;
  }

  _flush() {
    const s = this._rangeStart;
    const e = this._cursor;
    if (e > s) {
      this.buffer.addUpdateRange(s * STRIDE, (e - s) * STRIDE);
      this.buffer.needsUpdate = true;
    }
    this._rangeStart = e;
    this.geometry.setDrawRange(0, this._high);
  }

  // ------------------------------------------------------------------ events, colours, types

  _fire(name, payload) {
    const l = this._listeners[name];
    if (l) for (const fn of l) fn(payload);
  }

  _toColor(c) {
    if (c == null) return null;
    if (typeof c === 'number') return this.palette[((c % this.palette.length) + this.palette.length) % this.palette.length];
    if (Array.isArray(c)) return [c[0], c[1], c[2]];
    if (c.isColor) return [c.r, c.g, c.b];
    if (c.isVector3) return [c.x, c.y, c.z];
    return null;
  }

  _pickColor(not) {
    const p = this.palette;
    let total = 0;
    for (let i = 0; i < p.length; i++) if (p[i] !== not) total += i < 4 ? 1 : 0.45;
    let x = this._rand() * total;
    for (let i = 0; i < p.length; i++) {
      if (p[i] === not) continue;
      x -= i < 4 ? 1 : 0.45;
      if (x <= 0) return p[i];
    }
    return p[0];
  }

  _colors(list) {
    const a = list?.[0] != null ? this._toColor(list[0]) : null;
    const b = list?.[1] != null ? this._toColor(list[1]) : null;
    const main = a || this._pickColor();
    return [main, b || this._pickColor(main)];
  }

  _parseType(type) {
    let t = String(type || '').toLowerCase().trim();
    let crackle = false;
    const m = /[+\s]crackle$/.exec(t);
    if (m && t !== 'crackle') {
      crackle = true;
      t = t.slice(0, m.index);
    }
    if (!FIREWORK_TYPES.includes(t)) {
      let total = 0;
      for (const [, w] of TYPE_WEIGHTS) total += w;
      let x = this._rand() * total;
      t = TYPE_WEIGHTS[0][0];
      for (const [name, w] of TYPE_WEIGHTS) {
        x -= w;
        if (x <= 0) {
          t = name;
          break;
        }
      }
      if (!type && this._rand() < 0.12) crackle = true;
    }
    return { type: t, crackle };
  }

  // ------------------------------------------------------------------ geometry helpers

  _normal() {
    let u = 0;
    while (u === 0) u = this._rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this._rand());
  }

  _randomQuat() {
    const r = this._rand;
    const u1 = r();
    const u2 = r() * Math.PI * 2;
    const u3 = r() * Math.PI * 2;
    const a = Math.sqrt(1 - u1);
    const b = Math.sqrt(u1);
    return this._q.set(a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3), b * Math.cos(u3));
  }

  // Even directions on a sphere (Fibonacci), randomly rotated, with a little jitter.
  _sphereDir(i, n, q, jitter, out) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * 2.399963229728653;
    out.set(Math.cos(a) * rr, y, Math.sin(a) * rr).applyQuaternion(q);
    if (jitter > 0) {
      const r = this._rand;
      out.x += (r() - 0.5) * 2 * jitter;
      out.y += (r() - 0.5) * 2 * jitter;
      out.z += (r() - 0.5) * 2 * jitter;
      out.normalize();
    }
    return out;
  }

  _posAt(S, t, out) {
    const a = (1 - Math.exp(-S.k * t)) / S.k;
    return out.set(S.px + S.vx * a, S.py + S.vy * a - (GRAVITY * S.gs * (t - a)) / S.k, S.pz + S.vz * a);
  }

  _ctx(pos, t0, scale, colors, gain, crackle, inherit, density = 1) {
    return {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      t0,
      scale,
      sz: Math.pow(scale, 0.3),
      colors,
      gain,
      crackle,
      ivx: inherit ? inherit.x * 0.45 : 0,
      ivy: inherit ? inherit.y * 0.45 : 0,
      ivz: inherit ? inherit.z * 0.45 : 0,
      density: density * this.density,
      crackleAt: Infinity,
    };
  }

  _count(base, c, exp = 1.2) {
    return Math.max(6, Math.round(base * Math.pow(c.scale, exp) * c.density));
  }

  _place(S, c, d, speed, k) {
    S.px = c.x;
    S.py = c.y;
    S.pz = c.z;
    S.vx = d.x * speed + c.ivx;
    S.vy = d.y * speed + c.ivy;
    S.vz = d.z * speed + c.ivz;
    S.k = k;
  }

  _col(S, col, mul) {
    S.r = col[0] * mul;
    S.g = col[1] * mul;
    S.b = col[2] * mul;
  }

  _aux(S, col, mul, w) {
    S.x0 = col[0] * mul;
    S.x1 = col[1] * mul;
    S.x2 = col[2] * mul;
    S.x3 = w;
  }

  // ------------------------------------------------------------------ rocket, flash, crackle

  _rocket(from, to, t0, T, gain, heavy) {
    const k = 0.75;
    const gs = 1.7;
    const e = Math.exp(-k * T);
    const A = (1 - e) / k;
    const B = (T - A) / k;
    const S = this._spec(t0);
    S.mode = M_ROCKET;
    S.px = from.x;
    S.py = from.y;
    S.pz = from.z;
    S.vx = (to.x - from.x) / A;
    S.vy = (to.y - from.y + GRAVITY * gs * B) / A;
    S.vz = (to.z - from.z) / A;
    S.k = k;
    S.gs = gs;
    S.life = T;
    this._col(S, ROCKET_HEAD, gain);
    S.n = 1 + (heavy ? 56 : 40);
    S.trail = heavy ? 0.8 : 0.55;
    S.size = heavy ? 0.06 : 0.046;
    S.flick = 0.55;
    this._aux(S, ROCKET_DUST, gain, 0.6);
    this._emit(S);
    // steady thin tail under the glitter
    S.mode = M_STREAK;
    this._col(S, ROCKET_DUST, gain * (heavy ? 0.6 : 0.45));
    S.n = 8;
    S.trail = heavy ? 0.42 : 0.3;
    S.size = heavy ? 0.05 : 0.038;
    S.flick = -1;
    S.x0 = S.x1 = S.x2 = S.x3 = 0;
    this._emit(S);
    return this._vEnd.set(S.vx * e, S.vy * e - (GRAVITY * gs * (1 - e)) / k, S.vz * e);
  }

  _flash(c, col, strength = 1) {
    const S = this._spec(c.t0);
    S.mode = M_FLASH;
    S.px = c.x;
    S.py = c.y;
    S.pz = c.z;
    const m = 0.42 * strength * c.gain;
    S.r = (col[0] * 0.45 + HOT_WHITE[0] * 0.55) * m;
    S.g = (col[1] * 0.45 + HOT_WHITE[1] * 0.55) * m;
    S.b = (col[2] * 0.45 + HOT_WHITE[2] * 0.55) * m;
    S.life = 0.2;
    S.size = 2.8 * c.scale;
    this._emit(S);
    // faint, wider glow of the lit smoke
    S.r *= 0.09;
    S.g *= 0.09;
    S.b *= 0.09;
    S.life = 0.6;
    S.size = 8 * c.scale;
    this._emit(S);
  }

  // Tiny white pops near the end of a star's life (S must hold that star).
  _crackleFrom(S, c, pops = 2) {
    const r = this._rand;
    const p = this._cp;
    const C = this._C;
    for (let j = 0; j < pops; j++) {
      const tc = S.life * (0.86 + 0.24 * r());
      this._posAt(S, tc, p);
      p.x += (r() - 0.5) * 0.3 * c.scale;
      p.y += (r() - 0.5) * 0.3 * c.scale;
      p.z += (r() - 0.5) * 0.3 * c.scale;
      const m = 3 + (r() < 0.5 ? 1 : 0);
      const at = S.t0 + tc + 0.03 * r();
      if (at - c.t0 < c.crackleAt) c.crackleAt = at - c.t0;
      for (let q = 0; q < m; q++) {
        const z = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(1 - z * z);
        const sp = (0.9 + 1.6 * r()) * Math.sqrt(c.scale);
        C.px = p.x;
        C.py = p.y;
        C.pz = p.z;
        C.vx = Math.cos(a) * rr * sp;
        C.vy = z * sp;
        C.vz = Math.sin(a) * rr * sp;
        C.k = 7;
        C.gs = 0.3;
        C.r = CRACKLE_WHITE[0] * c.gain;
        C.g = CRACKLE_WHITE[1] * c.gain;
        C.b = CRACKLE_WHITE[2] * c.gain;
        C.life = 0.06 + 0.07 * r();
        C.mode = M_CRACKLE;
        C.seed = r();
        C.n = 1;
        C.trail = 0;
        C.size = 0.032 * c.sz;
        C.flick = 0;
        C.x0 = C.x1 = C.x2 = C.x3 = 0;
        C.t0 = at;
        this._emit(C);
      }
    }
  }

  // ------------------------------------------------------------------ bursts

  _burstAt(pos, type, o) {
    const t0 = this.now + o.delay;
    const c = this._ctx(pos, t0, o.scale, this._colors(o.colors), o.gain, o.crackle, o.inherit);
    c.explicit = !!(o.colors && o.colors.length);
    let life;
    switch (type) {
      case 'chrysanthemum':
        life = this._chrysanthemum(c);
        break;
      case 'willow':
        life = this._willow(c);
        break;
      case 'ring':
        life = this._ring(c);
        break;
      case 'crossette':
        life = this._crossette(c);
        break;
      case 'strobe':
        life = this._strobe(c);
        break;
      case 'brocade':
        life = this._brocade(c);
        break;
      case 'palm':
        life = this._palm(c);
        break;
      case 'crackle':
        life = this._dragonEggs(c);
        break;
      default:
        life = this._peony(c);
    }
    const distance = pos.distanceTo(this._camPos);
    this._fire('burst', { position: pos.clone(), type, scale: o.scale, delay: o.delay, distance, ambient: !!o.ambient });
    if (c.crackleAt < Infinity) {
      this._fire('crackle', { position: pos.clone(), delay: o.delay + c.crackleAt, distance, ambient: !!o.ambient });
    }
    return { life };
  }

  _peony(c) {
    const r = this._rand;
    const n = this._count(150, c);
    const R = 4.3 * c.scale;
    const k = 2.6;
    const [col, col2] = c.colors;
    const change = r() < 0.35;
    const q = this._randomQuat();
    const d = this._d;
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.045, d);
      const S = this._spec(c.t0);
      this._place(S, c, d, R * k * (1 + 0.03 * this._normal()), k);
      this._col(S, col, c.gain);
      S.life = (1.6 + 0.4 * r()) * Math.pow(c.scale, 0.25);
      S.n = 5;
      S.trail = 0.2;
      S.size = 0.05 * c.sz;
      S.gs = 0.6;
      if (change) this._aux(S, col2, c.gain, S.life * (0.42 + 0.12 * r()));
      this._emit(S);
      life = Math.max(life, S.life);
      if (c.crackle && r() < 0.6) this._crackleFrom(S, c);
    }
    if (!change && r() < 0.55) {
      // pistil: a smaller inner sphere in the second colour
      const m = Math.round(n * 0.3);
      const q2 = this._randomQuat();
      for (let i = 0; i < m; i++) {
        this._sphereDir(i, m, q2, 0.05, d);
        const S = this._spec(c.t0);
        this._place(S, c, d, R * 0.42 * k * (1 + 0.04 * this._normal()), k);
        this._col(S, col2, c.gain * 0.95);
        S.life = (1.2 + 0.25 * r()) * Math.pow(c.scale, 0.25);
        S.n = 4;
        S.trail = 0.15;
        S.size = 0.045 * c.sz;
        S.gs = 0.5;
        this._emit(S);
      }
    }
    this._flash(c, col);
    return life;
  }

  // Glitter star: a head that sheds twinkling residue (chrysanthemum, willow, brocade, palm).
  _glitterStar(c, d, cfg) {
    const r = this._rand;
    const S = this._spec(c.t0);
    S.mode = M_GLITTER;
    this._place(S, c, d, cfg.speed, cfg.k);
    this._col(S, cfg.head, c.gain * cfg.headGain);
    S.life = cfg.life[0] + (cfg.life[1] - cfg.life[0]) * r();
    S.n = 1 + cfg.sparks;
    S.trail = cfg.period;
    S.size = cfg.size * c.sz;
    S.gs = cfg.gs;
    S.flick = cfg.flick;
    this._aux(S, cfg.residue, c.gain, cfg.droop);
    this._emit(S);
    if (cfg.streak) {
      // a dim continuous strand under the glitter
      S.mode = M_STREAK;
      this._col(S, cfg.residue, c.gain * cfg.streak.gain);
      S.n = cfg.streak.n;
      S.trail = cfg.streak.trail;
      S.size = cfg.streak.size * c.sz;
      S.flick = cfg.streak.flick ?? 0;
      S.x0 = S.x1 = S.x2 = 0;
      S.x3 = -cfg.droop;
      this._emit(S);
    }
    if (c.crackle && r() < 0.6) this._crackleFrom(S, c);
    return S.life;
  }

  _chrysanthemum(c) {
    const n = this._count(120, c);
    const k = 1.9;
    const R = 4.5 * c.scale;
    const col = c.colors[0];
    const q = this._randomQuat();
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: col,
      headGain: 1,
      residue: isCool(col) ? SILVER_DUST : [2.3, 1.55, 0.72],
      life: [2.2 * Math.pow(c.scale, 0.25), 2.6 * Math.pow(c.scale, 0.25)],
      sparks: 22,
      period: 0.95,
      size: 0.05,
      gs: 0.5,
      flick: 0.55,
      droop: 0.3,
      streak: { n: 8, trail: 0.6, size: 0.032, gain: 0.3 },
    };
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.05, d);
      cfg.speed = R * k * (1 + 0.035 * this._normal());
      life = Math.max(life, this._glitterStar(c, d, cfg));
    }
    this._flash(c, col);
    return life + cfg.period;
  }

  _willow(c) {
    // 金柳: slow golden stars whose long-lived charcoal residue hangs in the air, so every
    // strand keeps the whole outward-then-down arc like a weeping willow branch.
    const n = this._count(100, c);
    const k = 1.5;
    const R = 4.4 * c.scale;
    const q = this._randomQuat();
    const d = this._d;
    const lf = Math.pow(c.scale, 0.2);
    const cfg = {
      k,
      speed: 0,
      head: c.explicit ? c.colors[0] : WILLOW_HEAD,
      headGain: 0.85,
      residue: c.explicit ? c.colors[0] : CHARCOAL,
      life: [4.6 * lf, 5.6 * lf],
      sparks: 56,
      period: 3.4,
      size: 0.048,
      gs: 0.6,
      flick: 0.25,
      droop: 0.3,
      streak: { n: 16, trail: 2.4, size: 0.03, gain: 0.32, flick: 0.15 },
    };
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.06, d);
      d.y += 0.22;
      d.normalize();
      cfg.speed = R * k * (1 + 0.05 * this._normal());
      life = Math.max(life, this._glitterStar(c, d, cfg));
    }
    this._flash(c, GOLD, 0.8);
    return life + cfg.period;
  }

  _brocade(c) {
    const n = this._count(140, c);
    const k = 2.1;
    const R = 5.0 * c.scale;
    const q = this._randomQuat();
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: c.explicit ? c.colors[0] : BROCADE_HEAD,
      headGain: 1,
      residue: c.explicit ? c.colors[0] : [2.4, 1.5, 0.55],
      life: [3.0 * Math.pow(c.scale, 0.2), 3.5 * Math.pow(c.scale, 0.2)],
      sparks: 28,
      period: 1.5,
      size: 0.055,
      gs: 0.8,
      flick: 0.8,
      droop: 0.4,
      streak: { n: 10, trail: 1.0, size: 0.03, gain: 0.26, flick: 0.3 },
    };
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.05, d);
      cfg.speed = R * k * (1 + 0.04 * this._normal());
      life = Math.max(life, this._glitterStar(c, d, cfg));
    }
    this._flash(c, GOLD, 0.9);
    return life + cfg.period;
  }

  _palm(c) {
    const r = this._rand;
    const n = Math.max(8, Math.round(12 * Math.pow(c.scale, 0.8)));
    const k = 1.6;
    const R = 5.6 * c.scale;
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: c.explicit ? c.colors[0] : [2.6, 1.9, 0.9],
      headGain: 1,
      residue: c.explicit ? c.colors[0] : [2.35, 1.4, 0.5],
      life: [2.4 * Math.pow(c.scale, 0.2), 2.8 * Math.pow(c.scale, 0.2)],
      sparks: 42,
      period: 1.15,
      size: 0.08,
      gs: 1.3,
      flick: 0.45,
      droop: 0.45,
      streak: { n: 12, trail: 0.8, size: 0.06, gain: 0.75 },
    };
    const a0 = r() * Math.PI * 2;
    let life = 0;
    for (let i = 0; i < n; i++) {
      const az = a0 + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.35;
      const el = -0.3 + 1.2 * r();
      d.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      cfg.speed = R * k * (0.9 + 0.2 * r());
      life = Math.max(life, this._glitterStar(c, d, cfg));
    }
    this._flash(c, GOLD, 1.1);
    return life + cfg.period;
  }

  _ring(c) {
    const r = this._rand;
    const n = this._count(64, c, 1.1);
    const k = 2.7;
    const R = 4.1 * c.scale;
    const [col, col2] = c.colors;
    // Tilt the ring plane towards the viewer so it reads as an ellipse.
    const view = this._tmpA.set(c.x, c.y, c.z).sub(this._camPos).normalize();
    const perp = this._tmpB.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(view).normalize();
    const tilt = 0.55 + 0.55 * r();
    const nrm = this._w.copy(view).multiplyScalar(Math.cos(tilt)).addScaledVector(perp, Math.sin(tilt)).normalize();
    const u = this._u.set(nrm.y, -nrm.x, 0);
    if (u.lengthSq() < 1e-4) u.set(1, 0, 0);
    u.normalize();
    const w = this._p.copy(nrm).cross(u).normalize();
    const d = this._d;
    const phase = r() * Math.PI * 2;
    let life = 0;
    const ring = (count, radius, colour, gain, sizeMul) => {
      for (let i = 0; i < count; i++) {
        const th = phase + (i / count) * Math.PI * 2;
        d.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th));
        const S = this._spec(c.t0);
        this._place(S, c, d, radius * k * (1 + 0.015 * this._normal()), k);
        this._col(S, colour, c.gain * gain);
        S.life = (1.75 + 0.25 * r()) * Math.pow(c.scale, 0.25);
        S.n = 5;
        S.trail = 0.2;
        S.size = 0.052 * c.sz * sizeMul;
        S.gs = 0.55;
        this._emit(S);
        life = Math.max(life, S.life);
        if (c.crackle && r() < 0.6) this._crackleFrom(S, c);
      }
    };
    ring(n, R, col, 1, 1);
    if (r() < 0.4) ring(Math.round(n * 0.6), R * 0.55, col2, 0.9, 0.9);
    // small pistil in the centre
    const q = this._randomQuat();
    const m = Math.max(10, Math.round(22 * c.scale));
    for (let i = 0; i < m; i++) {
      this._sphereDir(i, m, q, 0.1, d);
      const S = this._spec(c.t0);
      this._place(S, c, d, R * 0.22 * k, k);
      this._col(S, col2, c.gain * 0.8);
      S.life = 1.1 + 0.2 * r();
      S.n = 3;
      S.trail = 0.12;
      S.size = 0.04 * c.sz;
      S.gs = 0.5;
      this._emit(S);
    }
    this._flash(c, col);
    return life;
  }

  _crossette(c) {
    const r = this._rand;
    const n = this._count(34, c, 1.1);
    const k = 1.9;
    const R = 4.4 * c.scale;
    const col = isCool(c.colors[0]) ? SILVER : c.colors[0];
    const q = this._randomQuat();
    const d = this._d;
    const vs = this._u;
    const a = this._w;
    const b = this._p;
    let life = 0;
    let firstSplit = Infinity;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.08, d);
      const speed = R * k * (1 + 0.05 * this._normal());
      const lifeI = (2.1 + 0.3 * r()) * Math.pow(c.scale, 0.25);
      const split = lifeI * (0.4 + 0.08 * r());
      firstSplit = Math.min(firstSplit, split);
      // star velocity at the split, then a cross of kicks perpendicular to it
      const e = Math.exp(-k * split);
      vs.set((d.x * speed + c.ivx) * e, (d.y * speed + c.ivy) * e - (GRAVITY * 0.6 * (1 - e)) / k, (d.z * speed + c.ivz) * e);
      const dir = vs.lengthSq() > 1e-6 ? vs.normalize() : vs.set(0, 1, 0);
      a.set(dir.y, -dir.x, 0);
      if (a.lengthSq() < 1e-4) a.set(1, 0, 0);
      a.normalize();
      b.copy(dir).cross(a).normalize();
      const rot = r() * Math.PI * 2;
      const kick = 3.8 * c.scale;
      for (let ch = 0; ch < 4; ch++) {
        const th = rot + (ch * Math.PI) / 2;
        const S = this._spec(c.t0);
        this._place(S, c, d, speed, k);
        S.mode = M_CROSS;
        this._col(S, col, c.gain);
        S.life = lifeI;
        S.n = 6;
        S.trail = 0.2;
        S.size = 0.05 * c.sz;
        S.gs = 0.6;
        S.x0 = (a.x * Math.cos(th) + b.x * Math.sin(th) + dir.x * 0.3) * kick;
        S.x1 = (a.y * Math.cos(th) + b.y * Math.sin(th) + dir.y * 0.3) * kick;
        S.x2 = (a.z * Math.cos(th) + b.z * Math.sin(th) + dir.z * 0.3) * kick;
        S.x3 = ch === 0 ? split : -split;
        this._emit(S);
      }
      life = Math.max(life, lifeI);
    }
    // the split itself crackles
    c.crackleAt = Math.min(c.crackleAt, firstSplit);
    this._flash(c, col);
    return life;
  }

  _strobe(c) {
    const r = this._rand;
    const n = this._count(170, c);
    const k = 3.2;
    const R = 3.7 * c.scale;
    const col = c.colors[0] && isCool(c.colors[0]) ? c.colors[0] : SILVER;
    const q = this._randomQuat();
    const d = this._d;
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.12, d);
      const S = this._spec(c.t0);
      this._place(S, c, d, R * k * (0.82 + 0.3 * r()), k);
      S.mode = M_STROBE;
      this._col(S, col, c.gain * 1.1);
      S.life = (2.4 + 0.8 * r()) * Math.pow(c.scale, 0.2);
      S.size = 0.045 * c.sz;
      S.gs = 0.32;
      S.x0 = 0.35 + 0.3 * r();
      S.x1 = 6 + 7 * r();
      S.x2 = 0.22 + 0.1 * r();
      this._emit(S);
      life = Math.max(life, S.life);
      if (c.crackle && r() < 0.4) this._crackleFrom(S, c, 1);
    }
    this._flash(c, SILVER, 0.9);
    return life;
  }

  // Dragon eggs: a slow gold shell whose stars all end in crackle pops.
  _dragonEggs(c) {
    const r = this._rand;
    const n = this._count(70, c);
    const k = 2.8;
    const R = 2.8 * c.scale;
    const q = this._randomQuat();
    const d = this._d;
    let life = 0;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.15, d);
      const S = this._spec(c.t0);
      this._place(S, c, d, R * k * (0.8 + 0.4 * r()), k);
      this._col(S, CHARCOAL, c.gain * 0.75);
      S.life = 0.8 + 0.3 * r();
      S.n = 4;
      S.trail = 0.22;
      S.size = 0.04 * c.sz;
      S.gs = 0.5;
      S.flick = 0.4;
      this._emit(S);
      this._crackleFrom(S, c, 3);
      life = Math.max(life, S.life + 0.4);
    }
    this._flash(c, GOLD, 0.6);
    return life;
  }

  // Quick gold glitter ring around a text reveal.
  _textAccent(c, radius) {
    const n = this._count(80, c, 0.6);
    const k = 2.8;
    const q = this._randomQuat();
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: GOLD,
      headGain: 0.8,
      residue: [2.3, 1.5, 0.62],
      life: [1.0, 1.4],
      sparks: 10,
      period: 0.45,
      size: 0.045,
      gs: 0.6,
      flick: 0.7,
      droop: 0.4,
      streak: null,
    };
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.05, d);
      cfg.speed = radius * k * (1 + 0.04 * this._normal());
      this._glitterStar(c, d, cfg);
    }
  }

  // ------------------------------------------------------------------ glyphs

  _ensureFont(str) {
    if (typeof document === 'undefined' || !document.fonts) return Promise.resolve(false);
    if (!this._fonts.has(str)) {
      const load = async () => {
        let faces = await document.fonts.load(`${FONT_WEIGHT} 100px "${FONT_FAMILY}"`, str).catch(() => []);
        if (!faces.length) {
          // the @font-face stylesheet may still be arriving
          await document.fonts.ready;
          faces = await document.fonts.load(`${FONT_WEIGHT} 100px "${FONT_FAMILY}"`, str).catch(() => []);
        }
        return faces.length > 0;
      };
      const timeout = new Promise((res) => setTimeout(() => res(false), 3500));
      this._fonts.set(str, Promise.race([load(), timeout]));
    }
    return this._fonts.get(str);
  }

  async _glyphPoints(str, want) {
    await this._ensureFont(str);
    const lines = str.split('\n').filter((l) => l.length);
    if (!lines.length) return null;
    const px = 150;
    const cv = this._glyphCanvas || (this._glyphCanvas = document.createElement('canvas'));
    let ctx = cv.getContext('2d', { willReadFrequently: true });
    const font = `${FONT_WEIGHT} ${px}px ${FONT_STACK}`;
    ctx.font = font;
    let maxW = 1;
    for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
    const lineH = px * 1.12;
    const W = Math.ceil(maxW + px * 0.6);
    const H = Math.ceil(lineH * lines.length + px * 0.6);
    cv.width = W;
    cv.height = H;
    ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.font = font;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lineH));
    const data = ctx.getImageData(0, 0, W, H).data;
    let count = 0;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (data[(y * W + x) * 4 + 3] > 127) {
          count++;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (!count) return null;
    const r = this._rand;
    // Jittered grid over the ink: even coverage, slightly favouring thin strokes.
    const sample = (step) => {
      const out = [];
      for (let gy = y0; gy <= y1; gy += step) {
        for (let gx = x0; gx <= x1; gx += step) {
          for (let t = 0; t < 4; t++) {
            const x = Math.floor(gx + r() * step);
            const y = Math.floor(gy + r() * step);
            if (x <= x1 && y <= y1 && data[(y * W + x) * 4 + 3] > 127) {
              out.push(x + 0.5, y + 0.5);
              break;
            }
          }
        }
      }
      return out;
    };
    let step = Math.sqrt(count / want);
    let pts = sample(step);
    const got = pts.length / 2;
    if (got < want * 0.9 || got > want * 1.12) {
      step *= Math.sqrt(got / want);
      pts = sample(step);
    }
    return {
      pts,
      step,
      cx: (x0 + x1 + 1) / 2,
      cy: (y0 + y1 + 1) / 2,
      wPx: x1 - x0 + 1,
      hPx: y1 - y0 + 1,
    };
  }
}
