// 人影, the goat: during the fireworks show the small goat (animals.js) trots up to her; she lets go
// of his hand, turns, crouches and pats its back while he turns to look down at her; as it leaps up
// to the glyphs she stands up and takes his hand again.
//
// The two are drawn here from hand-placed outlines (centimetres, y up, x to the right, the origin on
// the ground between them, as in figures-art.js): each part has the same points in every key pose,
// so any pose in between is a mix of them. The poses at set moments (FRAMES) are kept as signed
// distance fields in one texture, four frames to a texel, made a slice at a time before they are
// needed (Book); the shader mixes two neighbouring frames (figures.js). The first and the last
// frame are the outlines of figures-traced.js, looking up at the sky, so nothing jumps.
import { TRACED } from './figures-traced.js';
import { parsePath, showParts, signedDistance, tracePath } from './figures-art.js';
import { ACT, ease, patAt } from './figures-time.js';
import { clamp, lerp, smoothstep } from './util.js';

const T = TRACED.a2;
export const HER_X = 24; // her outlines below are about a point this far right of the origin
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- the poses in time
export const track = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], ease(keys[i - 1][0], keys[i][0], t));
  return keys[keys.length - 1][1];
};
// the state of the two at a show time; pat: how far her hand is raised in a pat (0..1)
const stateAt = (t, pat = 0) => ({
  down: track([[10.0, 0], [11.35, 1], [14.0, 1], [15.45, 0]], t), // 0 standing, 0.5 half way, 1 crouched
  side: track([[9.95, 0], [10.7, 1], [14.75, 1], [15.5, 0]], t), // her head: 0 from behind, 1 in profile
  reach: track([[10.65, 0], [11.8, 1], [13.9, 1], [14.55, 0]], t), // her near arm out over the goat
  // their hands together: she lets go before she turns, and takes his hand again only when she
  // stands with her back to us, so that it is plainly her other hand
  grip: track([[9.5, 1], [10.15, 0], [15.35, 0], [16.2, 1]], t),
  him: track([[9.95, 0], [11.2, 1], [14.9, 1], [15.75, 0]], t), // he turns to her
  look: track([[5.8, 12], [6.9, -7], [10.0, -7], [11.2, -19], [14.0, -19], [15.2, -8], [16.2, -7], [17.1, 12]], t), // his head, degrees up
  pat,
});
const FRAMES = [];
const PAT_F = [];
let UP_F = 0;
{
  const add = (t, pat) => FRAMES.push({ t, pat });
  for (const t of [5.8, 6.1, 6.35, 6.6, 6.9]) add(t, 0);
  for (let t = 9.5; t < ACT.pat - 0.05; t += 0.1) add(t, 1);
  add(ACT.pat, 1);
  PAT_F.push(FRAMES.length - 1);
  for (const p of [0.75, 0.5, 0.25, 0]) {
    add(ACT.pat, p);
    PAT_F.push(FRAMES.length - 1);
  }
  UP_F = FRAMES.length;
  for (let t = ACT.up; t < ACT.to - 0.05; t += 0.1) add(t, 0);
  add(ACT.to, 0);
}
export const FRAME_COUNT = FRAMES.length;

// The frame (a fraction: between two) at a show time.
export function frameAt(t) {
  if (t >= ACT.pat && t < ACT.up) return PAT_F[0] + 4 * (1 - patAt(t));
  const [a, b] = t < ACT.pat ? [0, PAT_F[0]] : [UP_F, FRAMES.length - 1];
  if (t <= FRAMES[a].t) return a;
  for (let i = a + 1; i <= b; i++) if (t < FRAMES[i].t) return i - 1 + (t - FRAMES[i - 1].t) / (FRAMES[i].t - FRAMES[i - 1].t);
  return b;
}
export const crouchAt = (t) => stateAt(t).down;

