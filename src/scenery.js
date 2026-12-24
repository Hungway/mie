// Galaxy floor of gold star dust, ripples, rising sparks, the night sky (background stars, the
// Milky Way, a few famous stars) and far sky lanterns.
//
// The sky is the real one, fixed in the world: the bright stars and the Milky Way stand where
// they stood on New Year's Eve 2027 (2027-02-05 21:00 Beijing time) at about 32° N, so turning
// the tree is walking round it under that sky. SKY.facing says which compass direction the
// default view looks towards (south-ish: Canopus low over the horizon, Orion and Sirius high
// above the tree, the Big Dipper behind, in the north-east). The background star dust is random.
import { RNG, smoothstep } from './util.js';

// Kinds shared with the particle shader.
export const KIND = { DISK: 0, RIPPLE: 3, STAR: 4, SKYLANTERN: 6, RISE: 7, BAND: 8 };

const D2R = Math.PI / 180;

// Dark dust lane of the Milky Way, in band coordinates (u along the band, v across, radians).
// The sky shader (SKY_FS) uses the same formula, so the star field and the glow agree.
export function laneAt(u) {
  const c = 0.012 * Math.sin(u * 2.3 + 0.7) + 0.006 * Math.sin(u * 5.1);
  const w = 0.015 + 0.006 * Math.sin(u * 3.7 + 1.3);
  const s = 0.55 + 0.45 * Math.sin(u * 1.9 + 2.1);
  return { c, w, s };
}

