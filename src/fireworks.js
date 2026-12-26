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
import * as THREE from '../vendor/three.module.min.js';
import { FW_VS, FW_FS, CD_VS } from './fireworks-shaders.js';
import { THEMES } from './themes.js';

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
const CROWN_MID = new THREE.Vector3(0, 7.9, 0); // upper middle of the crown: centre of the landscape countdown
const BURST_R = 4.6; // typical burst radius at scale 1, for keeping shells in frame
// Same face as the page title (思源宋体 600), so the sky text matches the heading.
const FONT_FAMILY = 'Noto Serif SC';
const FONT_WEIGHT = 600;
const FONT_STACK = `"${FONT_FAMILY}", "Songti SC", "STSong", "SimSun", serif`;
const TEXT_FONT = { family: FONT_FAMILY, weight: FONT_WEIGHT, stack: FONT_STACK };
// The countdown is brush-written: 芝麻行 (the lanterns' font; its page subset carries 三二一).
const COUNTDOWN_FONT = { family: 'Zhi Mang Xing', weight: 400, stack: '"Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif' };

// 牡丹 peony (crisp ball), 菊 chrysanthemum (long tails), 柳 willow, 环 ring, 十字 crossette,
// 闪烁 strobe, 锦冠 brocade, 棕榈 palm, 龙蛋 crackle, 土星 saturn (ball and ring), 千轮 senrin
// (a cluster of small bursts popping one after another), 子母 multibreak (every star blooms
// again), 马尾 horsetail (a fountain that falls like a horse's tail), and three jellyfish: 水母
// jellyfish (a bright dome with long soft tentacles hanging from its rim), 月水母 moonjelly (a wide
// round bell with 99 in it, for 长长久久, and a short fringe) and 水母群 jellyswarm (a big one, two small).
export const JELLIES = ['jellyfish', 'moonjelly', 'jellyswarm'];
const OTHERS = ['peony', 'chrysanthemum', 'willow', 'ring', 'crossette', 'strobe', 'brocade', 'palm', 'crackle', 'saturn', 'senrin', 'multibreak', 'horsetail'];
export const FIREWORK_TYPES = [...OTHERS, ...JELLIES];
// Shells set off one by one (taps, and the far ones that go up by themselves): any ten in a row are
// ten different kinds, three of them the jellyfish (the owner's wish: their partner loves them).
const RUN = 10;
const JELLY_AT = [0, 3, 6];

// 鎏金灯火 (the default set): star colours, special looks and text colours come from themes.js.
export const GILDED_PALETTE = THEMES.gilded.fireworks;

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
// gilded glyph sparks: warm-white at ignition, a red-gold ember as they fall and burn out
const TEXT_HOT = [1.0, 0.93, 0.8];
const TEXT_EMBER = [1.0, 0.36, 0.08];

// Ignition white and burnt-out ember of the sky text for a theme. The gilded set keeps its warm
// white and red-gold ember; any other theme tints both from its own text colours, so the text
// never turns gold-brown as it falls.
function textTone(colA, colB, warm) {
  if (warm) return [TEXT_HOT, TEXT_EMBER];
  const mb = Math.max(...colB) || 1;
  const hot = colB.map((v) => 0.55 + 0.45 * (v / mb));
  const hm = Math.max(...hot);
  // ember: the main colour, deeper and more saturated, at the brightness of the gilded ember
  // (the shader scales it by the spark's own brightness)
  const lo = Math.min(...colA);
  const e = colA.map((v) => Math.max(0, v - 0.6 * lo));
  const el = (e[0] + e[1] + e[2]) / 3 || 1;
  const gl = (TEXT_EMBER[0] + TEXT_EMBER[1] + TEXT_EMBER[2]) / 3;
  return [hot.map((v) => v / hm), e.map((v) => (v / el) * gl * 1.1)];
}

// shapes that read alike from afar: a shell avoids the previous one's group (_typeDeck)
const LOOK = { peony: 0, saturn: 1, ring: 1, chrysanthemum: 2, brocade: 3, willow: 3, horsetail: 4, palm: 5, crossette: 6, multibreak: 6, senrin: 7, crackle: 7, strobe: 8, jellyfish: 9, moonjelly: 9, jellyswarm: 9 };
// gilded defaults for fireworkTone (themes.js)
const TONE = {
  willowHead: WILLOW_HEAD,
  willowTrail: CHARCOAL,
  brocadeHead: BROCADE_HEAD,
  brocadeTrail: [2.4, 1.5, 0.55],
  palmHead: [2.6, 1.9, 0.9],
  palmTrail: [2.35, 1.4, 0.5],
  residue: [2.3, 1.55, 0.72],
  rocketHead: ROCKET_HEAD,
  rocketDust: ROCKET_DUST,
  strobe: SILVER,
  jellyBell: [2.4, 2.2, 1.82],
  jellyTrail: [2.3, 1.48, 0.66],
  white: HOT_WHITE,
  gold: GOLD,
  accent: GOLD,
  goldShare: 0,
};

