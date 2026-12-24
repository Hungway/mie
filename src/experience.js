// Scene orchestration: renderer, layers, theme blending, quality tiers, intro timeline and the frame loop.
//
// Quality: opts.quality ('low' | 'medium' | 'high'), overridden by ?q=, else picked from the device.
//   setQuality(id)  switch live ('auto' hands the choice back to the scene); emits
//                   'qualitychange' { id, auto: false }
//   stats()         { quality, particles, fps } for the settings panel
//   When frames stay slow the scene steps itself down (see _watchSpeed); a tier change made that
//   way emits 'qualitychange' { id, auto: true }.
// URL: ?meteor[=progress] keeps a shooting star on screen for stills (see meteors.js).
import * as THREE from 'three';
import { generateTree, GLYPHS, CROWN } from './tree.js';
import { generateScenery } from './scenery.js';
import { generateLeaves, leafGeometry, LEAF_VS, LEAF_FS } from './leaves.js';
import { Meteors } from './meteors.js';
import { THEMES, QUALITY } from './themes.js';
import { Post } from './post.js';
import { Orbit } from './controls.js';
import { clamp, smoothstep, easeOutCubic, easeInOutCubic } from './util.js';
import {
  POINTS_VS, POINTS_FS, TREE_VS, TREE_FS, LANTERN_VS, LANTERN_FS,
  THREAD_VS, THREAD_FS, PETAL_VS, PETAL_FS, QUAD_VS, SKY_FS,
} from './shaders.js';

const TARGET = new THREE.Vector3(0, 4.8, 0);
const INTRO_LENGTH = 7.4;
// 流畅 has to be genuinely light (weak GPUs such as car head units): about 45% of 精细's points.
const DENSITY_CAP = { low: 0.45 };
const LOWER = { high: 'medium', medium: 'low' };
const SLOW_MS = 25; // smoothed frame time that counts as too slow

function attr(geo, name, array, size) {
  geo.setAttribute(name, new THREE.BufferAttribute(array, size));
}
const vecs = (list) => list.map((c) => new THREE.Vector3(...c));

export class Experience {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.params = new URLSearchParams(location.search);
    // A tier given by the link or the page is kept: the automatic step-down only lowers the resolution then.
    const chosen = QUALITY[this.params.get('q')] || QUALITY[opts.quality];
    this.quality = chosen || this._autoQuality();
    this._tierLocked = !!chosen;
    this._dprCap = Infinity;
    this._ft = 1000 / 60;
    this._slowFor = 0;
    this._stepAt = -Infinity;
    this._stepFt = 0;
    const theme = this.params.get('theme');
    this.themeId = THEMES[theme] ? theme : THEMES[opts.theme] ? opts.theme : 'gilded';
    this.time = Number(this.params.get('t') || 0);
    this.introTime = this.time;
    this.frozen = this.params.has('still');
    this.waiting = !!opts.gate && !this.params.has('t') && !this.params.has('nogate');
    this.scatterTarget = 0;
    this.scatter = 0;
    this.pulse = new THREE.Vector4(0, 0, 0, -1);
    this.listeners = {};

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.scene = new THREE.Scene();
    this.post = new Post(this.renderer);
    this.orbit = new Orbit(canvas, { onTap: (x, y) => this._tap(x, y) });
    if (this.params.has('az')) this.orbit.azimuth = Number(this.params.get('az'));
    if (this.params.has('el')) this.orbit.elevation = Number(this.params.get('el'));
    if (this.params.has('zoom')) this.orbit.zoom = Number(this.params.get('zoom'));

    this._initUniforms();
    this._initGlyphs();
    if (this.params.has('bloom')) this.post.compMat.uniforms.uBloom.value = Number(this.params.get('bloom'));
    this.post.setCheap(this.quality.id === 'low');
    this.debugNoScene = this.params.get('layers') === 'sky';
    this._initSky();
    this._build();
    const force = this.params.get('meteor');
    this.meteors = new Meteors(this.u, { force: force === null ? null : clamp(Number(force) || 0.45, 0, 1) });
    this.scene.add(this.meteors.object);
    this._resize();
    this._initFireworks();
    window.addEventListener('resize', () => this._resize());
    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  on(evt, fn) {
    (this.listeners[evt] ||= []).push(fn);
  }
  _emit(evt, ...args) {
    (this.listeners[evt] || []).forEach((fn) => fn(...args));
  }

  _isMobile() {
    return matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 760;
  }

