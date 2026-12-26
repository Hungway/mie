// Galaxy floor of gold star dust, ripples, rising sparks, the night sky (background stars, the
// Milky Way, a few famous stars). (The far sky lanterns were removed in round 5.)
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

// Build timing (tools/buildbench.mjs reads these as performance measures 'glt:...').
const measure = (name, t0) => performance.measure?.('glt:' + name, { start: t0, end: performance.now() });

export function generateScenery({ seed = 1229, density = 1 } = {}) {
  let rng = new RNG(seed);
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

  // Background stars over the sky dome (directions in the sky frame, radius 95-120). This part
  // covers the sky above the horizon and a little below; the rest of the sphere is filled at the
  // end (the southern sky), at the same density.
  let t0 = performance.now();
  const starK = Math.max(0.6, density);
  const starN = Math.round(6500 * starK);
  const bgStar = (y) => {
    const t = rng.range(0, Math.PI * 2);
    const x = Math.sqrt(1 - y * y) * Math.cos(t);
    const z = Math.sqrt(1 - y * y) * Math.sin(t);
    const R = rng.range(95, 120);
    const bright = Math.pow(rng.next(), 3.4);
    const roll = rng.next();
    const role = roll < 0.6 ? 3 : roll < 0.82 ? 0 : 4;
    push(x * R, y * R, z * R, KIND.STAR, role, 0.25 + bright * 1.9, rng.range(0.35, 0.7) * (0.8 + bright * 0.9), 0, rng.range(0.4, 1.8), 0.6);
  };
  for (let i = 0; i < starN; i++) bgStar(rng.range(-0.2, 1));
  measure('sky-stars', t0);
  t0 = performance.now();

  // The Milky Way: fine star dust in galactic coordinates (x towards the galactic centre, y
  // towards l = 90°, z the galactic pole); the shader turns it into the world with u_bandFrame
  // (milkyWayFrame). Only the arc that is above the horizon that night is filled: the winter
  // Milky Way from Cygnus low in the north-west over Cassiopeia, Perseus and Auriga, between
  // Orion and Gemini, down to Puppis in the south-east. It is fainter away from the centre.
  // Clumps make it grainy; the Cygnus rift (low in the north-west) thins it.
  const bandK = Math.max(0.5, density);
  const bandN = Math.round(9000 * bandK);
  const wrap = (u) => Math.atan2(Math.sin(u), Math.cos(u));
  const bandDust = (count, u0, u1) => {
  const clumps = Array.from({ length: Math.round((40 * (u1 - u0)) / 3.7) }, () => ({ u: rng.range(u0, u1), v: rng.normal() * 0.035, s: rng.range(0.012, 0.035) }));
  let made = 0;
  for (let guard = 0; made < count && guard < count * 4; guard++) {
    let u;
    let v;
    if (rng.chance(0.35)) {
      const c = clumps[rng.int(clumps.length)];
      u = c.u + rng.normal() * c.s * 1.6;
      v = c.v + rng.normal() * c.s;
    } else {
      u = rng.range(u0, u1);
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
  };
  bandDust(bandN, 1.3, 5.0);
  measure('milky-way', t0);

  // (The far sky lanterns, 孔明灯, were removed in round 5: the owner found the drifting orange
  // dots read as neither stars nor lanterns. KIND.SKYLANTERN and its shader branch stay unused.)

  // ---- The sky below the horizon (seen only from high up, past the floor's rim): the southern
  // sky of that night at the same density as the sky above, the rest of the Milky Way (its bright
  // centre in Sagittarius and Scorpius stands almost straight below) and the two Magellanic
  // Clouds. A separate seed, so the sky above stays exactly as it was.
  t0 = performance.now();
  rng = new RNG(seed + 7);
  const southN = Math.round(6500 * starK * (0.8 / 1.2));
  for (let i = 0; i < southN; i++) bgStar(rng.range(-1, -0.2));
  bandDust(Math.round(bandN * (2.58 / 3.7)), 5.0, Math.PI * 2 + 1.3);
  for (const m of MAGELLANIC) {
    const c = eqToWorld(m.ra * 15, m.dec);
    const e1 = norm3(cross3(c, [0, 1, 0]));
    const e2 = cross3(c, e1);
    const n = Math.round(m.n * starK);
    for (let i = 0; i < n; i++) {
      // a soft core with a bar along e1, thinning out to the rim
      const r = Math.abs(rng.normal()) * m.r * (rng.chance(0.3) ? 0.45 : 1);
      const th = rng.range(0, Math.PI * 2);
      const p1 = Math.cos(th) * r * m.e;
      const p2 = Math.sin(th) * r;
      const d = norm3([c[0] + e1[0] * p1 + e2[0] * p2, c[1] + e1[1] * p1 + e2[1] * p2, c[2] + e1[2] * p1 + e2[2] * p2]);
      const R = rng.range(100, 118);
      const bright = Math.pow(rng.next(), 4);
      push(d[0] * R, d[1] * R, d[2] * R, KIND.STAR, rng.chance(0.6) ? 3 : 4, 0.2 + bright * 0.9, rng.range(0.22, 0.4) * (0.8 + bright), 0, rng.range(0.4, 1.8), 0.75);
    }
  }
  measure('south-sky', t0);

  return {
    main: {
      pos: new Float32Array(pos),
      a: new Float32Array(a),
      b: new Float32Array(b),
    },
  };
}

// ---------------------------------------------------------------- the real sky
// eggs: Vega and Altair (织女, 牛郎) stand at their true places like every other star: that night
// both are below the horizon (织女 about 19° under it in the north, 牛郎 about 41° under it in the
// north-west, the Milky Way between them), found only by looking down past the floor's rim. As
// a keepsake, eggs makes the two of them a little brighter than they really are.
// facing: the compass direction the default view looks towards. The sky is built for `facing`;
// FACING gives the default per screen shape (Experience turns the whole sky by the difference,
// so the stars keep their true places relative to each other): on a wide screen Canopus shows
// right of the crown above the letter and the winter Milky Way rises behind the crown; a
// portrait phone is too narrow for both, so it frames the Milky Way (Canopus turns into view
// with the slow auto-rotation).
export const SKY = { lat: 32, lon: 118.8, utc: Date.UTC(2027, 1, 5, 13, 0), facing: 180, eggs: true };
export const FACING = { landscape: 155, portrait: 157 };
// The Magellanic Clouds: centre RA (hours) / Dec, radius (radians), stretch along the bar, grains.
// The sky shader (SKY_FS) adds their glow at the same places (magellanicDirs).
const MAGELLANIC = [
  { ra: 5.39, dec: -69.75, r: 0.075, e: 1.35, n: 900 },
  { ra: 0.877, dec: -72.83, r: 0.04, e: 1.5, n: 380 },
];
export function magellanicDirs() {
  return MAGELLANIC.map((m) => eqToWorld(m.ra * 15, m.dec));
}
const DEFAULT_AZ = 0.35; // Orbit's default azimuth: its view looks towards SKY.facing

const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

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
export function galToEq(l, b) {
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
export const STARS = [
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
  // Below the horizon that night, seen only from high up past the floor's rim (the southern sky):
  // 南十字 十字架二 三 一 增一 and 增二, 半人马座 α (南门二) and β (马腹一)
  [12.443, -63.099, 0.76, [1.7, 1.9, 2.5]], [12.795, -59.689, 1.25, [1.7, 1.9, 2.5]], [12.519, -57.113, 1.64, [2.45, 1.5, 0.95]],
  [12.252, -58.749, 2.79], [12.356, -60.401, 3.59, [2.3, 1.9, 1.4]],
  [14.66, -60.834, -0.27, [2.3, 2.05, 1.6]], [14.064, -60.373, 0.61, [1.7, 1.9, 2.5]],
  // 水委一 北落师门 心宿二 尾宿八 孔雀十一 鹤一 南船五 三角形三 海石一
  [1.629, -57.237, 0.46, [1.7, 1.9, 2.5]], [22.961, -29.622, 1.16], [16.49, -26.432, 0.96, [2.45, 1.45, 0.85]],
  [17.56, -37.104, 1.62, [1.75, 1.95, 2.45]], [20.427, -56.735, 1.94, [1.75, 1.95, 2.45]], [22.137, -46.961, 1.74, [1.75, 1.95, 2.45]],
  [9.22, -69.717, 1.68], [16.811, -69.028, 1.91, [2.4, 1.7, 1.1]], [8.375, -59.51, 1.86, [2.3, 1.8, 1.3]],
  // the rest of the figures the star names draw (starnames.js): 参宿六 (Meissa) of Orion; 军市一
  // 弧矢一 弧矢七 弧矢二 and 弧矢增廿二 of Canis Major; 南河二; the Hyades, 五车五 and 天关 of Taurus;
  // 井宿 of Gemini; 五车三 五车四 and 柱二 of Auriga; 马腹 and 库楼 of Centaurus
  [5.585, 9.934, 3.4], [6.378, -17.956, 1.98, [1.75, 1.95, 2.45]], [7.14, -26.393, 1.84, [2.3, 2.1, 1.85]], [6.977, -28.972, 1.5, [1.75, 1.95, 2.45]],
  [7.401, -29.303, 2.45, [1.75, 1.95, 2.45]], [7.05, -23.834, 3.0, [2.3, 2.0, 1.6]], [7.453, 8.289, 2.9, [1.75, 1.95, 2.45]],
  [4.477, 19.18, 3.53, [2.4, 1.85, 1.3]], [4.382, 17.543, 3.76, [2.4, 1.85, 1.3]], [4.33, 15.628, 3.65, [2.4, 1.85, 1.3]],
  [5.438, 28.607, 1.65, [1.75, 1.95, 2.45]], [5.627, 21.143, 3.0, [1.75, 1.95, 2.45]],
  [6.732, 25.131, 3.0, [2.4, 1.85, 1.3]], [6.383, 22.514, 2.88, [2.4, 1.6, 1.0]], [7.335, 21.982, 3.53], [7.068, 20.57, 3.9, [2.3, 2.1, 1.7]], [6.629, 16.399, 1.93],
  [5.992, 44.948, 1.9], [5.995, 37.213, 2.62], [4.95, 33.166, 2.69, [2.4, 1.7, 1.1]],
  [13.665, -53.466, 2.3, [1.75, 1.95, 2.45]], [12.692, -48.96, 2.17], [14.111, -36.37, 2.06, [2.4, 1.85, 1.3]], [13.926, -47.288, 3.4, [1.75, 1.95, 2.45]],
  // 昴星团 (the Pleiades), high in the west: 昴宿六 and its brightest sisters
  [3.791, 24.105, 2.87, [1.75, 1.95, 2.5]], [3.819, 24.053, 3.62, [1.75, 1.95, 2.5]], [3.748, 24.113, 3.7, [1.75, 1.95, 2.5]],
  [3.763, 24.368, 3.87, [1.75, 1.95, 2.5]], [3.772, 23.948, 4.18, [1.75, 1.95, 2.5]], [3.754, 24.467, 4.3, [1.75, 1.95, 2.5]],
  // 天蝎座 (with 心宿二 and 尾宿八 above): 房宿四 房宿三 房宿一 房宿二, 心宿一 心宿三, and the tail 尾宿二 to 尾宿九
  [16.091, -19.806, 2.6, [1.75, 1.95, 2.45]], [16.006, -22.622, 2.3, [1.75, 1.95, 2.45]], [15.981, -26.114, 2.9, [1.75, 1.95, 2.45]], [15.949, -29.214, 3.9],
  [16.353, -25.593, 2.9, [1.75, 1.95, 2.45]], [16.598, -28.216, 2.8, [1.75, 1.95, 2.45]], [16.836, -34.293, 2.3, [2.4, 1.75, 1.15]], [16.865, -38.047, 3.0, [1.75, 1.95, 2.45]],
  [16.91, -42.362, 3.6, [2.4, 1.75, 1.15]], [17.203, -43.239, 3.3], [17.622, -42.998, 1.86, [2.3, 2.1, 1.7]], [17.793, -40.127, 3.0, [2.3, 2.1, 1.7]],
  [17.708, -39.03, 2.4, [1.75, 1.95, 2.45]], [17.513, -37.296, 2.7, [1.75, 1.95, 2.45]],
  // 大角 角宿一 天津四 (still under the north-east and north-west horizon)
  [14.261, 19.18, -0.05, [2.45, 1.75, 1.15]], [13.42, -11.161, 0.97, [1.7, 1.9, 2.5]], [20.69, 45.28, 1.25],
  // Round 8: the rest of the zodiac, the figures next to it and more named stars (starnames.js draws and
  // names them), J2000 places and magnitudes from the Hipparcos catalogue
  // 双子座
  [7.186, 30.245, 4.41, [2.4, 1.65, 1.05]], [6.248, 22.507, 3.31, [2.4, 1.65, 1.05]], [7.599, 26.896, 4.06, [2.4, 1.65, 1.05]],
  // 巨蟹座
  [8.778, 28.76, 4.03, [2.4, 1.85, 1.3]], [8.721, 21.468, 4.66], [8.745, 18.154, 3.94, [2.4, 1.85, 1.3]], [8.975, 11.858, 4.26], [8.275, 9.185, 3.53, [2.4, 1.65, 1.05]],
  // 狮子座
  [9.764, 23.774, 2.97, [2.4, 1.85, 1.3]], [9.879, 26.007, 3.88, [2.4, 1.85, 1.3]], [10.278, 23.417, 3.43], [10.333, 19.841, 2.01, [2.4, 1.85, 1.3]], [10.122, 16.763, 3.48, [1.75, 1.95, 2.45]], [10.14, 11.967, 1.36, [1.75, 1.95, 2.45]], [11.237, 15.43, 3.33], [11.818, 14.572, 2.14], [11.235, 20.524, 2.56],
  // 处女座
  [11.845, 1.765, 3.59, [2.3, 2.1, 1.7]], [12.332, -0.667, 3.89], [12.694, -1.449, 2.74], [12.927, 3.397, 3.39, [2.4, 1.65, 1.05]], [13.036, 10.959, 2.85, [2.4, 1.85, 1.3]], [13.166, -5.539, 4.38], [13.578, -0.596, 3.38],
  // 天秤座
  [14.848, -16.042, 2.75], [15.283, -9.383, 2.61, [1.75, 1.95, 2.45]], [15.592, -14.79, 3.91, [2.4, 1.85, 1.3]], [15.068, -25.282, 3.25, [2.4, 1.65, 1.05]],
  // 射手座
  [18.097, -30.424, 2.98, [2.4, 1.85, 1.3]], [18.403, -34.385, 1.79, [1.75, 1.95, 2.45]], [18.35, -29.828, 2.72, [2.4, 1.65, 1.05]], [18.466, -25.422, 2.82, [2.4, 1.85, 1.3]], [18.761, -26.991, 3.17, [1.75, 1.95, 2.45]], [18.921, -26.297, 2.05, [1.75, 1.95, 2.45]], [19.116, -27.67, 3.32, [2.4, 1.85, 1.3]], [19.044, -29.88, 2.6],
  // 摩羯座
  [20.301, -12.545, 3.58, [2.4, 1.85, 1.3]], [20.35, -14.781, 3.05, [2.3, 2.1, 1.7]], [20.768, -25.271, 4.13, [2.3, 2.1, 1.7]], [20.864, -26.919, 4.12, [2.4, 1.65, 1.05]], [21.444, -22.411, 3.77, [2.4, 1.85, 1.3]], [21.784, -16.127, 2.85], [21.668, -16.662, 3.69], [21.371, -16.834, 4.28, [2.4, 1.85, 1.3]], [21.099, -17.233, 4.08],
  // 水瓶座
  [20.795, -9.496, 3.78], [21.526, -5.571, 2.9, [2.4, 1.85, 1.3]], [22.096, -0.32, 2.95, [2.4, 1.85, 1.3]], [22.361, -1.387, 3.86, [1.75, 1.95, 2.45]], [22.481, -0.02, 3.65, [2.3, 2.1, 1.7]], [22.589, -0.117, 4.04, [1.75, 1.95, 2.45]], [22.281, -7.783, 4.17, [2.4, 1.85, 1.3]], [22.877, -7.58, 3.73, [2.4, 1.65, 1.05]], [22.911, -15.821, 3.27],
  // 双鱼座
  [23.286, 3.282, 3.7, [2.4, 1.85, 1.3]], [23.466, 6.379, 4.27, [2.4, 1.85, 1.3]], [23.666, 5.626, 4.13, [2.3, 2.1, 1.7]], [23.701, 1.78, 4.49], [23.449, 1.256, 4.95], [23.989, 6.863, 4.03, [2.3, 2.1, 1.7]], [0.811, 7.585, 4.44, [2.4, 1.65, 1.05]], [1.049, 7.89, 4.27, [2.4, 1.85, 1.3]], [1.691, 5.488, 4.45, [2.4, 1.65, 1.05]], [2.034, 2.764, 3.82], [1.757, 9.158, 4.26, [2.4, 1.85, 1.3]], [1.525, 15.346, 3.62, [2.4, 1.85, 1.3]], [1.229, 24.584, 4.67, [2.4, 1.85, 1.3]], [1.194, 30.09, 4.51, [2.4, 1.85, 1.3]],
  // 白羊座
  [1.892, 19.294, 3.88, [1.75, 1.95, 2.45]], [1.911, 20.808, 2.64], [2.12, 23.462, 2.01, [2.4, 1.85, 1.3]], [2.833, 27.261, 3.61, [1.75, 1.95, 2.45]],
  // 仙后座
  [0.153, 59.15, 2.28], [0.675, 56.537, 2.24, [2.4, 1.85, 1.3]], [0.945, 60.717, 2.15, [1.75, 1.95, 2.45]], [1.43, 60.235, 2.66], [1.907, 63.67, 3.35, [1.75, 1.95, 2.45]],
  // 英仙座
  [2.845, 55.895, 3.77, [2.4, 1.65, 1.05]], [3.08, 53.506, 2.91, [2.3, 2.1, 1.7]], [3.405, 49.861, 1.79, [2.3, 2.1, 1.7]], [3.715, 47.788, 3.01, [1.75, 1.95, 2.45]], [3.964, 40.01, 2.9, [1.75, 1.95, 2.45]], [3.902, 31.884, 2.84], [3.136, 40.956, 2.09],
  // 小熊座
  [2.53, 89.264, 1.97, [2.3, 2.1, 1.7]], [17.537, 86.587, 4.35], [16.766, 82.037, 4.21, [2.4, 1.85, 1.3]], [15.734, 77.794, 4.29], [16.292, 75.755, 4.95], [15.345, 71.834, 3], [14.845, 74.156, 2.07, [2.4, 1.65, 1.05]],
  // 飞马座
  [23.079, 15.205, 2.49], [23.063, 28.083, 2.44, [2.4, 1.65, 1.05]], [0.14, 29.09, 2.07, [1.75, 1.95, 2.45]], [0.221, 15.184, 2.83, [1.75, 1.95, 2.45]], [22.691, 10.831, 3.41, [1.75, 1.95, 2.45]], [22.17, 6.198, 3.52], [21.736, 9.875, 2.38, [2.4, 1.65, 1.05]],
  // 仙女座
  [0.655, 30.861, 3.27, [2.4, 1.65, 1.05]], [1.162, 35.621, 2.07, [2.4, 1.65, 1.05]], [2.065, 42.33, 2.1, [2.4, 1.65, 1.05]],
  // 天鹅座
  [20.37, 40.257, 2.23, [2.3, 2.1, 1.7]], [19.938, 35.083, 3.89, [2.4, 1.85, 1.3]], [19.512, 27.96, 3.05, [2.4, 1.85, 1.3]], [19.75, 45.131, 2.86], [20.77, 33.97, 2.48, [2.4, 1.85, 1.3]],
  // 天鹰座
  [19.09, 13.864, 2.99], [19.425, 3.115, 3.36], [19.104, -4.883, 3.43, [1.75, 1.95, 2.45]],
  // 牧夫座
  [14.75, 27.074, 2.35, [2.4, 1.85, 1.3]], [15.258, 33.315, 3.46, [2.4, 1.85, 1.3]], [15.032, 40.391, 3.49, [2.4, 1.85, 1.3]], [14.535, 38.308, 3.04], [14.53, 30.371, 3.57, [2.4, 1.65, 1.05]],
  // 其余有名字的星
  [9.46, -8.659, 1.99, [2.4, 1.65, 1.05]], [0.726, -17.987, 2.04, [2.4, 1.85, 1.3]], [17.943, 51.489, 2.24, [2.4, 1.65, 1.05]], [12.934, 38.318, 2.89, [1.75, 1.95, 2.45]], [15.578, 26.715, 2.22], [12.263, -17.542, 2.58, [1.75, 1.95, 2.45]], [8.159, -47.337, 1.75, [1.75, 1.95, 2.45]],
  // the lunar mansions not among them yet
  [14.215, -10.274, 4.18, [2.4, 1.65, 1.05]], [8.923, 5.946, 3.11, [2.4, 1.85, 1.3]], [9.858, -14.847, 4.11, [2.4, 1.85, 1.3]], [10.996, -18.299, 4.08, [2.4, 1.85, 1.3]],
  // 猎户座大星云, 仙女座大星系 and 鬼星团 (the Beehive): soft spots to the bare eye
  [5.588, -5.39, 3.4, [2.3, 1.7, 1.9]], [0.712, 41.269, 3.6, [2.0, 1.95, 1.9]], [8.673, 19.67, 3.9],
];
// The keepsake pair: 织女 with the parallelogram of Lyra, 牛郎 between 河鼓一 and 河鼓三.
// (at their true places; EGGS[0] is 织女, EGGS[5] 牛郎)
export const EGGS = [
  [18.616, 38.784, 0.03, [1.7, 1.9, 2.5]], [18.746, 37.605, 4.3], [18.908, 36.899, 4.3], [18.982, 32.69, 3.25], [18.835, 33.363, 3.5],
  [19.846, 8.868, 0.77, [2.1, 2.05, 2.0]], [19.771, 10.613, 2.7], [19.922, 6.407, 3.7],
];
const EGG_BOOST = 0.6; // magnitudes brighter for 织女 and 牛郎 themselves when SKY.eggs

// Attributes for the bright stars: aD = world direction, aM = magnitude, aC = colour.
export function generateSkyStars() {
  const list = STARS.map(([ra, de, m, c]) => ({ d: eqToWorld(ra * 15, de), m, c: c || WHITE }));
  EGGS.forEach(([ra, de, m, c], i) => {
    const boost = SKY.eggs && (i === 0 || i === 5) ? EGG_BOOST : 0;
    list.push({ d: eqToWorld(ra * 15, de), m: m - boost, c: c || WHITE });
  });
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