export function generateScenery({ seed = 1229, density = 1 } = {}) {
  const rng = new RNG(seed);
  const pos = [];
  const a = [];
  const b = [];
  const push = (x, y, z, kind, role, gain, size, path = 0, speed = 1, tint = 0) => {
    pos.push(x, y, z);
    a.push(kind, role, gain, rng.next());
    b.push(size, path, speed, tint);
  };

  // Galaxy floor: three logarithmic arms of gold dust with a few pink, jade and silver grains,
  // densest around the roots and thinning out towards the rim.
  const diskN = Math.round(36000 * density);
  for (let i = 0; i < diskN; i++) {
    const r = 0.5 + 13.8 * Math.pow(rng.next(), 2.05);
    let th;
    if (rng.chance(0.66)) {
      const arm = rng.int(3);
      th = arm * ((Math.PI * 2) / 3) + Math.log(r / 0.5) * 1.9 + rng.normal() * (0.1 + 0.014 * r);
    } else if (rng.chance(0.35)) {
      // finer secondary lanes between the arms
      const arm = rng.int(3);
      th = (arm + 0.5) * ((Math.PI * 2) / 3) + Math.log(r / 0.5) * 1.9 + rng.normal() * 0.07;
    } else {
      th = rng.range(0, Math.PI * 2);
    }
    const y = rng.normal() * (0.02 + 0.01 * r);
    const roll = rng.next();
    const role = roll < 0.66 ? 0 : roll < 0.82 ? 1 : roll < 0.89 ? 2 : roll < 0.96 ? 4 : 3;
    const fall = Math.max(0.2, 1.22 - 0.072 * r);
    const gain = rng.range(0.2, 0.58) * fall * (rng.chance(0.045) ? 2.6 : 1);
    // tint > 0 marks the grains that sparkle (twinkle strongly)
    const sparkle = rng.chance(0.08) ? 1 : 0;
    push(Math.cos(th) * r, y, Math.sin(th) * r, KIND.DISK, role, gain, rng.range(0.028, 0.055), sparkle, rng.range(0.5, 1.5));
  }
  // Light pooling around the roots: a dense glowing ring of dust hugging the trunk.
  const poolN = Math.round(4200 * density);
  for (let i = 0; i < poolN; i++) {
    const r = 0.42 + Math.abs(rng.normal()) * 1.25;
    const th = rng.range(0, Math.PI * 2);
    const y = Math.abs(rng.normal()) * 0.05 * Math.exp(-r * 0.6);
    push(Math.cos(th) * r, y, Math.sin(th) * r, KIND.DISK, rng.chance(0.72) ? 0 : rng.chance(0.5) ? 3 : 4, rng.range(0.22, 0.58), rng.range(0.026, 0.048), rng.chance(0.06) ? 1 : 0, rng.range(0.6, 1.4));
  }

  // Expanding ripples (position = angle, ring seed, radial jitter).
  const rings = 7;
  const perRing = Math.round(640 * density);
  for (let k = 0; k < rings; k++) {
    for (let i = 0; i < perRing; i++) {
      const ang = (i / perRing) * Math.PI * 2 + rng.range(-0.01, 0.01);
      pos.push(ang, k / rings, rng.normal() * 0.04);
      a.push(KIND.RIPPLE, rng.chance(0.75) ? 0 : 4, rng.range(0.45, 0.85), rng.next());
      b.push(rng.range(0.028, 0.042), 0, 1, 0);
    }
  }

  // Sparks rising slowly from the floor near the roots (position: start angle, start height, radius).
  const riseN = Math.round(320 * Math.max(0.5, density));
  for (let i = 0; i < riseN; i++) {
    const r = 0.5 + 4.2 * Math.pow(rng.next(), 1.6);
    push(rng.range(0, Math.PI * 2), rng.next(), r, KIND.RISE, rng.chance(0.8) ? 0 : 3, rng.range(0.5, 1.0), rng.range(0.035, 0.055), 0, rng.range(0.12, 0.3));
  }

  // Background stars over the sky dome (directions in the sky frame, radius 95-120).
  const starN = Math.round(6500 * Math.max(0.6, density));
  for (let i = 0; i < starN; i++) {
    const y = rng.range(-0.2, 1);
    const t = rng.range(0, Math.PI * 2);
    const x = Math.sqrt(1 - y * y) * Math.cos(t);
    const z = Math.sqrt(1 - y * y) * Math.sin(t);
    const R = rng.range(95, 120);
    const bright = Math.pow(rng.next(), 3.4);
    const roll = rng.next();
    const role = roll < 0.6 ? 3 : roll < 0.82 ? 0 : 4;
    push(x * R, y * R, z * R, KIND.STAR, role, 0.25 + bright * 1.9, rng.range(0.35, 0.7) * (0.8 + bright * 0.9), 0, rng.range(0.4, 1.8), 0.6);
  }

  // The Milky Way: fine star dust in galactic coordinates (x towards the galactic centre, y
  // towards l = 90°, z the galactic pole); the shader turns it into the world with u_bandFrame
  // (milkyWayFrame). Only the arc that is above the horizon that night is filled: the winter
  // Milky Way from Cygnus low in the north-west over Cassiopeia, Perseus and Auriga, between
  // Orion and Gemini, down to Puppis in the south-east. It is fainter away from the centre.
  // Clumps make it grainy; the Cygnus rift (low in the north-west) thins it.
  const bandN = Math.round(9000 * Math.max(0.5, density));
  const wrap = (u) => Math.atan2(Math.sin(u), Math.cos(u));
  const clumps = Array.from({ length: 40 }, () => ({ u: rng.range(1.3, 5.0), v: rng.normal() * 0.035, s: rng.range(0.012, 0.035) }));
  let made = 0;
  for (let guard = 0; made < bandN && guard < bandN * 4; guard++) {
    let u;
    let v;
    if (rng.chance(0.35)) {
      const c = clumps[rng.int(clumps.length)];
      u = c.u + rng.normal() * c.s * 1.6;
      v = c.v + rng.normal() * c.s;
    } else {
      u = rng.range(1.3, 5.0);
      v = rng.normal() * (rng.chance(0.7) ? 0.045 : 0.1);
    }
    u = wrap(u);
    const ln = laneAt(u);
    const inLane = Math.exp(-(((v - ln.c) / ln.w) ** 2)) * (1 - smoothstep(1.2, 1.9, Math.abs(u)));
    if (rng.next() < 0.85 * ln.s * inLane) continue;
    // fewer, fainter grains towards the anticentre (the winter Milky Way is the faint half)
    const rich = 0.5 + 0.5 * Math.cos(u);
    if (rng.next() > 0.55 + 0.45 * rich) continue;
    const cv = Math.cos(v);
    const bright = Math.pow(rng.next(), 4) * (0.7 + 0.3 * rich);
    const roll = rng.next();
    const role = roll < 0.55 ? 3 : roll < 0.8 ? 4 : 0;
    const R = rng.range(100, 115);
    push(cv * Math.cos(u), cv * Math.sin(u), Math.sin(v), KIND.BAND, role, 0.22 + bright * 1.2, rng.range(0.16, 0.3) * (0.8 + bright), R, rng.range(0.4, 1.8), 0.7);
    made++;
  }

  // Far sky lanterns (孔明灯) rising slowly, always well beyond the camera's reach.
  for (let i = 0; i < 26; i++) {
    const r = rng.range(80, 125);
    const th = rng.range(0, Math.PI * 2);
    push(Math.cos(th) * r, rng.range(0, 60), Math.sin(th) * r, KIND.SKYLANTERN, 5, rng.range(0.6, 1.0), rng.range(0.9, 1.5), 0, rng.range(0.3, 0.65));
  }

  return {
    main: {
      pos: new Float32Array(pos),
      a: new Float32Array(a),
      b: new Float32Array(b),
    },
  };
}