// ---------------------------------------------------------------- outlines
// A point is [x, y] or [x, y, 1], a corner. Three keys: standing seen from behind, half way (in
// profile), crouched (in profile); the same points in each.
export const COAT = [
  [[19.5, 133.5], [13, 139], [3, 139], [-6, 134], [-8.5, 124], [-10, 113], [-11, 103], [-12, 91], [-13, 79], [-14.4, 64], [-15.6, 48.4, 1], [-4, 48], [10, 48], [24.8, 48.4, 1], [24.4, 58], [23.8, 70], [23.4, 82], [23, 94], [22.8, 106], [22.6, 117], [22, 127]],
  [[15.4, 113], [12, 116.6], [6, 117], [-0.6, 112.4], [-6, 103.6], [-10, 94], [-14, 84], [-17.6, 75], [-20.2, 66], [-21.8, 58], [-22.8, 50.4, 1], [-12, 48], [4, 46.6], [20.4, 46.6, 1], [20.4, 53], [19, 60], [17, 67.6], [15.2, 76.6], [14.6, 87], [15.4, 97], [16.4, 106]],
  [[12, 78], [9, 82], [4, 84.4], [-2, 82.6], [-9, 76.6], [-15, 69], [-19.6, 57], [-23, 45], [-25.6, 34], [-26.2, 17], [-28, 0.8, 1], [-18, 0.1], [-6, 0.3], [4, 8, 1], [21, 38], [20.4, 46.6], [17, 54], [13.4, 60], [13, 66], [12.8, 70.4], [12.6, 74.4]],
];
export const NEAR_LEG = [
  [[5.2, 27], [5.2, 40], [5.2, 52], [11, 53], [17, 52], [17, 45], [17, 38], [17, 29], [17, 17], [17, 11.5], [17, 7, 1], [5, 6.4, 1], [5, 14]],
  [[4.4, 27], [5.6, 40], [5, 52], [11, 53], [17.6, 52], [18.5, 45], [18.3, 38], [17.4, 29], [16.4, 17], [16, 9.5], [15.8, 7, 1], [3, 6.4, 1], [3.2, 14]],
  [[-6, 30], [4, 45], [13, 52.6], [20.6, 54], [25.6, 51], [27, 45.6], [25.4, 37], [22.4, 27], [20, 17], [18.8, 9.5], [18, 7, 1], [3, 6.4, 1], [0, 14]],
];
export const NEAR_SHOE = [
  [[5, 10], [5, 6], [5, 2], [6, 0.4], [11, 0.1], [16.6, 0.4], [18.4, 2], [18.6, 6], [18, 9.5], [16.6, 12]],
  [[3, 9], [1.6, 5], [1, 1.6], [2.6, 0.2], [12, 0], [21.4, 0.1], [24.2, 1.4], [24.2, 4], [21, 6.6], [16, 9]],
  [[2.4, 9], [1, 5], [0.4, 1.6], [2, 0.2], [12, 0], [22.6, 0.1], [25.6, 1.4], [25.6, 4], [22.6, 6.6], [18.3, 9]],
];
export const FAR_LEG = [
  [[-9.6, 54], [-9.5, 40], [-9.5, 27], [-9.6, 16], [-10.4, 12], [-10.4, 3], [-9.4, 0.6], [-4, 0.2], [2, 0.5], [2.8, 3], [2.8, 9], [2.4, 16], [2.2, 28], [2.2, 40], [2.2, 54]],
  [[-10.4, 54], [-10.8, 40], [-11.6, 27], [-12.2, 14], [-12, 8], [-13, 3], [-11.6, 0.4], [-4, 0], [3, 0.1], [3, 4.4], [-0.4, 8], [-0.6, 16], [0.6, 28], [1.8, 40], [2.4, 54]],
  [[-12, 24], [-13, 18], [-13, 12], [-13, 8], [-13, 5], [-13, 3], [-11.6, 0.4], [-4, 0], [3, 0.1], [3, 4.4], [4, 8], [5, 13], [6, 18], [6, 22], [2, 28]],
];
// Her head in profile, from the nape: the bob's back edge (hanging, and lifted off the nape as she
// bends forward), then over the crown to the fringe, the face and the chin.
const HAIR_UP = [[0.5, -1.8, 1], [-0.3, -1.4], [-1.3, -1.7], [-2.7, -1.4, 1], [-2.9, 0.1], [-3.3, 1.9], [-3.8, 3.8], [-4.1, 5.8], [-4.3, 7.4], [-4.2, 9.1]];
const HAIR_BENT = [[0.2, -1, 1], [-0.5, -0.7], [-1.3, -1], [-2.3, -0.5, 1], [-2.6, 1], [-3.1, 2.7], [-3.6, 4.5], [-4, 6.2], [-4.2, 7.7], [-4.2, 9.1]];
const FACE = [
  [-4, 11], [-3.8, 12.9], [-3.7, 14.8], [-3.3, 16.8], [-2.8, 18.4], [-2.1, 19.8], [-1.1, 21.1], [0.2, 22.2], [2.1, 22.8], [4.3, 23], [6.5, 23], [8.4, 22.9], [10.3, 22.5], [12, 21.7], [13.8, 20.7], [15.4, 19.5], [16.8, 18.1], [17.9, 16.5], [18.6, 14.7], [18.8, 13], [18.5, 11.6], [17.8, 10.5], [17.1, 10.1, 1], [16.9, 9.7], [16.3, 9.6, 1], [16, 8.9], [16, 8.2], [16.3, 7.4], [16.8, 6.5], [17.1, 5.7], [17.1, 5.1], [16.7, 4.7], [16, 4.6], [15.3, 4.6, 1], [15.4, 4.1], [15.6, 3.6], [15.5, 3.2], [15.1, 2.9, 1], [15.3, 2.5], [15.2, 2], [14.9, 1.5], [14.6, 1], [14.6, 0.3], [14.2, -0.4], [13.2, -0.9], [11.5, -1.2],
];
export const HER_NAPE = [[1, 138, 0], [5.4, 120.4, -5], [5, 87.4, -24]]; // x, y, degrees
export const HER_NECK = [[4.6, 3, 5], [5.2, -1, 4.9], [4.6, -5, 5], [3.6, -9, 5.4]]; // from the nape, half widths
// Limbs: points along the middle with the half width there.
export const FAR_ARM = [ // the one he holds
  [[-1, 128, 6], [-9, 114, 5.6], [-15.5, 103, 4.8], [-21.5, 94, 4], [-27, 88.5, 3.6]],
  [[6, 109, 5.8], [-3, 102.4, 5.4], [-11, 96.6, 4.8], [-19.4, 91.6, 4.2], [-26, 88.5, 3.6]],
  [[4, 74, 5], [-6, 80, 5], [-14, 84, 4.6], [-20, 86, 4], [-26, 88.5, 3.4]],
];
const FAR_ARM_IN = [ // let go: hanging at her side; then on its way to her knee, out of sight
  [[-1, 128, 6], [-7.6, 114, 5.4], [-11.6, 101, 4.6], [-14.6, 88, 3.9], [-16.2, 75, 3.1]],
  [[6, 109, 5.8], [3, 98, 5.4], [3, 87, 4.8], [6, 76, 4], [8, 69, 3.4]],
  [[4, 74, 5], [6, 67, 5], [10, 61, 4.6], [15, 55, 4], [18, 51, 3.2]],
];
export const HANG = [ // her near arm, hanging: the shoulder, then each length and direction (degrees)
  [[20.5, 128, 5.6], [18.6, -71.6, 4.8], [17.6, -80.6, 4.1], [11, -83.8, 3.1]],
  [[8, 108, 5.6], [15, -84, 5], [16, -84, 4.2], [13, -80, 3.2]],
  [[4, 76, 6.4], [14, -70, 5.6], [15, -72, 4.6], [12, -74, 3.6]],
];
const REACH = [[8, 75.5, 6.4], [13, -25, 5.9], [13.4, -20, 5.2], [12.8, -16, 4.4], [10.2, -15, 3.7]];
// her hand, from the wrist, along the arm's last length
const HAND = [[-2, 3.8], [3.6, 3.8], [9, 2], [13.6, -1.2], [16.6, -4.8], [16.4, -7], [14.6, -6.8], [11.6, -4.6], [10.2, -5.2], [7.6, -3.6], [5.6, -5], [3.6, -4.6], [2, -2.8], [-1.6, -2.6]];

