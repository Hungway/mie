// 马和羊: a particle horse and goat for the fireworks show.
//
// The horse (2026, 丙午) is a pegasus: a slim thoroughbred galloping fast across the night sky
// above the tree (天马行空), its mane and tail streaming stardust like a meteor, seeing out the
// old year. Then a small goat (2027, 丁未) trots in, stops before the tree, watches
// the fireworks, crouches, and leaps along a sparkling arc onto the 「新春快乐」 the show spells
// in the sky. It stands there through the hold and dissolves into stardust when the glyphs fall.
//
// Each animal is a cloud of light points bound to a small 2D skeleton in its side plane: the CPU
// poses ~20 bones a frame (gait, IK legs, follow-through) and the vertex shader skins the points
// (animals-shaders.js). The stardust they shed is written into a ring buffer at a fixed step of
// show time, so a given show time always looks the same, whatever the frame rate. Their colours
// follow the page theme (ANIMAL_COLORS below).
//
//   const animals = new Animals(exp);   // adds itself to exp.scene, updates in onBeforeRender
//   animals.playShow();                 // right after fw.playShow(); t = 0 is now
//   animals.stop(); animals.playing; animals.dispose();
//   const off = animals.onHoof(({ leg, position, strength }) => ...);  // each hoofbeat of the horse
//     (leg: 'hn' | 'hf' | 'fn' | 'ff', near / far hind / fore; position: world THREE.Vector3, reused;
//     strength 0..1 from the leg and how far in view the hoof is). Live on the scene clock only:
//     never while frozen, after a jump or while the page is hidden. Returns an unsubscribe.
import * as THREE from '../vendor/three.module.min.js';
import { NB, ANIMAL_VS, ANIMAL_FS, DUST_VS, DUST_FS } from './animals-shaders.js';
import { ACT, GOAT_AT, patAt } from './figures-time.js';
import { mulberry32, clamp, lerp, smoothstep } from './util.js';

// ---------------------------------------------------------------- show timing (seconds from playShow)
// Mirrors fireworks.js: SHOW_TEXT_AT + SHOW_TEXT_FLIGHT is when the text shell bursts, the glyphs
// form over TEXT_FLY, hold TEXT_HOLD (+ up to 0.44 s, later towards the right) and fall.
const SHOW_TEXT_AT = 12.9;
const SHOW_TEXT_FLIGHT = 1.3;
const TEXT_FLY = 0.72;
const TEXT_HOLD = 2.6;
const HORSE_IN = 0.5;
const GOAT_IN = 6.5;
const GOAT_DECEL = 8.35; // starts to slow down
const GOAT_STOP_T = 1.35; // seconds of slowing down
const LEAP_AT = 0.85; // after the text burst
const LEAP_T = 0.95;
const DISSOLVE_T = 1.5;
// The goat comes in from the right and stops right of the trunk. With the two under the tree shown
// (人影, figures.js) it is small (GOAT_AT.cm: to the horn tips about half his height), comes sooner
// and goes up to her (ACT, figures-time.js). Set for each show as it starts (_plan; the corner
// buttons, 人影 among the settings, are away until the show is over), so it never changes in view.
// On the text it stands about a glyph tall either way (_landing).
const STEP = 1 / 90; // stardust emission step
const TARGET = new THREE.Vector3(0, 4.8, 0); // orbit target (the tree)
const TREE_TOP = new THREE.Vector3(0, 10, 0);
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- colours per theme
// Linear HDR, like themes.js (keys are its theme ids). Each animal: body, rim (the lit outline),
// hair (mane, tail, beard), accent (hooves), horn (the goat's horns; the horse has none, its
// entry is unused). Chosen to sit with each theme's tree:
//   鎏金灯火 champagne-gold horse, moon-silver goat with gold horns (the original pairing)
//   胭脂梅影 rose-gold horse with a blush mane, pearl goat with rose-pink horns
//   月白青瓷 pale jade-silver horse with a moon-white mane, moon-white goat with jade horns
//   紫气东来 champagne-silver / moonlight-white horse with a lavender mane, moon-white goat with
//            lilac horns
// The horns take the theme's main hue, a shade deeper than its fireworks, so they still stand
// out against the pale goat.
const ANIMAL_COLORS = {
  gilded: {
    horse: [[1.95, 1.38, 0.68], [2.45, 2.0, 1.35], [2.5, 2.08, 1.45], [2.6, 2.3, 1.8], [2.6, 2.3, 1.8]],
    goat: [[2.15, 2.2, 2.35], [2.35, 2.4, 2.5], [2.45, 2.5, 2.6], [1.95, 1.32, 0.56], [1.95, 1.32, 0.56]],
  },
  rouge: {
    horse: [[2.0, 1.25, 0.95], [2.45, 1.92, 1.72], [2.4, 1.42, 1.6], [2.5, 2.1, 1.9], [2.5, 2.1, 1.9]],
    goat: [[2.25, 2.05, 2.15], [2.45, 2.3, 2.35], [2.5, 2.35, 2.42], [2.0, 1.2, 0.8], [2.3, 0.95, 1.2]],
  },
  celadon: {
    horse: [[1.5, 1.85, 1.72], [2.15, 2.4, 2.32], [2.3, 2.45, 2.45], [2.1, 1.9, 1.4], [2.1, 1.9, 1.4]],
    goat: [[2.2, 2.3, 2.35], [2.4, 2.5, 2.5], [2.5, 2.55, 2.6], [1.9, 1.65, 1.05], [0.95, 2.05, 1.55]],
  },
  violet: {
    horse: [[1.85, 1.72, 2.2], [2.35, 2.3, 2.55], [1.85, 1.5, 2.5], [2.3, 2.2, 2.4], [2.3, 2.2, 2.4]],
    goat: [[2.2, 2.15, 2.45], [2.4, 2.35, 2.6], [2.5, 2.45, 2.65], [2.1, 1.95, 1.75], [1.6, 0.95, 2.45]],
  },
};
const SPARK_WHITE = [2.5, 2.4, 2.2];

const frac = (x) => x - Math.floor(x);
const ease = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
// Smooth key track: [[t, v], ...] sorted by t, eased between keys, held at the ends.
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}
// Two-channel key track for leg targets: [[t, x, y], ...].
function track2(keys, t, out) {
  if (t <= keys[0][0]) return out.set(keys[0][1], keys[0][2]);
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const a = keys[i - 1];
      const b = keys[i];
      const k = ease((t - a[0]) / (b[0] - a[0]));
      return out.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    }
  }
  const z = keys[keys.length - 1];
  return out.set(z[1], z[2]);
}

