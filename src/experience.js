// Scene orchestration: renderer, layers, theme blending, quality tiers, intro timeline and the frame loop.
//
// Quality: opts.quality ('low' | 'medium' | 'high'), overridden by ?q=, else picked from the device.
//   setQuality(id)  switch live ('auto' hands the choice back to the scene); emits
//                   'qualitychange' { id, auto: false }
//   stats()         { quality, particles, fps } for the settings panel
//   When frames stay slow the scene steps itself down (see _watchSpeed); a tier change made that
//   way emits 'qualitychange' { id, auto: true }.
// URL: ?meteor[=progress] keeps a shooting star on screen for stills (see meteors.js).
import * as THREE from '../vendor/three.module.min.js';
import { generateTree, GLYPHS, NOTE, CROWN, SCENES, SCENE_ATLAS, SCENE_INK, paintScenes } from './tree.js';
import { generateScenery, generateSkyStars, milkyWayFrame, magellanicDirs, SKY, FACING } from './scenery.js';
import { Meteors } from './meteors.js';
import { StarNames } from './starnames.js';
import { THEMES, QUALITY } from './themes.js';
import { Post } from './post.js';
import { Orbit } from './controls.js';
import { clamp, smoothstep, easeOutCubic, easeInOutCubic } from './util.js';
import {
  POINTS_VS, POINTS_FS, TREE_VS, TREE_FS, LANTERN_VS, LANTERN_FS,
  THREAD_VS, THREAD_FS, QUAD_VS, SKY_FS, SKYSTAR_VS, SKYSTAR_FS,
} from './shaders.js';

const TARGET = new THREE.Vector3(0, 4.8, 0);
const INTRO_LENGTH = 7.4;
// 流畅 has to be genuinely light (weak GPUs such as car head units): about 45% of 精细's points.
const DENSITY_CAP = { low: 0.45 };
const FIREWORKS_QUALITY = {
  low: { capacity: 100000, density: 0.7 },
  full: { capacity: 130000, density: 1 },
};
const LOWER = { high: 'medium', medium: 'low' };
const SLOW_MS = 25; // smoothed frame time that counts as too slow

function attr(geo, name, array, size) {
  geo.setAttribute(name, new THREE.BufferAttribute(array, size));
}
const vecs = (list) => list.map((c) => new THREE.Vector3(...c));