const HAND_DOWN = [[-2, 2.9], [2, 3], [6, 3], [10, 2.6], [13, 1.2], [14, -0.4], [13.4, -1.8], [11.6, -2.6], [9.4, -2.9], [7.4, -3], [5.4, -3], [3.4, -2.9], [1.6, -2.8], [-1.6, -2.6]]; // hanging

// Him: his jacket holding her hand, and turned to her; the neck under a lowered head.
export const JACKET = [
  [[-47.4, 147], [-49.6, 146.2], [-53, 143.4], [-55.2, 138.4], [-56, 131], [-56, 120], [-55.6, 106], [-55, 94], [-54.4, 84], [-54, 80], [-52.4, 79.2], [-36, 79], [-22, 79.2], [-20.4, 80.6], [-20, 90], [-19.6, 104], [-19, 117], [-18.7, 128], [-19.6, 137], [-22.4, 142], [-27, 144], [-33, 145], [-41, 146]],
  [[-46.6, 150.6], [-48.4, 147.4], [-52, 143.8], [-55, 138.6], [-56.8, 131], [-57.4, 120], [-57, 106], [-56.2, 94], [-55.6, 84], [-55, 79.6], [-52, 78.8], [-36, 78.6], [-22, 79], [-20.6, 80.5], [-20.4, 90], [-20.4, 104], [-20.8, 117], [-22, 128], [-24.4, 137], [-27.8, 143], [-31.4, 146.2], [-36, 147], [-43, 150.4]],
];
export const NECK = [
  [[-48.4, 146.4], [-44.6, 148.8], [-42.2, 152], [-41, 157], [-33, 158], [-30.4, 152], [-29.6, 147], [-28.4, 143], [-36, 140.6], [-46, 142]],
  [[-45.6, 148], [-42.6, 151.6], [-40.8, 155.4], [-40, 160], [-33, 160], [-31.4, 154], [-31.2, 149], [-30.4, 144], [-37, 141], [-44, 143]],
];
export const HIS_ARM = [
  [[-25, 134, 6.4], [-19.6, 120, 5.8], [-14.6, 106, 5], [-9.8, 94, 4.2], [-6, 88, 3.8]],
  [[-34, 132, 6.4], [-30, 120, 6], [-26, 108, 5.4], [-20, 98, 4.6], [-14.5, 91, 3.9]],
];
export const HIS_HAND = [[-17, 92.5], [-13, 94], [-10, 91], [-7.6, 86.5], [-6.6, 82], [-7.4, 80.4], [-9.4, 81.4], [-10.4, 80], [-12.4, 80.6], [-14.6, 84], [-17.6, 88]];
export const HIS_HEAD = [[-19, 1.2, -1.4], [-9, -0.2, -0.6], [-7, -0.4, -0.4], [0, 0, 0], [12, -0.8, 0]]; // degrees, then moved (cm)

