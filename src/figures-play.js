// 人影 at play: with sparklers (he lights hers from his, tip to tip; then they turn back to the
// tree, take hands and hold the two up) and with firecrackers (he holds the string out on a bamboo
// pole, she covers her ears). The poses at set moments (PLAY_DRAWS) go into a book of distance
// fields like the goat's visit (figures-act.js), whose outlines and units these are (cm, y up; hers
// about HER_X). The sticks, the pole and the light are figures-play-fx.js.
//
// They keep their hands: his sparkler is in his outer (left) hand, hers in her outer (right) one,
// in both poses. Seen from behind and turned to each other, those are the far arms, so the
// sparklers pass behind the two as they turn.
import { TRACED } from './figures-traced.js';
import { drawPose, parsePath, tracePath } from './figures-art.js';
import { chain, COAT, curve, FAR_ARM, FAR_LEG, flatten, HANG, headBehind, headProfile, HER_NAPE, HER_NECK, HER_X, HIS_ARM, HIS_HAND, HIS_HEAD, JACKET, legsHim, limb, mix, NEAR_LEG, NEAR_SHOE, NECK, track, turn } from './figures-act.js';
import { ease } from './figures-time.js';
import { clamp, lerp, smoothstep } from './util.js';

const T = TRACED.a2;
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- arms
// An arm is its shoulder and then each length and direction (degrees), so on its way from one pose to
// another it swings instead of shrinking. lo: the directions are taken in lo .. lo + 360, which
// says round which side it swings.
function swing(P, lo) {
  return P.map((p, i) => {
    if (!i) return p;
    const x = p[0] - P[i - 1][0];
    const y = p[1] - P[i - 1][1];
    let d = Math.atan2(y, x) / RAD;
    while (d < lo) d += 360;
    while (d >= lo + 360) d -= 360;
    return [Math.hypot(x, y), d, p[2]];
  });
}
const between = (A, B, k) => A.map((a, i) => a.map((v, j) => lerp(v, B[i][j], k)));
const hisOut = {
  hang: swing([[-48.5, 137, 6.4], [-50.4, 122, 6], [-51.8, 107, 5.4], [-53, 94, 4.6], [-53.6, 82, 3.8]], -300),
  kindle: swing([[-34, 133, 6.6], [-30.5, 121, 6.2], [-27, 109, 5.6], [-20.5, 113.6, 4.8], [-14.5, 118.6, 3.9]], -300),
  up: swing([[-48.5, 137, 6.8], [-60, 130, 6.2], [-71.5, 124.5, 5.5], [-80.5, 136.5, 4.8], [-88.5, 148.5, 3.9]], -300),
  pole: swing([[-48.5, 137, 6.8], [-61, 131.5, 6.2], [-74, 127, 5.5], [-86.5, 130, 4.8], [-98.5, 134.5, 3.9]], -300),
};
const hisIn = {
  hold: swing(HIS_ARM[0], -300),
  hang: swing([[-25, 134, 6.4], [-20.6, 121, 5.8], [-17.4, 107, 5.2], [-15.4, 94, 4.4], [-14.2, 83, 3.5]], -300),
  side: swing([[-36, 132, 6.4], [-37, 120, 6], [-37, 108, 5.4], [-36, 97, 4.6], [-35, 88, 3.8]], -300),
};
// hers, about HER_X
const herHang = (() => {
  const h = HANG[0];
  return [h[0], [h[1][0] / 2, h[1][1], 5.2], [h[1][0] / 2, h[1][1], h[1][2]], h[2], h[3]];
})();
const ears = [[8, 128, 5.6], [17.5, 124.6, 5], [27, 122.5, 4.2], [20.8, 134.5, 3.8], [13.6, 144.6, 3.3]]; // the right one, about her middle
const herOut = {
  hang: herHang,
  kindle: swing([[5.6, 125, 5.8], [4.5, 114, 5.4], [3, 103.5, 4.9], [-6.5, 107.4, 4.2], [-15, 112.4, 3.4]], -250),
  up: swing([[16.5, 128.5, 6], [27, 120.5, 5.4], [37.5, 114.5, 4.8], [46.5, 124.5, 4.1], [54.5, 135.5, 3.3]], -250),
  ears: swing(ears.map(([x, y, w]) => [8 + x, y, w]), -180),
};
const herIn = {
  hold: swing(FAR_ARM[0], -330),
  side: swing([[3, 126, 5.8], [4, 114, 5.4], [5, 102, 4.8], [5, 91, 4], [4, 81, 3.2]], -330),
  ears: swing(ears.map(([x, y, w]) => [8 - x, y, w]), -330),
};