// Periodic Catmull-Rom through gait keys [[psi, x, y, deg], ...] (last key = first + 1 cycle):
// smooth hoof paths with continuous speed. Writes x, y, pastern angle (rad) into out.
function gait(keys, psi, out) {
  const n = keys.length - 1;
  let i = 0;
  while (i < n - 1 && psi >= keys[i + 1][0]) i++;
  const k0 = keys[(i - 1 + n) % n];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[(i + 2) % n];
  const t = (psi - k1[0]) / (k2[0] - k1[0]);
  const t2 = t * t;
  const t3 = t2 * t;
  for (let c = 1; c <= 3; c++) {
    const p0 = k0[c];
    const p1 = k1[c];
    const p2 = k2[c];
    const p3 = k3[c];
    out[c - 1] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  out[2] = THREE.MathUtils.degToRad(out[2]);
  return out;
}

// ---------------------------------------------------------------- rigs
// Rig units: withers height = 1, ground at y = 0, facing +x; z is towards the viewer's side.
// Bones: [name, parent, pivot, end]. Parents come first.
const LEG_Z = 0.13;

function legBones(prefix, parent, pts) {
  // -2: the previous bone
  return pts.slice(1).map((p, i) => [prefix + i, i ? -2 : parent, pts[i], p]);
}
function resolveBones(list) {
  return list.map((b, i) => (b[1] === -2 ? [b[0], i - 1, b[2], b[3]] : b));
}

// Horse: a slim, long-legged thoroughbred in side view, the head carried forward on an arched
// neck (the 马踏飞燕 bearing). Legs: shoulder / hip, elbow / stifle, knee / hock, fetlock, hoof.
// The hind leg is the horse's zigzag: the hip joint deep in the quarters, the femur forward and
// down to the stifle under the flank, the long gaskin back and down to the hock (its point under
// the point of buttock), the cannon near upright to the fetlock, the pastern forward to the hoof.
const HORSE_FORE = [[0.44, 0.8], [0.33, 0.56], [0.35, 0.31], [0.35, 0.1], [0.39, 0.0]];
const HORSE_HIND = [[-0.48, 0.79], [-0.34, 0.565], [-0.53, 0.35], [-0.525, 0.105], [-0.48, 0.0]];
// Reciprocal apparatus: a horse's stifle and hock flex and open together, so the hind leg is never
// a straight post. One flexion f (0 = the most open the gallop takes it, 1 = folded) sets both
// joints' inner angles (deg, piecewise linear through the keys).
const HIND_FLEX = { f: [0, 0.3, 0.65, 1], stifle: [150, 130, 102, 80], hock: [160, 140, 100, 68] };
// Tail: the dock (bone, rides on the hip, set out a little above level) and the hair hanging from
// its end, TAIL_SEGS links of TAIL_LINK (rest pose: straight back, a little below level). The
// links are posed by a small spring chain each frame (Animals._tailSim): streaming back in the
// wind of the gallop, falling towards the hocks when the pegasus slows.
const HORSE_TAIL = [[-0.6, 0.93], [-0.82, 0.985]];
const TAIL_SEGS = 6;
const TAIL_LINK = 0.13;
const TAIL_REST = 0.06; // rest pose of the hair, radians below level
for (let i = 0; i < TAIL_SEGS; i++) {
  const [x, y] = HORSE_TAIL[HORSE_TAIL.length - 1];
  HORSE_TAIL.push([x - TAIL_LINK * Math.cos(TAIL_REST), y - TAIL_LINK * Math.sin(TAIL_REST)]);
}
const TAIL_BONE = 21; // the dock; the hair links are TAIL_BONE + 1 ..
const HORSE_BONES = resolveBones([
  ['hip', -1, [-0.4, 0.86], [0.02, 0.92]],
  ['chest', 0, [0.02, 0.92], [0.4, 0.95]],
  ['neck1', 1, [0.4, 0.95], [0.5, 1.16]],
  ['neck2', 2, [0.5, 1.16], [0.63, 1.37]],
  ['head', 3, [0.63, 1.38], [0.851, 1.146]],
  ...legBones('fn', 1, HORSE_FORE), // 5-8 near fore
  ...legBones('ff', 1, HORSE_FORE), // 9-12 far fore
  ...legBones('hn', 0, HORSE_HIND), // 13-16 near hind
  ...legBones('hf', 0, HORSE_HIND), // 17-20 far hind
  ...HORSE_TAIL.slice(1).map((p1, i) => ['t' + i, i ? -2 : 0, HORSE_TAIL[i], p1]), // 21 dock, 22-27 hair
]);
// Barrel, neck and head in one outline, counter-clockwise from the point of the buttock: high
// withers, a short back, deep chest, belly rising to the flank, small wedge head.
// Behind: the croup slopes from its high point down to the tail root, the round buttock swells out
// behind it, and the hamstrings curve down and forward into the gaskin; under the flank the fold
// runs down to the stifle. The thigh and buttock below the hip joint ride on the femur (buildHorse).
const HORSE_BODY = [
  [-0.6, 0.94], [-0.54, 0.965], [-0.46, 0.983], [-0.38, 0.99], [-0.3, 0.982], [-0.18, 0.958], [-0.04, 0.948], [0.1, 0.956],
  [0.2, 0.98], [0.27, 1.01], [0.33, 1.1], [0.4, 1.2], [0.47, 1.3], [0.54, 1.38], [0.6, 1.425], [0.645, 1.43],
  [0.684, 1.417], [0.727, 1.353], [0.77, 1.284], [0.808, 1.219], [0.839, 1.172], [0.851, 1.146],
  [0.843, 1.125], [0.817, 1.12], [0.778, 1.146], [0.735, 1.181], [0.705, 1.215], [0.675, 1.245],
  [0.655, 1.205], [0.62, 1.125], [0.585, 1.04], [0.55, 0.952], [0.525, 0.868], [0.5, 0.79], [0.47, 0.705],
  [0.41, 0.63], [0.31, 0.56], [0.18, 0.538], [0.02, 0.552], [-0.12, 0.585], [-0.21, 0.615], [-0.27, 0.612],
  [-0.31, 0.59], [-0.345, 0.545], [-0.4, 0.5], [-0.47, 0.5], [-0.53, 0.535], [-0.59, 0.585], [-0.64, 0.65],
  [-0.672, 0.72], [-0.688, 0.79], [-0.685, 0.85], [-0.668, 0.895], [-0.638, 0.925],
];
const HORSE_CREST = [[0.64, 1.43], [0.6, 1.425], [0.54, 1.38], [0.47, 1.3], [0.4, 1.2], [0.33, 1.1], [0.27, 1.01]];
// Gallop (transverse, right lead, after Muybridge 1878): footfalls LH, RH, LF, RF, then one
// suspension with all four legs gathered under the body. Each hoof's path over one leg cycle,
// psi = 0 at touchdown: [psi, x, y, pastern angle (deg, fetlock to hoof)], x in rig units,
// y above the (imaginary) ground. The stance (psi 0 .. GALLOP_DUTY) is built from the flight
// speed (gallopKeys): a planted hoof sweeps back under the body at exactly the speed the horse
// flies, so the legs carry it instead of paddling on the spot. The swing keys fold the leg up
// (fore: hoof tucked under the forearm, knee forward; hind: hock flexed behind), bring it
// forward under the belly and reach out, retracting a little just before the next touchdown.
const GALLOP_DUTY = 0.3; // share of the stride a hoof is on the ground (real gallops: 0.25-0.35)
const GALLOP_P = 0.45; // seconds per stride: 2.2 strides a second, a horse at a fast gallop
const FORE_SWING = [[0.4, 0.14, 0.2, -150], [0.52, 0.26, 0.42, -178], [0.66, 0.5, 0.44, -132], [0.8, 0.16, 0.22, -78], [0.91, 0.07, 0.06, -60]];
// The hind's keys are the poses of Muybridge's plates run through the leg (Rig.hind): after
// lift-off the hoof flicks up and back with the leg still stretched (femur back, stifle 118 deg,
// hock 123), folds under the buttock (93 / 86), swings forward folded under the belly (86 / 77),
// opens and reaches out (120 / 126) and settles back onto the touchdown point (128 / 137).
const HIND_SWING = [[0.42, -0.96, 0.13, -150], [0.55, -0.82, 0.23, -150], [0.7, -0.52, 0.22, -115], [0.85, 0.09, 0.12, -72], [0.93, 0.065, 0.07, -62]];
// stance centres (hoof under the shoulder / a little behind the hip joint), the imaginary
// ground's height and pastern angles at touchdown, early and late stance (the fetlock sinks),
// lift-off (heel up, toe last). The hind's ground falls away through the stance, so the leg
// lands bent (stifle 125 deg, hock 133), stays bent under the weight and stretches out behind
// only at the push-off (150 / 160), the most open it gets.
const FORE_STANCE = { c: 0.39, y: [0, 0, 0, 0.012], pa: [-62, -40, -50, -108] };
const HIND_STANCE = { c: -0.5, y: [0.04, -0.01, -0.05, -0.085], pa: [-62, -45, -56, -114] };
// Swing x keys: the first three are absolute, the last two relative to the touchdown point.
function gallopKeys(fore, sweep) {
  const S = fore ? FORE_STANCE : HIND_STANCE;
  const sw = fore ? FORE_SWING : HIND_SWING;
  const td = S.c + sweep / 2;
  const lo = S.c - sweep / 2;
  const d = GALLOP_DUTY;
  const g = S.y;
  const keys = [
    [0, td, g[0], S.pa[0]],
    [d / 3, td - sweep / 3, g[1], S.pa[1]],
    [(2 * d) / 3, td - (2 * sweep) / 3, g[2], S.pa[2]],
    [d, lo, g[3], S.pa[3]],
  ];
  sw.forEach(([psi, x, y, a], i) => keys.push([psi, i < 3 ? x : td + x, y, a]));
  keys.push([1, td, g[0], S.pa[0]]);
  return keys;
}
// footfalls in the stride: LH, RH, LF, RF (the near side, +z, is the horse's right)
const GALLOP_OFF = { hn: 0.1, hf: 0.0, fn: 0.42, ff: 0.32 };
const HORSE_V = 3.6; // nominal flight speed, rig units (withers heights) a second
// Speed over the pass, as a fraction of the pass time: in fast from the left, easing down from
// HORSE_EASE[0] to [1] into a slower canter high over the tree (HORSE_EASE[3] of the cruise),
// away again from [2], at full gallop by [3]. The stride keeps its rhythm (onHoof); only its
// length follows the speed.
// The dip is only as deep as the screen is narrow: on a phone held upright the pegasus truly
// slows over the tree (the width it has to cross is small, so a slow pass still reads), but on a
// wide screen (aspect >= 1: desktop, the car's landscape display) the same dip at the same speed
// looked like it stopped mid-air. HORSE_DIP: slow speed as a share of the cruise, narrow and wide;
// HORSE_DIP_ASPECT: the aspect range the share eases over (smooth, no step).
const HORSE_EASE = [0.1, 0.34, 0.6, 0.82];
const HORSE_DIP = [0.12, 0.9];
const HORSE_DIP_ASPECT = [0.6, 1.0];
// The profile for a given dip d (0..1): a table of the path fraction u over pass time tau, and
// the speed (1 = the pass's mean). Built once per distinct d (the screen only changes on resize).
const HORSE_PROFS = new Map();
function horseProf(d) {
  const key = Math.round(d * 1000);
  let P = HORSE_PROFS.get(key);
  if (P) return P;
  const n = 256;
  const s = (t) => 1 - (1 - d) * smoothstep(HORSE_EASE[0], HORSE_EASE[1], t) * (1 - smoothstep(HORSE_EASE[2], HORSE_EASE[3], t));
  const u = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) u[i] = u[i - 1] + (s((i - 1) / n) + s(i / n)) / (2 * n);
  const mean = u[n];
  for (let i = 0; i <= n; i++) u[i] /= mean;
  P = { n, u, speed: (t) => s(clamp(t, 0, 1)) / mean };
  HORSE_PROFS.set(key, P);
  return P;
}
// The dip (slow speed / cruise) for a camera aspect: HORSE_DIP[0] upright, HORSE_DIP[1] wide.
function horseDip(aspect) {
  return lerp(HORSE_DIP[0], HORSE_DIP[1], smoothstep(HORSE_DIP_ASPECT[0], HORSE_DIP_ASPECT[1], aspect));
}
// Path fraction and speed (1 = the pass's mean) at pass time tau (0..1), for the profile P,
// into out[0], out[1].
function horseProfile(P, tau, out) {
  const x = clamp(tau, 0, 1) * P.n;
  const i = Math.min(P.n - 1, Math.floor(x));
  out[0] = P.u[i] + (P.u[i + 1] - P.u[i]) * (x - i);
  out[1] = P.speed(tau);
  return out;
}
// The pegasus' pass is measured on screen, not in world units. In the rig's own frame the body
// spans the tail's tip to the nose: in flight the tail streams back to about -1.6 (the dock sits
// at -0.6, the hair 6 x 0.13 behind it) and the nose reaches 0.97. HORSE_BOX = [tail, nose] in
// rig units, measured on the galloping horse.
const HORSE_BOX = [-1.6, 0.97];
// Screen time the pass should take, in seconds, upright and wide (eased over HORSE_DIP_ASPECT):
// the upright phone's 440x956 reading (nose in to tail out, ~1.8 s), and a little longer on wide
// screens, which are several times wider in the hand or on the desk: at the phone's screen time
// the horse would look hurried there. 3 s (owner, round 7) is about 0.33 screen widths a second.
const HORSE_SCREEN_T = [1.82, 3.0];
// The pass is compressed if a screen's geometry would need longer: it must leave the frame this
// many seconds before the goat comes on (plan.gIn). The show's other times do not move.
const HORSE_GAP = 0.3;
// The pass time T (seconds; tau 0..1) for a plan, so that the pegasus is on screen (any part of
// its body inside the frame) for HORSE_SCREEN_T. Its path is sampled through the profile and
// projected: the nose (0.97 hsc ahead of the path point) enters at the left edge, the tail (1.6
// hsc behind) leaves at the right. Never longer than the slot before the goat.
function horsePassTime(p, cam) {
  const P = p.prof;
  const sc = p.hsc;
  const run = new THREE.Vector3().subVectors(p.horseB, p.horseA);
  const pos = new THREE.Vector3();
  const q = new THREE.Vector3();
  const h = [0, 0];
  const N = 256;
  // projected screen x (-1 left edge, +1 right edge) of the nose (off > 0) or tail (off < 0) at
  // pass time tau: the path point plus the body offset along the heading
  const edge = (tau, off) => {
    horseProfile(P, tau, h);
    const u = h[0];
    pos.copy(p.horseA).addScaledVector(run, u).addScaledVector(p.up, p.horseArc * Math.sin(Math.PI * u));
    pos.addScaledVector(p.right, off * sc);
    q.copy(pos).project(cam);
    return q.x;
  };
  let tauIn = 0;
  let tauOut = 1;
  let entered = false;
  let prevNose = edge(0, HORSE_BOX[1]);
  let prevTail = edge(0, HORSE_BOX[0]);
  for (let i = 1; i <= N; i++) {
    const tau = i / N;
    const xn = edge(tau, HORSE_BOX[1]);
    const xt = edge(tau, HORSE_BOX[0]);
    if (!entered && xn > -1) {
      const k = (-1 - prevNose) / Math.max(1e-9, xn - prevNose);
      tauIn = clamp((i - 1 + k) / N, 0, 1);
      entered = true;
    }
    if (entered && xt > 1) {
      const k = (1 - prevTail) / Math.max(1e-9, xt - prevTail);
      tauOut = clamp((i - 1 + k) / N, tauIn + 0.05, 1);
      break;
    }
    prevNose = xn;
    prevTail = xt;
  }
  const frac = Math.max(0.1, tauOut - tauIn);
  const want = lerp(HORSE_SCREEN_T[0], HORSE_SCREEN_T[1], smoothstep(HORSE_DIP_ASPECT[0], HORSE_DIP_ASPECT[1], cam.aspect));
  return Math.min(want / frac, p.gIn - HORSE_GAP - HORSE_IN);
}

const GOAT_FORE = [[0.3, 0.74], [0.27, 0.52], [0.29, 0.28], [0.3, 0.0]];
const GOAT_HIND = [[-0.36, 0.82], [-0.27, 0.56], [-0.43, 0.32], [-0.4, 0.0]];
const GOAT_BONES = resolveBones([
  ['hip', -1, [-0.3, 0.88], [0.02, 0.9]],
  ['chest', 0, [0.02, 0.9], [0.3, 0.95]],
  ['neck', 1, [0.3, 0.98], [0.46, 1.28]],
  ['head', 2, [0.46, 1.28], [0.75, 1.08]],
  ...legBones('fn', 1, GOAT_FORE), // 4-6
  ...legBones('ff', 1, GOAT_FORE), // 7-9
  ...legBones('hn', 0, GOAT_HIND), // 10-12
  ...legBones('hf', 0, GOAT_HIND), // 13-15
  ['t0', 0, [-0.5, 0.94], [-0.55, 1.02]],
  ['t1', 16, [-0.55, 1.02], [-0.56, 1.1]],
]);
const GOAT_BODY = [
  [-0.52, 0.84], [-0.5, 0.93], [-0.42, 0.98], [-0.25, 0.97], [-0.05, 0.95], [0.12, 0.96], [0.24, 1.0],
  [0.31, 1.07], [0.37, 1.16], [0.42, 1.25], [0.46, 1.31], [0.5, 1.34], [0.555, 1.33], [0.6, 1.29],
  [0.66, 1.22], [0.72, 1.15], [0.76, 1.1], [0.77, 1.065], [0.75, 1.04], [0.71, 1.035], [0.65, 1.06],
  [0.58, 1.11], [0.53, 1.15], [0.5, 1.08], [0.47, 0.98], [0.44, 0.88], [0.41, 0.78], [0.36, 0.68],
  [0.26, 0.6], [0.08, 0.57], [-0.12, 0.57], [-0.28, 0.6], [-0.4, 0.66], [-0.48, 0.72], [-0.51, 0.78],
];
const GOAT_HORN = [[0.5, 1.32], [0.495, 1.42], [0.47, 1.5], [0.42, 1.56], [0.35, 1.59], [0.28, 1.585], [0.22, 1.555]];