const SHORT_LAND_SHIFT = 0.12;
// Looking down from high up: the floor's outer ring turns see-through between these elevations
// (radians), and an upright phone widens its view from BASE_FOV to WIDE_FOV (degrees) between
// WIDE_EL, so 牛郎 and 织女 (34° apart, under the northern horizon) fit on one screen.
const BASE_FOV = 40;
const FLOOR_SEE = [0.3, 0.55];
const WIDE_FOV = 64;
const WIDE_EL = [0.3, 0.6];
// Looking down the camera also draws back by this much, so the crown leaves room to drag beside it
// (on an upright phone the wider view does that already).
const TOP_BACK = { wide: 0.38, portrait: 0 };
// On an upright phone a tree pinched close shrinks as well when seen from above (owner): this share of
// the pinch is taken back there, so at the closest pinch the crown spans about 2/3 of the width.
const TOP_PINCH = { wide: 0, portrait: 0.65 };
// Looking up with no tree in the picture, a pinch or the wheel zooms the sky (controls.js
// skyZoom) between these fields of view (degrees): in, until the screen's shorter side spans
// SKY_FOV[0] (an upright phone stops at about 26° tall, or it would see a 5° sliver); out, until
// its height spans SKY_FOV[1]. The tree counts as in the picture while the crown's bounding
// sphere (centre CROWN_C, radius CROWN_R) meets the view; it has to be clear by CROWN_R +
// SKY_HYST to count as gone, so the choice does not flicker at the edge.
const SKY_FOV = [12, 70];
const CROWN_C = new THREE.Vector3(0, 6.4, 0);
const CROWN_R = 5.6;
const SKY_HYST = 0.8;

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

    this._contextLost = false;
    this._contextLostCount = 0;
    this._contextLostTimer = 0;
    this.renderer = this._createRenderer(canvas);
    window.__gltDiag?.mark('renderer');
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this._contextLost = true;
      this._contextLostCount++;
      window.__gltDiag?.push?.('error', 'webglcontextlost (#' + this._contextLostCount + ', frames=' + (this._frames || 0) + ')');
      clearTimeout(this._contextLostTimer);
      if (this._frames > 0) {
        this._contextLostTimer = setTimeout(() => {
          if (this._contextLost) window.__gltDiag?.onContextLost?.();
        }, 3500);
      }
    });
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(this._contextLostTimer);
      this._contextLost = false;
      window.__gltDiag?.push?.('mark', 'contextrestored');
      window.__gltDiag?.onContextRestored?.();
      this.post?.setSize(this.u.u_res.value.x || 1, this.u.u_res.value.y || 1);
      for (const k of ['u_glyphs', 'u_note', 'u_scenes']) {
        if (this.u?.[k]?.value) this.u[k].value.needsUpdate = true;
      }
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.scene = new THREE.Scene();
    this.post = new Post(this.renderer);
    this.orbit = new Orbit(canvas, { onTap: (x, y) => this._tap(x, y), toView: (x, y) => this.toView(x, y) });
    if (this.params.has('az')) this.orbit.azimuth = Number(this.params.get('az'));
    if (this.params.has('el')) this.orbit.elevation = Number(this.params.get('el'));
    if (this.params.has('zoom')) this.orbit.zoom = Number(this.params.get('zoom'));
    this._frustum = new THREE.Frustum(); // the tree-in-the-picture test (_updateSky)
    this._crown = new THREE.Sphere(CROWN_C.clone(), CROWN_R);
    this._pv = new THREE.Matrix4();
    this._homeEl = this.orbit.elevation; // the fireworks show eases back to this (stageCamera)
    this._stage = null;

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
    let { innerWidth, innerHeight } = window;
    window.addEventListener('resize', () => {
      ({ innerWidth, innerHeight } = window);
      this._resize();
    });
    // iOS 26 in the Home Screen app starts the web view a status bar short and grows it once the
    // root (100vh, see style.css) is taller than it. If the browser misses the resize event, or
    // the view grows while the page is on screen, re-check and reuse the normal resize path (the
    // canvas, the camera and the turned layout all listen to it).
    const check = () => {
      if (innerWidth !== window.innerWidth || innerHeight !== window.innerHeight) {
        window.dispatchEvent(new Event('resize'));
      }
    };
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
      for (const delay of [400, 900, 1500, 3000]) setTimeout(check, delay);
    }
    document.addEventListener('visibilitychange', check);
    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _createRenderer(canvas) {
    // Some Android webviews reject powerPreference: 'high-performance' even when plain webgl2 works
    // (three throws instead of falling back), so retry with default attributes before giving up.
    const opts = { canvas, antialias: false, alpha: false };
    let firstErr = null;
    try {
      return new THREE.WebGLRenderer({ ...opts, powerPreference: 'high-performance' });
    } catch (e) {
      firstErr = e;
      window.__gltDiag?.push?.('warn', 'WebGLRenderer(high-performance) failed, retrying default: ' + (e?.message || e));
    }
    try {
      return new THREE.WebGLRenderer(opts);
    } catch (e) {
      window.__gltDiag?.push?.('warn', 'WebGLRenderer(default) failed, trying bare webgl2: ' + (e?.message || e));
    }
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false }) || canvas.getContext('webgl2');
    if (gl) return new THREE.WebGLRenderer({ ...opts, context: gl });
    throw firstErr;
  }

  on(evt, fn) {
    (this.listeners[evt] ||= []).push(fn);
  }
  _emit(evt, ...args) {
    (this.listeners[evt] || []).forEach((fn) => fn(...args));
  }

  // On phones that cannot lock the screen, main.js turns the whole page a quarter
  // (body.fake-landscape): the canvas is then drawn at the turned size and screen
  // points are mapped into the turned frame (page x = screen y, page y = width - screen x).
  get turned() {
    return document.body.classList.contains('fake-landscape');
  }
  viewSize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    return this.turned ? { w: h, h: w } : { w, h };
  }
  toView(x, y) {
    return this.turned ? [y, window.innerWidth - x] : [x, y];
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
      multi: t.hues ? 1 : 0,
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
      u_hues: { value: vecs(t.hues || t.palette) },
      u_hueMix: { value: new THREE.Vector2(...(t.hueMix || [0.1, 1.4])) },
      u_multi: { value: t.hues ? 1 : 0 }, // how much of the many colours (themes with hues)
      u_pulse: { value: this.pulse },
      u_glyphs: { value: null },
      u_note: { value: null }, // the personal lantern's inscription (red: ink, green: heart)
      u_scenes: { value: null }, // the paintings on the tall lanterns (tree.js paintScenes)
      u_sceneInk: { value: new Float32Array(SCENE_INK) }, // how much ink each scene keeps (LANTERN_FS)
      // the real sky (scenery.js): the Milky Way's frame, and the turn of the whole sky that sets
      // the tree's facing for the screen shape (see _updateSky)
      u_skyRot: { value: 0 },
      u_bandFrame: { value: new THREE.Matrix3().set(...(([C, B, N]) => [C[0], B[0], N[0], C[1], B[1], N[1], C[2], B[2], N[2]])(milkyWayFrame())) },
      u_skyDim: { value: 1 },
      u_skyMag: { value: 1 }, // the sky's zoom (>1 closer): star and dust sprites grow less than the view
      u_treeDim: { value: 1 }, // tree, threads and lanterns (the fireworks countdown dims them)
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
    // the personal lantern's column (NOTE), 256 x 1024 (sharp even at the closest zoom): a 224 px
    // cell per character and a lower 128 px one for the heart, on black, the brush characters in red and the heart in green, so
    // the shader can ink one and tint the other (shaders.js LANTERN_FS maps it onto the silk)
    const nv = document.createElement('canvas');
    const chars = [...NOTE.text];
    const rowH = (ch) => (ch === '♡' ? 128 : 224);
    nv.width = 256;
    nv.height = chars.reduce((h, ch) => h + rowH(ch), 0);
    const noteTex = new THREE.CanvasTexture(nv);
    noteTex.generateMipmaps = true;
    noteTex.minFilter = THREE.LinearMipmapLinearFilter;
    noteTex.magFilter = THREE.LinearFilter;
    noteTex.anisotropy = 4;
    this.u.u_note.value = noteTex;
    // the Hangzhou scenes on the tall lanterns: painted a moment after the first frames (some tens
    // of ms of canvas work), again once the brush font for their titles is in
    // (u_scenes stays empty, so the silk is plain, until the first paint)
    let sceneTex = null;
    let sceneDue = 0;
    const paintLater = () => {
      clearTimeout(sceneDue);
      sceneDue = setTimeout(() => requestAnimationFrame(() => {
        if (!sceneTex) {
          const sv = document.createElement('canvas');
          sv.width = sv.height = SCENE_ATLAS.size;
          sceneTex = new THREE.CanvasTexture(sv);
          sceneTex.generateMipmaps = true;
          sceneTex.minFilter = THREE.LinearMipmapLinearFilter;
          sceneTex.magFilter = THREE.LinearFilter;
          sceneTex.anisotropy = 4;
        }
        paintScenes(sceneTex.image.getContext('2d'));
        sceneTex.needsUpdate = true;
        this.u.u_scenes.value = sceneTex;
      }), 120);
    };
    const brush = (px) => `${px}px "Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif`;
    // the personal lantern has its own regular-script brush face (clearer at a glance)
    const noteBrush = (px) => `${px}px "Ma Shan Zheng", "Kaiti SC", "STKaiti", "KaiTi", serif`;
    // the characters are only written once their face is in (never a system font first, then a
    // jump); without the font API, or if a face fails to load, they are written with what there is
    const fontIn = { brush: !document.fonts?.load, note: !document.fonts?.load };
    const heart = (ctx, x, y, r) => {
      // two round lobes and a soft point
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.92);
      ctx.bezierCurveTo(x - r * 0.28, y + r * 0.62, x - r * 1.08, y + r * 0.22, x - r * 1.0, y - r * 0.3);
      ctx.bezierCurveTo(x - r * 0.94, y - r * 0.86, x - r * 0.2, y - r * 0.96, x, y - r * 0.42);
      ctx.bezierCurveTo(x + r * 0.2, y - r * 0.96, x + r * 0.94, y - r * 0.86, x + r * 1.0, y - r * 0.3);
      ctx.bezierCurveTo(x + r * 1.08, y + r * 0.22, x + r * 0.28, y + r * 0.62, x, y + r * 0.92);
      ctx.closePath();
      ctx.fill();
    };
    const draw = () => {
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = brush(Math.round(cell * 0.8));
      if (fontIn.brush) [...GLYPHS].forEach((ch, i) => ctx.fillText(ch, cell * (i + 0.5), cell * 0.53));
      tex.needsUpdate = true;
      const nc = nv.getContext('2d');
      nc.fillStyle = '#000';
      nc.fillRect(0, 0, nv.width, nv.height);
      nc.textAlign = 'center';
      nc.textBaseline = 'middle';
      nc.font = noteBrush(200);
      // a thin stroke under the fill thickens the brush lines, which are seen small
      nc.lineWidth = 12;
      nc.lineJoin = 'round';
      let y = 0;
      for (const ch of chars) {
        const h = rowH(ch);
        if (ch === '♡') {
          nc.fillStyle = '#0f0';
          heart(nc, nv.width * 0.5, y + h * 0.5, 50);
        } else if (fontIn.note) {
          nc.fillStyle = nc.strokeStyle = '#f00';
          nc.strokeText(ch, nv.width * 0.5, y + h * 0.53);
          nc.fillText(ch, nv.width * 0.5, y + h * 0.53);
        }
        y += h;
      }
      noteTex.needsUpdate = true;
      if (fontIn.brush) paintLater();
    };
    draw();
    // The intro starts at load, so the brush font may arrive after the lanterns are lit: redraw
    // whenever it does. Its @font-face sheet may itself still be loading, so try again once the
    // fonts settle and once the page has loaded.
    if (!document.fonts?.load) return;
    const want = { brush: ['96px "Zhi Mang Xing"', GLYPHS + SCENES.join('')], note: ['96px "Ma Shan Zheng"', NOTE.text.replace('♡', '')] };
    const tryFont = () => {
      for (const k of Object.keys(want)) {
        if (fontIn[k]) continue;
        document.fonts.load(...want[k]).then(
          (faces) => {
            if (fontIn[k] || !faces.length) return;
            fontIn[k] = true;
            draw();
          },
          () => {
            // the face failed to load: write with the system brush face rather than not at all
            if (fontIn[k]) return;
            fontIn[k] = true;
            draw();
          }
        );
      }
    };
    tryFont();
    document.fonts.ready.then(tryFont);
    if (document.readyState !== 'complete') window.addEventListener('load', tryFont, { once: true });
  }

  // Loaded on its own so the tree never waits for (or breaks because of) the fireworks.
  _initFireworks() {
    Promise.resolve(this.opts.later)
      .then(() => import('./fireworks.js'))
      .then(({ Fireworks }) => {
        const fx = FIREWORKS_QUALITY[this.quality.id] ?? FIREWORKS_QUALITY.full;
        const fw = new Fireworks({ ...fx, dpr: this.u.u_dpr.value });
        fw.setPalette(THEMES[this.themeId].fireworks);
        fw.object.frustumCulled = false;
        // The module usually arrives while the tree is growing: compile its shader in the
        // background first, so adding it does not stall a frame of the intro.
        const ready = this.renderer.compileAsync ? this.renderer.compileAsync(fw.object, this.camera, this.scene) : Promise.resolve();
        return ready.catch(() => {}).then(() => {
          fw.setQuality(FIREWORKS_QUALITY[this.quality.id] ?? FIREWORKS_QUALITY.full);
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
      u_bandFrame: this.u.u_bandFrame,
      u_skyRot: this.u.u_skyRot,
      u_floorSee: (this.u.u_floorSee ||= { value: 0 }),
      u_lmc: { value: new THREE.Vector3(...magellanicDirs()[0]) },
      u_smc: { value: new THREE.Vector3(...magellanicDirs()[1]) },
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
    // star names, constellation figures (off until the panel switches them on)
    const tn = performance.now();
    this.starNames = new StarNames(this);
    performance.measure('glt:star-names', { start: tn, end: performance.now() });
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
    let tb = performance.now();
    const tree = generateTree({ density });
    performance.measure('glt:tree', { start: tb, end: performance.now() });
    tb = performance.now();
    const scenery = generateScenery({ density });
    performance.measure('glt:scenery', { start: tb, end: performance.now() });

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
    // the fling of each lantern (see _swing), written every frame
    const tSw = new THREE.BufferAttribute(new Float32Array(n * 8), 4).setUsage(THREE.DynamicDrawUsage);
    const lSw = new THREE.BufferAttribute(new Float32Array(Math.max(n, 1) * 4), 4).setUsage(THREE.DynamicDrawUsage);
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
    g4.setAttribute('aSw', tSw);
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
    g5.setAttribute('aSw', lSw);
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
    this._initSwing(tree.lanterns, lSw, tSw);

    // Bright stars of the real sky: the Big Dipper, Orion, Sirius, Canopus and a few more.
    this.skyStarMat ||= this._material(SKYSTAR_VS, SKYSTAR_FS);
    const stars = generateSkyStars();
    const g7 = new THREE.BufferGeometry();
    attr(g7, 'position', new Float32Array(stars.count * 3), 3);
    attr(g7, 'aD', stars.d, 3);
    attr(g7, 'aM', stars.m, 1);
    attr(g7, 'aC', stars.c, 3);
    add(g7, this.skyStarMat).renderOrder = -1;

    this.counts = { ...tree.counts, floor: scenery.main.pos.length / 3 };
    this.particleCount = scenery.main.pos.length / 3 + tree.points.pos.length / 3 + n + stars.count;
    console.log('[glt] q=' + this.quality.id + ' counts ' + JSON.stringify(this.counts) + ' total ' + this.particleCount);
  }

  // ---- Lanterns flung by turning the tree ----
  // Dragging the view reads as spinning the tree, so each lantern is a damped pendulum in the
  // tree's turning frame: it leans out (centrifugal, ~spin²) and trails behind (drag, ~spin), and
  // when the spin stops it swings back a few times. Longer threads swing slower; bigger lanterns
  // react a little less. The slow auto-rotation only gives a faint lean.
  _initSwing(lan, lSw, tSw) {
    const n = lan.l.length / 4;
    const old = this.swing;
    const st = new Float32Array(n * 6); // lean out, its rate, trail, its rate, tassel x, z
    if (old && old.n === n) st.set(old.st);
    const info = new Float32Array(n * 5); // radial x, z, radius, omega0, response
    const rng = (i) => {
      const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let i = 0; i < n; i++) {
      const x = lan.pos[i * 3];
      const z = lan.pos[i * 3 + 2];
      const r = Math.hypot(x, z) || 1;
      const L = lan.l[i * 4];
      const S = lan.l[i * 4 + 1];
      info.set([x / r, z / r, r, 2.7 / Math.sqrt(L + 0.49 * S + 0.3), (0.8 + 0.45 * rng(i)) / (0.75 + 0.3 * S)], i * 5);
    }
    this.swing = { n, st, info, lSw, tSw, spin: 0, lastAz: null };
  }

  _swing(dt) {
    const sw = this.swing;
    if (!sw || dt <= 0) return;
    // the tree's apparent spin: the opposite of the camera's turn, smoothed a little
    const az = this.orbit.azimuth;
    if (sw.lastAz === null) sw.lastAz = az;
    const raw = -(az - sw.lastAz) / dt;
    sw.lastAz = az;
    sw.spin += (clamp(raw, -14, 14) - sw.spin) * (1 - Math.exp(-dt * 12));
    const W = sw.spin;
    const calm = 1 - this.scatter;
    const { st, info, n } = sw;
    const la = sw.lSw.array;
    const ta = sw.tSw.array;
    const steps = dt > 0.02 ? 2 : 1;
    const h = dt / steps;
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const k = i * 5;
      const rx = info[k];
      const rz = info[k + 1];
      const r = info[k + 2];
      const w0 = info[k + 3];
      const g = info[k + 4];
      // steady lean for this spin (tan of the angle), softly limited
      const outT = 0.5 * Math.tanh((0.0075 * W * W * r * g) / 0.5) * calm;
      const lagT = -0.5 * Math.tanh((0.032 * W * r * g) / 0.5) * calm;
      const zeta = 0.16;
      for (let s = 0; s < steps; s++) {
        st[o + 1] += (w0 * w0 * (outT - st[o]) - 2 * zeta * w0 * st[o + 1]) * h;
        st[o] += st[o + 1] * h;
        st[o + 3] += (w0 * w0 * (lagT - st[o + 2]) - 2 * zeta * w0 * st[o + 3]) * h;
        st[o + 2] += st[o + 3] * h;
      }
      // trail is along the direction of motion: for a spin about +y that is (z, -x) / r
      const tx = rx * st[o] + rz * st[o + 2];
      const tz = rz * st[o] - rx * st[o + 2];
      // the tassel trails the swing: a bit more lean, against the swing's velocity
      const vx = rx * st[o + 1] + rz * st[o + 3];
      const vz = rz * st[o + 1] - rx * st[o + 3];
      const qx = 0.35 * tx - 0.22 * vx;
      const qz = 0.35 * tz - 0.22 * vz;
      la[i * 4] = tx;
      la[i * 4 + 1] = tz;
      la[i * 4 + 2] = qx;
      la[i * 4 + 3] = qz;
      for (let e = 0; e < 2; e++) {
        ta[i * 8 + e * 4] = tx;
        ta[i * 8 + e * 4 + 1] = tz;
      }
    }
    sw.lSw.needsUpdate = true;
    sw.tSw.needsUpdate = true;
  }

  // ---- Sky ----
  // The sky is fixed in the world (scenery.js), turned only by the tree's facing for the screen
  // shape; while the fireworks show plays, the bright stars
  // step back and a raised gaze returns to the default view at once.
  _updateSky(dt) {
    const facing = FACING[this.camera.aspect < 0.8 ? 'portrait' : 'landscape'];
    this.u.u_skyRot.value = -(facing - SKY.facing) * (Math.PI / 180);
    const show = !!this.fireworks?.showPlaying;
    if (show && !this._showSeen) this.orbit.resetLook();
    this._showSeen = show;
    const dim = show ? 0.35 : 1;
    this.u.u_skyDim.value += (dim - this.u.u_skyDim.value) * (1 - Math.exp(-dt * 1.5));
    const el = this.orbit.elevation;
    this.u.u_floorSee.value = smoothstep(FLOOR_SEE[0], FLOOR_SEE[1], el);
    let fov = this.portrait ? BASE_FOV + (WIDE_FOV - BASE_FOV) * smoothstep(WIDE_EL[0], WIDE_EL[1], el) : BASE_FOV;
    {
      const t0 = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
      const tn = Math.tan(THREE.MathUtils.degToRad(SKY_FOV[0]) / 2) / Math.min(1, this.camera.aspect);
      this.orbit.skyZoomRange = [tn / t0, Math.tan(THREE.MathUtils.degToRad(SKY_FOV[1]) / 2) / t0];
    }
    const sz = this.orbit.skyZoom;
    if (sz !== 1) fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * sz));
    if (Math.abs(fov - this.camera.fov) > 1e-3) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      this.u.u_pixelScale.value = this.u.u_res.value.y / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
    }
    this.u.u_skyMag.value = 1 / sz;
    // is the tree in the picture? (only matters while looking up)
    const o = this.orbit;
    if (o.lookMode) {
      this._pv.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
      this._frustum.setFromProjectionMatrix(this._pv);
      this._crown.radius = CROWN_R + (o.skyZoomable ? 0 : SKY_HYST);
      o.skyZoomable = !this._frustum.intersectsSphere(this._crown);
    } else o.skyZoomable = false;
    this.starNames.update(dt);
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
    const { w, h } = this.viewSize();
    let dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr, this._dprCap);
    // Large high-density screens (laptops, tablets): about 3 MP is as sharp to the eye here, and it
    // leaves the GPU room for the rest of the system (a full 5 MP kept an M1 above 90%, so a screen
    // recording stuttered while the page itself still counted 60 fps). ?q= keeps the full size.
    if (dpr > 1.3 && !this._tierLocked) dpr = Math.min(dpr, Math.max(1.3, Math.sqrt(3.0e6 / (w * h))));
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
    // Phones on their side (short and wide, turned or for real): the page text takes a column on
    // the left, so the tree moves right by SHORT_LAND_SHIFT of the width (taps follow, the ray uses
    // the same projection).
    this.shortLand = w > h && h < 500;
    // (_shiftK eases to 0 during the fireworks show, which has the whole width: see _stageFrame)
    if (this.shortLand) this.camera.setViewOffset(w, h, -SHORT_LAND_SHIFT * w * (this._shiftK ?? 1), 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.u.u_pixelScale.value = bh / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
    // the framing distance is always worked out for the normal view (the wide one is temporary)
    const tan = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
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
    this.orbit.topBack = this.portrait ? TOP_BACK.portrait : TOP_BACK.wide;
    this.orbit.topPinch = this.portrait ? TOP_PINCH.portrait : TOP_PINCH.wide;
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
    this.targets.multi = t.hues ? 1 : 0;
    if (t.hues) {
      t.hues.forEach((c, i) => this.u.u_hues.value[i].set(...c));
      this.u.u_hueMix.value.set(...t.hueMix);
    }
    this.fireworks?.setPalette(t.fireworks);
    for (const k of Object.keys(this.skyTargets)) {
      const key = k.replace('u_', '');
      this.skyTargets[k].set(...t[key]);
    }
  }

  // Fireworks show: ease the camera back to the standard framing (zoom 1, home elevation) over
  // about a second, then hold it there (a pinch or wheel only gives a little and springs back),
  // so the text, the horse and the goat are framed the same at any zoom. Off: free again.
  stageCamera(on) {
    const o = this.orbit;
    this._stage = on ? { t: 0, zoom: o.zoom, el: o.elevation } : null;
  }

  _stageFrame(dt) {
    const S = this._stage;
    // phones on their side: the page text steps aside for the show, so the tree comes back to the middle
    const want = S ? 0 : 1;
    if (this.shortLand && (this._shiftK ?? 1) !== want) {
      const k0 = this._shiftK ?? 1;
      this._shiftK = Math.abs(want - k0) < 0.002 ? want : k0 + (want - k0) * (1 - Math.exp(-dt * 3));
      const { w, h } = this.viewSize();
      this.camera.setViewOffset(w, h, -SHORT_LAND_SHIFT * w * this._shiftK, 0, w, h);
      this.camera.updateProjectionMatrix();
    }
    if (!S) return;
    const o = this.orbit;
    S.t += dt;
    const k = easeInOutCubic(clamp(S.t / 1.0, 0, 1));
    if (k < 1) {
      o.zoom = S.zoom + (1 - S.zoom) * k;
      o.elevation = S.el + (this._homeEl - S.el) * k;
    } else {
      // locked: small give, spring back
      const back = 1 - Math.exp(-dt * 5);
      o.zoom = clamp(o.zoom + (1 - o.zoom) * back, 0.94, 1.06);
      o.elevation = clamp(o.elevation + (this._homeEl - o.elevation) * back, this._homeEl - 0.05, this._homeEl + 0.05);
    }
    o.vEl = 0;
    o.distance = o.baseDistance * o.zoom;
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
    this.fireworks?.setQuality(FIREWORKS_QUALITY[q.id] ?? FIREWORKS_QUALITY.full);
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
    this._introDone = false;
    this._revealSent = false;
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
    if (this.tapAllowed && !this.tapAllowed()) return; // the page took this tap for itself (main.js)
    const { w, h } = this.viewSize();
    const ndc = new THREE.Vector2((x / w) * 2 - 1, -(y / h) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    // on the two under the tree: they play (figures.js)
    if (this.figures?.tapped(ndc)) {
      this._emit('tap', { x, y, ndc, onFigures: true });
      return;
    }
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
      this._dprCap = this._dpr > 1.6 ? 1.5 : 1;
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
    if (this._contextLost || this.renderer.getContext().isContextLost()) return;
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
    u.u_multi.value += (tg.multi - u.u_multi.value) * k;
    for (const key of Object.keys(this.skyTargets)) this.skyUniforms[key].value.lerp(this.skyTargets[key], k);
    u.u_wind.value = 0.5 + 0.5 * Math.sin(this.time * 0.13) * Math.sin(this.time * 0.07);
    if (this.pulse.w >= 0) {
      this.pulse.w += dt;
      if (this.pulse.w > 3.5) this.pulse.w = -1;
    }

    this.orbit.update(this.frozen ? 0 : dt);
    this._stageFrame(this.frozen ? 0 : dt);
    this.orbit.apply(this.camera, TARGET);
    this.camera.updateMatrixWorld();
    this._updateSky(this.frozen ? 0 : dt);
    this._swing(this.frozen ? 0 : dt);
    this._sortLanterns();

    const vp = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.skyUniforms.u_invViewProj.value.copy(vp).invert();
    this.skyUniforms.u_camPos.value.copy(this.camera.position);

    this.fireworks?.update(this.time, this.camera, this.u.u_pixelScale.value);
    // shooting stars once the scene is revealed; the fireworks show has the sky to itself
    this.meteors.update(this.time, this.camera, { live: this._revealSent, quiet: !!this.fireworks?.showPlaying || this.orbit.pointers.size > 0, frozen: this.frozen });

    const tr = performance.now();
    this.post.begin();
    this.renderer.render(this.skyScene, this.skyCam);
    if (!this.debugNoScene) this.renderer.render(this.scene, this.camera);
    this.post.end(this.time);
    if (this._contextLost || this.renderer.getContext().isContextLost()) return;

    this._frames = (this._frames || 0) + 1;
    if (this._frames === 1) {
      window.__gltDiag?.mark('firstframe');
      if (!this.waiting && !this.frozen) window.__gltDiag?.mark('intro');
    }
    // the first frames compile the shaders and upload the buffers
    if (this._frames <= 2) performance.measure('glt:render' + this._frames, { start: tr, end: performance.now() });
    if (this._frames === 2) this._emit('firstframe');
    this._watchSpeed(gap);
    if (this.params.has('fps')) {
      const now = performance.now();
      if (this._frames === 30) this._fpsStart = now;
      if (this._frames === 270) console.log('[glt] avg frame ms ' + ((now - this._fpsStart) / 240).toFixed(2));
    }
  }
}