// ---------------------------------------------------------------- drawing
// closed Catmull-Rom curves (centripetal enough for hand-placed points)
export function curve(ctx, P) {
  const n = P.length;
  const at = (i) => P[(i + n) % n];
  const tan = (p, q, r) => {
    if (q[2] === 1) return [0, 0];
    const m = Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    return [(r[0] - p[0]) / m, (r[1] - p[1]) / m];
  };
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) {
    const b = at(i);
    const c = at(i + 1);
    const l = Math.hypot(c[0] - b[0], c[1] - b[1]) / 3;
    const u = tan(at(i - 1), b, c);
    const v = tan(b, c, at(i + 2));
    ctx.bezierCurveTo(b[0] + u[0] * l, b[1] + u[1] * l, c[0] - v[0] * l, c[1] - v[1] * l, c[0], c[1]);
  }
  ctx.closePath();
}
// a limb's outline round its middle line, with round ends
export function limb(C) {
  const n = C.length;
  const L = [];
  const R = [];
  C.forEach((c, i) => {
    const p = C[Math.max(0, i - 1)];
    const q = C[Math.min(n - 1, i + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const x = (-(q[1] - p[1]) / l) * c[2];
    const y = ((q[0] - p[0]) / l) * c[2];
    L.push([c[0] + x, c[1] + y]);
    R.push([c[0] - x, c[1] - y]);
  });
  const cap = (a, b) => {
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    return [a[0] + ((a[0] - b[0]) / l) * a[2], a[1] + ((a[1] - b[1]) / l) * a[2]];
  };
  return [...L, cap(C[n - 1], C[n - 2]), ...R.reverse(), cap(C[0], C[1])];
}
export const mix = (A, B, k) => A.map((a, i) => [lerp(a[0], B[i][0], k), lerp(a[1], B[i][1], k), a[2] === 1 && B[i][2] === 1 ? 1 : a[2] > 1 || B[i][2] > 1 ? lerp(a[2], B[i][2], k) : undefined]);
// through three keys at 0, 0.5, 1 (a parabola, so the movement does not catch at the middle one)
const three = (K, q) => {
  const a = 2 * (q - 0.5) * (q - 1);
  const b = -4 * q * (q - 1);
  const c = 2 * q * (q - 0.5);
  return K[0].map((p, i) => p.map((v, j) => (j === 2 && v === 1 ? 1 : a * v + b * K[1][i][j] + c * K[2][i][j])));
};
export const turn = (P, px, py, deg, dx = 0, dy = 0) => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return P.map((p) => [px + c * (p[0] - px) - s * (p[1] - py) + dx, py + s * (p[0] - px) + c * (p[1] - py) + dy, p[2]]);
};
// the arm from the shoulder, each length in its direction; returns the points and the last direction
export const chain = (A) => {
  const out = [A[0]];
  let [x, y] = A[0];
  for (const [l, d, w] of A.slice(1)) {
    x += l * Math.cos(d * RAD);
    y += l * Math.sin(d * RAD);
    out.push([x, y, w]);
  }
  return out;
};

// An outline as points, evenly spaced between marks (the same marks on two outlines make them the
// same length, so one can become the other).
export function flatten(cmds) {
  const out = [];
  let x = 0;
  let y = 0;
  for (const c of cmds) {
    if (c[0] === 'M' || c[0] === 'L') {
      for (let i = 1; i < c.length; i += 2) out.push([(x = c[i]), (y = c[i + 1])]);
    } else if (c[0] === 'C') {
      for (let i = 1; i < c.length; i += 6) {
        for (const t of [0.25, 0.5, 0.75, 1]) {
          const u = 1 - t;
          out.push([0, 1].map((e) => u * u * u * (e ? y : x) + 3 * u * u * t * c[i + e] + 3 * u * t * t * c[i + 2 + e] + t * t * t * c[i + 4 + e]));
        }
        x = c[i + 4];
        y = c[i + 5];
      }
    }
  }
  return out;
}
// the closed outline's points from mark a to mark b (forwards), n of them, b left out
function stretch(P, a, b, n) {
  const seg = [];
  for (let i = a; ; i = (i + 1) % P.length) {
    seg.push(P[i]);
    if (i === b) break;
  }
  const at = [0];
  for (let i = 1; i < seg.length; i++) at.push(at[i - 1] + Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]));
  const out = [];
  for (let k = 0, i = 0; k < n; k++) {
    const d = (at[at.length - 1] * k) / n;
    while (i < at.length - 2 && at[i + 1] < d) i++;
    const u = (d - at[i]) / (at[i + 1] - at[i] || 1);
    out.push([lerp(seg[i][0], seg[i + 1][0], u), lerp(seg[i][1], seg[i + 1][1], u)]);
  }
  return out;
}
const nearest = (P, x, y) => {
  let b = 0;
  P.forEach((p, i) => {
    if (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(P[b][0] - x, P[b][1] - y)) b = i;
  });
  return b;
};
const clockwise = (P) => (P.reduce((s, p, i) => s + (P[(i + 1) % P.length][0] - p[0]) * (P[(i + 1) % P.length][1] + p[1]), 0) > 0 ? P : P.slice().reverse());