// Show: [launch time, type, u, v, depth behind the tree, scale, colour]
// u, v: where the burst centre sits on screen (NDC, -1..1); every shell is kept fully in frame.
// Colour is a palette index (or omitted for the type's own colour).
// Neighbouring shells differ in shape (ball, tails, ring, cluster, fountain ...).
const SHOW = [
  [0.0, 'peony', -0.48, 0.42, 9, 0.82, 0],
  [1.1, 'chrysanthemum', 0.5, 0.46, 11, 0.86, 1],
  [2.3, 'saturn', -0.08, 0.6, 15, 0.86, 0],
  [3.3, 'strobe', 0.64, 0.26, 9, 0.78],
  [3.9, 'multibreak', -0.64, 0.3, 10, 0.86, 2],
  [5.0, 'ring', -0.34, 0.56, 12, 0.95, 3],
  [5.12, 'peony', 0.34, 0.56, 12, 0.95, 1],
  [6.2, 'jellyfish', -0.7, 0.44, 12, 0.95],
  [7.3, 'senrin', 0.02, 0.62, 13, 0.9, 0],
  [7.7, 'brocade', 0.55, 0.42, 12, 0.95],
  [8.8, 'horsetail', 0.04, 0.5, 15, 1.05, 4],
  [9.35, 'palm', 0.3, 0.64, 14, 0.85],
  [9.9, 'peony', -0.74, 0.22, 10, 0.75, 3],
  [10.1, 'crossette', 0.74, 0.22, 10, 0.75, 1],
  [10.3, 'strobe', -0.36, 0.64, 13, 0.8],
  [10.5, 'saturn', 0.4, 0.62, 13, 0.8, 5],
  [10.7, 'chrysanthemum+crackle', 0.0, 0.66, 16, 0.9, 6],
  [10.9, 'senrin', -0.52, 0.44, 11, 0.85, 2],
  [11.1, 'multibreak', 0.52, 0.44, 11, 0.85, 0],
  [11.45, 'willow', -0.5, 0.5, 13, 1.0],
  [11.6, 'horsetail', 0.5, 0.46, 13, 0.95, 1],
  [11.8, 'willow+crackle', 0.0, 0.58, 16, 1.12],
];
// The fill layer (陪衬): about twice as many shells again, between and around the ones above, so
// the sky stays full: small and mid shells on the left and right edges, high in the sky and far
// behind the tree (depth 20 to 28), low beside the crown, in salvos (齐射, the same shell on both
// sides at once) and chains (连发, one after another up a line). Same entries as SHOW.
// They keep out of the pegasus' path while it crosses (0.5 to 3.5 s: left high early, right high
// late), off the left while the jellyfish hangs there (bursts ~7.4 s), and while 新春快乐 is up
// they stay beside or below the text and the goat (see _clearOfText). When frames run slow they are
// the ones left out (see _watchFrames); the shells in SHOW, the text and the animals never are.
const SHOW_FILL = [];
const FILL_SCALE = 1.2; // all fill shells at once: bigger means more stars, not bigger sparks
{
  let group = 0; // the shells of one salvo or chain share a number, and their kind
  const one = (t, type, u, v, d, s, c, g) => SHOW_FILL.push([t, type, u, v, d, s * FILL_SCALE, c, g]);
  const pair = (t, type, u, v, d, s, c) => {
    group++;
    one(t, type, -u, v, d, s, c, group);
    one(t + 0.05, type, u, v, d, s, c, group);
  };
  const chain = (t, type, pts, d, s, cols, step = 0.16) => {
    group++;
    pts.forEach(([u, v], i) => one(t + i * step, type, u, v, d, s, cols[i % cols.length], group));
  };
  // opening, the pegasus crossing the upper sky
  one(0.1, 'peony', 0.8, 0.14, 18, 0.62, 1);
  one(0.3, 'ring', -0.82, 0.2, 20, 0.6, 2);
  chain(0.8, 'peony', [[0.6, -0.02], [0.7, 0.14], [0.8, 0.3]], 16, 0.5, [1, 0, 1]);
  one(0.9, 'senrin', 0.86, 0.62, 24, 0.6, 3);
  pair(1.6, 'peony', 0.66, -0.05, 15, 0.55, 3);
  one(2.25, 'peony', -0.80, 0.40, 20, 0.58, 2);
  one(2.4, 'strobe', -0.86, 0.6, 24, 0.55);
  one(2.7, 'crossette', -0.6, 0.25, 18, 0.58);
  one(3.1, 'chrysanthemum', 0.7, 0.3, 20, 0.66, 2);
  one(3.35, 'crossette', -0.80, 0.30, 18, 0.62);
  // the sky opens up
  one(3.6, 'ring', 0.0, 0.84, 28, 0.66, 1);
  one(4.2, 'peony', -0.85, 0.08, 16, 0.58, 0);
  pair(4.6, 'strobe', 0.84, 0.66, 24, 0.5);
  one(4.95, 'strobe', 0.86, 0.62, 24, 0.5);
  one(5.15, 'peony', -0.80, 0.05, 16, 0.55, 1);
  one(5.3, 'saturn', 0.78, 0.6, 22, 0.62, 3);
  one(5.6, 'senrin', -0.2, 0.84, 26, 0.55, 1);
  // the jellyfish on the left: the fill goes right and high
  one(6.0, 'peony', 0.72, 0.1, 15, 0.6, 1);
  one(6.5, 'multibreak', 0.86, 0.68, 24, 0.55);
  one(7.0, 'ring', 0.32, 0.84, 26, 0.62, 2);
  one(7.5, 'crossette', 0.82, 0.04, 15, 0.55);
  one(7.80, 'peony', 0.86, 0.20, 18, 0.6, 1);
  pair(8.1, 'peony', 0.45, 0.84, 28, 0.55, 1);
  chain(8.6, 'peony', [[0.86, 0.0], [0.76, 0.18], [0.66, 0.36]], 17, 0.5, [0, 1, 0]);
  // building up to the finale
  one(9.1, 'willow', -0.84, 0.62, 24, 0.62);
  one(9.35, 'strobe', 0.86, 0.66, 24, 0.5);
  one(9.4, 'senrin', 0.84, 0.32, 20, 0.6, 3);
  one(9.60, 'peony', -0.80, 0.10, 16, 0.55, 0);
  one(9.9, 'ring', 0.0, 0.86, 28, 0.6, 1);
  pair(10.25, 'peony', 0.62, 0.0, 14, 0.55, 3);
  pair(10.7, 'strobe', 0.86, 0.7, 24, 0.5);
  one(10.32, 'palm', -0.86, 0.45, 22, 0.62);
  one(10.45, 'chrysanthemum', 0.86, 0.3, 22, 0.62, 2);
  chain(11.0, 'peony', [[-0.32, 0.86], [0, 0.88], [0.32, 0.86]], 28, 0.5, [1, 0, 1], 0.12);
  one(11.05, 'peony', -0.86, 0.2, 18, 0.6, 1);
  pair(11.4, 'crossette', 0.8, 0.22, 18, 0.55);
  one(11.9, 'palm', -0.85, 0.45, 22, 0.62);
  one(12.1, 'palm', 0.85, 0.45, 22, 0.62);
  pair(11.7, 'peony', 0.86, 0.5, 24, 0.55, 1);
  one(12.2, 'ring', 0.0, 0.86, 28, 0.6, 2);
  pair(12.4, 'peony', 0.62, 0.76, 26, 0.55, 1);
  pair(12.8, 'ring', 0.86, 0.12, 20, 0.55, 1); // a salvo framing the text shell's climb
  one(13.05, 'ring', -0.86, 0.12, 20, 0.55, 1); // beside the text shell's burst
  // 新春快乐 and the goat on it: only beside and below
  one(13.6, 'strobe', -0.86, 0.7, 24, 0.5);
  one(13.9, 'strobe', 0.86, 0.7, 24, 0.5);
  pair(14.3, 'willow', 0.82, 0.1, 22, 0.6);
  one(14.9, 'senrin', -0.84, 0.42, 22, 0.55, 3);
  one(15.3, 'crossette', 0.84, 0.42, 22, 0.55);
  pair(15.8, 'peony', 0.7, -0.08, 16, 0.55, 0);
  one(16.2, 'ring', -0.86, 0.74, 24, 0.55, 1);
  one(16.5, 'ring', 0.86, 0.74, 24, 0.55, 1);
  pair(16.9, 'chrysanthemum', 0.8, 0.3, 22, 0.62, 2);
  // the glyphs fall: a last few as the sky clears
  pair(17.6, 'peony', 0.55, 0.8, 26, 0.6, 1);
  one(18.2, 'saturn', 0.0, 0.84, 28, 0.62, 3);
  pair(18.5, 'strobe', 0.85, 0.2, 22, 0.5);
  SHOW_FILL.sort((a, b) => a[0] - b[0]);
}
const FILL_GAIN = 0.9;
// Frame guard for the fill layer: over the last FT_WINDOW s, frames slower than FT_SLOW ms on
// average drop one step (every other fill shell, then none), at most one step per FT_WINDOW;
// below FT_OK ms for FT_BACK s it steps back up.
const FT_WINDOW = 0.5;
const FT_SLOW = 20;
const FT_OK = 17.5;
const FT_BACK = 1.0;
const SHOW_TEXT_AT = 12.9;
const SHOW_TEXT_FLIGHT = 1.3;
const SHOW_TEXT = '新春快乐';
// Countdown: 三 二 一 in glyph sparks (the text firework's font), 1 s each; the strokes merge
// from one numeral into the next. The shader's FLY / MORPH / BURST match these timings.
const COUNTDOWN_DIGITS = ['三', '二', '一'];
const COUNTDOWN_BURST = 3.0; // the 1 bursts here: start the show now
const COUNTDOWN_TAIL = 2.0; // the burst sparks fade out over this
const CD_FIT = 0.9; // widest a later numeral may be, as a fraction of the width of 三
const CD_FIT_Y = 0.55; // its height shrinks by fit^this (keeps the brush stroke's body)
// Then each numeral's width (only the width: stroke thickness and height stay): 三 as it is, 二
// 18% wider (both strokes 18% longer, the short-over-long proportion kept), 一 at 75% of its width.
// Spark counts follow the ink (CD_SPARKS), so 一 is not packed tighter for being narrower nor 二
// thinned out for being wider: the cloud carries the most any numeral needs, and the sparks a
// numeral has no room for fade out while flowing into it (and back in for the next one).
const CD_WIDTH = [1, 1.18, 0.75];
const CD_SPARKS = CD_WIDTH; // share of the base count shown in each numeral
// Lights down for the countdown: the tree dims to TREE_DIM over DIM_IN, and comes back over DIM_OUT
// from the burst of 一.
const TREE_DIM = 0.22; // shader factor; reads as about 40% on screen (bloom and display gamma lift it)
const DIM_IN = 0.7;
const DIM_OUT = 0.8;
// Phones on their side (short landscape, under 500 CSS px high): the crown fills the height, so
// the text firework goes as high as the goat standing on it allows (its head LAND_HEAD below the
// top of the view, in NDC), at LAND_TEXT_H of the view height, and
// the tree dims to LAND_TEXT_DIM while the greeting is up (the glyphs reach into the crown).
const LAND_HEAD = 0.85; // the head check (animals.js) does not count the horns: 0.85 keeps their tips ~6% clear
const LAND_TEXT_H = 0.19; // text height as a fraction of 2 (NDC span): about 9.5% of the view
const LAND_GOAT = 1.36; // goat feet + head above the text centre, in text heights (animals.js)
const LAND_TEXT_DIM = 0.5;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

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