// ---------------------------------------------------------------- her, turned to him
// (the same points as COAT, NEAR_LEG, NEAR_SHOE and FAR_LEG, seen from her left side)
const COAT_LEFT = [[13.6, 131], [8.5, 136.5], [2.5, 137.5], [-1.6, 133.5], [-4.5, 126], [-6.8, 117], [-7.6, 108], [-6.4, 98], [-7.2, 84], [-9.2, 66], [-11, 48.4, 1], [-1, 47.8], [10, 47.8], [20.4, 48.4, 1], [19.6, 57], [18.2, 68], [16.6, 80], [15.8, 92], [16, 104], [16.7, 113], [15.8, 123]];
const NEAR_LEG_LEFT = [[3, 27], [3, 40], [3, 52], [8, 53], [14, 52], [14, 45], [13.8, 38], [13.4, 29], [13, 17], [12.6, 11.5], [12.4, 7, 1], [1, 6.4, 1], [2, 14]];
const NEAR_SHOE_LEFT = [[2, 9.6], [-6, 6.4], [-11.4, 4], [-11.6, 1.6], [-2, 0], [8, 0.2], [12, 1.4], [12.6, 5], [12.4, 9.5], [10.8, 12]];
const FAR_LEG_LEFT = [[-0.6, 54], [-0.6, 40], [-0.4, 27], [-0.8, 16], [-2.6, 10], [-14, 4], [-14.6, 1], [-6, 0], [8, 0.2], [9.4, 3], [9.2, 9], [9, 16], [9.4, 28], [9.6, 40], [10, 54]];
const NAPE_LEFT = [6, 136.5];
let heads = null;
function herHeads() {
  if (heads) return heads;
  const [nx, ny] = HER_NAPE[0];
  const back = headBehind().map(([x, y]) => [x + nx, y + ny]);
  const xs = back.map((p) => p[0]);
  const mid = Math.min(...xs) + Math.max(...xs);
  const flipped = back.map(([x, y]) => [mid - x, y]); // so that its points match the profile's
  const side = turn(headProfile(0), 0, 0, -7).map(([x, y]) => [NAPE_LEFT[0] - x, NAPE_LEFT[1] + y]);
  const neck = limb(HER_NECK);
  heads = {
    back,
    flipped,
    side,
    neckBack: neck.map(([x, y]) => [x + nx, y + ny]),
    neckFlipped: neck.map(([x, y]) => [mid - x - nx, y + ny]),
    neckSide: turn(neck, 0, 0, -7).map(([x, y]) => [NAPE_LEFT[0] - x, NAPE_LEFT[1] + y]),
  };
  return heads;
}

const MITT = [[-2, 3.7], [2, 4.4], [6.4, 4], [9.4, 1.6], [9.2, -1.8], [6.4, -4], [2, -4], [-2, -3.4]]; // a closed hand, from the wrist
const LEAN = [4, 55, -4]; // she leans away from the bang: about her knees, degrees

// the middle of the hand at the end of an arm (a chain)
function grasp(A, k = 1) {
  const C = chain(A);
  const [x, y] = C[C.length - 1];
  const d = A[A.length - 1][1] * RAD;
  return [x + 4.5 * k * Math.cos(d), y + 4.5 * k * Math.sin(d)];
}

// The two in a state S, filled into ctx.
function drawPlayers(ctx, S) {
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
  const arm = (A, k = 1) => {
    const C = chain(A);
    put(limb(C));
    if (k > 0.05) put(turn(MITT.map(([x, y]) => [x * k, y * k]), 0, 0, A[A.length - 1][1], C[C.length - 1][0], C[C.length - 1][1]));
    return C;
  };
  // him
  line(legsHim());
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  tracePath(ctx, parsePath(T.body[2]));
  ctx.fill();
  ctx.restore();
  put(mix(JACKET[0], JACKET[1], S.turn));
  put(turn(mix(NECK[0], NECK[1], S.turn), T.hisNeckPivot[0], T.hisNeckPivot[1], 4.5 * Math.max(0, S.look / 12)));
  arm(S.hisOut);
  const C = arm(S.hisIn, 0);
  const free = 1 - S.grip;
  if (free > 0.02) put(HIS_HAND.map(([x, y]) => [C[4][0] + (x + 14.5) * free, C[4][1] + (y - 91) * free]));
  let i = 1;
  while (i < HIS_HEAD.length - 1 && S.look > HIS_HEAD[i][0]) i++;
  const a = HIS_HEAD[i - 1];
  const b = HIS_HEAD[i];
  const f = clamp((S.look - a[0]) / (b[0] - a[0]), 0, 1);
  line(turn(flatten(parsePath(T.hisHead[0])), T.hisPivot[0], T.hisPivot[1], S.look, lerp(a[1], b[1], f), lerp(a[2], b[2], f)));
  // her
  const H = herHeads();
  const s = S.turn;
  ctx.save();
  ctx.translate(HER_X, 0);
  put(mix(FAR_LEG[0], FAR_LEG_LEFT, s));
  put(mix(NEAR_LEG[0], NEAR_LEG_LEFT, s));
  put(mix(NEAR_SHOE[0], NEAR_SHOE_LEFT, s));
  ctx.translate(LEAN[0], LEAN[1]);
  ctx.rotate(LEAN[2] * RAD * S.ears);
  ctx.translate(-LEAN[0], -LEAN[1]);
  put(mix(COAT[0], COAT_LEFT, s));
  put(s > 0 ? mix(H.neckFlipped, H.neckSide, s) : H.neckBack);
  line(s > 0 ? mix(H.flipped, H.side, s) : H.back);
  arm(S.herOut, 0.88);
  arm(S.herIn, 0.86 * (1 - S.grip));
  ctx.restore();
}