  _autoQuality() {
    return this._isMobile() ? QUALITY.medium : QUALITY.high;
  }

  _initUniforms() {
    const t = THEMES[this.themeId];
    this.pal = vecs(t.palette);
    this.lanTop = vecs(t.lanTop);
    this.lanBot = vecs(t.lanBot);
    this.flake = new THREE.Vector3(...t.flake);
    this.targets = {
      pal: vecs(t.palette),
      lanTop: vecs(t.lanTop),
      lanBot: vecs(t.lanBot),
      flake: new THREE.Vector3(...t.flake),
      lanLight: t.lanLight,
    };
    this.u = {
      u_time: { value: 0 },
      u_pixelScale: { value: 800 },
      u_sizeBoost: { value: this.quality.sizeBoost },
      u_dpr: { value: 1 },
      u_grow: { value: 0 },
      u_diskIn: { value: 0 },
      u_fade: { value: 0 },
      u_scatter: { value: 0 },
      u_flow: { value: 0 },
      u_ignite: { value: 0 },
      u_wind: { value: 0 },
      u_res: { value: new THREE.Vector2(1, 1) },
      u_pal: { value: this.pal },
      u_lanTop: { value: this.lanTop },
      u_lanBot: { value: this.lanBot },
      u_lanLight: { value: t.lanLight },
      u_flake: { value: this.flake },
      u_pulse: { value: this.pulse },
      u_glyphs: { value: null },
    };
  }

