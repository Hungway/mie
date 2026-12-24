// 马和羊: a particle horse and goat for the fireworks show.
//
// The horse (2026, 丙午) gallops through the air in front of the tree and off into the sky,
// seeing out the old year. Then a small goat (2027, 丁未) trots in, stops before the tree, watches
// the fireworks, crouches, and leaps along a sparkling arc onto the 「新春快乐」 the show spells
// in the sky. It stands there through the hold and dissolves into stardust when the glyphs fall.
//
// Each animal is a cloud of light points bound to a small 2D skeleton in its side plane: the CPU
// poses ~20 bones a frame (gait, IK legs, follow-through) and the vertex shader skins the points
// (animals-shaders.js). The stardust they shed is written into a ring buffer at a fixed step of
// show time, so a given show time always looks the same, whatever the frame rate.
//
//   const animals = new Animals(exp);   // adds itself to exp.scene, updates in onBeforeRender
//   animals.playShow();                 // right after fw.playShow(); t = 0 is now
//   animals.stop(); animals.playing; animals.dispose();
import * as THREE from 'three';
import { NB, ANIMAL_VS, ANIMAL_FS, DUST_VS, DUST_FS } from './animals-shaders.js';
import { mulberry32, clamp, lerp, smoothstep } from './util.js';

// ---------------------------------------------------------------- show timing (seconds from playShow)
// Mirrors fireworks.js: SHOW_TEXT_AT + SHOW_TEXT_FLIGHT is when the text shell bursts, the glyphs
// form over TEXT_FLY, hold TEXT_HOLD (+ up to 0.44 s, later towards the right) and fall.
const SHOW_TEXT_AT = 12.9;
const SHOW_TEXT_FLIGHT = 1.3;
const TEXT_FLY = 0.72;
const TEXT_HOLD = 2.6;
const HORSE_IN = 0.8;
const HORSE_OUT = 6.0;
const GOAT_IN = 6.5;
const GOAT_DECEL = 8.35; // starts to slow down
const GOAT_STOP_T = 1.35; // seconds of slowing down
const LEAP_AT = 0.85; // after the text burst
const LEAP_T = 0.95;
const DISSOLVE_T = 1.5;
const STEP = 1 / 90; // stardust emission step
const TARGET = new THREE.Vector3(0, 4.8, 0); // orbit target (the tree)
const TREE_TOP = new THREE.Vector3(0, 10, 0);
const TAU = Math.PI * 2;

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

// ---------------------------------------------------------------- rigs
// Rig units: withers height = 1, ground at y = 0, facing +x; z is towards the viewer's side.
// Bones: [name, parent, pivot, end]. Parents come first.
const LEG_Z = 0.13;

function legBones(prefix, parent, pts) {
  return [
    [prefix + '0', parent, pts[0], pts[1]],
    [prefix + '1', -2, pts[1], pts[2]], // -2: previous bone
    [prefix + '2', -2, pts[2], pts[3]],
  ];
}
function resolveBones(list) {
  return list.map((b, i) => (b[1] === -2 ? [b[0], i - 1, b[2], b[3]] : b));
}