// ---------------------------------------------------------------- the two plays in time (seconds)
// sparklers: hands go, they turn to each other; hers catches at LIT; they turn back and hold them
// up, swaying, until they burn out
export const SPARKLER = { touch: 1.8, lit: 2.9, part: 4.6, up: 6.7, out: 15, end: 16.8 };
// firecrackers: up on the pole, burning (this long, or until the show begins), down again
export const CRACKER = { up: 1.3, down: 1.5, burn: 6 };

const SP = SPARKLER;
const arms3 = (A, keys, t) => {
  // keys: [time, pose name]; the arm swings from one to the next
  let i = 1;
  while (i < keys.length - 1 && t >= keys[i][0]) i++;
  const [t0, a] = keys[i - 1];
  const [t1, b] = keys[i];
  return between(A[a], A[b], ease(t0, t1, t));
};
export function sparklerAt(t) {
  const turned = track([[0.25, 0], [1.4, 1], [4.7, 1], [5.9, 0]], t);
  const down = [[14.9, 'up'], [16.5, 'hang']];
  const hisOutA = t < 3 ? arms3(hisOut, [[0.3, 'hang'], [1.7, 'kindle']], t) : t < 10 ? arms3(hisOut, [[4.6, 'kindle'], [6.6, 'up']], t) : arms3(hisOut, down, t);
  const herOutA = t < 3 ? arms3(herOut, [[0.3, 'hang'], [1.7, 'kindle']], t) : t < 10 ? arms3(herOut, [[4.7, 'kindle'], [6.7, 'up']], t) : arms3(herOut, down, t);
  const grip = track([[0, 1], [0.5, 0], [5.5, 0], [6.4, 1]], t);
  const inner = 1 - track([[0.05, 1], [1.1, 0], [5.0, 0], [6.4, 1]], t);
  return {
    turn: turned,
    look: track([[0, 0], [1.4, -13], [4.7, -13], [6.2, 5], [14.8, 5], [16.4, 0]], t),
    grip,
    ears: 0,
    hisOut: hisOutA,
    herOut: herOutA,
    hisIn: between(hisIn.hold, hisIn.side, inner),
    herIn: between(herIn.hold, herIn.side, inner),
  };
}
// up: 0 hands held .. 1 the string out and her ears covered; look: where his head starts or ends
export function crackerAt(k, look = 0) {
  const e = ease(0, 1, k);
  return {
    turn: 0,
    look: lerp(look, 3, e),
    grip: 1 - smoothstep(0, 0.35, k),
    ears: e,
    hisOut: between(hisOut.hang, hisOut.pole, e),
    herOut: between(herOut.hang, herOut.ears, e),
    hisIn: between(hisIn.hold, hisIn.hang, e),
    herIn: between(herIn.hold, herIn.ears, e),
  };
}
// while they are held up the two sway a little (degrees at the elbow)
const SWAY = 6;
const swayed = (A, d) => A.map((a, i) => (i > 2 ? [a[0], a[1] + d, a[2]] : a));
const held = (d) => {
  const S = sparklerAt(9);
  return { ...S, hisOut: swayed(S.hisOut, d), herOut: swayed(S.herOut, d) };
};
const swayAt = (t) => Math.sin((t - SP.up) * 2.1) * SWAY * smoothstep(SP.up, SP.up + 1, t) * (1 - smoothstep(13.7, 14.7, t));