class Rig {
  constructor(defs) {
    this.bones = defs.map(([name, parent, p0, p1]) => ({
      name,
      parent,
      p0,
      p1,
      rest: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]),
      len: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
    }));
    this.n = this.bones.length;
    this.S = new Float32Array(NB * 4);
    this.d = new Float32Array(NB);
    for (let i = 0; i < NB; i++) this.S[i * 4] = 1;
    this.rx = 0;
    this.ry = 0;
    this.uniform = Array.from({ length: NB }, () => new THREE.Vector4(1, 0, 0, 0));
    this._a = [0, 0];
    this._b = [0, 0];
  }
  apply(i, x, y, out) {
    const S = this.S;
    const k = i * 4;
    out[0] = S[k] * x - S[k + 1] * y + S[k + 2];
    out[1] = S[k + 1] * x + S[k] * y + S[k + 3];
    return out;
  }
  pivot(i, out) {
    const b = this.bones[i];
    if (b.parent < 0) {
      out[0] = b.p0[0] + this.rx;
      out[1] = b.p0[1] + this.ry;
      return out;
    }
    return this.apply(b.parent, b.p0[0], b.p0[1], out);
  }
  set(i, d) {
    const b = this.bones[i];
    const P = this.pivot(i, this._a);
    const c = Math.cos(d);
    const s = Math.sin(d);
    const k = i * 4;
    this.S[k] = c;
    this.S[k + 1] = s;
    this.S[k + 2] = P[0] - (c * b.p0[0] - s * b.p0[1]);
    this.S[k + 3] = P[1] - (s * b.p0[0] + c * b.p0[1]);
    this.d[i] = d;
  }
  rel(i, off) {
    const p = this.bones[i].parent;
    this.set(i, (p < 0 ? 0 : this.d[p]) + off);
  }
  setWorld(i, ang) {
    this.set(i, ang - this.bones[i].rest);
  }
  // Leg [u, m, l] or [u, m, l, p]: upper bone turned by `au` (relative to its parent), then
  // two-bone IK from the upper bone's end to the target (tx, ty). bend +1: middle joint forwards
  // (fore knee), -1: backwards (hock). With a pastern bone p, (tx, ty) is the hoof and `pa` the
  // pastern's world angle: the IK goes to the fetlock and the pastern hangs from it.
  leg(L, au, tx, ty, pa) {
    const [u, m, l, p] = L.b;
    if (p !== undefined) {
      const lp = this.bones[p].len;
      tx -= lp * Math.cos(pa);
      ty -= lp * Math.sin(pa);
    }
    this.rel(u, au);
    const J = this.pivot(m, this._b);
    const l1 = this.bones[m].len;
    const l2 = this.bones[l].len;
    const dx = tx - J[0];
    const dy = ty - J[1];
    const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9995);
    const a = Math.atan2(dy, dx);
    const cb = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const th1 = a + L.bend * Math.acos(cb);
    const jx = J[0];
    const jy = J[1];
    this.setWorld(m, th1);
    const kx = jx + l1 * Math.cos(th1);
    const ky = jy + l1 * Math.sin(th1);
    this.setWorld(l, Math.atan2(ty - ky, tx - kx));
    if (p !== undefined) this.setWorld(p, pa);
  }
  // Hind leg [femur, tibia, cannon, pastern] with the reciprocal apparatus (HIND_FLEX): one
  // flexion f bends stifle and hock together. The fetlock's distance from the hip joint gives f
  // (the reach shrinks as f grows), its direction the femur's angle; out of reach, the leg stays
  // at the nearest end of its range, still bent. (tx, ty) is the hoof, pa the pastern's angle.
  hind(L, tx, ty, pa) {
    const [u, m, l, p] = L.b;
    const B = this.bones;
    tx -= B[p].len * Math.cos(pa);
    ty -= B[p].len * Math.sin(pa);
    const J = this.pivot(u, this._b);
    const dx = tx - J[0];
    const dy = ty - J[1];
    const d = Math.hypot(dx, dy);
    const w = this._w || (this._w = [0, 0, 0, 0]);
    let lo = 0;
    let hi = 1;
    for (let it = 0; it < 14; it++) {
      const f = (lo + hi) / 2;
      this._hindChain(L, f, w);
      if (Math.hypot(w[0], w[1]) > d) lo = f;
      else hi = f;
    }
    this._hindChain(L, (lo + hi) / 2, w);
    const al = Math.atan2(dy, dx) - Math.atan2(w[1], w[0]);
    this.setWorld(u, al);
    this.setWorld(m, al + w[2]);
    this.setWorld(l, al + w[3]);
    this.setWorld(p, pa);
  }
  // The fetlock relative to the hip joint with the femur along +x, at flexion f: w[0..1]; the tibia's
  // and cannon's angles relative to the femur: w[2], w[3].
  _hindChain(L, f, w) {
    const B = this.bones;
    const F = HIND_FLEX;
    let j = 0;
    while (j < F.f.length - 2 && f > F.f[j + 1]) j++;
    const k = clamp((f - F.f[j]) / (F.f[j + 1] - F.f[j]), 0, 1);
    const deg = Math.PI / 180;
    const st = lerp(F.stifle[j], F.stifle[j + 1], k) * deg;
    const hk = lerp(F.hock[j], F.hock[j + 1], k) * deg;
    const a1 = -(Math.PI - st); // the tibia turns back at the stifle
    const a2 = a1 + (Math.PI - hk); // the cannon turns forward again at the hock
    const l0 = B[L.b[0]].len;
    const l1 = B[L.b[1]].len;
    const l2 = B[L.b[2]].len;
    w[0] = l0 + l1 * Math.cos(a1) + l2 * Math.cos(a2);
    w[1] = l1 * Math.sin(a1) + l2 * Math.sin(a2);
    w[2] = a1;
    w[3] = a2;
    return w;
  }
  hoof(L, out) {
    const last = L.b[L.b.length - 1];
    const p1 = this.bones[last].p1;
    return this.apply(last, p1[0], p1[1], out);
  }
  commit() {
    const S = this.S;
    for (let i = 0; i < NB; i++) this.uniform[i].set(S[i * 4], S[i * 4 + 1], S[i * 4 + 2], S[i * 4 + 3]);
  }
}

function makeLegs(bones, specs) {
  const idx = Object.fromEntries(bones.map((b, i) => [b[0], i]));
  return specs.map(([prefix, fore, near, off]) => {
    const b = [];
    for (let k = 0; idx[prefix + k] !== undefined; k++) b.push(idx[prefix + k]);
    const hoof = bones[b[b.length - 1]][3];
    const top = bones[b[0]][2];
    return { b, prefix, fore, near, off, nx: hoof[0], top, bend: fore ? 1 : -1, len: top[1] };
  });
}

// ---------------------------------------------------------------- particle shapes
const ROLE = { body: 0, rim: 1, hair: 2, horn: 3, eye: 4, hoof: 5 };

class Builder {
  constructor(seed) {
    this.r = mulberry32(seed);
    this.pos = [];
    this.skin = [];
    this.info = [];
    this.emit = []; // particle indices that shed stardust
  }
  rand(a, b) {
    return a + (b - a) * this.r();
  }
  add(x, y, z, a, b, w, role, size, gain, flutter = 0, emit = false) {
    if (emit) this.emit.push(this.pos.length / 3);
    this.pos.push(x, y, z);
    this.skin.push(a, b, w, role);
    this.info.push(size, gain, this.r(), flutter);
  }
}

function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}
function edgeDist(poly, x, y) {
  let m = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) m = Math.min(m, segDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]));
  return m;
}
// Two nearest of the given bones (by distance to the bone segment), inverse-distance weighted.
function bodySkin(bones, ids, x, y) {
  let a = -1;
  let b = -1;
  let wa = 0;
  let wb = 0;
  for (const i of ids) {
    const B = bones[i];
    const d = segDist(x, y, B.p0[0], B.p0[1], B.p1[0], B.p1[1]);
    const w = 1 / Math.pow(d + 0.03, 4);
    if (w > wa) {
      b = a;
      wb = wa;
      a = i;
      wa = w;
    } else if (w > wb) {
      b = i;
      wb = w;
    }
  }
  return [a, b < 0 ? a : b, wb / (wa + wb)];
}
// Points along a polyline, evenly spaced: calls fn(x, y, tx, ty, s) with the unit tangent and 0..1.
function along(pts, n, fn) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) / n;
    const L = s * total;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < L) i++;
    const t = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    fn(ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / len, (by - ay) / len, s, i - 1, t);
  }
  return total;
}

// Body fill: denser and brighter towards the outline (a lit volume seen from the side), plus a
// crisp rim of evenly spaced points that carries the silhouette.
function bodyShape(B, rig, poly, ids, o) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  let made = 0;
  let guard = 0;
  while (made < o.fill && guard++ < o.fill * 60) {
    const x = B.rand(x0, x1);
    const y = B.rand(y0, y1);
    if (!inside(poly, x, y)) continue;
    const e = edgeDist(poly, x, y);
    const rim = Math.exp(-e / 0.035);
    if (B.r() > 0.3 + 0.7 * rim) continue;
    const hw = o.halfW(x, y);
    const z = (B.r() < 0.5 ? -1 : 1) * hw * Math.sqrt(clamp(e / 0.1, 0, 1)) * (0.75 + 0.25 * B.r());
    const [a, b, w] = bodySkin(rig.bones, ids, x, y);
    B.add(x, y, z, a, b, w, ROLE.body, B.rand(o.size[0], o.size[1]), B.rand(o.gain[0], o.gain[1]) * (0.75 + 0.5 * rim), 0, B.r() < 0.06);
    made++;
  }
  const ring = [...poly, poly[0]];
  along(ring, o.rim, (x, y, tx, ty) => {
    const j = (B.r() - 0.5) * 0.006;
    const px = x - ty * j;
    const py = y + tx * j;
    const [a, b, w] = bodySkin(rig.bones, ids, px, py);
    B.add(px, py, (B.r() - 0.5) * 0.02, a, b, w, ROLE.rim, B.rand(o.size[0], o.size[1]) * 1.05, B.rand(0.85, 1.1) * o.rimGain, 0, B.r() < 0.05);
  });
}

// Faint inner line (muscle / jaw contours) that gives the luminous body some structure.
function line(B, rig, pts, ids, n, gain, size) {
  along(pts, n, (x, y) => {
    const [a, b, w] = bodySkin(rig.bones, ids, x, y);
    B.add(x + (B.r() - 0.5) * 0.008, y + (B.r() - 0.5) * 0.008, 0.03, a, b, w, ROLE.rim, size, gain * B.rand(0.7, 1));
  });
}

// Tapered tube along a bone chain (legs, horns, ears): points on the tube surface, which crowd
// at its edges in side view, so the limb reads as an outlined form.
function tube(B, pts, radii, bones, parent, z, n, o = {}) {
  const role = o.role ?? ROLE.body;
  const gainMul = o.gain ?? 1;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  for (let k = 0; k < n; k++) {
    const L = B.r() * total;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < L) i++;
    const t = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const rad = lerp(radii[i - 1], radii[i], t);
    const ph = B.r() * TAU;
    const c = Math.cos(ph);
    const edge = c * c;
    const x = ax + (bx - ax) * t + nx * rad * c;
    const y = ay + (by - ay) * t + ny * rad * c;
    const zz = z + rad * Math.sin(ph) * 0.5;
    const own = bones[i - 1];
    let a = own;
    let b = own;
    let w = 0;
    if (t < 0.22) {
      b = i - 2 >= 0 ? bones[i - 2] : parent;
      w = 0.5 * (1 - t / 0.22);
    } else if (t > 0.78 && i < pts.length - 1) {
      b = bones[i];
      w = 0.5 * ((t - 0.78) / 0.22);
    }
    const tip = o.hoof && i === pts.length - 1 && t > 0.86;
    if (o.rim && k % 3 === 0) {
      // crisp edge: a point exactly on the limb's outline
      const side = B.r() < 0.5 ? -1 : 1;
      B.add(ax + (bx - ax) * t + nx * rad * side, ay + (by - ay) * t + ny * rad * side, z, a, b, w, ROLE.rim, B.rand(0.013, 0.018), B.rand(0.75, 1.0) * gainMul * o.rim, 0, false);
    }
    B.add(x, y, zz, a, b, w, tip ? ROLE.hoof : role, B.rand(o.size?.[0] ?? 0.016, o.size?.[1] ?? 0.024), B.rand(0.6, 0.9) * (0.55 + 0.75 * edge) * gainMul * (tip ? 1.5 : 1), 0, tip ? B.r() < 0.3 : false);
  }
}

function legShape(B, L, bones, parent, radii, n, far) {
  const pts = [L.top, ...L.b.map((i) => bones[i][3])];
  tube(B, pts, radii, L.b, parent, far ? -LEG_Z : LEG_Z, n, { gain: far ? 0.5 : 1, hoof: true, size: [0.013, 0.02], rim: 1.3 });
}

// Lit volume for the horse: points fill the outline evenly (a dense glowing body, like the tree's
// particle mass), get brighter towards the outline and along the top line (light from above),
// and a fine, dense rim carries the silhouette without reading as a drawn line.
function volumeShape(B, rig, poly, ids, o) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  let made = 0;
  let guard = 0;
  while (made < o.fill && guard++ < o.fill * 40) {
    const x = B.rand(x0, x1);
    const y = B.rand(y0, y1);
    if (!inside(poly, x, y)) continue;
    const e = edgeDist(poly, x, y);
    const rim = Math.exp(-e / 0.04);
    // keep a little more near the edge so the form reads, but fill the inside too
    if (B.r() > 0.55 + 0.45 * rim) continue;
    const top = o.top(x, y);
    const hw = o.halfW(x, y);
    const z = (B.r() < 0.5 ? -1 : 1) * hw * Math.sqrt(clamp(e / 0.09, 0, 1)) * Math.sqrt(B.r());
    const [a, b, w] = o.skin?.(x, y, z >= 0) || bodySkin(rig.bones, ids, x, y);
    const g = B.rand(o.gain[0], o.gain[1]) * (0.62 + 0.55 * rim) * (0.8 + 0.5 * top) * (z >= 0 ? 1 : 0.75);
    B.add(x, y, z, a, b, w, ROLE.body, B.rand(o.size[0], o.size[1]), g, 0, B.r() < 0.03);
    made++;
  }
  const ring = [...poly, poly[0]];
  along(ring, o.rim, (x, y, tx, ty) => {
    const j = B.rand(-0.004, 0.006);
    const px = x - ty * j;
    const py = y + tx * j;
    const near = B.r() < 0.65;
    const sk = o.skin?.(px, py, near);
    const [a, b, w] = sk || bodySkin(rig.bones, ids, px, py);
    const top = o.top(px, py);
    // where a leg leaves the body the outline is the leg's, not a line across it
    let join = 1;
    for (const [ax, ay, bx, by, r] of o.joins || []) join = Math.min(join, smoothstep(r, r + 0.06, segDist(px, py, ax, ay, bx, by)));
    // the far thigh's share of the outline a little dimmer, like the far side of the fill
    const far = sk && !near ? 0.7 : 1;
    B.add(px, py, B.rand(-0.03, 0.03), a, b, w, ROLE.rim, B.rand(o.size[0], o.size[1]) * 0.9, B.rand(0.75, 1.05) * o.rimGain * (0.7 + 0.5 * top) * (0.12 + 0.88 * join) * far, 0, B.r() < 0.04);
  });
}