let headBack = null; // her head from behind, about her nape, as points matching the profile's
const HEAD_N = [44, 40, 60, 24]; // crown to fringe, fringe to chin, chin to the back tip, back to the crown
export function headBehind() {
  if (headBack) return headBack;
  const P = clockwise(flatten(parsePath(T.herHead[0]))).map(([x, y]) => [x - HER_X - HER_NAPE[0][0], y - HER_NAPE[0][1]]);
  const x0 = Math.min(...P.map((p) => p[0]));
  const x1 = Math.max(...P.map((p) => p[0]));
  const y0 = Math.min(...P.map((p) => p[1]));
  const m = [nearest(P, (x0 + x1) / 2, 40), nearest(P, x1 + 4, y0 + 13), nearest(P, x1, y0 - 6), nearest(P, x0, y0 - 6)];
  headBack = m.flatMap((a, i) => stretch(P, a, m[(i + 1) % 4], HEAD_N[i]));
  return headBack;
}
export function headProfile(bent) {
  const hair = mix(HAIR_UP, HAIR_BENT, bent);
  // the curve itself, as points
  const rec = [];
  curve({ moveTo: (x, y) => rec.push(['M', x, y]), bezierCurveTo: (...a) => rec.push(['C', ...a]), closePath() {} }, [...hair, ...FACE]);
  const P = clockwise(flatten(rec));
  const m = [nearest(P, 5.4, 23), nearest(P, 17.1, 10.1), nearest(P, 13.6, -0.8), nearest(P, hair[3][0], hair[3][1])];
  return m.flatMap((a, i) => stretch(P, a, m[(i + 1) % 4], HEAD_N[i]));
}

