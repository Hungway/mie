// Galaxy floor, ripples, sky stars, drifting bokeh, far sky lanterns and falling petals.
import { RNG } from './util.js';

// Kinds shared with the particle shader.
export const KIND = { DISK: 0, WOOD: 1, GLITTER: 2, RIPPLE: 3, STAR: 4, DUST: 5, SKYLANTERN: 6 };

export function generateScenery({ seed = 1229, density = 1 } = {}) {
  const rng = new RNG(seed);
  const pos = [];
  const scatter = [];
  const a = [];
  const b = [];
  const push = (x, y, z, kind, role, gain, size, path = 0, speed = 1, tint = 0) => {
    pos.push(x, y, z);
    scatter.push(x, y, z);
    a.push(kind, role, gain, rng.next());
    b.push(size, path, speed, tint);
  };

  // Galaxy floor: three logarithmic arms of gold dust with pink and jade grains.
  const diskN = Math.round(17000 * density);
  for (let i = 0; i < diskN; i++) {
    const r = 1.0 + 13.5 * Math.pow(rng.next(), 1.55);
    let th;
    if (rng.chance(0.62)) {
      const arm = rng.int(3);
      th = arm * ((Math.PI * 2) / 3) + Math.log(r / 1.0) * 2.1 + rng.normal() * (0.13 + 0.012 * r);
    } else {
      th = rng.range(0, Math.PI * 2);
    }
    const y = rng.normal() * (0.025 + 0.012 * r);
    const roll = rng.next();
    const role = roll < 0.62 ? 0 : roll < 0.78 ? 1 : roll < 0.88 ? 2 : roll < 0.96 ? 4 : 3;
    const fall = Math.max(0.18, 1.15 - 0.065 * r);
    const gain = rng.range(0.22, 0.62) * fall * (rng.chance(0.035) ? 2.6 : 1);
    push(Math.cos(th) * r, y, Math.sin(th) * r, KIND.DISK, role, gain, rng.range(0.03, 0.06), 0, rng.range(0.5, 1.5));
  }
  // Light pooling around the roots.
  const poolN = Math.round(900 * density);
  for (let i = 0; i < poolN; i++) {
    const r = 0.6 + Math.abs(rng.normal()) * 1.1;
    const th = rng.range(0, Math.PI * 2);
    push(Math.cos(th) * r, Math.abs(rng.normal()) * 0.05, Math.sin(th) * r, KIND.DISK, rng.chance(0.7) ? 0 : 3, rng.range(0.25, 0.6), rng.range(0.03, 0.05), 0, 1);
  }

  // Expanding ripples (position = angle, ring seed, radial jitter).
  const rings = 7;
  const perRing = Math.round(640 * density);
  for (let k = 0; k < rings; k++) {
    for (let i = 0; i < perRing; i++) {
      const ang = (i / perRing) * Math.PI * 2 + rng.range(-0.01, 0.01);
      pos.push(ang, k / rings, rng.normal() * 0.04);
      scatter.push(0, 0, 0);
      a.push(KIND.RIPPLE, rng.chance(0.75) ? 0 : 4, rng.range(0.45, 0.85), rng.next());
      b.push(rng.range(0.028, 0.042), 0, 1, 0);
    }
  }

  // Sky stars, part of them gathered into a tilted Milky Way band.
  const starN = Math.round(4200 * Math.max(0.6, density));
  const n = [0.62, 0.42, 0.66];
  const nl = Math.hypot(...n);
  const N = n.map((v) => v / nl);
  for (let i = 0; i < starN; i++) {
    let x;
    let y;
    let z;
    for (let tries = 0; tries < 20; tries++) {
      const zz = rng.range(-1, 1);
      const t = rng.range(0, Math.PI * 2);
      const s = Math.sqrt(1 - zz * zz);
      x = s * Math.cos(t);
      y = zz;
      z = s * Math.sin(t);
      if (y < -0.08) continue;
      const band = Math.abs(x * N[0] + y * N[1] + z * N[2]);
      if (rng.chance(0.55) && band > 0.16 + rng.next() * 0.1) continue;
      break;
    }
    const R = rng.range(95, 120);
    const bright = Math.pow(rng.next(), 3.2);
    const roll = rng.next();
    const role = roll < 0.6 ? 3 : roll < 0.82 ? 0 : 4;
    push(x * R, y * R + 4, z * R, KIND.STAR, role, 0.25 + bright * 1.9, rng.range(0.35, 0.7) * (0.8 + bright * 0.9), 0, rng.range(0.4, 1.8), 0.6);
  }

  // Large soft bokeh motes drifting around the tree.
  for (let i = 0; i < 0; i++) {
    const r = rng.range(4.5, 14);
    const th = rng.range(0, Math.PI * 2);
    push(Math.cos(th) * r, rng.range(0.5, 12), Math.sin(th) * r, KIND.DUST, rng.chance(0.6) ? 0 : 2, rng.range(0.02, 0.06), rng.range(0.18, 0.42), 0, rng.range(0.5, 1.5));
  }

  // Far sky lanterns (孔明灯) rising slowly.
  for (let i = 0; i < 26; i++) {
    const r = rng.range(26, 62);
    const th = rng.range(0, Math.PI * 2);
    push(Math.cos(th) * r, rng.range(0, 44), Math.sin(th) * r, KIND.SKYLANTERN, 5, rng.range(0.55, 1.0), rng.range(0.32, 0.6), 0, rng.range(0.22, 0.5));
  }

  // Falling petals (separate material).
  const petals = { pos: [], p: [] };
  const petalN = Math.round(170 * Math.max(0.6, density));
  for (let i = 0; i < petalN; i++) {
    const r = 5.6 * Math.sqrt(rng.next());
    const th = rng.range(0, Math.PI * 2);
    petals.pos.push(Math.cos(th) * r, rng.range(0, 10.5), Math.sin(th) * r);
    petals.p.push(rng.range(0.22, 0.5), rng.next(), rng.range(0.04, 0.065), rng.range(0.6, 1.8));
  }

  return {
    main: {
      pos: new Float32Array(pos),
      scatter: new Float32Array(scatter),
      a: new Float32Array(a),
      b: new Float32Array(b),
    },
    petals: { pos: new Float32Array(petals.pos), p: new Float32Array(petals.p) },
  };
}