// Filled, tapered limb: most points inside the tube (the volume), a share on its outline.
function limb(B, pts, radii, bones, parent, z, n, o) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  for (let k = 0; k < n; k++) {
    // a little denser towards the top (the muscle) than down the slim cannon
    const L = Math.pow(B.r(), 1.15) * total;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < L) i++;
    const t = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const edge = k % 4 === 0;
    const across = edge ? (B.r() < 0.5 ? -1 : 1) * B.rand(0.9, 1.0) : B.rand(-1, 1) * Math.sqrt(B.r());
    // o.prof(segment, t) -> [front, back] half-widths (+n is the front of a downward bone), else a
    // round tube from the radii
    const pr = o.prof?.(i - 1, t);
    const rad = pr ? pr[across > 0 ? 0 : 1] : lerp(radii[i - 1], radii[i], t);
    const x = ax + (bx - ax) * t + nx * rad * across;
    const y = ay + (by - ay) * t + ny * rad * across;
    const zz = z + rad * B.rand(-0.5, 0.5) * Math.sqrt(1 - across * across);
    const own = bones[i - 1];
    let a = own;
    let b = own;
    let w = 0;
    const bl = o.blend?.[i - 1] ?? 0.2;
    if (t < bl) {
      b = i - 2 >= 0 ? bones[i - 2] : parent;
      w = 0.5 * (1 - t / bl);
    } else if (t > 0.8 && i < pts.length - 1) {
      b = bones[i];
      w = 0.5 * ((t - 0.8) / 0.2);
    }
    const hoof = i === pts.length - 1 && t > 0.55;
    // inside the body outline (the upper arm / thigh) the limb only thickens the body's own glow:
    // no outline there, so the leg grows out of one continuous form instead of a tube stuck on
    const inBody = o.body && inside(o.body, x, y);
    // joints: the outline thins out where two segments meet, so no bright knot or seam line
    const last = i === pts.length - 1;
    const jt = smoothstep(0, 0.22, t) * (last ? 1 : smoothstep(1, 0.78, t));
    const rim = edge && !inBody;
    let g = (rim ? 0.85 * (0.3 + 0.7 * jt) : 0.5 + 0.3 * Math.abs(across)) * o.gain * B.rand(0.75, 1.0);
    if (inBody) g *= 0.35;
    B.add(x, y, zz, a, b, w, hoof ? ROLE.hoof : rim ? ROLE.rim : ROLE.body, B.rand(o.size[0], o.size[1]), hoof ? g * 1.4 : g, 0, hoof && B.r() < 0.25);
  }
}

// [front, back] half-widths of the horse's hind leg along segment seg (femur, tibia, cannon,
// pastern) at t 0..1
function hindProfile(seg, t) {
  if (seg === 0) return [0.09, 0.11];
  if (seg === 1) {
    // behind, the hamstrings: the gaskin's back line runs on down from the buttock, near upright,
    // to the point of the hock (a deep triangle in side view, not a stick under the quarters)
    const back = t < 0.3 ? 0.2 : t < 0.85 ? lerp(0.2, 0.085, smoothstep(0.3, 0.85, t)) : lerp(0.085, 0.058, (t - 0.85) / 0.15);
    return [lerp(0.078, 0.04, t), back];
  }
  if (seg === 2) return [lerp(0.036, 0.027, Math.min(1, t * 3)) + 0.008 * smoothstep(0.8, 1, t), lerp(0.055, 0.03, smoothstep(0, 0.3, t)) + 0.008 * smoothstep(0.8, 1, t)];
  return [lerp(0.03, 0.038, t), lerp(0.032, 0.036, t)];
}

function buildHorse(density, seed) {
  const B = new Builder(seed);
  const rig = new Rig(HORSE_BONES);
  const bones = rig.bones;
  const body = [0, 1, 2, 3, 4];
  const halfW = (x) => (x < 0.3 ? 0.21 : x < 0.66 ? lerp(0.21, 0.07, (x - 0.3) / 0.36) : 0.065);
  // light from above: the top line and the crest catch it, the belly is in shade
  const top = (x, y) => clamp((y - (x > 0.45 ? 0.95 : 0.6)) / (x > 0.45 ? 0.45 : 0.4), 0, 1);
  // leg roots (forearm top, gaskin top): the body outline fades out across them
  const joins = [
    [HORSE_FORE[1][0], HORSE_FORE[1][1], lerp(HORSE_FORE[1][0], HORSE_FORE[2][0], 0.4), lerp(HORSE_FORE[1][1], HORSE_FORE[2][1], 0.4), 0.075],
    [-0.345, 0.55, -0.48, 0.49, 0.045],
    [-0.48, 0.49, -0.6, 0.6, 0.035],
  ];
  // the thigh and the lower buttock (below the hip joint, behind the flank) move with the femur,
  // the near side's with the near hind and the far side's with the far one; the croup and the top
  // of the buttock stay on the pelvis, so the quarters stay one round form as the leg swings
  const thigh = (x, y, near) => {
    const wf = smoothstep(0.87, 0.68, y) * smoothstep(-0.15, -0.32, x);
    return wf < 0.02 ? null : [near ? 13 : 17, 0, 1 - wf];
  };
  // no inner contour lines: the light of the volume alone models the form
  volumeShape(B, rig, HORSE_BODY, body, { fill: Math.round(5200 * density), rim: Math.round(1100 * Math.sqrt(density)), halfW, top, joins, skin: thigh, size: [0.012, 0.02], gain: [0.34, 0.52], rimGain: 0.8 });
  // ears, pricked forward; eye and nostril
  for (const z of [0.05, -0.05]) tube(B, [[0.65, 1.425], [0.66, 1.485], [0.672, 1.53]], [0.019, 0.013, 0.003], [4, 4], 4, z, Math.round(30 * density), { role: ROLE.rim, gain: z > 0 ? 1.2 : 0.6, size: [0.011, 0.016] });
  B.add(0.708, 1.352, 0.062, 4, 4, 0, ROLE.eye, 0.024, 1.15);
  B.add(0.831, 1.166, 0.05, 4, 4, 0, ROLE.rim, 0.015, 0.8);
  // legs: shoulder / hip, elbow / stifle, knee / hock, fetlock, hoof. Strong forearm and gaskin,
  // slim cannons, neat hooves.
  const legs = makeLegs(HORSE_BONES, [['fn', true, true, GALLOP_OFF.fn], ['ff', true, false, GALLOP_OFF.ff], ['hn', false, true, GALLOP_OFF.hn], ['hf', false, false, GALLOP_OFF.hf]]);
  for (const L of legs) {
    const n = Math.round((L.near ? 900 : 640) * (L.fore ? 1 : 1.3) * density);
    const pts = [L.top, ...L.b.map((i) => HORSE_BONES[i][3])];
    const radii = [0.085, 0.07, 0.036, 0.03, 0.036];
    const o = { gain: L.near ? 1 : 0.55, size: [0.011, 0.017], body: HORSE_BODY };
    if (!L.fore) {
      // hind: the thigh inside the quarters; a strong gaskin, deep behind (the hamstrings run into
      // it) and tapering to the hock, whose point stands out behind; the slim cannon, fetlock, hoof
      o.prof = hindProfile;
      o.blend = [0.2, 0.32, 0.22, 0.2];
    }
    limb(B, pts, radii, L.b, L.fore ? 1 : 0, L.near ? LEG_Z : -LEG_Z, n, o);
  }
  // mane: long strands streaming back off the crest in the wind of the gallop
  const strands = Math.round(56 * Math.sqrt(density));
  along(HORSE_CREST, strands, (x, y, tx, ty, s) => {
    const len = B.rand(0.18, 0.28) + 0.1 * Math.sin(Math.PI * clamp(s * 1.1, 0, 1));
    // drawn on the rest pose; the gallop carries the neck ~0.5 rad lower, so they lie back level
    const ang = Math.PI + 0.46 + B.rand(-0.1, 0.1) - s * 0.16;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const z = B.rand(-0.05, 0.07);
    const n = Math.round(lerp(12, 20, density));
    const [a, b, w] = bodySkin(bones, [2, 3, 4, 1], x, y);
    for (let k = 0; k < n; k++) {
      const u = (k + B.r()) / n;
      const px = x + dx * len * u;
      const py = y + dy * len * u + 0.03 * u + 0.022 * Math.sin(u * 5.5 + s * 9) * u;
      B.add(px, py, z + B.rand(-0.01, 0.01), a, b, w, ROLE.hair, B.rand(0.011, 0.017), B.rand(0.6, 0.95) * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.6))), 0.05 * u, u > 0.6 && B.r() < 0.35);
    }
  });
  // forelock
  for (let k = 0; k < Math.round(24 * density); k++) {
    const u = B.r();
    B.add(0.66 - 0.04 * u, 1.43 - 0.03 * u + B.rand(-0.01, 0.01), B.rand(-0.03, 0.06), 4, 4, 0, ROLE.hair, 0.012, 0.65 * (1 - 0.4 * u), 0.02 * u);
  }
  // tail: one heavy bundle of hair off the dock, thickest just past the dock and tapering to the
  // end, where it parts into a few locks that each draw together into a fine line (and dim).
  // No shader flutter: all its motion comes from the links (_tailSim), so the strands stay lines.
  const tailN = Math.round(2000 * density);
  const cum = [0];
  for (let i = 1; i < HORSE_TAIL.length; i++) cum.push(cum[i - 1] + Math.hypot(HORSE_TAIL[i][0] - HORSE_TAIL[i - 1][0], HORSE_TAIL[i][1] - HORSE_TAIL[i - 1][1]));
  const tailLen = cum[cum.length - 1];
  const bundle = (s) => lerp(0.045, 0.082, smoothstep(0, 0.32, s)) * (1 - 0.62 * smoothstep(0.32, 1, s));
  const nLock = 5;
  const locks = Array.from({ length: nLock }, (_, j) => ({
    a: ((j - (nLock - 1) / 2) / ((nLock - 1) / 2)) * 0.78 + B.rand(-0.08, 0.08),
    end: B.rand(0.84, 1),
    fan: B.rand(-0.025, 0.025) + ((j - (nLock - 1) / 2) / (nLock - 1)) * 0.06,
    z: B.rand(-0.035, 0.035),
    ph: B.rand(0, TAU),
  }));
  const tailEmit = [];
  for (let k = 0; k < tailN; k++) {
    const L = locks[k % nLock];
    // along the tail: denser where the bundle is wide, but a steady line of points out to each tip
    let s = 0;
    do s = B.r() * L.end;
    while (B.r() > 0.4 + 0.6 * (bundle(s) / 0.082));
    const f = s / L.end; // along this lock
    const l = s * tailLen;
    let seg = 0;
    while (seg < cum.length - 2 && cum[seg + 1] < l) seg++;
    const t = (l - cum[seg]) / (cum[seg + 1] - cum[seg]);
    const [ax, ay] = HORSE_TAIL[seg];
    const [bx, by] = HORSE_TAIL[seg + 1];
    const len = cum[seg + 1] - cum[seg];
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    // the lock's line across the bundle, a gentle wave in it, its own band drawing in to the tip
    // (one even bundle near the root; out towards the tip each lock gathers round its own line)
    const band = (bundle(s) / nLock) * 1.6 * (1 - 0.9 * smoothstep(0.45, 0.95, f));
    const e1 = B.rand(-1, 1);
    const e = lerp(e1, (e1 + B.rand(-1, 1)) / 2, smoothstep(0.4, 0.8, f));
    const off = L.a * bundle(s) + L.fan * smoothstep(0.5, 1, s) + 0.008 * Math.sin(s * 8 + L.ph) * s + e * band;
    const x = ax + (bx - ax) * t + nx * off;
    const y = ay + (by - ay) * t + ny * off;
    const z = L.z * smoothstep(0.1, 0.6, s) + B.rand(-1, 1) * lerp(0.035, 0.006, smoothstep(0, 0.6, s));
    const bone = TAIL_BONE + seg;
    let b = bone;
    let w = 0;
    if (t > 0.5 && seg < cum.length - 2) {
      b = bone + 1;
      w = t - 0.5;
    } else if (t < 0.5) {
      b = seg ? bone - 1 : 0;
      w = 0.5 - t;
    }
    const gain = B.rand(0.6, 0.95) * (0.25 + 0.75 * smoothstep(0, 0.12, s)) * (1 - 0.6 * smoothstep(0.45, 1, f));
    if (f > 0.8 && B.r() < 0.25) tailEmit.push(B.pos.length / 3);
    B.add(x, y, z, bone, b, clamp(w, 0, 0.5), ROLE.hair, B.rand(0.011, 0.017) * (1 - 0.3 * f), gain, 0);
  }
  return { B, rig, legs, emitters: B.emit, tailEmit };
}