// ---------------------------------------------------------------- the frames
export const PLAY_BOX = [-112, -4, 92, 184]; // cm
export const PLAY_PX = 2;
export const PLAY_DRAWS = [];
const spTimes = []; // [time, frame]
const draw = (f) => PLAY_DRAWS.push(f) - 1;
const range = (a, b, step) => {
  const n = Math.round((b - a) / step);
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};
const REST = draw((ctx) => drawPose(ctx, 0)); // eyes level, hand in hand
const REST_UP = draw((ctx) => drawPose(ctx, 1)); // the same, looking up (the show)
spTimes.push([0, REST]);
for (const t of [...range(0.15, 1.8, 0.15), ...range(4.6, SP.up, 0.15)]) spTimes.push([t, draw((ctx) => drawPlayers(ctx, sparklerAt(t)))]);
const SWAY_F = [-SWAY, SWAY].map((d) => draw((ctx) => drawPlayers(ctx, held(d))));
spTimes.push([14.8, spTimes[spTimes.length - 1][1]]);
for (const t of range(14.95, 16.6, 0.15)) spTimes.push([t, draw((ctx) => drawPlayers(ctx, sparklerAt(t)))]);
spTimes.push([SP.end, REST]);
const CR_N = 9;
const crFrames = (look, rest) => [rest, ...range(1 / CR_N, 1, 1 / CR_N).map((k) => draw((ctx) => drawPlayers(ctx, crackerAt(k, look))))];
const CR_IN = crFrames(0, REST);
const CR_OUT = crFrames(12, REST_UP);

// The two frames to mix, and how much of the second: [a, b, k].
export function sparklerFrames(t) {
  const d = swayAt(t);
  if (d !== 0) return [held9, SWAY_F[d > 0 ? 1 : 0], Math.abs(d) / SWAY];
  for (let i = 1; i < spTimes.length; i++) if (t < spTimes[i][0]) return [spTimes[i - 1][1], spTimes[i][1], clamp((t - spTimes[i - 1][0]) / (spTimes[i][0] - spTimes[i - 1][0]), 0, 1)];
  return [REST, REST, 0];
}
const held9 = spTimes.find(([t]) => t >= SP.up - 1e-6)[1];
export function crackerFrames(k, up) {
  const F = up ? CR_OUT : CR_IN;
  const x = clamp(k, 0, 1) * CR_N;
  const i = Math.min(CR_N - 1, Math.floor(x));
  return [F[i], F[i + 1], x - i];
}

// ---------------------------------------------------------------- what they hold
// each: from [x, y] to [x, y], alpha a, light g
const stick = (h, deg, len, a, g) => ({ from: h, to: [h[0] + len * Math.cos(deg * RAD), h[1] + len * Math.sin(deg * RAD)], a, g });
const TOUCH = [-5.5, 141];
export function sparklers(t) {
  const S = sparklerAt(t);
  const d = swayAt(t);
  const h1 = grasp(swayed(S.hisOut, d));
  const h = grasp(swayed(S.herOut, d), 0.88);
  const h2 = [h[0] + HER_X, h[1]];
  // brought out behind them as they turn, put away burnt out
  const a = smoothstep(0.35, 0.8, t) * (1 - smoothstep(15.2, 16, t));
  const out = 1 - smoothstep(14.1, SP.out, t);
  const g1 = smoothstep(0.7, 1.3, t) * out;
  const g2 = smoothstep(SP.lit, SP.lit + 0.35, t) * out;
  const toUp = track([[SP.part, 0], [SP.up, 1]], t);
  const apart = track([[1.3, 1], [SP.touch, 0], [4.2, 0], [SP.part, 1]], t); // the tips meet
  const aim = (from, [x, y]) => [Math.atan2(y - from[1], x - from[0]) / RAD, Math.hypot(x - from[0], y - from[1])];
  const [d1, l1] = aim(h1, [TOUCH[0] - 1 - 4 * apart, TOUCH[1]]);
  const [d2, l2] = aim(h2, [TOUCH[0] + 1 + 5 * apart, TOUCH[1]]);
  // away from the touch the stick keeps its angle to the hand
  const up1 = 110.6 + d;
  const up2 = 69.5 + d;
  const k = t < SP.touch ? smoothstep(1.0, SP.touch, t) : 1 - smoothstep(SP.part, SP.part + 0.9, t);
  const swingTo = (x, y, m) => x + (((((y - x) % 360) + 540) % 360) - 180) * m;
  const near1 = swingTo(80, d1, k);
  const near2 = swingTo(100, d2, k);
  return [
    stick(h1, swingTo(near1, up1, toUp), lerp(lerp(34, l1, k), 43, toUp), a, g1),
    stick(h2, swingTo(near2, up2, toUp), lerp(lerp(34, l2, k), 43, toUp), a, g2),
  ];
}
export const POLE = 122;
export const STRING = 142; // the string's length
export function pole(k, up) {
  const S = crackerAt(k, up ? 12 : 0);
  const h = grasp(S.hisOut);
  return stick(h, lerp(172, 131.5, ease(0, 1, k)), POLE - 4, smoothstep(0.15, 0.5, k), 0);
}

// a still pose for the lab page: kind and time
export function drawPlay(ctx, kind, t) {
  if (kind === 'sparkler') drawPlayers(ctx, sparklerAt(t));
  else drawPlayers(ctx, crackerAt(t));
}