export const legsHim = (() => {
  let L = null;
  return () => (L = L || flatten(parsePath(T.body[0])).filter((p) => p[1] < 84 && p[0] < -15 && p[0] > -55.4));
})();
let hisHeadPts = null;

// The two in a state, filled into ctx (cm, y up).
export function drawState(ctx, S) {
  const q = S.down;
  const put = (P) => {
    ctx.beginPath();
    curve(ctx, P);
    ctx.fill();
  };
  const line = (P) => {
    ctx.beginPath();
    P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  };
  const path = (d) => {
    ctx.beginPath();
    tracePath(ctx, parsePath(d));
    ctx.fill();
  };
  // him
  line(legsHim());
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  path(T.body[2]);
  ctx.restore();
  put(mix(JACKET[0], JACKET[1], S.him));
  const up = Math.max(0, S.look) / 12;
  put(turn(mix(NECK[0], NECK[1], S.him), T.hisNeckPivot[0], T.hisNeckPivot[1], 4.5 * up));
  path(T.arms[0]);
  const his = mix(HIS_ARM[0], HIS_ARM[1], S.him);
  put(limb(his));
  const free = Math.max(smoothstep(0, 0.6, S.him), smoothstep(0, 0.5, 1 - S.grip)); // his hand, not holding hers
  if (free > 0.02) {
    const w = his[4];
    const k = free;
    put(HIS_HAND.map(([x, y]) => [w[0] + (x + 14.5) * k, w[1] + (y - 91) * k]));
  }
  hisHeadPts = hisHeadPts || flatten(parsePath(T.hisHead[0]));
  let i = 1;
  while (i < HIS_HEAD.length - 1 && S.look > HIS_HEAD[i][0]) i++;
  const a = HIS_HEAD[i - 1];
  const b = HIS_HEAD[i];
  const f = clamp((S.look - a[0]) / (b[0] - a[0]), 0, 1);
  line(turn(hisHeadPts, T.hisPivot[0], T.hisPivot[1], S.look, lerp(a[1], b[1], f), lerp(a[2], b[2], f)));
  // her
  ctx.save();
  ctx.translate(HER_X, 0);
  put(three(FAR_LEG, q));
  put(three(COAT, q));
  put(three(NEAR_LEG, q));
  put(three(NEAR_SHOE, q));
  put(limb(mix(three(FAR_ARM_IN, q), three(FAR_ARM, q), S.grip)));
  const [[nx, ny, nd]] = three(HER_NAPE.map((k) => [k]), q);
  put(turn(limb(HER_NECK), 0, 0, nd, nx, ny));
  const bent = smoothstep(0.4, 1, q);
  const head = S.side <= 0 ? headBehind() : S.side >= 1 ? headProfile(bent) : mix(headBehind(), headProfile(bent), S.side);
  line(turn(head, 0, 0, nd, nx, ny));
  // her near arm: hanging, or out over the goat; a pat lifts it well clear of the back
  const hang = three(HANG, q);
  hang.splice(1, 1, [hang[1][0] * 0.5, hang[1][1], lerp(hang[0][2], hang[1][2], 0.5)], [hang[1][0] * 0.5, hang[1][1], hang[1][2]]);
  const arm = hang.map((h, j) => h.map((v, e) => lerp(v, REACH[j][e] + (j && e === 1 ? S.pat * [0, 2, 7, 22, 36][j] : 0), S.reach)));
  const C = chain(arm);
  put(limb(C));
  const d = arm[4][1] - S.pat * 22 * S.reach; // the fingers trail
  put(turn(mix(HAND_DOWN, HAND, S.reach), 0, 0, d, C[4][0], C[4][1]));
  ctx.restore();
}