// ---------------------------------------------------------------- the real sky
// eggs: Vega and Altair (织女, 牛郎) were below the horizon that night. As a keepsake they are
// the one exception: moved together, as a rigid pair (their true 34° apart, with their small
// companions), into the low north-west sky, one on each side of the Milky Way, where only
// turning the tree round finds them. Set eggs to false for the strictly real sky.
// facing: the compass direction the default view looks towards. The sky is built for `facing`;
// FACING gives the default per screen shape (Experience turns the whole sky by the difference,
// so the stars keep their true places relative to each other): on a wide screen Canopus shows
// right of the crown above the letter and the winter Milky Way rises behind the crown; a
// portrait phone is too narrow for both, so it frames the Milky Way (Canopus turns into view
// with the slow auto-rotation).
export const SKY = { lat: 32, lon: 118.8, utc: Date.UTC(2027, 1, 5, 13, 0), facing: 180, eggs: true };
export const FACING = { landscape: 155, portrait: 157 };
const DEFAULT_AZ = 0.35; // Orbit's default azimuth: its view looks towards SKY.facing

const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function lstDeg() {
  const jd = SKY.utc / 86400000 + 2440587.5;
  const g = 280.46061837 + 360.98564736629 * (jd - 2451545) + SKY.lon;
  return ((g % 360) + 360) % 360;
}

// Altitude and compass azimuth (radians, azimuth from north through east) of RA/Dec (degrees).
export function eqToHor(ra, dec) {
  const H = (lstDeg() - ra) * D2R;
  const d = dec * D2R;
  const la = SKY.lat * D2R;
  const alt = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.sin(la) * Math.cos(H));
  return { alt, az };
}

// World direction of an altitude / compass azimuth (radians). East is to the right of north.
export function horToWorld(alt, az) {
  const th = az + Math.PI - DEFAULT_AZ - SKY.facing * D2R;
  return [-Math.sin(th) * Math.cos(alt), Math.sin(alt), Math.cos(th) * Math.cos(alt)];
}

export function eqToWorld(ra, dec) {
  const { alt, az } = eqToHor(ra, dec);
  return horToWorld(alt, az);
}

// Galactic (l, b) to RA/Dec, degrees (J2000).
function galToEq(l, b) {
  const rp = 192.85948 * D2R;
  const dp = 27.12825 * D2R;
  const ln = 122.93192 * D2R;
  const L = l * D2R;
  const B = b * D2R;
  const dec = Math.asin(Math.sin(dp) * Math.sin(B) + Math.cos(dp) * Math.cos(B) * Math.cos(ln - L));
  const y = Math.cos(B) * Math.sin(ln - L);
  const x = Math.cos(dp) * Math.sin(B) - Math.sin(dp) * Math.cos(B) * Math.cos(ln - L);
  return [((rp + Math.atan2(y, x)) / D2R + 360) % 360, dec / D2R];
}

// The Milky Way's frame in the world: columns = galactic centre, l = 90°, galactic north pole.
export function milkyWayFrame() {
  const C = eqToWorld(...galToEq(0, 0));
  const N = norm3(eqToWorld(...galToEq(0, 90)));
  const B = cross3(N, C);
  return [C, B, N];
}