function buildGoat(density, seed) {
  const B = new Builder(seed);
  const rig = new Rig(GOAT_BONES);
  const bones = rig.bones;
  const body = [0, 1, 2, 3];
  const halfW = (x) => (x < 0.26 ? 0.19 : x < 0.52 ? lerp(0.19, 0.08, (x - 0.26) / 0.26) : 0.075);
  bodyShape(B, rig, GOAT_BODY, body, { fill: Math.round(950 * density), rim: Math.round(380 * Math.sqrt(density)), halfW, size: [0.016, 0.026], gain: [0.26, 0.46], rimGain: 1.2 });
  line(B, rig, [[0.2, 0.98], [0.28, 0.9], [0.35, 0.8], [0.37, 0.72]], body, Math.round(26 * density), 0.5, 0.017);
  line(B, rig, [[-0.28, 0.96], [-0.34, 0.86], [-0.33, 0.74], [-0.28, 0.64]], body, Math.round(26 * density), 0.45, 0.017);
  // horns: back-curving, in the theme's horn colour, the near one bright
  for (const [z, g, dx] of [[0.05, 1.0, 0], [-0.05, 0.55, -0.025]]) {
    const pts = GOAT_HORN.map(([x, y]) => [x + dx, y]);
    tube(B, pts, [0.036, 0.033, 0.028, 0.023, 0.018, 0.012, 0.005], [3, 3, 3, 3, 3, 3], 3, z, Math.round(130 * density), { role: ROLE.horn, gain: g * 1.25, size: [0.016, 0.024] });
  }
  // ears: slim, held out sideways and a little down
  for (const [z, g] of [[0.07, 1.0], [-0.07, 0.55]]) tube(B, [[0.47, 1.28], [0.4, 1.25], [0.33, 1.2]], [0.024, 0.024, 0.008], [3, 3], 3, z, Math.round(34 * density), { role: ROLE.rim, gain: g });
  B.add(0.565, 1.245, 0.07, 3, 3, 0, ROLE.eye, 0.03, 1.0);
  // beard
  for (let k = 0; k < Math.round(70 * density); k++) {
    const u = Math.pow(B.r(), 0.8);
    const sx = B.rand(-1, 1);
    B.add(0.7 - 0.03 * u + sx * 0.018 * (1 - u * 0.6), 1.035 - 0.15 * u, B.rand(-0.02, 0.03), 3, 3, 0, ROLE.hair, B.rand(0.013, 0.019), B.rand(0.5, 0.85) * (1 - 0.3 * u), 0.012 * u, u > 0.7 && B.r() < 0.3);
  }
  // tail: a short upright flag
  for (let k = 0; k < Math.round(60 * density); k++) {
    const s = B.r();
    const seg = s < 0.5 ? 0 : 1;
    const t = seg ? (s - 0.5) * 2 : s * 2;
    const p0 = bones[16 + seg].p0;
    const p1 = bones[16 + seg].p1;
    const wdt = 0.035 - 0.015 * s;
    const ac = B.rand(-1, 1);
    B.add(lerp(p0[0], p1[0], t) + ac * wdt, lerp(p0[1], p1[1], t) + ac * 0.01, B.rand(-0.03, 0.03), 16 + seg, seg ? 16 : 0, seg ? 0.3 * (1 - t) : 0.4 * (1 - t), ROLE.hair, B.rand(0.015, 0.02), B.rand(0.5, 0.8), 0.01 * s, s > 0.7 && B.r() < 0.2);
  }
  const legs = makeLegs(GOAT_BONES, [['fn', true, true, 0.0], ['ff', true, false, 0.5], ['hn', false, true, 0.5], ['hf', false, false, 0.0]]);
  for (const L of legs) {
    const n = Math.round((L.near ? 230 : 160) * density);
    if (L.fore) legShape(B, L, GOAT_BONES, 1, [0.055, 0.038, 0.026, 0.022], n, !L.near);
    else legShape(B, L, GOAT_BONES, 0, [0.085, 0.045, 0.028, 0.022], n, !L.near);
  }
  return { B, rig, legs, emitters: B.emit };
}

// ---------------------------------------------------------------- one animal = rig + points + placement
class Animal {
  constructor(built, uniforms, colors, dis) {
    const { B, rig, legs, emitters } = built;
    this.rig = rig;
    this.legs = legs;
    this.emitters = emitters;
    this.tailEmit = built.tailEmit || []; // horse: the tips of the tail's locks
    // emitters on the mane and tail (role 2): the meteor trail
    this.hairEmit = emitters.filter((i) => B.skin[i * 4 + 3] === ROLE.hair);
    if (!this.hairEmit.length) this.hairEmit = emitters;
    this.rest = new Float32Array(B.pos);
    this.skinA = new Float32Array(B.skin);
    this.count = B.pos.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.rest, 3));
    g.setAttribute('aSkin', new THREE.BufferAttribute(this.skinA, 4));
    g.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(B.info), 4));
    this.state = new THREE.Vector4(0, 0, 0, 1);
    this.dis = new THREE.Vector4(dis[0], dis[1], 0, 0);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        u_bone: { value: rig.uniform },
        u_state: { value: this.state },
        u_col: { value: colors },
        u_dis: { value: this.dis },
        u_bold: { value: 0 },
      },
      vertexShader: ANIMAL_VS,
      fragmentShader: ANIMAL_FS,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.matrixAutoUpdate = false;
    this.points.renderOrder = 11;
    // drawn first, normal blending: a soft dark body that hides the tree behind the animal
    this.shadowMaterial = new THREE.ShaderMaterial({
      uniforms: this.material.uniforms,
      defines: { OCCLUDE: 1 },
      vertexShader: ANIMAL_VS,
      fragmentShader: ANIMAL_FS,
      blending: THREE.NormalBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.shadow = new THREE.Points(g, this.shadowMaterial);
    this.shadow.frustumCulled = false;
    this.shadow.matrixAutoUpdate = false;
    this.shadow.renderOrder = 10;
    this.geometry = g;
    this.M = new THREE.Matrix4();
    this._p = [0, 0];
  }
  // World position of particle i under the current pose and placement matrix M.
  particleWorld(i, out) {
    const k = i * 4;
    const x = this.rest[i * 3];
    const y = this.rest[i * 3 + 1];
    const rig = this.rig;
    const pa = rig.apply(this.skinA[k], x, y, [0, 0]);
    const pb = rig.apply(this.skinA[k + 1], x, y, this._p);
    const w = this.skinA[k + 2];
    return out.set(lerp(pa[0], pb[0], w), lerp(pa[1], pb[1], w), this.rest[i * 3 + 2]).applyMatrix4(this.M);
  }
  localWorld(x, y, z, out) {
    return out.set(x, y, z).applyMatrix4(this.M);
  }
  show(on) {
    this.geometry.setDrawRange(0, on ? this.count : 0);
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.shadowMaterial.dispose();
  }
}