const HORSE_FORE = [[0.36, 0.78], [0.32, 0.56], [0.34, 0.3], [0.35, 0.0]];
const HORSE_HIND = [[-0.4, 0.84], [-0.3, 0.6], [-0.48, 0.33], [-0.44, 0.0]];
const HORSE_TAIL = [[-0.53, 0.97], [-0.7, 0.95], [-0.87, 0.88], [-1.02, 0.78], [-1.15, 0.66]];
const HORSE_BONES = resolveBones([
  ['hip', -1, [-0.3, 0.88], [0.02, 0.9]],
  ['chest', 0, [0.02, 0.9], [0.36, 0.97]],
  ['neck1', 1, [0.36, 0.97], [0.5, 1.2]],
  ['neck2', 2, [0.5, 1.2], [0.61, 1.4]],
  ['head', 3, [0.61, 1.4], [0.86, 1.08]],
  ...legBones('fn', 1, HORSE_FORE), // 5-7 near fore
  ...legBones('ff', 1, HORSE_FORE), // 8-10 far fore
  ...legBones('hn', 0, HORSE_HIND), // 11-13 near hind
  ...legBones('hf', 0, HORSE_HIND), // 14-16 far hind
  ['t0', 0, HORSE_TAIL[0], HORSE_TAIL[1]],
  ['t1', 17, HORSE_TAIL[1], HORSE_TAIL[2]],
  ['t2', 18, HORSE_TAIL[2], HORSE_TAIL[3]],
  ['t3', 19, HORSE_TAIL[3], HORSE_TAIL[4]],
]);
// Body, neck and head in one outline (counter-clockwise from the point of the buttock).
const HORSE_BODY = [
  [-0.56, 0.86], [-0.53, 0.95], [-0.44, 1.0], [-0.3, 0.995], [-0.12, 0.955], [0.08, 0.96], [0.2, 0.995],
  [0.27, 1.03], [0.36, 1.1], [0.45, 1.2], [0.53, 1.31], [0.59, 1.4], [0.62, 1.45], [0.665, 1.44],
  [0.72, 1.36], [0.78, 1.26], [0.84, 1.17], [0.875, 1.11], [0.885, 1.075], [0.865, 1.045], [0.83, 1.04],
  [0.78, 1.07], [0.73, 1.12], [0.69, 1.17], [0.655, 1.2], [0.62, 1.14], [0.57, 1.04], [0.52, 0.95],
  [0.48, 0.87], [0.46, 0.78], [0.42, 0.68], [0.34, 0.6], [0.18, 0.545], [0.0, 0.53], [-0.18, 0.55],
  [-0.32, 0.6], [-0.42, 0.65], [-0.5, 0.7], [-0.55, 0.78],
];
const HORSE_CREST = [[0.62, 1.45], [0.59, 1.4], [0.53, 1.31], [0.45, 1.2], [0.36, 1.1], [0.27, 1.03], [0.2, 1.0]];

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
  // Leg [u, m, l]: upper bone turned by `au` (relative to its parent), then two-bone IK from the
  // upper bone's end to the hoof target (tx, ty). bend +1: middle joint forwards (fore knee),
  // -1: backwards (hock).
  leg(L, au, tx, ty) {
    const [u, m, l] = L.b;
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
  }
  hoof(L, out) {
    const p1 = this.bones[L.b[2]].p1;
    return this.apply(L.b[2], p1[0], p1[1], out);
  }
  commit() {
    const S = this.S;
    for (let i = 0; i < NB; i++) this.uniform[i].set(S[i * 4], S[i * 4 + 1], S[i * 4 + 2], S[i * 4 + 3]);
  }
}