// Bright stars: RA (hours), Dec (degrees), magnitude, colour (linear; white when omitted).
const WHITE = [1.95, 1.98, 2.1];
const STARS = [
  // 北斗七星: 天枢 天璇 天玑 天权 玉衡 开阳 摇光, and 辅 (Alcor)
  [11.062, 61.751, 1.8, [2.2, 1.9, 1.5]], [11.031, 56.382, 2.35], [11.897, 53.695, 2.4], [12.257, 57.033, 3.3],
  [12.9, 55.96, 1.75], [13.399, 54.925, 2.2], [13.792, 49.313, 1.85], [13.42, 54.988, 4.0],
  // 猎户座: 参宿四 参宿七 参宿五 参宿六, and the belt 参宿一 二 三
  [5.919, 7.407, 0.45, [2.45, 1.45, 0.85]], [5.242, -8.202, 0.13, [1.7, 1.9, 2.5]], [5.419, 6.35, 1.64, [1.8, 1.95, 2.4]], [5.796, -9.67, 2.06, [1.8, 1.95, 2.4]],
  [5.679, -1.943, 1.75, [1.8, 1.95, 2.4]], [5.604, -1.202, 1.7, [1.8, 1.95, 2.4]], [5.533, -0.299, 2.2, [1.8, 1.95, 2.4]],
  // 天狼星, the brightest star of the night sky
  [6.752, -16.716, -1.46, [1.55, 1.85, 2.6]],
  // 老人星 (寿星), just over the southern horizon: dimmed and warmed by the long path through the air
  [6.399, -52.696, 0.4, [2.4, 1.85, 1.3]],
  // 南河三 毕宿五 五车二 北河二 北河三
  [7.655, 5.225, 0.34, [2.15, 2.05, 1.85]], [4.599, 16.509, 0.86, [2.45, 1.6, 1.0]], [5.278, 45.998, 0.08, [2.3, 2.1, 1.6]],
  [7.577, 31.888, 1.58], [7.755, 28.026, 1.14, [2.3, 1.95, 1.45]],
];
// The keepsake pair: 织女 with the parallelogram of Lyra, 牛郎 between 河鼓一 and 河鼓三.
const EGGS = [
  [18.616, 38.784, 0.03, [1.7, 1.9, 2.5]], [18.746, 37.605, 4.3], [18.908, 36.899, 4.3], [18.982, 32.69, 3.25], [18.835, 33.363, 3.5],
  [19.846, 8.868, 0.77, [2.1, 2.05, 2.0]], [19.771, 10.613, 2.7], [19.922, 6.407, 3.7],
];
const EGG_VEGA = [13, 345]; // where 织女 goes: altitude, compass azimuth (degrees)
const EGG_TOWARDS = [7, 305]; // 牛郎 lies 34° from her, towards here

// Rotation taking unit vectors a0, b0 to a1, b1 (same angle apart) as a function.
function pairRotation(a0, b0, a1, b1) {
  const frame = (a, b) => {
    const e2 = norm3([b[0] - a[0] * dot3(a, b), b[1] - a[1] * dot3(a, b), b[2] - a[2] * dot3(a, b)]);
    return [a, e2, cross3(a, e2)];
  };
  const F0 = frame(a0, b0);
  const F1 = frame(a1, b1);
  return (v) => {
    const c = F0.map((e) => dot3(e, v));
    return [0, 1, 2].map((k) => F1[0][k] * c[0] + F1[1][k] * c[1] + F1[2][k] * c[2]);
  };
}

// Attributes for the bright stars: aD = world direction, aM = magnitude, aC = colour.
export function generateSkyStars() {
  const list = STARS.map(([ra, de, m, c]) => ({ d: eqToWorld(ra * 15, de), m, c: c || WHITE }));
  if (SKY.eggs) {
    const real = EGGS.map(([ra, de, m, c]) => ({ d: eqToWorld(ra * 15, de), m, c: c || WHITE }));
    const v1 = horToWorld(EGG_VEGA[0] * D2R, EGG_VEGA[1] * D2R);
    const g = horToWorld(EGG_TOWARDS[0] * D2R, EGG_TOWARDS[1] * D2R);
    const sep = Math.acos(dot3(real[0].d, real[5].d));
    const t = norm3([g[0] - v1[0] * dot3(v1, g), g[1] - v1[1] * dot3(v1, g), g[2] - v1[2] * dot3(v1, g)]);
    const a1 = [0, 1, 2].map((k) => v1[k] * Math.cos(sep) + t[k] * Math.sin(sep));
    const rot = pairRotation(real[0].d, real[5].d, v1, a1);
    for (const s of real) list.push({ d: rot(s.d), m: s.m, c: s.c });
  }
  const d = new Float32Array(list.length * 3);
  const m = new Float32Array(list.length);
  const c = new Float32Array(list.length * 3);
  list.forEach((s, i) => {
    d.set(s.d, i * 3);
    m[i] = s.m;
    c.set(s.c, i * 3);
  });
  return { d, m, c, count: list.length };
}