// ---------------------------------------------------------------- stardust ring buffer
class Dust {
  constructor(capacity, uniforms) {
    this.cap = capacity;
    this.cursor = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
    this.vel = new THREE.BufferAttribute(new Float32Array(capacity * 4), 4);
    this.life = new THREE.BufferAttribute(new Float32Array(capacity), 1);
    this.col = new THREE.BufferAttribute(new Float32Array(capacity * 4), 4);
    for (const a of [this.pos, this.vel, this.life, this.col]) a.setUsage(THREE.DynamicDrawUsage);
    // never born: birth far in the future
    for (let i = 0; i < capacity; i++) this.vel.array[i * 4 + 3] = 1e9;
    g.setAttribute('position', this.pos);
    g.setAttribute('aB', this.vel);
    g.setAttribute('aL', this.life);
    g.setAttribute('aC', this.col);
    this.geometry = g;
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms },
      vertexShader: DUST_VS,
      fragmentShader: DUST_FS,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;
    this.lo = Infinity;
    this.hi = -1;
    this.wrapped = false;
  }
  spawn(p, v, birth, life, color, size, seed, gain) {
    const i = this.cursor;
    this.cursor = (i + 1) % this.cap;
    if (this.cursor === 0) this.wrapped = true;
    this.pos.array.set([p.x, p.y, p.z], i * 3);
    this.vel.array.set([v.x, v.y, v.z, birth], i * 4);
    this.life.array[i] = life;
    this.col.array.set([color, size, seed, gain], i * 4);
    this.lo = Math.min(this.lo, i);
    this.hi = Math.max(this.hi, i);
  }
  flush() {
    if (this.hi < 0) return;
    const ranges = this.wrapped ? [[0, this.cap]] : [[this.lo, this.hi + 1]];
    for (const a of [this.pos, this.vel, this.life, this.col]) {
      a.clearUpdateRanges();
      for (const [s, e] of ranges) a.addUpdateRange(s * a.itemSize, (e - s) * a.itemSize);
      a.needsUpdate = true;
    }
    this.lo = Infinity;
    this.hi = -1;
    this.wrapped = false;
  }
  clear() {
    for (let i = 0; i < this.cap; i++) this.vel.array[i * 4 + 3] = 1e9;
    this.lo = 0;
    this.hi = this.cap - 1;
    this.flush();
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

// ---------------------------------------------------------------- the show
export class Animals {
  constructor(exp) {
    this.exp = exp;
    const density = clamp(exp.quality?.density ?? 1, 0.4, 1.2);
    this._t2v = new THREE.Vector3();
    const u = exp.u;
    const shared = { u_time: u.u_time, u_pixelScale: u.u_pixelScale, u_sizeBoost: u.u_sizeBoost };
    // colours follow the theme (ANIMAL_COLORS), eased like the tree's own palette
    const vecs = (n) => Array.from({ length: n }, () => new THREE.Vector3());
    this.colors = { horse: vecs(5), goat: vecs(5), dust: vecs(4) };
    this._themeId = null;
    this._setColors(exp.themeId, 1);
    this.horse = new Animal(buildHorse(density, 11), shared, this.colors.horse, [-1.7, 2.6]);
    this.goat = new Animal(buildGoat(density, 23), shared, this.colors.goat, [-0.56, 1.35]);
    // facing left (in from the right) it is drawn mirrored, so its near side stays the side towards
    // the camera
    this.goat.mirror = true;
    this.dust = new Dust(Math.round(9000 * Math.max(0.6, density)), { ...shared, u_dcol: { value: this.colors.dust } });
    this._dustRate = clamp(density, 0.55, 1);
    this.object = new THREE.Group();
    this.object.name = 'animals';
    this.object.add(this.horse.shadow, this.goat.shadow, this.horse.points, this.goat.points, this.dust.points);
    const tick = (renderer) => this._tick(renderer);
    for (const o of this.object.children) o.onBeforeRender = tick;
    this.horse.show(false);
    this.goat.show(false);
    exp.scene.add(this.object);
    this.t0 = null;
    this._frame = -1;
    this._step = -1;
    this._v = new THREE.Vector3();
    this._w = new THREE.Vector3();
    this._q = new THREE.Vector3();
    this._r = new THREE.Vector3();
    this._h = [0, 0];
    this._t2 = new THREE.Vector2();
    this._prevPsi = null;
    this._hoofCbs = [];
    this._hoofPsi = null;
    this._hoofPos = new THREE.Vector3();
    this._hoofEv = { leg: '', position: this._hoofPos, strength: 0 };
    window.__animals = this;
  }

  onHoof(cb) {
    if (typeof cb !== 'function') return () => {};
    this._hoofCbs.push(cb);
    return () => (this._hoofCbs = this._hoofCbs.filter((f) => f !== cb));
  }

  // Hoofbeats for onHoof: a leg's cycle wrapping since the last frame is a touchdown.
  _hoofbeats(live) {
    const A = this.horse;
    const psi = A.legs.map((L) => frac(A.phi - L.off));
    const prev = this._hoofPsi;
    this._hoofPsi = psi;
    if (!live || !prev || !this._hoofCbs.length) return;
    const cam = this.exp.camera;
    A.legs.forEach((L, i) => {
      if (!(psi[i] < prev[i] - 0.5)) return;
      A.rig.hoof(L, this._h);
      const p = A.localWorld(this._h[0], this._h[1], L.near ? LEG_Z : -LEG_Z, this._hoofPos);
      // softer while the hoof is still off screen at the edges; the far legs and the fores a
      // little softer than the near hinds that drive the stride
      const q = this._w.copy(p).project(cam);
      const inView = 1 - smoothstep(0.85, 1.15, Math.abs(q.x));
      const strength = clamp((L.near ? 1 : 0.75) * (L.fore ? 0.85 : 1) * (0.25 + 0.75 * inView), 0, 1);
      this._hoofEv.leg = L.prefix;
      this._hoofEv.strength = strength;
      for (const cb of this._hoofCbs) cb(this._hoofEv);
    });
  }

  get playing() {
    return this.t0 !== null && this.exp.time - this.t0 < this._end();
  }

  playShow() {
    this.t0 = this.exp.time;
    this._step = -1;
    this.text = null;
    this._leapAz = null;
    this._prevPsi = null;
    this._plan();
    const fw = this.exp.fireworks;
    if (fw && fw !== this._fw) {
      this._off?.();
      this._fw = fw;
      this._off = fw.on('burst', (e) => this._onBurst(e));
    }
  }

  stop() {
    this.t0 = null;
    this.horse.show(false);
    this.goat.show(false);
  }

  dispose() {
    this.stop();
    this._off?.();
    this.exp.scene.remove(this.object);
    this.horse.dispose();
    this.goat.dispose();
    this.dust.dispose();
    if (window.__animals === this) window.__animals = null;
  }

  // Ease the animals' colours towards the theme's set (k = 1: jump).
  _setColors(id, k) {
    const set = ANIMAL_COLORS[id] || ANIMAL_COLORS.gilded;
    const C = this.colors;
    for (let i = 0; i < 5; i++) {
      C.horse[i].lerp(this._t2v.set(...(set.horse[i] || set.horse[3])), k);
      C.goat[i].lerp(this._t2v.set(...(set.goat[i] || set.goat[3])), k);
    }
    C.dust[0].copy(C.horse[2]);
    C.dust[1].copy(C.goat[0]);
    C.dust[2].copy(C.horse[3]).lerp(this._t2v.set(...SPARK_WHITE), 0.3);
    C.dust[3].set(...SPARK_WHITE);
  }

  // The text shell's burst: where the glyphs will stand. width / height are filled in by
  // fireworks.js once the glyphs are laid out (a moment later, long before the goat needs them).
  _onBurst(e) {
    if (e.type !== 'text' || this.t0 === null) return;
    const cam = this.exp.camera;
    cam.updateMatrixWorld();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const back = new THREE.Vector3();
    cam.matrixWorld.extractBasis(right, up, back);
    this.text = { ev: e, centre: e.position.clone(), right, up, burst: this.exp.time - this.t0 + (e.delay || 0) };
  }

  // ------------------------------------------------------------ planning (at show start)
  _plan() {
    const exp = this.exp;
    const cam = exp.camera;
    cam.updateMatrixWorld();
    const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const fwd = new THREE.Vector3(TARGET.x - camPos.x, 0, TARGET.z - camPos.z);
    const distH = fwd.length() || 20;
    fwd.divideScalar(distH);
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const portrait = cam.aspect < 0.8;
    // a camera-facing vertical plane well in front of the tree: the animals run on the air there
    const D = distH * (portrait ? 0.6 : 0.64);
    const hit = (u, v) => {
      const dir = new THREE.Vector3(u, v, 0.5).unproject(cam).sub(camPos).normalize();
      const s = D / Math.max(dir.dot(fwd), 0.05);
      return camPos.clone().addScaledVector(dir, s);
    };
    const visH = hit(0, 1).y - hit(0, -1).y;
    const visW = hit(-1, 0).distanceTo(hit(1, 0));
    const feet = hit(0, portrait ? -0.6 : -0.8);
    // the horse is a pegasus high in the sky; the goat keeps its size on the ground
    // the horse stands about twice as tall as the goat does on the glyphs (a horse is much the
    // bigger animal), and still fits on the screen whole as it passes
    const hsc = portrait ? Math.min(visW * 0.255, visH * 0.12) : Math.min(visW * 0.125, visH * 0.172);
    const gsc = (portrait ? Math.min(visW * 0.3, visH * 0.2) : Math.min(visW * 0.19, visH * 0.25)) * 0.68;
    // predicted text (fireworks.js _textCentre / text()), replaced by the real one at the burst
    const top = TREE_TOP.clone().project(cam).y;
    const tv = top < 0.62 ? Math.min(top + 0.18, 0.76) : 0.55;
    const tdir = new THREE.Vector3(0, tv, 0.5).unproject(cam).sub(camPos).normalize();
    const tdist = camPos.distanceTo(TARGET);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const ratio = 4.3;
    const th = Math.min(2 * tdist * tanH * 0.155, (2 * tdist * tanH * cam.aspect * (portrait ? 0.68 : 0.8)) / ratio, 3.2);
    const tr = new THREE.Vector3();
    const tu = new THREE.Vector3();
    cam.matrixWorld.extractBasis(tr, tu, new THREE.Vector3());
    this.predicted = {
      centre: camPos.clone().addScaledVector(tdir, tdist),
      right: tr,
      up: tu,
      width: th * ratio,
      height: th,
      burst: SHOW_TEXT_AT + SHOW_TEXT_FLIGHT,
    };
    const half = visW / 2;
    // With 人影 shown the goat comes on sooner and trots up to her: she pats it before it leaps
    // (figures-time.js). Set for each show as it starts, like its size.
    const fig = exp.figures?.on ? exp.figures : null;
    this.petting = !!fig;
    this.plan = {
      gIn: fig ? ACT.goatIn : GOAT_IN,
      gDecel: fig ? ACT.goatDecel : GOAT_DECEL,
      gStop: fig ? ACT.goatStop : GOAT_STOP_T,
      camPos,
      fwd,
      right,
      up: new THREE.Vector3(0, 1, 0),
      feet,
      D,
      visW,
      visH,
      hsc,
      gsc,
      portrait,
      az0: exp.orbit?.azimuth ?? 0,
      // in from the left low in the sky, out at the right higher up, on a gentle arc (feet height)
      horseA: hit(-1, portrait ? 0.3 : 0.15).addScaledVector(right, -1.05 * hsc),
      horseB: hit(1, portrait ? 0.46 : 0.28).addScaledVector(right, 1.8 * hsc),
      horseArc: visH * 0.04,
      goatX0: half + 0.95 * gsc,
      goatX1: half * (portrait ? 0.42 : 0.36),
    };
    const p = this.plan;
    // The pegasus keeps the same screen time on every display: its flight speed follows the width
    // it has to cross (the visible width at its own depth), so a narrow upright phone sees the
    // same pass as a wide desktop or the car's landscape screen. The mid-pass dip follows the
    // aspect (horseDip): deep on an upright phone, only a light easing on wide screens.
    p.prof = horseProf(horseDip(cam.aspect));
    p.horseT = horsePassTime(p, cam);
    p.horseV = null; // rig units / s for the gait; null: from the path
    // goat speed: cruise, then ease to a stop (v = v0 (1 - u)^2 while slowing)
    if (fig) {
      p.gsc = GOAT_AT.cm * fig.mesh.scale.x;
      p.goatX0 = half + 0.95 * p.gsc;
      p.goatX1 = p.goatX0 - this._goatPath().len;
    }
    const T1 = p.gDecel - p.gIn;
    p.goatV0 = (p.goatX1 - p.goatX0) / (T1 + p.gStop / 3);
  }

  _textInfo() {
    const P = this.predicted;
    const T = this.text;
    if (!T) return P;
    const w = T.ev.width ?? P.width;
    const h = T.ev.height ?? P.height;
    return { centre: T.centre, right: T.right, up: T.up, width: w, height: h, burst: T.burst };
  }

  _end() {
    const tb = this.text ? this.text.burst : SHOW_TEXT_AT + SHOW_TEXT_FLIGHT;
    return tb + TEXT_FLY + TEXT_HOLD + 0.5 + DISSOLVE_T + 2.0;
  }

  // Follow the orbit's turning (auto-rotation or a drag) so the paths stay in view.
  _follow(v, out) {
    const a = (this.exp.orbit?.azimuth ?? this.plan.az0) - this.plan.az0;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return out.set(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }

  _place(A, pos, X, sc) {
    const Y = this._w.set(0, 1, 0);
    const Z = this._q.crossVectors(X, Y).normalize();
    if (A.mirror) Z.negate();
    A.M.set(X.x * sc, Y.x * sc, Z.x * sc, pos.x, X.y * sc, Y.y * sc, Z.y * sc, pos.y, X.z * sc, Y.z * sc, Z.z * sc, pos.z, 0, 0, 0, 1);
    for (const o of [A.points, A.shadow]) {
      o.matrix.copy(A.M);
      o.matrixWorld.copy(A.M);
    }
    A.state.w = sc;
  }

  // ------------------------------------------------------------ horse
  _horseU(ts) {
    return (ts - HORSE_IN) / this.plan.horseT;
  }

  // The horse's body at show time ts, closed form (shared by the pose and the tail's chain):
  // path fraction u, speed factor kf (1 = the pass's mean), air speed V and its rate of change acc
  // (rig units / s, / s^2), heading tilt ang, stride phase phi, the stride's bounce share bf, rise
  // ry, pitch, back flex, and the dock's angle on the hip.
  _horseBody(ts, o) {
    const p = this.plan;
    const tau = this._horseU(ts);
    const run = this._q.copy(p.horseB).sub(p.horseA);
    const sc = p.hsc;
    if (p.horseV != null) {
      // the lab's ?hold: galloping on the spot, in a steady wind
      o.u = clamp(tau, 0, 1);
      o.kf = 1;
      o.V = p.horseV;
      o.acc = 0;
    } else {
      const pr = horseProfile(p.prof, tau, this._h);
      o.u = pr[0];
      o.kf = pr[1];
      const v0 = run.length() / p.horseT / sc;
      o.V = v0 * o.kf;
      o.acc = (v0 * (p.prof.speed(tau + 0.01) - p.prof.speed(tau - 0.01))) / (0.02 * p.horseT);
    }
    // heading along the path, nose up a little on the climb
    const dx = run.dot(p.right);
    const dy = run.dot(p.up) + p.horseArc * Math.PI * Math.cos(Math.PI * o.u);
    o.ang = Math.atan2(dy, dx) * 0.55;
    o.phi = frac((ts - HORSE_IN) / GALLOP_P + 0.3);
    const cw = (k) => Math.cos(TAU * (o.phi - k));
    // a slower canter bounds less (the stride keeps its rhythm)
    const kv = clamp(o.V / HORSE_V, 0, 1);
    o.bf = 0.55 + 0.45 * smoothstep(0.15, 0.85, kv);
    // one rise and fall a stride: highest at the end of the suspension, lowest under the fore stance
    o.ry = 0.03 + 0.065 * o.bf * cw(0.86);
    // pitch: the hinds land with the forehand high, the body tips nose-down over the hind stance
    // onto the forelegs, which vault it back up into the suspension. The back rounds while the
    // legs are gathered and stretches while they are spread.
    o.pitch = 0.1 * o.bf * cw(0.0);
    o.flex = 0.075 * o.bf * cw(0.86);
    // the dock: carried up and out in the gallop, relaxed to about level when slow; it lifts and
    // drops a little after the body each stride
    o.dock = 0.3 * (1 - smoothstep(0.3, 0.9, kv)) - 0.6 * o.pitch + 0.1 * o.bf * Math.sin(TAU * (o.phi - 0.95));
    return o;
  }

  // Pose + placement at show time ts. Returns false when off stage.
  _horse(ts) {
    const A = this.horse;
    const p = this.plan;
    const tau = this._horseU(ts);
    if (tau < 0 || tau > 1) return false;
    const o = this._horseBody(ts, this._hb || (this._hb = {}));
    const sc = p.hsc;
    const u = o.u;
    const pos = this._v.copy(p.horseA).lerp(p.horseB, u).addScaledVector(p.up, p.horseArc * Math.sin(Math.PI * u));
    this._follow(pos, pos);
    const ang = o.ang;
    const speed = o.V * sc;
    const X = this._follow(p.right, this._r).normalize();
    const Xp = X.multiplyScalar(Math.cos(ang)).addScaledVector(p.up, Math.sin(ang));
    this._place(A, pos, Xp, sc);

    // Gallop: LH, RH, LF, RF footfalls, then the suspension with all four legs gathered under the
    // body (Muybridge). On the air the "ground" is imaginary; the stride keeps the real rhythm and
    // the planted hooves sweep back at the flight speed.
    const phi = o.phi;
    const rig = A.rig;
    const cw = (k) => Math.cos(TAU * (phi - k));
    const sweep = Math.round(clamp(o.V * GALLOP_DUTY * GALLOP_P, 0.2, 0.62) * 100) / 100;
    if (A.sweep !== sweep) {
      A.sweep = sweep;
      A.keys = [gallopKeys(true, sweep), gallopKeys(false, sweep)];
    }
    rig.rx = 0;
    rig.ry = o.ry;
    rig.set(0, o.pitch + o.flex * 0.5);
    rig.rel(1, -o.flex);
    // the neck swings down as the forelegs take the weight and lifts in the suspension; the poll
    // follows a beat later and the head partly counters it, so the head nods once a stride
    rig.rel(2, -0.46 + 0.14 * o.bf * cw(0.92));
    rig.rel(3, -0.1 + 0.06 * o.bf * cw(0.04));
    rig.rel(4, 0.32 - 0.07 * o.bf * cw(0.98));
    const G = this._g3 || (this._g3 = [0, 0, 0]);
    for (const L of A.legs) {
      gait(A.keys[L.fore ? 0 : 1], frac(phi - L.off), G);
      if (L.fore) rig.leg(L, 0.8 * (G[0] - L.nx), G[0], G[1], G[2]);
      else rig.hind(L, G[0], G[1], G[2]);
    }
    // tail: the dock on the hip, the hair links from the spring chain
    rig.rel(TAIL_BONE, o.dock);
    const tb = this._tailSim(ts);
    const ca = Math.cos(ang);
    const ta = Math.tan(ang);
    for (let i = 0; i < TAIL_SEGS; i++) {
      // a world direction in the side plane (back and b below level) in rig coordinates (the rig's
      // x axis is tilted up by ang, its y stays upright)
      const wx = -Math.cos(tb[i]);
      const wy = -Math.sin(tb[i]);
      rig.setWorld(TAIL_BONE + 1 + i, Math.atan2(wy - wx * ta, wx / ca));
    }
    // mane hair: the stride phase for its follow-through in the shader; it streams less when slow
    A.dis.w = TAU + phi * TAU;
    A.state.x = 1;
    A.state.y = 0.4 + 0.6 * smoothstep(0.2, 0.9, o.V / HORSE_V);
    A.state.z = 0;
    A.phi = phi;
    A.speedW = speed;
    A.kv = o.V / HORSE_V;
    return true;
  }

  // The tail's hair: TAIL_SEGS links, each one's angle below level b (world side plane) a damped
  // spring towards a target that bends from the link before it towards where the forces on the
  // hair point: the wind of the flight (drag ~ V^2) back, gravity down, and while slowing its
  // momentum forward. So it streams out behind at a gallop, falls in a curve off the dock when
  // slow, and each stride's lift of the dock runs down it as a wave. Integrated at a fixed step
  // from the start of the pass (a given show time always gives the same tail); interpolated
  // between steps. Returns the links' angles (reused array).
  _tailSim(ts) {
    const H = 1 / 120;
    const t = ts - HORSE_IN;
    let S = this._tailS;
    if (!S || S.T !== this.plan.horseT || S.plan !== this.plan || t < (S.k - 1) * H) {
      S = this._tailS = { T: this.plan.horseT, plan: this.plan, k: 0, b: new Float64Array(TAIL_SEGS), w: new Float64Array(TAIL_SEGS), pb: new Float64Array(TAIL_SEGS), out: new Float64Array(TAIL_SEGS) };
      this._tailStep(S, 0, 0, true);
      S.pb.set(S.b);
    }
    while (S.k * H < t) {
      S.pb.set(S.b);
      S.k++;
      this._tailStep(S, S.k * H, H, false);
    }
    const a = clamp((t - (S.k - 1) * H) / H, 0, 1);
    for (let i = 0; i < TAIL_SEGS; i++) S.out[i] = lerp(S.pb[i], S.b[i], a);
    return S.out;
  }

  _tailStep(S, t, h, init) {
    const o = this._horseBody(t + HORSE_IN, this._tb || (this._tb = {}));
    // the dock's direction in the world side plane, as an angle below level (backwards)
    const d = HORSE_BONES[TAIL_BONE];
    const la = Math.atan2(d[3][1] - d[2][1], d[3][0] - d[2][0]) + o.pitch + o.flex * 0.5 + o.dock;
    const wx = Math.cos(la) * Math.cos(o.ang);
    const wy = Math.cos(la) * Math.sin(o.ang) + Math.sin(la);
    const bDock = Math.atan2(-wy, -wx);
    // where the forces on the hair point: drag of the flight's wind, gravity, slowing momentum
    const g = 14;
    const fx = 3.0 * o.V * o.V + 0.15 * o.acc;
    const bEq = Math.min(Math.atan2(g, fx), 1.62);
    const kv = clamp(o.V / HORSE_V, 0, 1.4);
    // a flutter that runs down the hair with the stride at speed; a slow, soft sway when it hangs
    const flut = 0.12 * Math.min(kv, 1.2);
    const sway = 0.07 * (1 - Math.min(kv, 1));
    const om = TAU * 1.45;
    const ze = 0.62;
    let prev = bDock;
    for (let i = 0; i < TAIL_SEGS; i++) {
      const k = 0.3 + 0.12 * i;
      const wave = flut * Math.sin(TAU * (o.phi - 0.14 * i)) * (i / TAIL_SEGS) + sway * Math.sin(TAU * 0.5 * t - 0.45 * i) * ((i + 1) / TAIL_SEGS);
      const target = prev + k * (bEq + wave - prev);
      if (init) {
        S.b[i] = target;
        S.w[i] = 0;
      } else {
        S.w[i] += h * (om * om * (target - S.b[i]) - 2 * ze * om * S.w[i]);
        S.b[i] += h * S.w[i];
      }
      prev = S.b[i];
    }
  }

  // ------------------------------------------------------------ goat
  _goatTimes() {
    const T = this._textInfo();
    const tb = T.burst;
    const n = Math.max(1, Math.round(T.width / (T.height * 1.07)));
    // the glyph one in from the right, its side; from beside her, the first (it leaps the way it faces)
    const ci = this.petting ? 0 : n >= 2 ? n - 2 : 0;
    const ux = -T.width / 2 + (T.width * (ci + 0.5)) / n;
    const fall = tb + TEXT_FLY + TEXT_HOLD + 0.11 + 0.22 * ((ux / (T.width / 2) + 1) / 2);
    return { T, tb, ux, leap: tb + LEAP_AT, land: tb + LEAP_AT + LEAP_T, fall };
  }

  // Where the goat stands on the text: on top of its glyph, smaller with the distance (it has
  // leapt into the sky), and sunk into the glyph / shrunk a little more if its head would leave
  // the frame (the text sits high, more so in portrait).
  _landing(G, P0) {
    const T = G.T;
    const cam = this.exp.camera;
    cam.updateMatrixWorld();
    const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const base = T.centre.clone().addScaledVector(T.right, G.ux);
    const k = base.distanceTo(camPos) / Math.max(1, P0.distanceTo(camPos));
    // about a glyph tall (to the top of the head), standing on the top of its glyph
    const want = Math.max(this.plan.gsc * clamp(Math.pow(k, 0.3), 1, 1.5), (T.height * 0.9) / 1.42);
    // on a phone held upright, over the first glyph: its horns stay clear of the page's title
    let sc1 = want * (this.petting && cam.aspect < 0.8 ? 0.84 : 1);
    let f = 0.3;
    const E = new THREE.Vector3();
    const head = new THREE.Vector3();
    for (let i = 0; i < 14; i++) {
      E.copy(base).addScaledVector(T.up, T.height * f);
      head.copy(E).y += 1.62 * sc1;
      // phones on their side keep 6% of the height clear above the horns (fireworks.js LAND_HEAD)
      if (head.project(cam).y < (this.exp.shortLand ? 0.85 : 0.94)) break;
      f = Math.max(0.15, f - 0.045);
      sc1 = Math.max(want * 0.72, sc1 * 0.96);
    }
    return { E, sc1 };
  }

  // Ground walk: x along the line, trot phase, speed 0..1.
  _goatWalk(ts) {
    const p = this.plan;
    const tc = ts - p.gIn;
    const T1 = p.gDecel - p.gIn;
    const f0 = 1 / 0.4;
    if (tc < T1) return { x: p.goatX0 + p.goatV0 * tc, phi: f0 * tc, a: 1, rate: f0 };
    const u = Math.min(1, (tc - T1) / p.gStop);
    const k = 1 - Math.pow(1 - u, 3);
    return {
      x: p.goatX0 + p.goatV0 * (T1 + (p.gStop * k) / 3),
      phi: f0 * T1 + f0 * p.gStop * (0.5 * u + (0.5 * k) / 3),
      a: Math.pow(1 - u, 2),
      rate: f0 * (0.5 + 0.5 * Math.pow(1 - u, 2)), // strides per second (d phi / dt)
    };
  }

  // Its way to her: from beyond the right edge to her side, curving inwards, so that it arrives
  // facing left and away from the camera (GOAT_AT). Points evenly spaced along it.
  _goatPath() {
    const p = this.plan;
    const m = this.exp.figures.mesh;
    const az = this.exp.orbit?.azimuth ?? p.az0;
    if (this._path && this._path.plan === p && this._path.az === az) return this._path;
    const s = m.scale.x;
    const S = p.feet.clone().addScaledVector(p.right, p.goatX0);
    this._follow(S, S);
    // the same places as the figures' own (they face the camera)
    const local = (x, z) => new THREE.Vector3(m.position.x + (Math.cos(az) * x + Math.sin(az) * z) * s, 0, m.position.z + (-Math.sin(az) * x + Math.cos(az) * z) * s);
    const E = local(GOAT_AT.x, GOAT_AT.z);
    S.y = p.feet.y;
    const d = S.distanceTo(E) * 0.42;
    const C = local(GOAT_AT.x + (Math.cos(GOAT_AT.turn) * d) / s, GOAT_AT.z + (Math.sin(GOAT_AT.turn) * d) / s);
    C.y = 0;
    const N = 48;
    const pts = [];
    const at = [0];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push(S.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(C, 2 * u * (1 - u)).addScaledVector(E, u * u));
      if (i) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
    }
    return (this._path = { plan: p, az, pts, at, len: at[N] });
  }

  _goatGround(ts, pos, X) {
    const p = this.plan;
    const w = this._goatWalk(ts);
    if (this.petting) {
      const { pts, at } = this._goatPath();
      const d = clamp(p.goatX0 - w.x, 0, at[at.length - 1]);
      let i = 0;
      while (i < at.length - 2 && at[i + 1] < d) i++;
      const u = (d - at[i]) / (at[i + 1] - at[i]);
      pos.lerpVectors(pts[i], pts[i + 1], u);
      // the way it is heading, eased from one stretch to the next
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 2)];
      const e = this._head || (this._head = new THREE.Vector3());
      X.subVectors(pts[i + 1], a).normalize();
      e.subVectors(b, pts[i]).normalize();
      X.lerp(e, u).setY(0).normalize();
      return w;
    }
    pos.copy(p.feet).addScaledVector(p.right, w.x);
    this._follow(pos, pos);
    this._follow(p.right, X).normalize().negate(); // facing left, the way it walks
    return w;
  }

  _goat(ts) {
    const A = this.goat;
    if (ts < this.plan.gIn) return false;
    const G = this._goatTimes();
    if (ts > G.fall + DISSOLVE_T + 0.2) return false;
    const p = this.plan;
    const rig = A.rig;
    const pos = this._v;
    const X = this._r;
    let sc = p.gsc;
    let w = { a: 0, phi: 0, rate: 2.5 };
    let leapU = -1;
    let onText = ts >= G.land;
    if (ts < G.leap) {
      w = this._goatGround(ts, pos, X);
      this._leapAz = null;
    } else {
      // the leap starts from wherever the goat stood (snapshot at commitment)
      if (!this._leapAz) {
        const P0 = new THREE.Vector3();
        const X0 = new THREE.Vector3();
        this._goatGround(G.leap, P0, X0);
        this._leapAz = { P0, X0, ...this._landing(G, P0) };
      }
      const { E, sc1 } = this._leapAz;
      const Xe = G.T.right.clone().setY(0).normalize().negate();
      if (onText) {
        pos.copy(E);
        X.copy(Xe);
        sc = sc1;
      } else {
        leapU = (ts - G.leap) / LEAP_T;
        const s = leapU * (1.5 - 0.5 * leapU);
        const P0 = this._leapAz.P0;
                // like a goat hopping up onto a ledge: it rises steeply and meets the glyph at the top of
        // its arc (level arrival), so it never sails above the text and out of the frame
        const C = P0.clone().lerp(E, 0.55);
        C.y = Math.max(P0.y, E.y);
        const a = (1 - s) * (1 - s);
        const b = 2 * (1 - s) * s;
        const c = s * s;
        pos.set(0, 0, 0).addScaledVector(P0, a).addScaledVector(C, b).addScaledVector(E, c);
        X.copy(this._leapAz.X0).lerp(Xe, ease(s)).normalize();
        sc = lerp(p.gsc, sc1, ease(s));
        // travel direction in the goat's side plane: pitches the body along the arc
        const tan = C.clone().sub(P0).multiplyScalar(2 * (1 - s)).add(E.clone().sub(C).multiplyScalar(2 * s));
        A.arcPitch = Math.atan2(tan.y, Math.max(0.2, tan.dot(X)));
      }
    }
    this._place(A, pos, X, sc);

    // ---- pose
    const tb = G.tb;
    const sw = w.a; // gait strength
    const phi = frac(w.phi);
    const duty = 0.42;
    const speed = (Math.abs(p.goatV0) / p.gsc) * sw;
    // stance hooves stay planted: they travel back exactly as fast as the body goes forward,
    // also while the strides slow down (the stride period grows as the goat stops)
    const sweep = (speed * duty) / Math.max(w.rate, 0.5);
    const breath = Math.sin(ts * 2.3);
    rig.rx = 0;
    let ry = sw * 0.025 * Math.cos(2 * TAU * (phi - 0.3)) + 0.004 * breath;
    let pitch = 0;
    let neck = track(
      [
        [GOAT_IN, -0.06], [GOAT_DECEL + 0.6, -0.04], [GOAT_DECEL + 1.5, 0.12], [10.6, 0.26], [11.4, 0.28], [11.8, 0.33],
        [12.4, 0.18], [12.9, 0.24], [tb + 0.05, 0.24], [tb + 0.2, 0.36], [tb + 0.42, 0.32], [tb + 0.8, 0.12],
      ],
      ts
    );
    let head = track(
      [
        [GOAT_IN, 0.0], [GOAT_DECEL + 0.9, 0.04], [GOAT_DECEL + 1.8, 0.32], [10.8, 0.44], [11.4, 0.42], [11.8, 0.58],
        [12.4, 0.3], [12.9, 0.44], [tb + 0.05, 0.44], [tb + 0.18, 0.66], [tb + 0.45, 0.6], [tb + 0.8, 0.52],
      ],
      ts
    );
    // a little life while waiting: a slow head tilt and an ear-flick-like toss
    const waiting = smoothstep(GOAT_DECEL + 1.2, GOAT_DECEL + 2.0, ts) * (1 - smoothstep(tb, tb + 0.1, ts));
    head += waiting * (0.03 * Math.sin(ts * 1.4) + 0.05 * Math.exp(-Math.pow((ts - 12.05) / 0.09, 2)));
    const pet = this.petting && ts < tb + 0.8;
    const press = pet ? smoothstep(ACT.pat - 0.15, ACT.pat, ts) * (1 - smoothstep(ACT.up, ACT.up + 0.3, ts)) * (1 - patAt(ts)) : 0;
    if (pet) {
      // up to her, its head held back a little from her face; under her hand it leans into the
      // pat, nodding; then the glyphs light up and it looks to them
      const { gDecel: g } = p;
      const lk = [[tb, 0], [tb + 0.2, 1], [tb + 0.42, 0.85], [tb + 0.8, 0]];
      neck = track([[g, -0.05], [g + 1.5, 0.3], [ACT.pat, 0.42], [ACT.up, 0.42], [tb + 0.2, 0.36], [tb + 0.42, 0.32], [tb + 0.8, 0.12]], ts) - 0.07 * press;
      head = track([[g, 0], [g + 1.6, -0.12], [ACT.pat, -0.26], [ACT.up, -0.26], [tb + 0.18, 0.66], [tb + 0.45, 0.6], [tb + 0.8, 0.52]], ts) - 0.06 * press + 0.02 * Math.sin(ts * 1.4) * (1 - track(lk, ts));
      ry -= 0.035 * press; // its back gives under her hand
    }
    neck += sw * 0.035 * Math.cos(2 * TAU * (phi - 0.42));
    let chest = 0.006 * breath;
    let tail = track([[GOAT_IN, 0.45], [GOAT_DECEL + 1.4, 0.45], [GOAT_DECEL + 2.2, 0.12], [tb + 0.4, 0.15], [tb + 0.8, 0.5]], ts);
    if (pet) {
      tail = track([[p.gDecel, 0.45], [p.gDecel + 1.6, 0.2], [ACT.pat, 0.25], [tb + 0.4, 0.2], [tb + 0.8, 0.5]], ts);
      tail += 0.3 * smoothstep(ACT.pat - 0.4, ACT.pat, ts) * (1 - smoothstep(ACT.up, ACT.up + 0.4, ts)) * Math.sin(ts * 11);
    } else for (const at of [10.3, 12.7, 13.6]) tail += 0.5 * Math.exp(-Math.pow((ts - at) / 0.07, 2));
    tail += sw * 0.12 * Math.sin(2 * TAU * (phi - 0.1));

    // crouch: haunches sink first, the forehand follows; nose stays on the text
    const cr = ease((ts - tb - 0.38) / 0.45) * (ts < G.leap ? 1 : 0);
    ry -= 0.17 * Math.pow(cr, 1.3);
    pitch += 0.07 * cr;
    chest += 0.05 * cr;

    // leg targets
    const T2 = this._t2;
    const legT = [];
    for (const L of A.legs) {
      const nx = L.nx;
      let hx = nx;
      let hy = 0;
      if (sw > 0.001 && ts < G.leap) {
        const psi = frac(phi - L.off);
        if (psi < duty) hx = nx + sweep * (0.5 - psi / duty);
        else {
          const s = (psi - duty) / (1 - duty);
          hx = nx + sweep * (-0.5 + ease(s));
          hy = (L.fore ? 0.22 : 0.17) * Math.pow(sw, 0.7) * Math.sin(Math.PI * s);
        }
      }
      // weight shift: the near hind rests on its toe for a while
      if (!L.fore && L.near && !this.petting) {
        const rest = smoothstep(10.9, 11.2, ts) * (1 - smoothstep(11.9, 12.2, ts));
        hx += 0.035 * rest;
        hy += 0.04 * rest;
        ry -= 0.008 * rest;
      }
      legT.push([hx, hy]);
    }

    if (leapU >= 0) {
      const u = leapU;
      ry = track([[0, -0.17], [0.12, 0.03], [0.5, 0.02], [1, 0]], u);
      pitch = clamp(A.arcPitch * 0.45, -0.3, 0.42) * (1 - smoothstep(0.6, 1.0, u)) + track([[0, 0.07], [0.15, 0.1], [0.5, 0], [0.85, -0.08], [1, 0]], u);
      chest = track([[0, 0.05], [0.12, -0.06], [0.4, 0.07], [0.7, 0.04], [1, 0]], u);
      neck = track([[0, 0.12], [0.15, 0.2], [0.55, 0.12], [1, 0.06]], u);
      head = track([[0, 0.52], [0.2, 0.3], [0.6, 0.12], [1, 0.04]], u);
      tail = track([[0, 0.5], [0.3, 0.6], [1, 0.4]], u);
      A.legs.forEach((L, i) => {
        const nx = L.nx;
        const keys = L.fore
          ? [[0, nx, 0], [0.08, nx + 0.02, 0.06], [0.25, nx - 0.08, 0.4], [0.6, nx - 0.05, 0.4], [0.84, nx + 0.16, 0.1], [1, nx + 0.03, 0]]
          : [[0, nx, 0], [0.12, nx - 0.32, -0.04], [0.32, nx - 0.06, 0.26], [0.62, nx + 0.08, 0.32], [0.86, nx + 0.04, 0.14], [1, nx, 0]];
        track2(keys, u + (L.near ? 0 : 0.03), T2);
        legT[i] = [T2.x, T2.y];
      });
    } else if (onText) {
      // landing: compression peaks 0.1 s after contact, head follows a beat later
      const tau = ts - G.land;
      const k = (x) => (x > 0 ? (x / 0.1) * Math.exp(1 - x / 0.1) : 0);
      ry = -0.11 * k(tau) + 0.004 * breath;
      chest = 0.03 * k(tau) + 0.006 * breath;
      pitch = -0.03 * k(tau);
      neck = 0.06 + 0.14 * ease(tau / 0.6) - 0.05 * k(tau - 0.05);
      head = 0.04 + 0.2 * ease((tau - 0.2) / 0.7) - 0.1 * k(tau - 0.08) + 0.12 * ease((tau - 1.0) / 0.8);
      tail = 0.3 - 0.15 * ease(tau / 0.8) + 0.45 * Math.exp(-Math.pow((tau - 0.9) / 0.07, 2));
      A.legs.forEach((L, i) => (legT[i] = [L.nx, 0]));
    }

    rig.ry = ry;
    rig.set(0, pitch);
    rig.rel(1, chest);
    rig.rel(2, neck);
    rig.rel(3, head);
    A.legs.forEach((L, i) => {
      const [hx, hy] = legT[i];
      rig.leg(L, (L.fore ? 0.7 : 0.55) * (hx - L.nx), hx, hy);
    });
    rig.rel(16, tail);
    rig.rel(17, tail * 0.4);

    A.state.x = smoothstep(p.gIn, p.gIn + 0.2, ts);
    A.state.y = 0.3 + 0.7 * sw;
    A.material.uniforms.u_bold.value = this.petting && !onText ? 1 - smoothstep(0.1, 0.7, leapU) : 0;
    A.state.z = Math.max(0, (ts - G.fall) / DISSOLVE_T);
    A.leapU = leapU;
    A.onText = onText;
    A.sw = sw;
    A.phi = phi;
    return true;
  }

  // ------------------------------------------------------------ stardust
  _emit(ts, k) {
    const D = this.dust;
    const birth = this.t0 + ts;
    const r = mulberry32(k * 7919 + 17);
    const v = this._v;
    const p = this._w;
    const tmp = this._q;
    // horse: mane and tail shed stardust that hangs in the sky behind it like a meteor's trail.
    // The tail's comes only off the tips of its locks, finer and fainter, and only at speed: the
    // trail starts where the hair ends instead of clouding it, and a slow, hanging tail sheds none.
    if (this._horse(ts)) {
      const A = this.horse;
      const sc = this.plan.hsc;
      const back = this._follow(this.plan.right, tmp).normalize().multiplyScalar(-A.speedW);
      const fast = smoothstep(0.3, 0.95, A.kv);
      const count = (x) => Math.floor(x + r());
      const nMane = count(4 * this._dustRate * (0.3 + 0.7 * fast));
      const nTail = A.tailEmit.length ? count(5 * this._dustRate * fast) : 0;
      const nBody = count(2 * (0.4 + 0.6 * fast));
      for (let n = 0; n < nMane + nTail + nBody; n++) {
        const kind = n < nMane ? 0 : n < nMane + nTail ? 1 : 2;
        const list = kind === 0 ? A.hairEmit : kind === 1 ? A.tailEmit : A.emitters;
        const i = list[Math.floor(r() * list.length)];
        A.particleWorld(i, p);
        const sp = kind === 1 ? 0.05 : 0.12;
        v.copy(back).multiplyScalar(0.03 + 0.05 * r());
        v.x += (r() - 0.5) * sp * sc;
        v.y += (r() - 0.4) * sp * sc;
        v.z += (r() - 0.5) * sp * sc;
        const spark = r() < (kind === 1 ? 0.08 : 0.14);
        const life = kind === 2 ? 0.5 + 0.5 * r() : 0.7 + 0.8 * r();
        const size = spark ? 0.03 : kind === 1 ? 0.012 + 0.012 * r() : 0.016 + 0.016 * r();
        const gain = spark ? (kind === 1 ? 0.8 : 1.1) : kind === 1 ? 0.35 + 0.35 * r() : 0.5 + 0.5 * r();
        D.spawn(p, v, birth, life, spark ? 2 : 0, size * sc, r(), gain);
      }
      // hoofbeats strike sparks from the air
      if (this._prevPsi) {
        A.legs.forEach((L, li) => {
          const psi = frac(A.phi - L.off);
          if (psi < this._prevPsi[li] - 0.5) {
            A.rig.hoof(L, this._h);
            A.localWorld(this._h[0], this._h[1], L.near ? LEG_Z : -LEG_Z, p);
            for (let n = 0; n < 6; n++) {
              const a = r() * TAU;
              v.set(Math.cos(a) * 0.45 * sc, (0.1 + 0.3 * r()) * sc, Math.sin(a) * 0.45 * sc);
              D.spawn(p, v, birth, 0.4 + 0.35 * r(), 2, (0.02 + 0.015 * r()) * sc, r(), (L.near ? 0.9 : 0.5) * (0.6 + 0.4 * r()));
            }
          }
        });
      }
      this._prevPsi = A.legs.map((L) => frac(A.phi - L.off));
    }
    // goat
    if (this._goat(ts)) {
      const A = this.goat;
      const sc = A.state.w;
      const leap = A.leapU >= 0;
      const dis = A.state.z;
      let n = leap ? 7 : dis > 0 ? (dis < 1 ? 6 : 0) : A.onText ? (r() < 0.5 ? 1 : 0) : A.sw > 0.05 ? 2 : r() < 0.35 ? 1 : 0;
      for (let j = 0; j < n; j++) {
        const i = leap || dis > 0 ? Math.floor(r() * A.count) : A.emitters[Math.floor(r() * A.emitters.length)];
        A.particleWorld(i, p);
        v.set((r() - 0.5) * 0.25 * sc, (r() - 0.35) * 0.2 * sc, (r() - 0.5) * 0.25 * sc);
        if (dis > 0) v.y -= 0.35 * sc;
        const spark = leap && r() < 0.5;
        D.spawn(p, v, birth, leap ? 1.8 + 1.4 * r() : 1.0 + 0.9 * r(), spark ? (r() < 0.3 ? 3 : 2) : 1, (spark ? 0.03 : 0.02 + 0.016 * r()) * sc, r(), spark ? 1.1 : 0.5 + 0.4 * r());
      }
      // a puff of sparks where it springs off the air, and where it lands on the glyph
      const G = this._goatTimes();
      for (const at of [G.leap, G.land]) {
        if (ts >= at && ts - at < STEP) {
          for (let j = 0; j < 22; j++) {
            const a = r() * TAU;
            A.localWorld((r() - 0.5) * 0.7, 0.02, (r() - 0.5) * 0.3, p);
            v.set(Math.cos(a) * 0.7 * sc, (0.1 + 0.4 * r()) * sc, Math.sin(a) * 0.7 * sc);
            D.spawn(p, v, birth, 0.6 + 0.6 * r(), r() < 0.4 ? 3 : 2, (0.02 + 0.015 * r()) * sc, r(), 0.9);
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ per frame
  _tick(renderer) {
    const frame = renderer.info.render.frame;
    if (frame === this._frame) return;
    this._frame = frame;
    const now = this.exp.time;
    const rawDt = this._lastNow === undefined ? -1 : now - this._lastNow;
    const dt = clamp(rawDt, 0, 0.1);
    this._lastNow = now;
    this._setColors(this.exp.themeId, 1 - Math.exp(-dt * 2.2));
    if (this.t0 === null) return;
    const ts = this.exp.time - this.t0;
    if (ts > this._end()) {
      this.stop();
      return;
    }
    // stardust, at a fixed step of show time (catching up at most 2.5 s after a jump)
    const kNow = Math.floor(ts / STEP);
    const lo = kNow - Math.round(2.5 / STEP);
    let k = this._step + 1;
    if (k < lo) {
      k = lo;
      this._prevPsi = null;
    }
    for (; k <= kNow; k++) if (k >= 0) this._emit(k * STEP, k);
    this._step = kNow;
    this.dust.flush();
    // pose for this frame
    const h = this._horse(ts);
    this.horse.show(h);
    if (h) {
      this.horse.rig.commit();
      // real time only: a normal frame step, not frozen, the page visible
      this._hoofbeats(rawDt > 0 && rawDt < 0.1 && !this.exp.frozen && !document.hidden);
    } else this._hoofPsi = null;
    const g = this._goat(ts);
    this.goat.show(g);
    if (g) this.goat.rig.commit();
  }
}