function makeLegs(bones, specs) {
  const idx = Object.fromEntries(bones.map((b, i) => [b[0], i]));
  return specs.map(([prefix, fore, near, off]) => {
    const b = [idx[prefix + '0'], idx[prefix + '1'], idx[prefix + '2']];
    const hoof = bones[b[2]][3];
    const top = bones[b[0]][2];
    return { b, fore, near, off, nx: hoof[0], top, bend: fore ? 1 : -1, len: top[1] };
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

function buildHorse(density, seed) {
  const B = new Builder(seed);
  const rig = new Rig(HORSE_BONES);
  const bones = rig.bones;
  const body = [0, 1, 2, 3, 4];
  const halfW = (x) => (x < 0.3 ? 0.2 : x < 0.66 ? lerp(0.2, 0.08, (x - 0.3) / 0.36) : 0.075);
  bodyShape(B, rig, HORSE_BODY, body, { fill: Math.round(2100 * density), rim: Math.round(520 * Math.sqrt(density)), halfW, size: [0.016, 0.026], gain: [0.34, 0.6], rimGain: 1.5 });
  // shoulder, stifle and cheek contours
  line(B, rig, [[0.24, 1.0], [0.33, 0.92], [0.42, 0.82], [0.45, 0.72]], body, Math.round(40 * density), 0.55, 0.016);
  line(B, rig, [[-0.3, 0.99], [-0.38, 0.9], [-0.38, 0.78], [-0.32, 0.65]], body, Math.round(40 * density), 0.5, 0.016);
  line(B, rig, [[0.66, 1.27], [0.71, 1.22], [0.76, 1.16], [0.79, 1.08]], body, Math.round(22 * density), 0.5, 0.014);
  // ears and eye
  for (const z of [0.05, -0.05]) tube(B, [[0.62, 1.44], [0.615, 1.51], [0.6, 1.57]], [0.022, 0.016, 0.004], [4, 4], 4, z, Math.round(24 * density), { role: ROLE.rim, gain: z > 0 ? 1.2 : 0.6 });
  B.add(0.7, 1.33, 0.07, 4, 4, 0, ROLE.eye, 0.028, 1.1);
  B.add(0.855, 1.09, 0.05, 4, 4, 0, ROLE.rim, 0.018, 0.7);
  // legs: shoulder / hip, elbow / stifle, knee / hock, hoof
  const legs = makeLegs(HORSE_BONES, [['fn', true, true, 0.46], ['ff', true, false, 0.36], ['hn', false, true, 0.1], ['hf', false, false, 0.0]]);
  for (const L of legs) {
    const n = Math.round((L.near ? 420 : 300) * density);
    if (L.fore) legShape(B, L, HORSE_BONES, 1, [0.08, 0.056, 0.038, 0.032], n, !L.near);
    else legShape(B, L, HORSE_BONES, 0, [0.115, 0.066, 0.04, 0.032], n, !L.near);
  }
  // mane: strands streaming back off the crest, lifting and waving at the tips
  const strands = Math.round(34 * Math.sqrt(density));
  along(HORSE_CREST, strands, (x, y, tx, ty, s) => {
    const len = B.rand(0.16, 0.24) + 0.1 * Math.sin(Math.PI * clamp(s * 1.15, 0, 1));
    const ang = Math.PI - 0.3 + B.rand(-0.14, 0.14) - s * 0.15;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const z = B.rand(-0.04, 0.06);
    const n = Math.round(lerp(12, 20, density));
    for (let k = 0; k < n; k++) {
      const u = (k + B.r()) / n;
      const px = x + dx * len * u;
      const py = y + dy * len * u - 0.05 * u * u + 0.01 + 0.015 * Math.sin(u * 5 + s * 9) * u;
      const [a, b, w] = bodySkin(bones, [2, 3, 4, 1], x, y);
      B.add(px, py, z + B.rand(-0.008, 0.008), a, b, w, ROLE.hair, B.rand(0.013, 0.02), B.rand(0.6, 0.95) * (1 - 0.45 * u), 0.045 * u, u > 0.7 && B.r() < 0.3);
    }
  });
  // forelock
  for (let k = 0; k < Math.round(16 * density); k++) {
    const u = B.r();
    B.add(0.645 + 0.07 * u, 1.45 - 0.08 * u + B.rand(-0.01, 0.01), B.rand(-0.03, 0.06), 4, 4, 0, ROLE.hair, 0.014, 0.6 * (1 - 0.4 * u), 0.015 * u);
  }
  // tail: a fan of strands along the tail bones, widening towards the tip
  const tailN = Math.round(950 * density);
  const nStrand = 11;
  const tailBones = [17, 18, 19, 20];
  const perStrand = Math.ceil(tailN / nStrand);
  for (let k = 0; k < tailN; k++) {
    const st = k % nStrand;
    const across = (st / (nStrand - 1)) * 2 - 1 + B.rand(-0.025, 0.025);
    const s = clamp((Math.floor(k / nStrand) + B.r() * 0.8) / perStrand, 0, 0.999);
    const seg = Math.min(3, Math.floor(s * 4));
    const t = s * 4 - seg;
    const [ax, ay] = HORSE_TAIL[seg];
    const [bx, by] = HORSE_TAIL[seg + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const wdt = 0.022 + 0.085 * s;
    const wave = 0.018 * Math.sin(s * 9 + st * 1.7) * s;
    const x = ax + (bx - ax) * t + nx * (across * wdt + wave);
    const y = ay + (by - ay) * t + ny * (across * wdt + wave) - across * 0.035 * s * s;
    let a = tailBones[seg];
    let b = a;
    let w = 0;
    if (t > 0.5 && seg < 3) {
      b = tailBones[seg + 1];
      w = t - 0.5;
    } else if (t < 0.5 && seg > 0) {
      b = tailBones[seg - 1];
      w = 0.5 - t;
    } else if (seg === 0) {
      b = 0;
      w = 0.5 * (1 - t / 0.5);
    }
    B.add(x, y, B.rand(-0.05, 0.05) * (0.3 + s), a, b, clamp(w, 0, 0.5), ROLE.hair, B.rand(0.012, 0.019), B.rand(0.6, 0.9) * (1 - 0.4 * s), 0.05 * s, s > 0.6 && B.r() < 0.25);
  }
  return { B, rig, legs, emitters: B.emit };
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
  // horns: back-curving, gold, the near one bright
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
  constructor(built, uniforms, tone, dis) {
    const { B, rig, legs, emitters } = built;
    this.rig = rig;
    this.legs = legs;
    this.emitters = emitters;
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
        u_tone: { value: new THREE.Vector4(...tone) },
        u_dis: { value: this.dis },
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
    const u = exp.u;
    const shared = { u_time: u.u_time, u_pixelScale: u.u_pixelScale, u_sizeBoost: u.u_sizeBoost, u_pal: u.u_pal };
    // horse: champagne gold body, lighter mane; goat: moon-white silver with gold horns
    this.horse = new Animal(buildHorse(density, 11), shared, [0, 0, 0.3, 0.35], [-1.3, 2.4]);
    this.goat = new Animal(buildGoat(density, 23), shared, [4, 0, 0.32, 0.3], [-0.56, 1.35]);
    this.dust = new Dust(Math.round(4096 * Math.max(0.6, density)), shared);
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
    window.__animals = this;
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
    const hsc = portrait ? Math.min(visW * 0.3, visH * 0.2) : Math.min(visW * 0.19, visH * 0.25);
    const gsc = hsc * 0.68;
    // predicted text (fireworks.js _textCentre / text()), replaced by the real one at the burst
    const top = TREE_TOP.clone().project(cam).y;
    const tv = top < 0.62 ? Math.min(top + 0.18, 0.76) : 0.66;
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
    this.plan = {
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
      horseX0: -half - 1.1 * hsc,
      horseX1: half + 1.4 * hsc,
      horseClimb: visH * 0.2,
      goatX0: -half - 0.95 * gsc,
      goatX1: half * (portrait ? -0.42 : -0.36),
    };
    const p = this.plan;
    // goat speed: cruise, then ease to a stop (v = v0 (1 - u)^2 while slowing)
    const T1 = GOAT_DECEL - GOAT_IN;
    p.goatV0 = (p.goatX1 - p.goatX0) / (T1 + GOAT_STOP_T / 3);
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
    A.M.set(X.x * sc, Y.x * sc, Z.x * sc, pos.x, X.y * sc, Y.y * sc, Z.y * sc, pos.y, X.z * sc, Y.z * sc, Z.z * sc, pos.z, 0, 0, 0, 1);
    for (const o of [A.points, A.shadow]) {
      o.matrix.copy(A.M);
      o.matrixWorld.copy(A.M);
    }
    A.state.w = sc;
  }

  // ------------------------------------------------------------ horse
  _horseU(ts) {
    return (ts - HORSE_IN) / (HORSE_OUT - HORSE_IN);
  }

  // Pose + placement at show time ts. Returns false when off stage.
  _horse(ts) {
    const A = this.horse;
    const p = this.plan;
    const u = this._horseU(ts);
    if (u < 0 || u > 1.05) return false;
    const sc = p.hsc;
    const x = lerp(p.horseX0, p.horseX1, u);
    const climb = (k) => p.horseClimb * Math.pow(smoothstep(0.35, 1.0, k), 1.6);
    const y = climb(u);
    const du = 0.01;
    const slope = (climb(u + du) - climb(u - du)) / ((p.horseX1 - p.horseX0) * 2 * du);
    const pos = this._v.copy(p.feet).addScaledVector(p.right, x).addScaledVector(p.up, y);
    this._follow(pos, pos);
    const X = this._follow(p.right, this._r).normalize();
    // pitch the whole horse up its climb (about its feet)
    const ang = Math.atan(slope) * 0.8;
    const Xp = X.clone().multiplyScalar(Math.cos(ang)).addScaledVector(p.up, Math.sin(ang));
    this._place(A, pos, Xp, sc);

    // gallop (transverse, right lead): LH, RH, LF, RF footfalls, then one suspension, all legs
    // gathered under the body. A spirit horse on the air: the stride is drawn for the eye (long
    // reach, deep fold, slow majestic cadence) rather than locked to the ground speed.
    const speed = (p.horseX1 - p.horseX0) / (HORSE_OUT - HORSE_IN) / sc; // rig units / s
    const P = 0.6;
    const duty = 0.3;
    const phi = frac((ts - HORSE_IN) / P + 0.15);
    const rig = A.rig;
    const cw = (o) => Math.cos(TAU * (phi - o));
    rig.rx = 0;
    // highest in the suspension (~0.86), lowest under the fore stance
    rig.ry = -0.04 + 0.05 * cw(0.88);
    // forehand rises off the hind push (~0.2), dips under the fore stance (~0.65); back rounds when gathered
    const flex = 0.09 * cw(0.9);
    rig.set(0, 0.075 * cw(0.2) + flex * 0.5);
    rig.rel(1, -flex);
    // neck stretches forward and swings down as the forelegs land; head counters it, a beat later
    rig.rel(2, -0.2 - 0.11 * cw(0.58));
    rig.rel(3, -0.03 - 0.06 * cw(0.66));
    rig.rel(4, 0.24 + 0.12 * cw(0.76));
    for (const L of A.legs) {
      const psi = frac(phi - L.off);
      const sweep = L.fore ? 0.62 : 0.56;
      const nx = L.nx + (L.fore ? 0.06 : 0.0);
      let hx;
      let hy;
      if (psi < duty) {
        const u = psi / duty;
        hx = nx + sweep * (0.5 - u);
        hy = 0;
      } else {
        const s = (psi - duty) / (1 - duty);
        if (L.fore) {
          // lift-off: the hoof flicks up behind the knee; then the leg unfolds and reaches far forward
          hx = nx - sweep * 0.5 + (sweep + 0.14) * ease(clamp((s - 0.12) / 0.78, 0, 1)) - 0.08 * Math.sin(Math.PI * clamp(s / 0.5, 0, 1));
          hy = 0.42 * Math.pow(Math.sin(Math.PI * clamp(s / 0.8, 0, 1)), 0.8) * (1 - 0.35 * s);
          if (s > 0.9) hx -= 0.14 * ((s - 0.9) / 0.1);
        } else {
          // hind: hock flexes, the hoof rises behind, then swings forward deep under the belly
          hx = nx - sweep * 0.5 - 0.1 * Math.sin(Math.PI * clamp(s / 0.4, 0, 1)) + sweep * ease(clamp((s - 0.1) / 0.85, 0, 1));
          hy = 0.3 * Math.pow(Math.sin(Math.PI * s), 1.2);
        }
      }
      const au = (L.fore ? 0.95 : 0.8) * (hx - nx) - (L.fore ? 0.0 : 0.05);
      rig.leg(L, au, hx, hy);
    }
    // tail: lifted, waves lagging the body
    rig.rel(17, 0.12 + 0.1 * Math.sin(TAU * (phi - 0.1)));
    rig.rel(18, 0.08 * Math.sin(TAU * (phi - 0.24)));
    rig.rel(19, 0.09 * Math.sin(TAU * (phi - 0.38)));
    rig.rel(20, 0.1 * Math.sin(TAU * (phi - 0.52)));
    A.state.x = 1;
    A.state.y = 1;
    A.state.z = 0;
    A.phi = phi;
    A.speedW = speed * sc;
    return true;
  }

  // ------------------------------------------------------------ goat
  _goatTimes() {
    const T = this._textInfo();
    const tb = T.burst;
    const n = Math.max(1, Math.round(T.width / (T.height * 1.07)));
    const ci = n >= 2 ? 1 : 0;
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
    let sc1 = this.plan.gsc * clamp(Math.pow(k, 0.3), 1, 1.5);
    let f = 0.4;
    const E = new THREE.Vector3();
    const head = new THREE.Vector3();
    for (let i = 0; i < 12; i++) {
      E.copy(base).addScaledVector(T.up, T.height * f);
      head.copy(E).y += 1.62 * sc1;
      if (head.project(cam).y < 0.94) break;
      f = Math.max(0.12, f - 0.05);
      sc1 = Math.max(this.plan.gsc * 0.7, sc1 * 0.95);
    }
    return { E, sc1 };
  }

  // Ground walk: x along the line, trot phase, speed 0..1.
  _goatWalk(ts) {
    const p = this.plan;
    const tc = ts - GOAT_IN;
    const T1 = GOAT_DECEL - GOAT_IN;
    const f0 = 1 / 0.4;
    if (tc < T1) return { x: p.goatX0 + p.goatV0 * tc, phi: f0 * tc, a: 1 };
    const u = Math.min(1, (tc - T1) / GOAT_STOP_T);
    const k = 1 - Math.pow(1 - u, 3);
    return {
      x: p.goatX0 + p.goatV0 * (T1 + (GOAT_STOP_T * k) / 3),
      phi: f0 * T1 + f0 * GOAT_STOP_T * (0.5 * u + (0.5 * k) / 3),
      a: Math.pow(1 - u, 2),
    };
  }

  _goatGround(ts, pos, X) {
    const p = this.plan;
    const w = this._goatWalk(ts);
    pos.copy(p.feet).addScaledVector(p.right, w.x);
    this._follow(pos, pos);
    this._follow(p.right, X).normalize();
    return w;
  }

  _goat(ts) {
    const A = this.goat;
    if (ts < GOAT_IN) return false;
    const G = this._goatTimes();
    if (ts > G.fall + DISSOLVE_T + 0.2) return false;
    const p = this.plan;
    const rig = A.rig;
    const pos = this._v;
    const X = this._r;
    let sc = p.gsc;
    let w = { a: 0, phi: 0 };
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
      const Xe = G.T.right.clone().setY(0).normalize();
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
    const P = 0.4;
    const duty = 0.42;
    const speed = (p.goatV0 / p.gsc) * sw;
    const sweep = speed * duty * P;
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
    neck += sw * 0.035 * Math.cos(2 * TAU * (phi - 0.42));
    let chest = 0.006 * breath;
    let tail = track([[GOAT_IN, 0.45], [GOAT_DECEL + 1.4, 0.45], [GOAT_DECEL + 2.2, 0.12], [tb + 0.4, 0.15], [tb + 0.8, 0.5]], ts);
    for (const at of [10.3, 12.7, 13.6]) tail += 0.5 * Math.exp(-Math.pow((ts - at) / 0.07, 2));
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
      if (!L.fore && L.near) {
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

    A.state.x = smoothstep(GOAT_IN, GOAT_IN + 0.2, ts);
    A.state.y = 0.3 + 0.7 * sw;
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
    // horse
    if (this._horse(ts)) {
      const A = this.horse;
      const sc = this.plan.hsc;
      const back = this._follow(this.plan.right, tmp).normalize().multiplyScalar(-A.speedW);
      for (let n = 0; n < 3; n++) {
        const i = A.emitters[Math.floor(r() * A.emitters.length)];
        A.particleWorld(i, p);
        v.copy(back).multiplyScalar(0.06 + 0.06 * r());
        v.x += (r() - 0.5) * 0.25 * sc;
        v.y += (r() - 0.3) * 0.2 * sc;
        v.z += (r() - 0.5) * 0.25 * sc;
        D.spawn(p, v, birth, 1.1 + 0.9 * r(), 0, (0.018 + 0.016 * r()) * sc, r(), 0.55 + 0.45 * r());
      }
      // hoofbeats strike sparks from the air
      if (this._prevPsi) {
        A.legs.forEach((L, li) => {
          const psi = frac(A.phi - L.off);
          if (psi < this._prevPsi[li] - 0.5) {
            A.rig.hoof(L, this._h);
            A.localWorld(this._h[0], 0.0, L.near ? LEG_Z : -LEG_Z, p);
            for (let n = 0; n < 7; n++) {
              const a = r() * TAU;
              v.set(Math.cos(a) * 0.55 * sc, (0.15 + 0.35 * r()) * sc, Math.sin(a) * 0.55 * sc);
              D.spawn(p, v, birth, 0.45 + 0.4 * r(), 2, (0.02 + 0.015 * r()) * sc, r(), (L.near ? 0.9 : 0.5) * (0.6 + 0.4 * r()));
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
    if (h) this.horse.rig.commit();
    const g = this._goat(ts);
    this.goat.show(g);
    if (g) this.goat.rig.commit();
  }
}