  // Calligraphy characters for the lanterns, drawn once the brush font has loaded.
  _initGlyphs() {
    const cell = 128;
    const cv = document.createElement('canvas');
    cv.width = cell * GLYPHS.length;
    cv.height = cell;
    const tex = new THREE.CanvasTexture(cv);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.u.u_glyphs.value = tex;
    const draw = () => {
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(cell * 0.8)}px "Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif`;
      [...GLYPHS].forEach((ch, i) => ctx.fillText(ch, cell * (i + 0.5), cell * 0.53));
      tex.needsUpdate = true;
    };
    draw();
    // The intro starts at load, so the brush font may arrive after the lanterns are lit: redraw
    // whenever it does. Its @font-face sheet may itself still be loading, so try again once the
    // fonts settle and once the page has loaded.
    if (!document.fonts?.load) return;
    let done = false;
    const tryFont = () => {
      if (done) return;
      document.fonts.load('96px "Zhi Mang Xing"', GLYPHS).then(
        (faces) => {
          if (done || !faces.length) return;
          done = true;
          draw();
        },
        () => {}
      );
    };
    tryFont();
    document.fonts.ready.then(tryFont);
    if (document.readyState !== 'complete') window.addEventListener('load', tryFont, { once: true });
  }

  // Loaded on its own so the tree never waits for (or breaks because of) the fireworks.
  _initFireworks() {
    import('./fireworks.js')
      .then(({ Fireworks }) => {
        const low = this.quality.id === 'low';
        const fw = new Fireworks({ capacity: low ? 50000 : 90000, density: low ? 0.7 : 1, dpr: this.u.u_dpr.value });
        fw.setPalette(THEMES[this.themeId].fireworks);
        fw.object.frustumCulled = false;
        // The module usually arrives while the tree is growing: compile its shader in the
        // background first, so adding it does not stall a frame of the intro.
        const ready = this.renderer.compileAsync ? this.renderer.compileAsync(fw.object, this.camera, this.scene) : Promise.resolve();
        return ready.catch(() => {}).then(() => {
          fw.setDpr(this.u.u_dpr.value);
          this.scene.add(fw.object);
          this.fireworks = fw;
          this._emit('fireworksready', fw);
        });
      })
      .catch((e) => console.warn('fireworks unavailable:', e.message));
  }

  _material(vs, fs, extra = {}) {
    return new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: vs,
      fragmentShader: fs,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      ...extra,
    });
  }

  _initSky() {
    const t = THEMES[this.themeId];
    this.skyUniforms = {
      u_invViewProj: { value: new THREE.Matrix4() },
      u_camPos: { value: new THREE.Vector3() },
      u_skyTop: { value: new THREE.Vector3(...t.skyTop) },
      u_skyHorizon: { value: new THREE.Vector3(...t.skyHorizon) },
      u_horizonGlow: { value: new THREE.Vector3(...t.horizonGlow) },
      u_band: { value: new THREE.Vector3(...t.band) },
      u_time: this.u.u_time,
      u_fade: this.u.u_fade,
    };
    this.skyTargets = {
      u_skyTop: new THREE.Vector3(...t.skyTop),
      u_skyHorizon: new THREE.Vector3(...t.skyHorizon),
      u_horizonGlow: new THREE.Vector3(...t.horizonGlow),
      u_band: new THREE.Vector3(...t.band),
    };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: QUAD_VS, fragmentShader: SKY_FS, depthTest: false, depthWrite: false })
    );
    mesh.frustumCulled = false;
    this.skyScene = new THREE.Scene();
    this.skyScene.add(mesh);
    this.skyCam = new THREE.Camera();
  }

  // The particle layers at the current tier's density. Called again by setQuality; the
  // fireworks and meteors are not rebuilt.
  _build() {
    for (const obj of this._layers || []) {
      this.scene.remove(obj);
      obj.geometry?.dispose();
    }
    this._layers = [];
    const density = Math.min(this.quality.density, DENSITY_CAP[this.quality.id] ?? Infinity);
    const tree = generateTree({ density });
    const scenery = generateScenery({ density });

    const add = (geo, mat, Type = THREE.Points) => {
      const obj = new Type(geo, mat);
      obj.frustumCulled = false;
      this.scene.add(obj);
      this._layers.push(obj);
      return obj;
    };

    // Background: stars, floor, ripples, far sky lanterns.
    this.mainMat ||= this._material(POINTS_VS, POINTS_FS);
    const g1 = new THREE.BufferGeometry();
    attr(g1, 'position', scenery.main.pos, 3);
    attr(g1, 'aA', scenery.main.a, 4);
    attr(g1, 'aB', scenery.main.b, 4);
    add(g1, this.mainMat);

    // The tree: wood, glints and foliage lights.
    this.treeMat ||= this._material(TREE_VS, TREE_FS);
    const g2 = new THREE.BufferGeometry();
    attr(g2, 'position', tree.points.pos, 3);
    attr(g2, 'aScatter', tree.points.scatter, 3);
    attr(g2, 'aA', tree.points.a, 4);
    attr(g2, 'aB', tree.points.b, 4);
    attr(g2, 'aLa', tree.points.la, 3);
    attr(g2, 'aLb', tree.points.lb, 3);
    add(g2, this.treeMat);

    // Threads: two vertices per lantern (hang point, lantern hook).
    const n = tree.counts.lanterns;
    const tPos = new Float32Array(n * 6);
    const tL = new Float32Array(n * 8);
    const tEnd = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 2; k++) {
        tPos.set(tree.lanterns.pos.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3);
        tL.set(tree.lanterns.l.subarray(i * 4, i * 4 + 4), (i * 2 + k) * 4);
        tEnd[i * 2 + k] = k;
      }
    }
    this.threadMat ||= this._material(THREAD_VS, THREAD_FS);
    const g4 = new THREE.BufferGeometry();
    attr(g4, 'position', tPos, 3);
    attr(g4, 'aL', tL, 4);
    attr(g4, 'aEnd', tEnd, 1);
    add(g4, this.threadMat, THREE.LineSegments);

    // Lanterns are solid silk: drawn first with depth, sorted far to near every frame.
    this.lanternMat ||= new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: LANTERN_VS,
      fragmentShader: LANTERN_FS,
      transparent: false,
      depthTest: true,
      depthWrite: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    const g5 = new THREE.BufferGeometry();
    attr(g5, 'position', tree.lanterns.pos, 3);
    attr(g5, 'aScatter', tree.lanterns.scatter, 3);
    attr(g5, 'aL', tree.lanterns.l, 4);
    attr(g5, 'aT', tree.lanterns.t, 4);
    const index = new THREE.BufferAttribute(new Uint16Array(Math.max(n, 1)), 1);
    index.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) index.array[i] = i;
    g5.setIndex(index);
    g5.setDrawRange(0, n);
    add(g5, this.lanternMat);
    this.lanternGeo = g5;
    this.lanternCenters = tree.lanterns.center;
    this.lanternScatter = tree.lanterns.scatter;
    this.lanternOrder = Array.from({ length: n }, (_, i) => i);
    this.lanternDepth = new Float32Array(n);

    this.petalMat ||= this._material(PETAL_VS, PETAL_FS);
    const g6 = new THREE.BufferGeometry();
    attr(g6, 'position', scenery.petals.pos, 3);
    attr(g6, 'aP', scenery.petals.p, 4);
    add(g6, this.petalMat);

    // Fallen leaves on the floor: one instanced draw of small quads lying on the ground.
    this.leafMat ||= this._material(LEAF_VS, LEAF_FS, { side: THREE.DoubleSide });
    const leaves = generateLeaves({ density });
    this.leaves = add(leafGeometry(leaves), this.leafMat, THREE.Mesh);

    this.counts = { ...tree.counts, floorLeaves: leaves.count };
    this.particleCount = scenery.main.pos.length / 3 + tree.points.pos.length / 3 + n + scenery.petals.pos.length / 3 + leaves.count;
    console.log('[glt] q=' + this.quality.id + ' counts ' + JSON.stringify(this.counts) + ' total ' + this.particleCount);
  }

  _sortLanterns() {
    const n = this.lanternDepth.length;
    if (!n) return;
    const m = this.camera.matrixWorldInverse.elements;
    const c = this.lanternCenters;
    const s = this.lanternScatter;
    const k = this.scatter;
    for (let i = 0; i < n; i++) {
      const x = c[i * 3] + (s[i * 3] - c[i * 3]) * k;
      const y = c[i * 3 + 1] + (s[i * 3 + 1] - c[i * 3 + 1]) * k;
      const z = c[i * 3 + 2] + (s[i * 3 + 2] - c[i * 3 + 2]) * k;
      this.lanternDepth[i] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
    this.lanternOrder.sort((a, b) => this.lanternDepth[a] - this.lanternDepth[b]);
    const idx = this.lanternGeo.index;
    let changed = false;
    for (let i = 0; i < n; i++) {
      if (idx.array[i] !== this.lanternOrder[i]) {
        idx.array[i] = this.lanternOrder[i];
        changed = true;
      }
    }
    if (changed) idx.needsUpdate = true;
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr, this._dprCap);
    this._dpr = dpr;
    // On 1x screens (and remote desktops) render at 2x and filter down, so the lights stay sharp.
    // Budget ~6 MP so big 1x monitors get a smaller factor instead of a slideshow.
    let ss = 1;
    if (this.params.has('ss')) ss = Number(this.params.get('ss')) || 1;
    else if (this.quality.id === 'high' && dpr < 1.3 && !this._ssOff) {
      ss = Math.min(2, Math.sqrt(6.0e6 / (w * h * dpr * dpr)));
      if (ss < 1.3) ss = 1;
    }
    this._ss = ss;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const bw = Math.round(w * dpr * ss);
    const bh = Math.round(h * dpr * ss);
    this.post.setSize(bw, bh);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const tan = Math.tan(fov / 2);
    this.u.u_pixelScale.value = bh / (2 * tan);
    this.u.u_dpr.value = dpr * ss;
    this.u.u_res.value.set(bw, bh);
    this.fireworks?.setDpr(dpr * ss);
    const aspect = w / h;
    const needH = aspect < 0.8 ? 12.6 : 14.4;
    const needW = aspect < 0.8 ? 11.4 : 17.0;
    this.orbit.baseDistance = Math.max(needH / (2 * tan), needW / (2 * tan * aspect));
    if (!this._sized) {
      this.orbit.distance = this.orbit.baseDistance * this.orbit.zoom;
      this._sized = true;
    }
    this.portrait = aspect < 0.8;
  }

  setTheme(id) {
    if (!THEMES[id]) return;
    this.themeId = id;
    const t = THEMES[id];
    t.palette.forEach((c, i) => this.targets.pal[i].set(...c));
    t.lanTop.forEach((c, i) => this.targets.lanTop[i].set(...c));
    t.lanBot.forEach((c, i) => this.targets.lanBot[i].set(...c));
    this.targets.flake.set(...t.flake);
    this.targets.lanLight = t.lanLight;
    this.fireworks?.setPalette(t.fireworks);
    for (const k of Object.keys(this.skyTargets)) {
      const key = k.replace('u_', '');
      this.skyTargets[k].set(...t[key]);
    }
  }

  // Helpers for positional sound: distance from the camera and left/right position on screen.
  distanceTo(p) {
    return this.camera.position.distanceTo(p);
  }
  panFor(p) {
    const v = p.clone().project(this.camera);
    return Math.max(-1, Math.min(1, v.x));
  }

  setScatter(on) {
    this.scatterTarget = on ? 1 : 0;
  }

  // Switch the quality tier live: no reload, the intro keeps running. 'auto' hands the choice
  // back to the scene (the device default, which the automatic step-down may then lower).
  // A tier picked here is kept by the step-down, which may still lower the resolution.
  setQuality(id) {
    const auto = id === 'auto' || !QUALITY[id];
    if (auto && !this._tierLocked) return false; // already automatic
    this._tierLocked = !auto;
    // a fresh choice gets its full resolution back; the watch may step it down again later
    this._ssOff = false;
    this._dprCap = Infinity;
    this._autoStop = false;
    this._stepFt = 0;
    this._lastStep = null;
    this._slowFor = 0;
    this._stepAt = performance.now();
    const q = auto ? this._autoQuality() : QUALITY[id];
    if (q !== this.quality) this._applyQuality(q);
    else this._resize();
    this._emit('qualitychange', { id: this.quality.id, auto: false });
    return true;
  }

  _applyQuality(q) {
    this.quality = q;
    this.u.u_sizeBoost.value = q.sizeBoost;
    this.post.setCheap(q.id === 'low');
    this._build();
    this._resize();
  }

  // For the settings panel. particles: points drawn, about (live firework sparks included).
  stats() {
    const fw = this.fireworks?.stats?.();
    const sparks = fw && fw.busyFor > 0 ? fw.used : 0;
    return { quality: this.quality.id, particles: this.particleCount + sparks, fps: Math.round(1000 / this._ft) };
  }

  start() {
    if (!this.waiting) return;
    this.waiting = false;
    this.introTime = 0;
    this._emit('introstart');
  }

  replayIntro() {
    this.introTime = 0;
    this._emit('introstart');
  }

  // Does the ray pass through the crown or the trunk (while the tree is gathered)?
  _hitsTree(ray) {
    if (this.scatter > 0.5) return false;
    const { cy, rx, ry } = CROWN;
    const o = ray.origin;
    const d = ray.direction;
    const ox = o.x / rx, oy = (o.y - cy) / ry, oz = o.z / rx;
    const dx = d.x / rx, dy = d.y / ry, dz = d.z / rx;
    const a = dx * dx + dy * dy + dz * dz;
    const b = 2 * (ox * dx + oy * dy + oz * dz);
    const c = ox * ox + oy * oy + oz * oz - 1;
    if (b * b - 4 * a * c > 0 && -b > 0) return true;
    const trunk = new THREE.Vector3();
    const onRay = new THREE.Vector3();
    ray.distanceSqToSegment(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.2, 0), onRay, trunk);
    return onRay.distanceTo(trunk) < 0.7;
  }

  _tap(x, y) {
    const ndc = new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const onTree = this._hitsTree(ray.ray);
    const p = new THREE.Vector3();
    if (onTree) {
      // light pulse from the point on the tree closest to the tap ray
      ray.ray.closestPointToPoint(TARGET, p);
      this.pulse.set(p.x, p.y, p.z, 0);
    } else {
      this.fireworks?.launchAtScreen(ndc.x, ndc.y, this.camera);
    }
    this._emit('tap', { x, y, ndc, point: p, onTree });
  }

  // Smoothed frame time (for stats) and the automatic step-down for slow devices. When frames
  // stay slower than SLOW_MS for 3 s, step one notch: supersampling off (also during the intro,
  // as before), then the pixel ratio towards 1, then one quality tier (not when the tier was
  // chosen). At most one step per 10 s, never below low, never back up. If a step did not make
  // frames faster, the display is probably capped (30 Hz, power saving), so stop stepping.
  _watchSpeed(gap) {
    if (!(gap > 0 && gap < 250) || document.hidden) return; // tab switches, stalls
    this._ft += (gap - this._ft) * (1 - Math.exp(-gap / 500));
    if (this.waiting || this.frozen || this._autoStop || this._frames < 90) return;
    this._slowFor = this._ft > SLOW_MS ? this._slowFor + gap : 0;
    const now = performance.now();
    if (this._slowFor < 3000 || now - this._stepAt < 10000) return;
    // A step that did not help: if it only lowered the resolution, the device may be bound by the
    // number of points (weak head units), so try one tier step; if that did not help either, the
    // display is probably capped, so stop.
    let tierOnly = false;
    if (this._stepFt && this._ft > this._stepFt * 0.9) {
      if (this._lastStep === 'tier' || this._tierLocked || !LOWER[this.quality.id] || !this._introDone) {
        this._autoStop = true;
        console.log('[glt] auto quality: the last step did not help, frame rate looks capped; stopping');
        return;
      }
      tierOnly = true;
    }
    const was = this.quality.id;
    const step = tierOnly ? this._stepTier() : this._stepDown();
    this._lastStep = step;
    if (!step) return;
    this._stepAt = now;
    this._stepFt = this._ft;
    this._slowFor = 0;
    console.log(`[glt] auto quality: ${step} at ${this._ft.toFixed(1)} ms -> ${this.quality.id}, dpr ${this._dpr}, ss ${this._ss.toFixed(2)}`);
    if (this.quality.id !== was) this._emit('qualitychange', { id: this.quality.id, auto: true });
  }

  _stepDown() {
    if (this._ss > 1 && !this._ssOff && !this.params.has('ss')) {
      this._ssOff = true;
      this._resize();
      return 'supersampling off';
    }
    if (!this._introDone) return null;
    if (this._dpr > 1.01) {
      this._dprCap = this._dpr > 1.5 ? 1.5 : 1;
      this._resize();
      return 'pixel ratio';
    }
    return this._stepTier();
  }

  _stepTier() {
    if (this._tierLocked || !LOWER[this.quality.id]) return null;
    this._applyQuality(QUALITY[LOWER[this.quality.id]]);
    return 'tier';
  }

  _loop(now = performance.now()) {
    requestAnimationFrame(this._loop);
    const gap = this._lastFrame ? now - this._lastFrame : 0;
    this._lastFrame = now;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.frozen) {
      this.time += dt;
      if (!this.waiting) this.introTime += dt;
    }
    const t = this.introTime;
    const u = this.u;
    u.u_time.value = this.time;
    u.u_fade.value = smoothstep(0.0, 1.6, t);
    u.u_diskIn.value = easeOutCubic((t - 0.2) / 2.6);
    u.u_grow.value = easeInOutCubic((t - 1.1) / 4.6);
    u.u_ignite.value = clamp((t - 5.5) / 0.8, 0, 1.2);
    u.u_flow.value = smoothstep(5.8, 8.0, t);
    if (!this._introDone && t > INTRO_LENGTH) {
      this._introDone = true;
      this._emit('introdone');
    }
    if (!this._revealSent && t > 6.1) {
      this._revealSent = true;
      this._emit('reveal');
    }
    if (t < 0.05) {
      this._introDone = false;
      this._revealSent = false;
    }

    const k = 1 - Math.exp(-dt * 2.2);
    this.scatter += (this.scatterTarget - this.scatter) * (1 - Math.exp(-dt * 1.4));
    u.u_scatter.value = this.scatter;
    const tg = this.targets;
    this.pal.forEach((v, i) => v.lerp(tg.pal[i], k));
    this.lanTop.forEach((v, i) => v.lerp(tg.lanTop[i], k));
    this.lanBot.forEach((v, i) => v.lerp(tg.lanBot[i], k));
    this.flake.lerp(tg.flake, k);
    u.u_lanLight.value += (tg.lanLight - u.u_lanLight.value) * k;
    for (const key of Object.keys(this.skyTargets)) this.skyUniforms[key].value.lerp(this.skyTargets[key], k);
    u.u_wind.value = 0.5 + 0.5 * Math.sin(this.time * 0.13) * Math.sin(this.time * 0.07);
    if (this.pulse.w >= 0) {
      this.pulse.w += dt;
      if (this.pulse.w > 3.5) this.pulse.w = -1;
    }

    this.orbit.update(this.frozen ? 0 : dt);
    this.orbit.apply(this.camera, TARGET);
    this.camera.updateMatrixWorld();
    this._sortLanterns();

    const vp = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.skyUniforms.u_invViewProj.value.copy(vp).invert();
    this.skyUniforms.u_camPos.value.copy(this.camera.position);

    this.fireworks?.update(this.time, this.camera, this.u.u_pixelScale.value);
    // shooting stars once the scene is revealed; the fireworks show has the sky to itself
    this.meteors.update(this.time, this.camera, { live: this._revealSent, quiet: !!this.fireworks?.showPlaying, frozen: this.frozen });

    this.post.begin();
    this.renderer.render(this.skyScene, this.skyCam);
    if (!this.debugNoScene) this.renderer.render(this.scene, this.camera);
    this.post.end(this.time);

    this._frames = (this._frames || 0) + 1;
    if (this._frames === 2) this._emit('firstframe');
    this._watchSpeed(gap);
    if (this.params.has('fps')) {
      const now = performance.now();
      if (this._frames === 30) this._fpsStart = now;
      if (this._frames === 270) console.log('[glt] avg frame ms ' + ((now - this._fpsStart) / 240).toFixed(2));
    }
  }
}