// The figure 9, t from 0 to 1 along its stroke at an even pace: the loop from its right side round,
// then the tail down and in. About 0.4 wide and 0.76 high, centred.
function nine(t) {
  const R = 0.19;
  const cy = 0.19;
  const loop = 0.68; // the loop's share of the stroke
  if (t < loop) {
    const a = (t / loop) * Math.PI * 2;
    return [Math.cos(a) * R, cy + Math.sin(a) * R];
  }
  const u = (t - loop) / (1 - loop);
  const v = 1 - u;
  // a curve from the loop's right side, straight down at first
  return [v * v * R + 2 * u * v * R + u * u * -0.06, v * v * cy + 2 * u * v * -0.22 + u * u * -0.38];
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
    this.capacity = this._poolCapacity = Math.max(2000, capacity | 0);
    this.dpr = dpr;
    this.density = density;
    this._rand = mulberry32(seed ?? (Math.random() * 2 ** 31) | 0);
    this.palette = GILDED_PALETTE.map((c) => c.slice());
    this.tone = { ...TONE };
    this.textColors = [TEXT_GOLD, TEXT_WHITE];

    this.geometry = this._makePool();

    this.uniforms = {
      u_time: { value: 0 },
      u_pixelScale: { value: 800 },
      u_res: { value: new THREE.Vector2(1280, 720) },
      u_g: { value: GRAVITY },
      u_gain: { value: 1 },
      u_px: { value: new THREE.Vector4() },
      u_txA: { value: new THREE.Vector3(...TEXT_GOLD) },
      u_txB: { value: new THREE.Vector3(...TEXT_WHITE) },
      u_txHot: { value: new THREE.Vector3(...TEXT_HOT) },
      u_txEmber: { value: new THREE.Vector3(...TEXT_EMBER) },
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
    this.object = new THREE.Points(this.geometry, this.material);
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
    this._showText = null;
    this._thin = 0;
    this._thinAt = -Infinity;
    this._okFor = 0;
    this._fillSkipped = 0;
    this._ftWin = [];
    this._ftSum = 0;
    this._ftAvg = 0;
    this._wallLast = null;
    this._clobbered = 0;
    // false: the frame guard never thins the fill layer (?fwguard=0, for measuring the full show)
    this.frameGuard = !(typeof location !== 'undefined' && /[?&]fwguard=0\b/.test(location.search));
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
    this._tc = new THREE.Vector3();
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._jView = new THREE.Vector3();
    this._jVel = new THREE.Vector3();
    this._fonts = new Map();
    this.fontReady = this.preloadFont(SHOW_TEXT);
    this._cd = null; // countdown cloud, built once the font is in
    this._cdStart = null;
    // build the countdown once its brush font is in, so the first count never uses a stand-in
    this._ensureFont(COUNTDOWN_DIGITS.join(''), COUNTDOWN_FONT).then(() => setTimeout(() => this._countdownCloud(COUNTDOWN_DIGITS, this._cdCount()).catch(() => {}), 200));
  }

  // ------------------------------------------------------------------ public API

  setDpr(dpr) {
    this.dpr = dpr;
    this._applyDpr();
  }

  setQuality({ capacity, density }) {
    this.density = density;
    this._poolCapacity = capacity;
  }

  // Star colours of the shells. A theme's own list (THEMES[id].fireworks) also brings its special
  // looks and text colours (fireworkTone, textColors); `theme` (an id or a theme object) names it
  // directly.
  setPalette(colors, theme) {
    const t = typeof theme === 'string' ? THEMES[theme] : theme || Object.values(THEMES).find((x) => x.fireworks === colors) || (colors ? null : THEMES.gilded);
    const list = (colors || t?.fireworks || []).map((c) => this._toColor(c)).filter(Boolean);
    this.palette = list.length ? list : GILDED_PALETTE.map((c) => c.slice());
    if (t || !colors) {
      this.tone = { ...TONE, ...(t?.fireworkTone || {}) };
      const tc = t?.textColors;
      this.textColors = tc?.length >= 2 ? [tc[0].slice(), tc[1].slice()] : [TEXT_GOLD, TEXT_WHITE];
      this._vivid = !!t?.vivid;
      this._bag = [];
      this._textWarm = !t || t.id === 'gilded';
      this._applyTextColors();
    }
  }

  // Push the theme's text colours to the shaders: glyph sparks already in the sky (themed ones
  // are coloured from these uniforms), the countdown numerals and the burst of 一 follow a theme
  // change at whatever stage they are, easing over about half a second like the tree.
  _applyTextColors() {
    const [a, b] = this.textColors;
    const [hot, ember] = textTone(a, b, this._textWarm !== false);
    this._txGoal = [a, b, hot, ember].map((c) => new THREE.Vector3(...c));
    this._cdCol = this._cdExplicit ? this._cdCol : a;
  }

  _easeTextColors(dt) {
    const G = this._txGoal;
    if (!G) return;
    const U = this.uniforms;
    const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1;
    const list = [U.u_txA.value, U.u_txB.value, U.u_txHot.value, U.u_txEmber.value];
    let done = true;
    list.forEach((v, i) => {
      v.lerp(G[i], k);
      if (v.distanceToSquared(G[i]) > 1e-6) done = false;
      else v.copy(G[i]);
    });
    if (this._cd && !this._cdExplicit) {
      this._cd.uniforms.u_colA.value.copy(U.u_txA.value);
      this._cd.uniforms.u_colB.value.copy(U.u_txB.value);
    }
    if (done) this._txGoal = null;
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
    this._watchFrames();
    if (this._txGoal) this._easeTextColors(Math.min(0.1, time - this.now));
    this.now = time;
    // The density applies to new sparks. Replace the buffer only once its sparks have faded.
    if (this._poolCapacity !== this.capacity && time > this._busyUntil && !this.showPlaying) {
      this.geometry.dispose();
      this.capacity = this._poolCapacity;
      this.geometry = this.object.geometry = this._makePool();
      this._cursor = this._rangeStart = this._high = 0;
    }
    if (camera) {
      this._camera = camera;
      this._camPos.setFromMatrixPosition(camera.matrixWorld);
      if (pixelScale) {
        const bh = pixelScale * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        this.uniforms.u_res.value.set(bh * camera.aspect, bh);
      }
    }
    if (pixelScale) this.uniforms.u_pixelScale.value = pixelScale;
    if (this._cdStart !== null) this._cdFrame();
    if (this._dimmer) this._dimmer.value = this.treeDim;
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
    const vEnd = this._rocket(from, to, this.now + delay, T, gain, type === 'palm' || type === 'horsetail');
    this._fire('launch', { position: from.clone(), to: to.clone(), delay, flight: T, type, ambient: !!opts.ambient, minor: !!opts.minor });
    const info = this._burstAt(to, type, {
      minor: !!opts.minor,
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
    const land = !opts.center && !opts.height && this._shortLand(cam);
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
    const burstInfo = { position: centre.clone(), type: 'text', scale: 1, delay: tBurst - this.now, distance: dist, fallAt: TEXT_FLY + TEXT_HOLD, life: TEXT_FLY + TEXT_HOLD + 0.45 + TEXT_FALL };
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
      height = Math.min(visH * (land ? LAND_TEXT_H / 2 : 0.155), (2 * dist * tanH * asp * wFrac) / (g.wPx / g.hPx), 3.2);
    }
    if (land) this._textDim = { at: tBurst, end: tBurst + TEXT_FLY + TEXT_HOLD + 0.2 };
    const s = height / g.hPx;
    burstInfo.width = g.wPx * s;
    burstInfo.height = height;
    const spacing = g.step * s;
    const size = clamp(spacing * 0.85, 0.03, 0.07);
    const colA = opts.colors?.[0] ? this._toColor(opts.colors[0]) : this.textColors[0];
    const colB = opts.colors?.[1] ? this._toColor(opts.colors[1]) : this.textColors[1];
    // sparks in the theme's own text colours are coloured on the GPU (see _applyTextColors)
    const themed = !opts.colors?.[0] && !opts.colors?.[1];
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
      if (themed) {
        S.r = m;
        S.g = gain;
        S.b = -1;
      } else {
        S.r = (colA[0] + (colB[0] - colA[0]) * m) * gain;
        S.g = (colA[1] + (colB[1] - colA[1]) * m) * gain;
        S.b = (colA[2] + (colB[2] - colA[2]) * m) * gain;
      }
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
    // A light glitter shell in the text colour around the text so the reveal still reads as a firework.
    const c = this._ctx(centre, tBurst, Math.max(0.6, halfW / 5.2), [colA, HOT_WHITE], 0.5 * gain, false, null, 0.55);
    this._textAccent(c, halfW * 1.15, colA);
    this._flash(c, colA, 1.1);
    this._flush();
    return tBurst - this.now + TEXT_FLY + TEXT_HOLD + 0.45 + TEXT_FALL;
  }

  // 三·二·一 in glyph sparks: a small burst forms 三, the sparks flow along the strokes into 二,
  // then merge into 一, and at COUNTDOWN_BURST the 一 bursts like a shell (start the show then).
  // The numerals keep their place on screen (upper middle, sized to the view) while the camera
  // moves.
  // opts: { density (default: the layer's), distance (world distance of the digit plane), colors }.
  // Resolves to the seconds until the burst (0 if the glyphs could not be made).
  async countdown(opts = {}) {
    const cd = await this._countdownCloud(COUNTDOWN_DIGITS, this._cdCount(opts.density));
    if (!cd) return 0;
    const colA = opts.colors?.[0] ? this._toColor(opts.colors[0]) : this.textColors[0];
    const colB = opts.colors?.[1] ? this._toColor(opts.colors[1]) : this.textColors[1];
    this._cdCol = colA;
    this._cdExplicit = !!(opts.colors?.[0] || opts.colors?.[1]);
    cd.uniforms.u_colA.value.set(...colA);
    cd.uniforms.u_colB.value.set(...colB);
    this._cdDist = opts.distance || 0;
    this._cdStart = this.now;
    this._cdBurst = false;
    this._cdFrame();
    return COUNTDOWN_BURST;
  }

  stopCountdown() {
    this._cdStart = null;
    if (this._cd) {
      this._cd.uniforms.u_cd.value = -1;
    }
  }

  // Brightness factor for the tree during the countdown (1 = normal): down to TREE_DIM while the
  // numerals are up, back to 1 within DIM_OUT of the burst. bindDimmer() hands over a uniform
  // ({ value }) that update() keeps at this value.
  get treeDim() {
    let k = 1;
    const t = this.countdownTime;
    if (t >= 0) k = 1 - (1 - TREE_DIM) * smooth(0, DIM_IN, t) * (1 - smooth(COUNTDOWN_BURST, COUNTDOWN_BURST + DIM_OUT, t));
    const D = this._textDim;
    if (D) {
      if (this.now > D.end + 1) this._textDim = null;
      else k *= 1 - (1 - LAND_TEXT_DIM) * smooth(D.at - 0.2, D.at + 0.5, this.now) * (1 - smooth(D.end, D.end + 1, this.now));
    }
    return k;
  }

  bindDimmer(uniform) {
    this._dimmer = uniform || null;
  }

  get countdownPlaying() {
    return this._cdStart !== null;
  }

  // Seconds since the countdown started on the layer's clock (-1: none). Follow this rather than
  // a wall-clock timer: the scene clock is what the digits are drawn on.
  get countdownTime() {
    return this._cdStart === null ? -1 : this.now - this._cdStart;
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
    // The script sets when, where and how big; the kinds are dealt anew for every show, so no two
    // shows are alike. The jellyfish (it needs its place), the crackling finale and salvos and
    // chains (one kind together) keep to the script's grouping.
    const main = this._typeDeck(OTHERS);
    const fill = this._typeDeck(OTHERS.filter((t) => t !== 'crackle'));
    const kind = (it, deal) => (it[1] === 'jellyfish' || it[1].includes('+') ? it[1] : deal());
    for (const it of SHOW) {
      this._enqueue({ at: t0 + it[0], show: true, kind: 'shell', type: kind(it, main), u: it[2], v: it[3], d: it[4], scale: it[5], color: it[6] });
    }
    let n = 0;
    const groups = new Map();
    for (const it of SHOW_FILL) {
      const g = it[7] ?? it;
      if (!groups.has(g)) groups.set(g, kind(it, fill));
      this._enqueue({ at: t0 + it[0], show: true, fill: true, n: n++, kind: 'shell', type: groups.get(g), u: it[2], v: it[3], d: it[4], scale: it[5], color: it[6] });
    }
    const text = opts.text || SHOW_TEXT;
    this._enqueue({ at: t0 + SHOW_TEXT_AT, show: true, kind: 'text', text, textOptions: opts.textOptions });
    // where the text will stand (see _clearOfText): its burst and the length of the line
    this._showText = { burst: t0 + SHOW_TEXT_AT + SHOW_TEXT_FLIGHT, len: Math.max(1, [...text].length), custom: !!opts.textOptions };
    this._thin = 0;
    this._fillSkipped = 0;
    this._showEnd = t0 + duration;
    return duration;
  }

  stopShow() {
    this._queue = this._queue.filter((it) => !it.show);
    this._showEnd = -Infinity;
    this._showText = null;
  }

  // Seconds until the show's text shell bursts (null: no show, or it has burst a while ago).
  get showTextIn() {
    const T = this._showText;
    const s = T ? T.burst - this.now : null;
    return s !== null && s > -5 ? s : null;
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
      overwritten: this._clobbered, // live sparks a wrapping ring buffer wrote over (0: big enough)
      thin: this._thin, // frame guard step: 0 every fill shell, 1 every other, 2 none
      fillSkipped: this._fillSkipped, // fill shells left out by the frame guard this show
      frameMs: +this._ftAvg.toFixed(2),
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
    if (it.fill && (this._thin >= 2 || (this._thin === 1 && it.n % 2))) {
      this._fillSkipped++;
      return;
    }
    const scale = it.scale * this._fitScale();
    let u = it.u;
    let v = it.v + this._skyLift();
    if (it.fill) {
      const p = this._clearOfText(u, v, it.d, scale, it.at + 1.3);
      if (!p) {
        this._fillSkipped++;
        return;
      }
      [u, v] = p;
    }
    const to = this._framedPos(u, v, it.d, scale, new THREE.Vector3());
    const colors = it.color === undefined ? undefined : [this.palette[it.color % this.palette.length]];
    this.launch({ to, type: it.type, scale, colors, delay, gain: it.fill ? FILL_GAIN : 1, minor: !!it.fill });
  }

  // A fill shell bursting while 新春快乐 is up (from a second before its burst until it falls)
  // keeps out of the text and the goat standing on it: moved beside the text if the view has room
  // there, else below it, else left out (null). Returns [u, v] (NDC).
  _clearOfText(u, v, d, scale, burstAt) {
    const T = this._showText;
    const cam = this._camera;
    if (!T || T.custom || !cam || burstAt < T.burst - 1 || burstAt > T.burst + TEXT_FLY + TEXT_HOLD + 0.4) return [u, v];
    this._frame();
    const asp = this._aspect;
    const tan = this._tanHalf;
    const c = this._textCentre(cam, this._tc).project(cam);
    const land = this._shortLand(cam);
    // text height in NDC (2 = the view), as text() sizes it; glyphs about 1.08 of the height wide
    const dist = this._camPos.distanceTo(TREE);
    const ratio = 1.08 * T.len;
    const h = Math.min(land ? LAND_TEXT_H : 0.31, (2 * asp * (asp < 0.8 ? 0.68 : 0.8)) / ratio, 3.2 / (dist * tan));
    const hw = (h * ratio) / 2 / asp + 0.05;
    const bottom = c.y - h / 2 - 0.05;
    const top = c.y + h * (LAND_GOAT + 0.2); // the goat's head
    const ry = (BURST_R * scale) / ((this._camDistH + d) * tan);
    const rx = ry / asp;
    const clear = (uu, vv) => Math.abs(uu - c.x) >= hw + rx || vv + ry <= bottom || vv - ry >= top;
    if (clear(u, v)) return [u, v];
    const side = Math.sign(u - c.x) || 1;
    const us = c.x + side * (hw + rx);
    if (Math.abs(us) <= 0.95 - rx) return [us, v];
    const vb = bottom - ry;
    if (vb >= -0.3) return [u, vb];
    return null;
  }

  // Frame guard (see FT_SLOW): the mean frame time over the last FT_WINDOW s of wall-clock time.
  _watchFrames() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = now - (this._wallLast ?? now);
    this._wallLast = now;
    const W = this._ftWin;
    // a hidden tab or a stall is no measure of the frame rate
    if (!(dt > 0) || dt > 250) {
      W.length = 0;
      this._ftSum = 0;
      return;
    }
    W.push(now, dt);
    this._ftSum += dt;
    while (W.length > 2 && now - W[0] > FT_WINDOW * 1000) {
      this._ftSum -= W[1];
      W.splice(0, 2);
    }
    const n = W.length / 2;
    this._ftAvg = this._ftSum / n;
    if (now - W[0] < FT_WINDOW * 800 || !this.showPlaying || this.frameGuard === false) return;
    if (this._ftAvg > FT_SLOW) {
      this._okFor = 0;
      if (this._thin < 2 && now - this._thinAt > FT_WINDOW * 1000) {
        this._thin++;
        this._thinAt = now;
        console.log(`[glt] show: frames at ${this._ftAvg.toFixed(1)} ms, fill shells ${this._thin === 1 ? 'halved' : 'off'}`);
      }
    } else if (this._ftAvg < FT_OK && this._thin > 0) {
      this._okFor += dt;
      if (this._okFor > FT_BACK * 1000) {
        this._thin--;
        this._okFor = 0;
        this._thinAt = now;
        console.log(`[glt] show: frames at ${this._ftAvg.toFixed(1)} ms, fill shells ${this._thin === 1 ? 'halved' : 'back'}`);
      }
    } else this._okFor = 0;
  }

  _ambientShell() {
    this._frame();
    const r = this._rand;
    const ang = Math.atan2(this._fwd.z, this._fwd.x) + (r() - 0.5) * 1.9;
    const R = 35 + 25 * r();
    const to = new THREE.Vector3(Math.cos(ang) * R, 5.5 + 6 * r(), Math.sin(ang) * R);
    const type = this._randomType(true);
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
    let v = top < 0.62 ? Math.min(top + 0.18, 0.76) : 0.55;
    // short landscape: as high as the goat's headroom allows (see LAND_HEAD)
    if (this._shortLand(cam)) v = LAND_HEAD - LAND_GOAT * LAND_TEXT_H;
    const o = this._tmpA.setFromMatrixPosition(cam.matrixWorld);
    const dir = this._tmpB.set(0, v, 0.5).unproject(cam).sub(o).normalize();
    return out.copy(o).addScaledVector(dir, o.distanceTo(TREE));
  }

  // A phone on its side: landscape and under 500 CSS px high (experience.js shortLand).
  _shortLand(cam = this._camera) {
    if (!cam || cam.aspect <= 1) return false;
    return this.uniforms.u_res.value.y / Math.max(this.dpr, 0.5) < 500;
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

  _makePool() {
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
    return geo;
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
    const hi = this._high;
    const i0 = this._reserve(n);
    const a = this.array;
    const t0 = S.t0 - this._epoch;
    const tNow = this.now - this._epoch;
    for (let s = 0; s < n; s++) {
      const o = (i0 + s) * STRIDE;
      if (i0 + s < hi && a[o + 23] + a[o + 10] + a[o + 15] > tNow) this._clobbered++;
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

  // A many-coloured theme (themes.js vivid): the hues dealt like cards, so none comes round again
  // before the others have had their turn (silver, the last, is left to the strobes and partners).
  _dealHue(not) {
    if (!this._bag.length) {
      this._bag = this.palette.slice(0, 6);
      for (let i = this._bag.length - 1; i > 0; i--) {
        const j = Math.floor(this._rand() * (i + 1));
        [this._bag[i], this._bag[j]] = [this._bag[j], this._bag[i]];
      }
    }
    const i = this._bag.findIndex((c) => c !== not && c !== this._lastHue);
    const c = this._bag.splice(Math.max(0, i), 1)[0];
    this._lastHue = c;
    return c;
  }

  // the shells with a look of their own (willow, brocade, palm, jellyfish) take the shell's hues too
  _varyTone([a, b]) {
    const w = this.tone.white;
    const mix = (c, d, k) => c.map((v, i) => v + (d[i] - v) * k);
    Object.assign(this.tone, {
      willowHead: mix(a, w, 0.25), willowTrail: a, brocadeHead: mix(b, w, 0.35), brocadeTrail: a,
      palmHead: mix(b, w, 0.2), palmTrail: a, jellyBell: mix(b, w, 0.25), jellyTrail: a,
      residue: mix(a, w, 0.15), accent: b,
    });
  }

  _pickColor(not) {
    if (this._vivid) return this._dealHue(not);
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

  // [main, second]. The second is now and then the theme's gold accent (fireworkTone.goldShare),
  // else another theme colour; a main colour that is not white gets the theme's white more often.
  _colors(list) {
    const a = list?.[0] != null ? this._toColor(list[0]) : null;
    const b = list?.[1] != null ? this._toColor(list[1]) : null;
    const main = a || this._pickColor();
    if (b) return [main, b];
    const r = this._rand();
    const T = this.tone;
    if (r < T.goldShare) return [main, T.gold];
    if (T.goldShare > 0 && r < T.goldShare + 0.35) return [main, T.white];
    return [main, this._pickColor(main)];
  }

  // The kind of the next shell set off by itself (see RUN): the tapped ones and the far ones each
  // have their own run, so what goes up in the distance never uses up a turn of the taps.
  _randomType(far = false) {
    return far ? (this._farRun ||= this._run())() : (this._tapRun ||= this._run())();
  }

  // Deals the 13 other kinds like cards, but never one of the last six dealt (with the three
  // jellyfish between them: ten in a row all differ), nor, if it can, the look of the shell before.
  _run() {
    const recent = [];
    let deck = [];
    let last = -1;
    let n = 0;
    let jelly = 0;
    return () => {
      if (JELLY_AT.includes(n++ % RUN)) {
        last = LOOK.jellyfish;
        return JELLIES[jelly++ % JELLIES.length];
      }
      const ok = (t) => !recent.includes(t);
      if (!deck.some(ok)) deck.push(...this._shuffle(OTHERS));
      let i = deck.findIndex((t) => ok(t) && LOOK[t] !== last);
      if (i < 0) i = deck.findIndex(ok);
      const t = deck.splice(i, 1)[0];
      last = LOOK[t];
      recent.push(t);
      if (recent.length > RUN - JELLY_AT.length - 1) recent.shift();
      return t;
    };
  }

  _shuffle(list) {
    const deck = list.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(this._rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // The show's kinds, dealt like cards: every type has its turn before one comes round again, and
  // never one of the same look as the shell before it.

  _typeDeck(types) {
    let deck = [];
    let last = -1;
    return () => {
      if (!deck.length) deck = this._shuffle(types);
      const i = deck.findIndex((t) => LOOK[t] !== last);
      const t = deck.splice(Math.max(0, i), 1)[0];
      last = LOOK[t];
      return t;
    };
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
      t = this._randomType();
      if (!type && t !== 'crackle' && this._rand() < 0.12) crackle = true;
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
    this._col(S, this.tone.rocketHead, gain);
    S.n = 1 + (heavy ? 56 : 40);
    S.trail = heavy ? 0.8 : 0.55;
    S.size = heavy ? 0.06 : 0.046;
    S.flick = 0.55;
    this._aux(S, this.tone.rocketDust, gain, 0.6);
    this._emit(S);
    // steady thin tail under the glitter
    S.mode = M_STREAK;
    this._col(S, this.tone.rocketDust, gain * (heavy ? 0.6 : 0.45));
    S.n = 8;
    S.trail = heavy ? 0.42 : 0.3;
    S.size = heavy ? 0.05 : 0.038;
    S.flick = -1;
    S.x0 = S.x1 = S.x2 = S.x3 = 0;
    this._emit(S);
    return this._vEnd.set(S.vx * e, S.vy * e - (GRAVITY * gs * (1 - e)) / k, S.vz * e);
  }

  // Burst flash: a brief, soft glint plus a faint glow of the lit smoke. Both sprites are capped
  // in screen size (aX.x, CSS px), so a near burst or a zoomed-in camera never turns the flash
  // into a large white blob.
  _flash(c, col, strength = 1) {
    const S = this._spec(c.t0);
    S.mode = M_FLASH;
    S.px = c.x;
    S.py = c.y;
    S.pz = c.z;
    const m = 0.3 * strength * c.gain;
    S.r = (col[0] * 0.55 + HOT_WHITE[0] * 0.45) * m;
    S.g = (col[1] * 0.55 + HOT_WHITE[1] * 0.45) * m;
    S.b = (col[2] * 0.55 + HOT_WHITE[2] * 0.45) * m;
    S.life = 0.16;
    S.size = 2.2 * c.scale;
    S.x0 = 26;
    this._emit(S);
    S.r *= 0.12;
    S.g *= 0.12;
    S.b *= 0.12;
    S.life = 0.5;
    S.size = 6 * c.scale;
    S.x0 = 56;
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
    // vivid: every shell its own hues, the script's too
    const cols = this._colors(this._vivid && !o.explicit ? undefined : o.colors);
    if (this._vivid) this._varyTone(cols);
    const c = this._ctx(pos, t0, o.scale, cols, o.gain, o.crackle, o.inherit);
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
      case 'saturn':
        life = this._saturn(c);
        break;
      case 'senrin':
        life = this._senrin(c);
        break;
      case 'multibreak':
        life = this._multibreak(c);
        break;
      case 'horsetail':
        life = this._horsetail(c);
        break;
      case 'jellyfish':
        life = this._jellyfish(c);
        break;
      case 'moonjelly':
        life = this._moonJelly(c);
        break;
      case 'jellyswarm':
        life = this._jellySwarm(c);
        break;
      default:
        life = this._peony(c);
    }
    const distance = pos.distanceTo(this._camPos);
    // minor: a fill shell of the show (main.js plays it softer and gives way to the main ones)
    this._fire('burst', { position: pos.clone(), type, scale: o.scale, delay: o.delay, distance, ambient: !!o.ambient, minor: !!o.minor, life, crackle: !!o.crackle });
    if (c.crackleAt < Infinity) {
      this._fire('crackle', { position: pos.clone(), delay: o.delay + c.crackleAt, distance, ambient: !!o.ambient, minor: !!o.minor, type, scale: o.scale, life: life - c.crackleAt });
    }
    return { life };
  }

  // 牡丹: a crisp round ball of stars, hardly any tail (the tailed look is the chrysanthemum's).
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
      S.n = 3;
      S.trail = 0.07;
      S.size = 0.056 * c.sz;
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
        S.n = 3;
        S.trail = 0.06;
        S.size = 0.05 * c.sz;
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
      residue: isCool(col) && !this._vivid ? SILVER_DUST : this.tone.residue,
      life: [2.2 * Math.pow(c.scale, 0.25), 2.6 * Math.pow(c.scale, 0.25)],
      sparks: 14,
      period: 0.8,
      size: 0.05,
      gs: 0.5,
      flick: 0.55,
      droop: 0.3,
      // 菊: the long continuous tails are what tell it from the peony and the brocade
      streak: { n: 12, trail: 1.0, size: 0.036, gain: 0.55 },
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
      head: c.explicit ? c.colors[0] : this.tone.willowHead,
      headGain: 0.85,
      residue: c.explicit ? c.colors[0] : this.tone.willowTrail,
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
    this._flash(c, this.tone.accent, 0.8);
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
      head: c.explicit ? c.colors[0] : this.tone.brocadeHead,
      headGain: 1,
      residue: c.explicit ? c.colors[0] : this.tone.brocadeTrail,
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
    this._flash(c, this.tone.accent, 0.9);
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
      head: c.explicit ? c.colors[0] : this.tone.palmHead,
      headGain: 1,
      residue: c.explicit ? c.colors[0] : this.tone.palmTrail,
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
    this._flash(c, this.tone.accent, 1.1);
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
    const col = isCool(c.colors[0]) ? this.tone.strobe : c.colors[0];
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
    const col = c.colors[0] && isCool(c.colors[0]) ? c.colors[0] : this.tone.strobe;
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
    this._flash(c, this.tone.strobe, 0.9);
    return life;
  }

  // 土星: a small dense ball with a wide tilted ring round it, in the second colour.
  _saturn(c) {
    const r = this._rand;
    const R = 4.3 * c.scale;
    const k = 2.7;
    const [col, col2] = c.colors;
    const d = this._d;
    let life = 0;
    const q = this._randomQuat();
    const n = this._count(110, c);
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.04, d);
      const S = this._spec(c.t0);
      this._place(S, c, d, R * 0.46 * k * (1 + 0.03 * this._normal()), k);
      this._col(S, col, c.gain);
      S.life = (1.7 + 0.3 * r()) * Math.pow(c.scale, 0.25);
      S.n = 3;
      S.trail = 0.07;
      S.size = 0.05 * c.sz;
      S.gs = 0.5;
      this._emit(S);
      life = Math.max(life, S.life);
      if (c.crackle && r() < 0.5) this._crackleFrom(S, c);
    }
    // the ring: tilted well away from the view, rolled a little, so it reads as a flat ellipse
    // crossing the ball
    const view = this._tmpA.set(c.x, c.y, c.z).sub(this._camPos).normalize();
    const side = this._tmpB.set(-view.z, 0, view.x).normalize();
    const tilt = 1.15 + 0.25 * r();
    const nrm = this._w.copy(view).multiplyScalar(Math.cos(tilt)).add(this._p.set(0, Math.sin(tilt), 0));
    nrm.addScaledVector(side, (r() - 0.5) * 0.7).normalize();
    const u = this._u.copy(side).addScaledVector(nrm, -side.dot(nrm)).normalize();
    const w = this._p.copy(nrm).cross(u).normalize();
    const m = this._count(80, c, 1.1);
    const ringCol = col2 === col ? this.tone.white : col2;
    const phase = r() * Math.PI * 2;
    for (let i = 0; i < m; i++) {
      const th = phase + (i / m) * Math.PI * 2;
      d.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th));
      const S = this._spec(c.t0);
      this._place(S, c, d, R * 1.12 * k * (1 + 0.012 * this._normal()), k);
      this._col(S, ringCol, c.gain);
      S.life = (1.85 + 0.25 * r()) * Math.pow(c.scale, 0.25);
      S.n = 4;
      S.trail = 0.14;
      S.size = 0.05 * c.sz;
      S.gs = 0.5;
      this._emit(S);
      life = Math.max(life, S.life);
    }
    this._flash(c, col);
    return life;
  }

  // 千轮: the shell breaks into a cluster of small pellets that pop one after another into little
  // round flowers (with a crackle), filling a patch of sky with blossoms.
  _senrin(c) {
    const r = this._rand;
    const [col, col2] = c.colors;
    const nb = Math.max(7, Math.round(15 * Math.pow(c.scale, 0.8) * Math.sqrt(c.density)));
    const per = Math.max(8, Math.round(14 * Math.sqrt(c.density)));
    const k = 2.2;
    const R = 4.0 * c.scale;
    const q = this._randomQuat().clone();
    const d = this._d;
    const e = this._u;
    const p = this._cp;
    const C = this._C;
    let life = 0;
    for (let b = 0; b < nb; b++) {
      this._sphereDir(b, nb, q, 0.12, d);
      const tp = 0.38 + (0.85 * (b + r())) / nb;
      // the pellet: a faint short spark until it pops
      const S = this._spec(c.t0);
      this._place(S, c, d, R * k * (0.75 + 0.5 * r()), k);
      this._col(S, this.tone.rocketDust, c.gain * 0.35);
      S.life = tp;
      S.n = 3;
      S.trail = 0.1;
      S.size = 0.03 * c.sz;
      S.gs = 0.5;
      S.flick = 0.5;
      this._emit(S);
      this._posAt(S, tp, p);
      if (tp < c.crackleAt) c.crackleAt = tp;
      // the flower
      const fc = b % 3 === 2 ? col2 : col;
      const pr = (0.95 + 0.3 * r()) * c.scale;
      for (let i = 0; i < per; i++) {
        this._sphereDir(i, per, this._randomQuat(), 0.08, e);
        const sp = pr * 3.4 * (1 + 0.05 * this._normal());
        C.px = p.x;
        C.py = p.y;
        C.pz = p.z;
        C.vx = e.x * sp;
        C.vy = e.y * sp;
        C.vz = e.z * sp;
        C.k = 3.4;
        C.gs = 0.45;
        C.r = fc[0] * c.gain;
        C.g = fc[1] * c.gain;
        C.b = fc[2] * c.gain;
        C.life = 0.75 + 0.3 * r();
        C.mode = M_STREAK;
        C.seed = r();
        C.n = 3;
        C.trail = 0.08;
        C.size = 0.042 * c.sz;
        C.flick = 0.3;
        C.x0 = C.x1 = C.x2 = C.x3 = 0;
        C.t0 = c.t0 + tp;
        this._emit(C);
        life = Math.max(life, tp + C.life);
      }
      // a small pop of light
      C.mode = M_FLASH;
      C.r = (fc[0] * 0.5 + HOT_WHITE[0] * 0.5) * 0.22 * c.gain;
      C.g = (fc[1] * 0.5 + HOT_WHITE[1] * 0.5) * 0.22 * c.gain;
      C.b = (fc[2] * 0.5 + HOT_WHITE[2] * 0.5) * 0.22 * c.gain;
      C.vx = C.vy = C.vz = 0;
      C.k = 1;
      C.n = 1;
      C.trail = 0;
      C.life = 0.14;
      C.size = 0.9 * c.scale;
      C.x0 = 16;
      C.t0 = c.t0 + tp;
      this._emit(C);
    }
    this._flash(c, col, 0.5);
    return life;
  }

  // 子母: a shell of bold stars, each of which blooms again into a small flower of the second
  // colour about halfway out.
  _multibreak(c) {
    const r = this._rand;
    // few mothers, far apart, so every small flower stands on its own
    const n = Math.max(7, Math.round(12 * Math.pow(c.scale, 0.8) * Math.sqrt(c.density)));
    const kids = Math.max(8, Math.round(13 * Math.sqrt(c.density)));
    const k = 1.9;
    const R = 4.3 * c.scale;
    const [col, col2] = c.colors;
    const kidCol = col2 === col ? this.tone.white : col2;
    const q = this._randomQuat().clone();
    const d = this._d;
    const e = this._w;
    let life = 0;
    let firstSplit = Infinity;
    for (let i = 0; i < n; i++) {
      this._sphereDir(i, n, q, 0.07, d);
      const speed = R * k * (1 + 0.05 * this._normal());
      const lifeI = (2.0 + 0.3 * r()) * Math.pow(c.scale, 0.25);
      const split = 0.62 + 0.12 * r();
      firstSplit = Math.min(firstSplit, split);
      const kick = 2.9 * c.scale;
      const kq = this._randomQuat();
      for (let ch = 0; ch < kids; ch++) {
        const S = this._spec(c.t0);
        this._place(S, c, d, speed, k);
        S.mode = M_CROSS;
        this._col(S, ch === 0 ? col : kidCol, c.gain);
        S.life = lifeI;
        S.n = ch === 0 ? 6 : 3;
        S.trail = ch === 0 ? 0.24 : 0.09;
        S.size = (ch === 0 ? 0.066 : 0.05) * c.sz;
        S.gs = 0.6;
        this._sphereDir(ch, kids, kq, 0.1, e);
        S.x0 = e.x * kick;
        S.x1 = e.y * kick;
        S.x2 = e.z * kick;
        S.x3 = ch === 0 ? split : -split;
        this._emit(S);
      }
      life = Math.max(life, lifeI);
    }
    c.crackleAt = Math.min(c.crackleAt, firstSplit);
    this._flash(c, col);
    return life;
  }

  // 马尾: slow heavy stars thrown up in a narrow fountain that spills over and falls in long
  // glittering strands, like a horse's tail (马年).
  _horsetail(c) {
    const r = this._rand;
    const n = this._count(44, c);
    const k = 0.95;
    const R = 3.3 * c.scale;
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: c.explicit ? c.colors[0] : this.tone.palmHead,
      headGain: 0.9,
      residue: c.explicit ? c.colors[0] : this.tone.palmTrail,
      life: [2.6 * Math.pow(c.scale, 0.2), 3.2 * Math.pow(c.scale, 0.2)],
      sparks: 26,
      period: 1.3,
      size: 0.055,
      gs: 1.25,
      flick: 0.35,
      droop: 0.5,
      streak: { n: 14, trail: 1.25, size: 0.04, gain: 0.55, flick: 0.15 },
    };
    // lean the fountain a little sideways
    const lean = (r() - 0.5) * 0.5;
    let life = 0;
    for (let i = 0; i < n; i++) {
      const az = r() * Math.PI * 2;
      const el = 0.72 + 0.6 * r();
      d.set(Math.cos(az) * Math.cos(el) + lean, Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
      cfg.speed = R * k * (0.75 + 0.5 * r());
      life = Math.max(life, this._glitterStar(c, d, cfg));
    }
    this._flash(c, this.tone.accent, 0.8);
    return life + cfg.period;
  }

  // 水母 jellyfish: the upper half of a burst only, as a bright dome (the bell) seen from the side:
  // its stars crowd at the outline and thin out where they would face the viewer, so the inside
  // stays open and dark. From the rim, once the bell has opened, a fringe of tentacles carries on
  // its stars' motion: slow glitter stars that curve out a little and sink, leaving long soft
  // strands that hang and drift down; a few short oral arms trail from the bell's middle. Willow is
  // a whole drooping sphere and horsetail a fountain: this one is a dome with a hem.
  _jellyfish(c) {
    const r = this._rand;
    const k = 2.5;
    const R = 4.1 * c.scale;
    const lf = Math.pow(c.scale, 0.2);
    const bell = c.explicit ? c.colors[0].map((v, i) => 0.45 * v + 0.55 * this.tone.white[i]) : this.tone.jellyBell;
    const hem = c.explicit ? c.colors[0] : this.tone.jellyTrail;
    const d = this._d;
    const view = this._jView.set(c.x, c.y, c.z).sub(this._camPos).normalize();
    // the bell leans a little, as a swimming jellyfish does
    const lean = (r() - 0.5) * 0.3;
    const cl = Math.cos(lean);
    const sl = Math.sin(lean);
    const H = 0.68; // dome height / radius
    const spin = r() * Math.PI * 2;
    const dome = (y, a, out) => {
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      // radius of the oblate dome in this direction (an ellipsoid, vertical semi-axis H)
      const e = 1 / Math.sqrt(rr * rr + (y * y) / (H * H));
      const x = Math.cos(a) * rr * e;
      const yy = y * e;
      return out.set(x * cl - yy * sl, x * sl + yy * cl, Math.sin(a) * rr * e);
    };
    let life = 0;
    // bell
    const nb = this._count(300, c);
    for (let i = 0; i < nb; i++) {
      const y = 0.08 + 0.92 * (1 - (i + 0.5) / nb);
      dome(y, spin + i * 2.399963229728653, d);
      const len = d.length();
      // facing the viewer (or away): mostly left out, so the dome reads as an outline
      const face = Math.abs(d.dot(view)) / len;
      if (r() > 0.2 + 0.8 * Math.pow(1 - face, 1.3)) continue;
      const S = this._spec(c.t0);
      d.divideScalar(len);
      this._place(S, c, d, len * R * k * (1 + 0.025 * this._normal()), k);
      this._col(S, bell, c.gain * (0.85 + 0.3 * (1 - y)));
      // the bell holds while the tentacles grow, sagging a little, then fades
      S.life = (3.0 + 0.6 * r()) * lf;
      S.n = 3;
      S.trail = 0.12;
      S.size = 0.054 * c.sz;
      S.gs = 0.2;
      S.flick = 0.45;
      this._emit(S);
      life = Math.max(life, S.life);
    }
    // rim stars and the tentacles that carry on from them
    const nt = this._count(52, c);
    const td = 0.62; // the bell has opened to ~4/5 of its size: the tentacles take over from here
    const ek = Math.exp(-k * td);
    const cfg = {
      k: 1.5,
      speed: 0,
      head: hem,
      headGain: 0.9,
      residue: hem,
      life: [4.2 * lf, 5.2 * lf],
      sparks: 44,
      period: 3.0,
      size: 0.044,
      gs: 0.55,
      flick: 0.35,
      droop: 0.22,
      streak: { n: 16, trail: 2.6, size: 0.032, gain: 0.4, flick: 0.12 },
    };
    const c2 = { ...c, t0: c.t0 + td, ivx: 0, ivy: 0, ivz: 0 };
    const v = this._jVel;
    for (let i = 0; i < nt; i++) {
      const a = spin + ((i + 0.6 * (r() - 0.5)) / nt) * Math.PI * 2;
      const y = 0.03 + 0.06 * r();
      dome(y, a, d);
      const sp = R * k * (1 + 0.04 * this._normal());
      // the rim star itself: bright, part of the bell's hem
      const S = this._spec(c.t0);
      this._place(S, c, d, sp, k);
      this._col(S, bell, c.gain * 1.1);
      S.life = (3.2 + 0.4 * r()) * lf;
      S.n = 3;
      S.trail = 0.08;
      S.size = 0.058 * c.sz;
      S.gs = 0.22;
      this._emit(S);
      // where it is and how it moves at td (linear drag + gravity, as in the shader)
      const a1 = (1 - ek) / k;
      c2.x = c.x + S.vx * a1;
      c2.y = c.y + S.vy * a1 - (GRAVITY * S.gs * (td - a1)) / k;
      c2.z = c.z + S.vz * a1;
      v.set(S.vx * ek, S.vy * ek - (GRAVITY * S.gs * (1 - ek)) / k, S.vz * ek);
      // only a little of the bell's outward push: the strands hang from the hem and sink, each
      // drifting its own way
      v.multiplyScalar(0.45 + 0.3 * r());
      v.y -= R * (0.1 + 0.16 * r());
      cfg.speed = v.length();
      cfg.k = 1.35 + 0.4 * r();
      cfg.gs = 0.45 + 0.2 * r();
      life = Math.max(life, td + this._glitterStar(c2, v.normalize(), cfg));
    }
    // oral arms: a few short bright strands down the middle, under the bell
    const na = Math.max(3, Math.round(6 * Math.min(1, c.density + 0.2)));
    const arm = { ...cfg, head: bell, residue: bell, headGain: 0.6, life: [2.4 * lf, 3.0 * lf], sparks: 30, period: 2.2, streak: null };
    const c3 = { ...c, t0: c.t0 + 0.2, y: c.y - 0.12 * R };
    for (let i = 0; i < na; i++) {
      const a = (i / na) * Math.PI * 2 + r();
      d.set(Math.cos(a) * 0.1, -1, Math.sin(a) * 0.1).normalize();
      arm.speed = R * (0.25 + 0.2 * r());
      arm.k = 1.6;
      arm.gs = 0.3;
      life = Math.max(life, 0.2 + this._glitterStar(c3, d, arm));
    }
    this._flash(c, bell, 0.85);
    return life + cfg.period;
  }

  // 月水母 moon jelly: a wide round bell drawn by its rim and a few faint ribs, a short fringe that
  // sways down all round, and in the bell, where a real one has its four rings, the number 99 (长长久久;
  // four rings read as 88, which the owner did not want). The 99 always faces the viewer, upright.
  _moonJelly(c) {
    const r = this._rand;
    const k = 2.5;
    const R = 3.7 * c.scale;
    const lf = Math.pow(c.scale, 0.2);
    const [colA, colB] = c.colors;
    const mix = (a, b, m) => a.map((v, i) => v + (b[i] - v) * m);
    const bell = c.explicit || this._vivid ? mix(colA, this.tone.white, 0.45) : this.tone.jellyBell;
    const rings = c.explicit || this._vivid ? mix(colB, this.tone.white, 0.1) : mix(this.tone.jellyTrail, this.tone.accent, 0.5);
    // the bell's own frame: `n` points out of its top, leaning towards the viewer from above
    const view = this._jView.set(c.x, c.y, c.z).sub(this._camPos).normalize();
    const lean = (r() - 0.5) * 0.24;
    const n = this._u.set(0, 1, 0).addScaledVector(view, -0.95).normalize();
    const e1 = this._w.crossVectors(view, n).normalize();
    n.applyAxisAngle(view, lean);
    e1.applyAxisAngle(view, lean);
    const e2 = this._jVel.crossVectors(n, e1).normalize();
    const d = this._d;
    let life = 0;
    // one star of the bell: at (x, z) on its disc (1 = the rim), lifted h out of the top
    const put = (x, z, h, col, gain, t, size, trail) => {
      d.set(0, 0, 0).addScaledVector(e1, x).addScaledVector(e2, z).addScaledVector(n, h);
      star(d, col, gain, t, size, trail);
    };
    const star = (d, col, gain, t, size, trail) => {
      const len = d.length() || 1;
      d.divideScalar(len);
      const S = this._spec(c.t0);
      this._place(S, c, d, len * R * k * (1 + 0.012 * this._normal()), k);
      this._col(S, col, c.gain * gain);
      S.life = t * lf;
      S.n = trail ? 3 : 2;
      S.trail = trail || 0.07;
      S.size = size * c.sz;
      S.gs = 0.16;
      S.flick = 0.4;
      this._emit(S);
      life = Math.max(life, S.life);
    };
    const dome = (q) => 0.42 * (1 - q * q); // how far the bell rises at q of its radius
    const nr = this._count(120, c);
    for (let i = 0; i < nr; i++) {
      const a = ((i + 0.3 * r()) / nr) * Math.PI * 2;
      const q = 1 - 0.03 * r() + 0.025 * Math.cos(a * 16); // sixteen soft scallops
      put(Math.cos(a) * q, Math.sin(a) * q, 0, bell, 1.05, 3.0 + 0.5 * r(), 0.052, 0.1);
    }
    // the ribs: faint lines from the rings out to the rim
    const ribs = 16;
    const per = Math.max(3, Math.round(6 * Math.min(1, c.density)));
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2;
      for (let j = 0; j < per; j++) {
        const q = 0.74 + (0.21 * (j + 0.5 * r())) / per;
        put(Math.cos(a) * q, Math.sin(a) * q, dome(q), bell, 0.42, 2.4 + 0.5 * r(), 0.036);
      }
    }
    // the 99, on the plane facing the viewer (x to the right, y up, 1 = the bell's radius)
    const right = this._tmpA.crossVectors(view, this._tmpB.set(0, 1, 0)).normalize();
    const up = this._tmpB.crossVectors(right, view).normalize();
    const nq = this._count(46, c, 0.8);
    for (const x0 of [-0.27, 0.27]) {
      for (let i = 0; i < nq; i++) {
        const [x, y] = nine((i + 0.5) / nq);
        d.set(0, 0, 0).addScaledVector(right, x0 + x).addScaledVector(up, y);
        star(d, rings, 1.25, 3.4 + 0.4 * r(), 0.052);
      }
    }
    // the fringe: fine glitter that leaves the rim late and sinks
    const nt = this._count(64, c);
    const td = 0.7;
    const ek = Math.exp(-k * td);
    const cfg = { k: 1.6, speed: 0, head: rings, headGain: 0.7, residue: rings, life: [2.6 * lf, 3.4 * lf], sparks: 26, period: 2.0, size: 0.036, gs: 0.5, flick: 0.35, droop: 0.2, streak: { n: 12, trail: 1.7, size: 0.028, gain: 0.36, flick: 0.12 } };
    const c2 = { ...c, t0: c.t0 + td, ivx: 0, ivy: 0, ivz: 0 };
    const a1 = (1 - ek) / k;
    const drop = (GRAVITY * 0.16 * (td - a1)) / k;
    const v = this._tc;
    for (let i = 0; i < nt; i++) {
      const a = ((i + 0.5 * r()) / nt) * Math.PI * 2;
      d.set(0, 0, 0).addScaledVector(e1, Math.cos(a)).addScaledVector(e2, Math.sin(a));
      c2.x = c.x + d.x * R * k * a1;
      c2.y = c.y + d.y * R * k * a1 - drop;
      c2.z = c.z + d.z * R * k * a1;
      v.copy(d).multiplyScalar(R * (0.12 + 0.14 * r()));
      v.y -= R * (0.2 + 0.18 * r());
      cfg.speed = v.length();
      cfg.gs = 0.4 + 0.25 * r();
      life = Math.max(life, td + this._glitterStar(c2, v.normalize(), cfg));
    }
    this._flash(c, bell, 0.85);
    return life + cfg.period;
  }

  // 水母群: a big jellyfish and two little ones that open a moment later, beside and above it.
  _jellySwarm(c) {
    this._frame();
    const side = this._rand() < 0.5 ? -1 : 1;
    const R = 4.1 * c.scale;
    let life = 0;
    const [a, b] = c.colors;
    [
      [0, 0, 0, 0.74, 0.8],
      [1.12, 0.52, 0.35, 0.42, 0.62],
      [-0.98, 0.78, 0.65, 0.34, 0.58],
    ].forEach(([x, y, late, s, thin], i) => {
      if (this._vivid) this._varyTone(i === 1 ? [b, a] : [a, b]);
      const one = { ...c, scale: c.scale * s, sz: Math.pow(c.scale * s, 0.3), t0: c.t0 + late, density: c.density * thin };
      one.x += this._right.x * x * side * R;
      one.y += y * R;
      one.z += this._right.z * x * side * R;
      if (c.explicit && i === 1) one.colors = [b, a];
      life = Math.max(life, late + this._jellyfish(one));
    });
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
      this._col(S, this.tone.willowTrail, c.gain * 0.75);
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
    this._flash(c, this.tone.accent, 0.6);
    return life;
  }

  // Quick glitter ring around a text reveal, in the text colour.
  _textAccent(c, radius, col = GOLD) {
    const n = this._count(80, c, 0.6);
    const k = 2.8;
    const q = this._randomQuat();
    const d = this._d;
    const cfg = {
      k,
      speed: 0,
      head: col,
      headGain: 0.8,
      residue: col,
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

  // ------------------------------------------------------------------ countdown

  // base spark count of a numeral (三 shows exactly this many)
  _cdCount(density = this.density) {
    return Math.round(clamp(2300 * density, 900, 2600));
  }

  // The sparks of all three numerals, index-matched so that spark i of 三 flies to spark i of 二
  // and then of 一. Each is sampled like the text firework, resampled to exactly n points and
  // ordered top to bottom in thin bands, left to right within a band: a slice of one stroke maps
  // onto a slice of the next, so the sparks slide along the horizontal strokes and the strokes
  // merge (三's middle stroke splits into the two of 二, those close into the one of 一).
  async _countdownCloud(digits, base) {
    const key = digits.join('') + ':' + base;
    // sparks in the cloud, and how many of them each numeral (and the burst of 一) shows
    const shown = digits.map((_, i) => Math.round(base * (CD_SPARKS[i] ?? 1)));
    const n = Math.max(base, ...shown);
    // a cloud drawn while the brush font was still missing is redrawn once the font has come
    if (this._cd?.key === key && (this._cd.fontOk || !document.fonts?.check(`${COUNTDOWN_FONT.weight} 100px "${COUNTDOWN_FONT.family}"`, digits.join('')))) return this._cd;
    if (typeof document === 'undefined') return null;
    let fontOk = await this._ensureFont(digits.join(''), COUNTDOWN_FONT);
    if (!fontOk) {
      // one more, longer wait (slow network) before settling for the system brush font
      this._fonts.delete(COUNTDOWN_FONT.family + '|' + digits.join(''));
      fontOk = await this._ensureFont(digits.join(''), COUNTDOWN_FONT, 6000);
      if (!fontOk) console.warn('[glt] countdown font not loaded, using a system font');
    }
    const sets = [];
    let H = 0;
    let step = 0;
    let maxStep = 0;
    for (const d of digits) {
      const g = await this._glyphPoints(d, n, COUNTDOWN_FONT);
      if (!g) return null;
      if (!H) {
        H = g.hPx;
        step = g.step;
      }
      sets.push(g);
      maxStep = Math.max(maxStep, g.step);
    }
    // The brush 一 is one long sweep, far wider than 三: bring any numeral wider than CD_FIT x the
    // width of 三 down to that width. Its height shrinks less (fit^CD_FIT_Y), so the stroke keeps a
    // brush-like body rather than turning into a thin line.
    const fits = sets.map((g, i) => (i === 0 ? [1, 1] : [Math.min(1, (CD_FIT * sets[0].wPx) / g.wPx), 0]));
    for (const f of fits) f[1] = Math.pow(f[0], CD_FIT_Y);
    fits.forEach((f, i) => (f[0] *= CD_WIDTH[i] ?? 1));
    // Spark spacing (ink area ~ step^2 per spark) differs between the numerals, so 一 packs them far
    // tighter than 三. Dim the denser ones only a little: 一 should read full and a touch brighter,
    // not empty. Each numeral shows shown[i] of the n sparks sampled over its ink.
    // (steps are of n points; the spacing of the shown ones is the same as with `base` points)
    const dens = sets.map((g, i) => Math.pow((g.step * Math.sqrt(fits[i][0] * fits[i][1] * (n / shown[i]))) / (maxStep * Math.sqrt(n / base)), 0.45));
    const r = this._rand;
    const band = Math.max(8, Math.round(Math.sqrt(n) * 0.8));
    const local = sets.map((g, si) => {
      const [fx, fy] = fits[si];
      const pts = [];
      for (let i = 0; i < g.pts.length; i += 2) pts.push([((g.pts[i] - g.cx) / H) * fx, (-(g.pts[i + 1] - g.cy) / H) * fy, g.edge(g.pts[i], g.pts[i + 1])]);
      // exactly n points: drop at random, or repeat with a little jitter
      for (let i = pts.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [pts[i], pts[j]] = [pts[j], pts[i]];
      }
      pts.length = Math.min(pts.length, n);
      const m = pts.length;
      const jit = (g.step / H) * 0.35 * Math.sqrt(fx * fy);
      while (pts.length < n) {
        const q = pts[Math.floor(r() * m)];
        pts.push([q[0] + (r() - 0.5) * jit, q[1] + (r() - 0.5) * jit, q[2]]);
      }
      pts.sort((a, b) => b[1] - a[1]);
      const out = [];
      for (let i = 0; i < n; i += band) out.push(...pts.slice(i, i + band).sort((a, b) => a[0] - b[0]));
      return out;
    });
    const P3 = new Float32Array(n * 3);
    const B = new Float32Array(n * 4);
    const D = new Float32Array(n * 4);
    const E = new Float32Array(n * 4);
    const G = new Float32Array(n * 3);
    // which numerals a spark is lit in (三, 二, 一, the burst): a random shown[i] of the n each
    const V = new Float32Array(n * 4);
    const lit = (m) => {
      const idx = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [idx[i], idx[j]] = [idx[j], idx[i]];
      }
      const on = new Uint8Array(n);
      for (let i = 0; i < Math.min(m, n); i++) on[idx[i]] = 1;
      return on;
    };
    const L = digits.map((_, i) => lit(shown[i]));
    // the burst: the sparks of 一 and enough others (they light up as it bursts) to make `base`
    const B4 = L[L.length - 1].slice();
    let more = base - B4.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 20 * n && more > 0; i++) {
      const j = Math.floor(r() * n);
      if (!B4[j]) {
        B4[j] = 1;
        more--;
      }
    }
    L.push(B4);
    for (let i = 0; i < n; i++) V.set([L[0][i], L[1][i], L[2][i], L[3][i]], i * 4);
    const depth = 0.06;
    for (let i = 0; i < n; i++) {
      const [a, b, c] = local;
      P3.set([a[i][0], a[i][1], (r() - 0.5) * depth], i * 3);
      B.set([b[i][0], b[i][1], (r() - 0.5) * depth, r()], i * 4);
      G.set([a[i][2], b[i][2], c[i][2]], i * 3);
      // colour mix like the text firework: whiter towards the top
      D.set([c[i][0], c[i][1], (r() - 0.5) * depth, 0.38 + 0.4 * r() + 0.1 * c[i][1]], i * 4);
      // burst: out from the centre of 一, sideways along the stroke and up, like a peony
      const z = r() * 2 - 1;
      const ang = r() * Math.PI * 2;
      const rr = Math.sqrt(1 - z * z);
      let dx = Math.cos(ang) * rr + c[i][0] * 1.2;
      let dy = Math.sin(ang) * rr + c[i][1] * 0.6 + 0.15;
      let dz = z * 0.8;
      const len = Math.hypot(dx, dy, dz) || 1;
      E.set([dx / len, dy / len, dz / len, 1.6 + 0.9 * r()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P3, 3));
    geo.setAttribute('aB', new THREE.BufferAttribute(B, 4));
    geo.setAttribute('aD', new THREE.BufferAttribute(D, 4));
    geo.setAttribute('aE', new THREE.BufferAttribute(E, 4));
    geo.setAttribute('aG', new THREE.BufferAttribute(G, 3));
    geo.setAttribute('aL', new THREE.BufferAttribute(V, 4));
    const U = this.uniforms;
    const uniforms = {
      u_time: U.u_time,
      u_pixelScale: U.u_pixelScale,
      u_res: U.u_res,
      u_gain: U.u_gain,
      u_px: U.u_px,
      u_cd: { value: -1 },
      u_centre: { value: new THREE.Vector3() },
      u_right: { value: new THREE.Vector3(1, 0, 0) },
      u_up: { value: new THREE.Vector3(0, 1, 0) },
      u_back: { value: new THREE.Vector3(0, 0, 1) },
      u_scale: { value: 3 },
      u_size: { value: 0.05 },
      u_gl: { value: 1 },
      u_colA: { value: new THREE.Vector3(...this.textColors[0]) },
      u_colB: { value: new THREE.Vector3(...this.textColors[1]) },
      u_txHot: U.u_txHot,
      u_txEmber: U.u_txEmber,
      u_dens: { value: new THREE.Vector3(...dens) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: CD_VS,
      fragmentShader: FW_FS,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      // the numerals stand in front of the (dimmed) tree in landscape: no lantern may cut them
      depthTest: false,
    });
    const points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    points.renderOrder = 10;
    // always drawn (u_cd < 0 hides every spark in the vertex shader), so the program is compiled
    // up front and the first count does not stall on it
    points.visible = true;
    if (this._cd) {
      this.object.remove(this._cd.points);
      this._cd.points.geometry.dispose();
      this._cd.points.material.dispose();
    }
    this.object.add(points);
    this._cd = { key, points, uniforms, step: (step / H) * Math.sqrt(n / base), fontOk };
    return this._cd;
  }

  // Place the numerals' frame for this frame's camera, and fire the burst of 一.
  _cdFrame() {
    const cd = this._cd;
    const cam = this._camera;
    if (!cd || !cam) return;
    const t = this.now - this._cdStart;
    if (t > COUNTDOWN_BURST + COUNTDOWN_TAIL) {
      this.stopCountdown();
      return;
    }
    const U = cd.uniforms;
    cam.updateMatrixWorld();
    const camPos = this._tmpA.setFromMatrixPosition(cam.matrixWorld);
    cam.matrixWorld.extractBasis(U.u_right.value, U.u_up.value, U.u_back.value);
    const portrait = cam.aspect < 0.8;
    const D = this._cdDist || camPos.distanceTo(TREE);
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    // hFrac: half the height of 三 in NDC (its full height as a fraction of the view height);
    // v: its centre. Portrait has sky to spare above the tree.
    let hFrac = 0.22;
    let v = 0.84 - hFrac;
    if (!portrait) {
      // Landscape: the crown fills most of the height, so the numerals stand large in front of
      // its upper half (the tree is dimmed meanwhile, see treeDim). The crown point is projected
      // for the settled show camera (zoom 1, distance D, same direction), so the layout does not
      // slide while the camera eases back.
      const dir = this._tmpB.copy(camPos).sub(TREE).normalize();
      const rel = dir.multiplyScalar(-D).add(CROWN_MID).sub(TREE); // crown point - settled camera
      const mid = rel.dot(U.u_up.value) / Math.max(1e-3, -rel.dot(U.u_back.value)) / tan;
      hFrac = 0.3;
      v = clamp(mid, -0.2, 0.93 - hFrac);
    }
    const scale = hFrac * 2 * D * tan;
    U.u_centre.value.copy(camPos).addScaledVector(U.u_back.value, -D).addScaledVector(U.u_up.value, v * D * tan);
    U.u_scale.value = scale;
    U.u_size.value = clamp(cd.step * scale * 0.75, 0.028, 0.07) * Math.max(1, D / 20);
    U.u_gl.value = (GRAVITY * 0.45) / scale;
    U.u_cd.value = Math.max(0, t);
    if (!this._cdBurst && t >= COUNTDOWN_BURST - LOOKAHEAD) {
      this._cdBurst = true;
      const delay = COUNTDOWN_BURST - t;
      const pos = U.u_centre.value.clone();
      const col = this._cdCol || this.textColors[0];
      const c = this._ctx(pos, this.now + delay, Math.max(0.6, scale / 3.2), [col, HOT_WHITE], 0.6, false, null, 0.6);
      this._textAccent(c, scale * 0.85, col);
      this._flash(c, col, 1.2);
      this._flush();
      this._fire('burst', { position: pos, type: 'countdown', scale: 1, delay, distance: D, ambient: false });
    }
  }

  // ------------------------------------------------------------------ glyphs

  _ensureFont(str, font = TEXT_FONT, wait = 3500) {
    if (typeof document === 'undefined' || !document.fonts) return Promise.resolve(false);
    const key = font.family + '|' + str;
    if (!this._fonts.has(key)) {
      const spec = `${font.weight} 100px "${font.family}"`;
      const load = async () => {
        let faces = await document.fonts.load(spec, str).catch(() => []);
        if (!faces.length) {
          // the @font-face stylesheet may still be arriving
          await document.fonts.ready;
          faces = await document.fonts.load(spec, str).catch(() => []);
        }
        return faces.length > 0;
      };
      const timeout = new Promise((res) => setTimeout(() => res(false), wait));
      this._fonts.set(key, Promise.race([load(), timeout]));
    }
    return this._fonts.get(key);
  }

  async _glyphPoints(str, want, face = TEXT_FONT) {
    await this._ensureFont(str, face);
    const lines = str.split('\n').filter((l) => l.length);
    if (!lines.length) return null;
    const px = 150;
    const cv = this._glyphCanvas || (this._glyphCanvas = document.createElement('canvas'));
    let ctx = cv.getContext('2d', { willReadFrequently: true });
    const font = `${face.weight} ${px}px ${face.stack}`;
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
    // closeness to the ink's outline, 0 (deep inside a stroke) .. 1 (on the edge): lets a glyph
    // be drawn with a brighter rim, so brush strokes keep their entries, tapers and hooks
    const ink = (x, y) => x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] > 127;
    const edge = (px, py) => {
      const x = Math.floor(px);
      const y = Math.floor(py);
      const R = Math.max(2, step * 1.6);
      for (const f of [0.5, 1]) {
        const r = Math.round(R * f);
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          if (!ink(x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r))) return f === 0.5 ? 1 : 0.55;
        }
      }
      return 0;
    };
    return {
      pts,
      edge,
      step,
      cx: (x0 + x1 + 1) / 2,
      cy: (y0 + y1 + 1) / 2,
      wPx: x1 - x0 + 1,
      hPx: y1 - y0 + 1,
    };
  }
}