// ---------------------------------------------------------------- the book of frames
const PX = 2.2; // pixels per cm
const BOX = [-63, -4, 95, 184]; // cm: every pose, with room for the distance round it
export const BOOK_R = 8; // cm: stored as 0.5 - d / (2 R)
const actDraws = () => FRAMES.map((f, n) => (ctx) => (n === 0 || n === FRAMES.length - 1 ? showParts(ctx) : drawState(ctx, stateAt(f.t, f.pat))));
export class Book {
  static box = BOX;
  // draws: one function per frame, filling it into a context (cm, y up)
  constructor(draws = actDraws(), box = BOX, px = PX) {
    this.draws = draws;
    this.px = px;
    this.w = Math.ceil((box[2] - box[0]) * px);
    this.h = Math.ceil((box[3] - box[1]) * px);
    const cells = Math.ceil(draws.length / 4);
    this.cols = Math.floor(2048 / this.w);
    this.rows = Math.ceil(cells / this.cols);
    this.W = this.cols * this.w;
    this.H = this.rows * this.h;
    this.data = new Uint8Array(this.W * this.H * 4);
    this.done = 0;
    this.box = box;
  }
  get ready() {
    return this.done >= this.draws.length;
  }
  // one more frame (some 10 ms)
  step() {
    if (this.ready) return;
    const n = this.done;
    const { w, h, box, px: scale } = this;
    const cv = (this.cv = this.cv || document.createElement('canvas'));
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const sx = w / (box[2] - box[0]);
    const sy = h / (box[3] - box[1]);
    ctx.setTransform(sx, 0, 0, -sy, -box[0] * sx, box[3] * sy);
    ctx.fillStyle = '#fff';
    this.draws[n](ctx);
    const px = ctx.getImageData(0, 0, w, h).data;
    const a = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255;
    const d = signedDistance(a, w, h);
    const k = 255 / (2 * BOOK_R * scale);
    const cell = n >> 2;
    const x0 = (cell % this.cols) * w;
    const y0 = Math.floor(cell / this.cols) * h;
    // rows from the bottom up, as the texture's v
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        this.data[((y0 + y) * this.W + x0 + x) * 4 + (n & 3)] = clamp(Math.round(127.5 - d[(h - 1 - y) * w + x] * k), 0, 255);
      }
    }
    this.done++;
    if (this.ready) this.cv = null;
  }
}
export { stateAt, FRAMES };
