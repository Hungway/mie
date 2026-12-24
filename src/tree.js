// Procedural 灯树: a broad tree whose full crown is a cloud of small lights, hung with silk lanterns.
// Everything is deterministic for a given seed, so the tree looks the same on every device.
import { Vector3 } from 'three';
import { RNG, clamp, lerp, smoothstep } from './util.js';

export const CROWN = { cy: 6.4, rx: 5.3, ry: 3.4 };
export const GROUPS = 6; // lantern colour groups (themes.js lanTop / lanBot)
export const SHAPE = { ROUND: 0, OVAL: 1, TALL: 2, BELL: 3 };
export const GLYPHS = '福春安喜吉和乐宁';
// One personal lantern: the cream 冬瓜灯 nearest `at` (front of the lower crown, right of the trunk
// in the default view) is written top to bottom with `text` (experience.js _initGlyphs; ♡ is
// drawn as a small vector heart, never from a font). `glyph` is its slot in the lantern data.
export const NOTE = { at: [2.45, 4.98, 3.45], text: '阿蔡♡沁沁', glyph: 8 };

const UP = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);
const GOLDEN = 2.399963229728653;

class Path {
  constructor(points, r0, r1, level) {
    this.pts = points;
    this.r0 = r0;
    this.r1 = r1;
    this.level = level;
    this.cum = [0];
    for (let i = 1; i < points.length; i++) {
      this.cum.push(this.cum[i - 1] + points[i].distanceTo(points[i - 1]));
    }
    this.length = this.cum[this.cum.length - 1];
    this.pathStart = 0;
  }
  at(u, out = new Vector3()) {
    const s = clamp(u, 0, 1) * this.length;
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] < s) lo = mid;
      else hi = mid;
    }
    const seg = this.cum[hi] - this.cum[lo] || 1;
    return out.copy(this.pts[lo]).lerp(this.pts[hi], (s - this.cum[lo]) / seg);
  }
  tangent(u, out = new Vector3()) {
    const a = this.at(Math.max(0, u - 0.015));
    const b = this.at(Math.min(1, u + 0.015));
    return out.copy(b).sub(a).normalize();
  }
  radius(u) {
    return lerp(this.r0, this.r1, Math.pow(clamp(u, 0, 1), 0.8));
  }
}

function catmull(pts, samples) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < samples; i++) {
    const f = (i / (samples - 1)) * (n - 1);
    const k = Math.min(Math.floor(f), n - 2);
    const t = f - k;
    const p0 = pts[Math.max(k - 1, 0)];
    const p1 = pts[k];
    const p2 = pts[k + 1];
    const p3 = pts[Math.min(k + 2, n - 1)];
    const t2 = t * t;
    const t3 = t2 * t;
    const c = (a0, a1, a2, a3) =>
      0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
    out.push(new Vector3(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z)));
  }
  return out;
}

function hermite(p0, m0, p1, m1, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return new Vector3(
    h00 * p0.x + h10 * m0.x + h01 * p1.x + h11 * m1.x,
    h00 * p0.y + h10 * m0.y + h01 * p1.y + h11 * m1.y,
    h00 * p0.z + h10 * m0.z + h01 * p1.z + h11 * m1.z
  );
}

function perpBasis(t) {
  const a = Math.abs(t.y) < 0.92 ? UP : X;
  const n = new Vector3().crossVectors(t, a).normalize();
  const b = new Vector3().crossVectors(t, n).normalize();
  return [n, b];
}

// Tilt `dir` by `angle` towards the side picked by `azimuth`.
function bend(dir, angle, azimuth) {
  const [n, b] = perpBasis(dir);
  const side = n.multiplyScalar(Math.cos(azimuth)).addScaledVector(b, Math.sin(azimuth));
  return dir.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle)).normalize();
}

// A gently gnarled branch from start to end that leaves start along dir0.
function makePath(rng, start, dir0, end, o) {
  const L = start.distanceTo(end);
  const chord = end.clone().sub(start).normalize();
  const endDir = chord.clone().addScaledVector(UP, o.curl ?? 0.2).normalize();
  const m0 = dir0.clone().multiplyScalar(L * 0.95);
  const m1 = endDir.multiplyScalar(L * 0.7);
  const anchors = o.anchors ?? 5;
  const [n, b] = perpBasis(chord);
  const pts = [];
  for (let i = 0; i <= anchors; i++) {
    const t = i / anchors;
    const p = hermite(start, m0, end, m1, t);
    if (i > 0 && i < anchors) {
      const amp = L * (o.gnarl ?? 0.08) * Math.sin(Math.PI * t);
      p.addScaledVector(n, rng.range(-1, 1) * amp).addScaledVector(b, rng.range(-1, 1) * amp);
    }
    pts.push(p);
  }
  return new Path(catmull(pts, o.samples ?? 32), o.r0, o.r1, o.level);
}

// Distance from o along d to the crown envelope (0 when already outside).
function rayToCrown(o, d) {
  const { cy, rx, ry } = CROWN;
  const ox = o.x / rx;
  const oy = (o.y - cy) / ry;
  const oz = o.z / rx;
  const dx = d.x / rx;
  const dy = d.y / ry;
  const dz = d.z / rx;
  const a = dx * dx + dy * dy + dz * dz;
  const b = 2 * (ox * dx + oy * dy + oz * dz);
  const c = ox * ox + oy * oy + oz * oz - 1;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return 0;
  return Math.max(0, (-b + Math.sqrt(disc)) / (2 * a));
}

export function crownNorm(p) {
  const x = p.x / CROWN.rx;
  const y = (p.y - CROWN.cy) / CROWN.ry;
  const z = p.z / CROWN.rx;
  return Math.sqrt(x * x + y * y + z * z);
}

function scatterPoint(rng, out) {
  const r = 2.2 + 11.5 * Math.pow(rng.next(), 0.8);
  const arm = rng.int(3);
  const th = arm * ((Math.PI * 2) / 3) + Math.log(r / 2.2) * 1.85 + rng.normal() * 0.38;
  out.set(Math.cos(th) * r, 5.2 + rng.normal() * (0.55 + 0.1 * r), Math.sin(th) * r);
  return out;
}

function pickWeighted(rng, weights) {
  let s = 0;
  for (const w of weights) s += w;
  let x = rng.next() * s;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x <= 0) return i;
  }
  return weights.length - 1;
}

// Colour groups: 0 橘 orange, 1 藕粉 pink, 2 黄绿 lime, 3 米白 cream, 4 月白 blue, 5 琥珀 amber.
const GROUP_WEIGHTS = [0.27, 0.15, 0.16, 0.13, 0.16, 0.13];
const SHAPE_BY_GROUP = [
  [0.45, 0.45, 0.1, 0.0],
  [0.65, 0.35, 0.0, 0.0],
  [0.15, 0.45, 0.0, 0.4],
  [0.15, 0.25, 0.6, 0.0],
  [0.0, 0.2, 0.8, 0.0],
  [0.5, 0.5, 0.0, 0.0],
];

export function generateTree({ seed = 2027, density = 1, lanternCount = 84 } = {}) {
  const rng = new RNG(seed);
  const paths = [];
  const addPath = (p, kind, pathStart) => {
    p.kind = kind;
    p.pathStart = pathStart;
    paths.push(p);
    return p;
  };

  // ---------- Skeleton ----------
  // A short, stout trunk that splits into spreading limbs (a broad, dome-crowned tree).
  const trunkAnchors = [
    new Vector3(0, 0, 0),
    new Vector3(0.12, 0.85, 0.05),
    new Vector3(-0.05, 1.75, -0.05),
    new Vector3(0.08, 2.7, 0.04),
  ];
  const trunk = addPath(new Path(catmull(trunkAnchors, 48), 0.46, 0.3, 0), 'trunk', 0);

  const limbs = [];
  const top = trunk.at(1);
  const leaderEnd = new Vector3(rng.range(-0.3, 0.3), CROWN.cy + 0.7, rng.range(-0.3, 0.3));
  limbs.push(
    addPath(makePath(rng, top, UP, leaderEnd, { r0: 0.24, r1: 0.09, level: 1, gnarl: 0.08, anchors: 5, curl: 0, samples: 44 }), 'limb', trunk.length)
  );
  const N1 = 5;
  const az0 = rng.range(0, Math.PI * 2);
  for (let i = 0; i < N1; i++) {
    const az = az0 + (i / N1) * Math.PI * 2 + rng.range(-0.28, 0.28);
    const el = rng.range(0.72, 1.0);
    const out = new Vector3(Math.cos(az), 0, Math.sin(az));
    const dir = out.clone().multiplyScalar(Math.cos(el)).addScaledVector(UP, Math.sin(el)).normalize();
    const u = rng.range(0.74, 0.97);
    const s = trunk.at(u);
    const start = s.addScaledVector(out, trunk.radius(u) * 0.55);
    const L = clamp(rayToCrown(start, dir) * rng.range(0.5, 0.6), 1.6, 4.2);
    const end = start.clone().addScaledVector(dir, L);
    const dir0 = dir.clone().lerp(UP, 0.4).normalize();
    limbs.push(
      addPath(
        makePath(rng, start, dir0, end, { r0: rng.range(0.19, 0.24), r1: 0.1, level: 1, gnarl: 0.07, anchors: 5, curl: 0.12, samples: 48 }),
        'limb',
        u * trunk.length
      )
    );
  }

  const spawn = (parents, kind, per, ang, reach, rEnd, level) => {
    const made = [];
    for (const par of parents) {
      const n = per(par);
      const a0 = rng.range(0, Math.PI * 2);
      for (let j = 0; j < n; j++) {
        const tip = j === n - 1;
        const t = tip ? 1 : rng.range(0.42, 0.86);
        const start = par.at(t);
        const T = par.tangent(Math.min(t, 0.985));
        const dir = bend(T, tip ? rng.range(0.12, 0.32) : rng.range(ang[0], ang[1]), a0 + j * GOLDEN);
        const outward = new Vector3(start.x, 0, start.z);
        if (outward.lengthSq() > 1e-6) dir.addScaledVector(outward.normalize(), 0.22);
        dir.addScaledVector(UP, 0.16).normalize();
        if (dir.y < -0.08) {
          dir.y = -0.08;
          dir.normalize();
        }
        const room = rayToCrown(start, dir);
        if (room < 0.35) continue;
        const L = clamp(room * rng.range(reach[0], reach[1]), 0.35, 3.4);
        const end = start.clone().addScaledVector(dir, L);
        const r0 = Math.max(par.radius(t) * 0.72, rEnd * 1.6);
        const p = makePath(rng, start, dir, end, {
          r0,
          r1: rEnd,
          level,
          gnarl: 0.1,
          anchors: 4,
          curl: 0.15,
          samples: Math.max(12, Math.round(L * 16)),
        });
        made.push(addPath(p, kind, par.pathStart + t * par.length));
      }
    }
    return made;
  };
  const branches = spawn(limbs, 'branch', () => 3, [0.45, 0.8], [0.5, 0.68], 0.05, 2);
  const twigs = spawn(branches, 'twig', (p) => (p.length > 1.4 ? 3 : 2), [0.5, 0.85], [0.72, 0.95], 0.018, 3);

  // ---------- Foliage clumps ----------
  // Overlapping clouds packed into the outer shell of the crown; the underside stays open so the
  // lanterns hanging beneath the canopy can be seen.
  const clumps = [];
  const tmp = new Vector3();
  for (let tries = 0; tries < 40000 && clumps.length < 175; tries++) {
    rng.dir(tmp);
    const rho = Math.cbrt(lerp(0.58 ** 3, 0.97 ** 3, rng.next()));
    const ny = tmp.y * rho;
    if (ny < -0.52) continue;
    if (ny < -0.1 && rho < 0.84) continue;
    const p = new Vector3(tmp.x * CROWN.rx * rho, CROWN.cy + tmp.y * CROWN.ry * rho, tmp.z * CROWN.rx * rho);
    const R = rng.range(0.55, 0.85) * (0.8 + 0.3 * rho);
    let ok = true;
    for (const c of clumps) {
      if (c.p.distanceTo(p) < (c.R + R) * 0.62) {
        ok = false;
        break;
      }
    }
    if (ok) clumps.push({ p, R, rho, ny });
  }

  // Each clump hangs off the nearest branch through a short sprig.
  const anchors = [];
  for (const path of [...limbs, ...branches, ...twigs]) {
    const step = Math.max(0.22 / path.length, 0.02);
    for (let u = 0.25; u <= 1.0001; u += step) anchors.push({ p: path.at(u), path, u });
  }
  for (const c of clumps) {
    let best = anchors[0];
    let bd = Infinity;
    for (const a of anchors) {
      const d = a.p.distanceToSquared(c.p) * (a.path.level === 1 ? 1.6 : 1);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    const from = best.path.pathStart + best.u * best.path.length;
    const start = best.p.clone();
    const end = c.p.clone().addScaledVector(tmp.subVectors(start, c.p).normalize(), c.R * 0.2);
    if (start.distanceTo(end) > 0.15) {
      const dir = best.path
        .tangent(Math.min(best.u, 0.985))
        .lerp(new Vector3().subVectors(end, start).normalize(), 0.6)
        .normalize();
      const sprig = makePath(rng, start, dir, end, { r0: 0.024, r1: 0.01, level: 4, gnarl: 0.12, anchors: 3, curl: 0.1, samples: 14 });
      addPath(sprig, 'sprig', from);
      c.pathEnd = from + sprig.length;
    } else {
      c.pathEnd = from;
    }
  }

  // Roots spreading into the galaxy floor.
  for (let i = 0; i < 6; i++) {
    const a = i * ((Math.PI * 2) / 6) + rng.range(-0.3, 0.3);
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const start = new Vector3(out.x * 0.3, 0.4, out.z * 0.3);
    const reach = rng.range(1.3, 2.1);
    const end = new Vector3(out.x * reach, 0.03, out.z * reach);
    const dir0 = out.clone().multiplyScalar(0.75).add(new Vector3(0, -0.65, 0)).normalize();
    addPath(makePath(rng, start, dir0, end, { r0: 0.2, r1: 0.02, level: 1, gnarl: 0.1, anchors: 4, curl: -0.15, samples: 24 }), 'root', 0);
  }

  let maxPath = 0;
  for (const p of paths) maxPath = Math.max(maxPath, p.pathStart + p.length);
  for (const c of clumps) maxPath = Math.max(maxPath, c.pathEnd);

  // ---------- Lanterns ----------
  const cands = [];
  for (const a of anchors) {
    const radial = Math.hypot(a.p.x, a.p.z);
    if (a.p.y < 3.0 || a.p.y > CROWN.cy + 1.6 || radial < 0.7) continue;
    cands.push({ hang: a.p, path: (a.path.pathStart + a.u * a.path.length) / maxPath, long: true });
  }
  for (const c of clumps) {
    if (c.ny > 0.75) continue;
    const hang = c.p.clone().add(new Vector3(rng.range(-0.2, 0.2), -c.R * 0.55, rng.range(-0.2, 0.2)));
    cands.push({ hang, path: c.pathEnd / maxPath, long: false });
  }
  for (let i = cands.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [cands[i], cands[j]] = [cands[j], cands[i]];
  }
  const lanterns = [];
  for (const c of cands) {
    if (lanterns.length >= lanternCount) break;
    const hero = rng.chance(0.12);
    const S = hero ? rng.range(1.12, 1.36) : 0.62 + 0.42 * Math.pow(rng.next(), 1.3);
    const L = c.long ? 0.12 + 1.1 * Math.pow(rng.next(), 1.6) : rng.range(0.04, 0.4);
    const center = c.hang.clone();
    center.y -= L + 0.49 * S;
    if (center.y - 0.49 * S < 1.25) continue;
    let ok = true;
    for (const l of lanterns) {
      const dx = l.center.x - center.x;
      const dy = l.center.y - center.y;
      const dz = l.center.z - center.z;
      const min = 0.42 * (S + l.S);
      if (dx * dx + dz * dz + dy * dy * 0.8 < min * min) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const group = pickWeighted(rng, GROUP_WEIGHTS);
    const shape = pickWeighted(rng, SHAPE_BY_GROUP[group]);
    const glyph = shape <= SHAPE.OVAL && group !== 4 && group !== 2 && rng.chance(0.3) ? rng.int(GLYPHS.length) : -1;
    lanterns.push({ hang: c.hang, center, S, L, path: c.path, group, shape, glyph, I: (S / 0.86) ** 2 });
  }
  // the personal lantern (NOTE): a tall cream one, whatever the density
  let note = null;
  let noteD = Infinity;
  const noteAt = new Vector3(...NOTE.at);
  for (const l of lanterns) {
    const d = l.center.distanceToSquared(noteAt);
    if (d < noteD) [note, noteD] = [l, d];
  }
  if (note) {
    // a little larger than it was drawn, so the writing can be made out; it hangs from the same point
    const S = Math.max(note.S, 1.28);
    note.center.y -= 0.49 * (S - note.S);
    Object.assign(note, { shape: SHAPE.TALL, group: 3, glyph: NOTE.glyph, S, I: (S / 0.86) ** 2 });
  }
  // Light the lanterns from the bottom of the tree upwards.
  const order = lanterns.map((l, i) => ({ i, k: l.center.y + rng.range(-0.8, 0.8) })).sort((a, b) => a.k - b.k);
  order.forEach((o, r) => (lanterns[o.i].rank = r / Math.max(1, lanterns.length - 1)));

  // Lantern light falling on nearby branches and foliage, per colour group.
  const lightInto = (p, la, lb) => {
    const w = [0, 0, 0, 0, 0, 0];
    for (const l of lanterns) {
      const dx = p.x - l.center.x;
      const dy = p.y - l.center.y;
      const dz = p.z - l.center.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 6.25) continue;
      w[l.group] += l.I * Math.exp(-d2 / 0.77);
    }
    la.push(w[0], w[1], w[2]);
    lb.push(w[3], w[4], w[5]);
  };

  // ---------- Points: wood, glints and foliage ----------
  const pts = { pos: [], scatter: [], a: [], b: [], la: [], lb: [] };
  const sc = new Vector3();
  const push = (p, kind, slot, gain, size, path, tint) => {
    pts.pos.push(p.x, p.y, p.z);
    scatterPoint(rng, sc);
    pts.scatter.push(sc.x, sc.y, sc.z);
    pts.a.push(kind, slot, gain, rng.next());
    pts.b.push(size, clamp(path, 0, 1), rng.range(0.4, 1.6), tint);
    lightInto(p, pts.la, pts.lb);
  };

  const DENS = { trunk: 950, limb: 400, branch: 200, twig: 100, sprig: 50, root: 230 };
  const SIZE = {
    trunk: [0.04, 0.064],
    limb: [0.036, 0.058],
    branch: [0.032, 0.05],
    twig: [0.03, 0.045],
    sprig: [0.028, 0.04],
    root: [0.034, 0.052],
  };
  const GAIN = { trunk: [0.16, 0.36], limb: [0.22, 0.42], branch: [0.25, 0.45], twig: [0.26, 0.48], sprig: [0.28, 0.5], root: [0.2, 0.4] };
  for (const path of paths) {
    const count = Math.round(path.length * DENS[path.kind] * density);
    const [s0, s1] = SIZE[path.kind];
    const [g0, g1] = GAIN[path.kind];
    const rMax = Math.max(path.r0, path.r1);
    let made = 0;
    let guard = 0;
    while (made < count && guard++ < count * 6) {
      const u = rng.next();
      let r = path.radius(u);
      if (rng.next() > r / rMax) continue; // more particles where the branch is thicker
      const p = path.at(u);
      if (path.kind === 'trunk') r *= 1 + 0.5 * Math.exp(-p.y * 2.4);
      const T = path.tangent(u);
      const [n, b] = perpBasis(T);
      const a = rng.range(0, Math.PI * 2);
      if (path.kind === 'trunk') {
        // Bark striations: thin out particles between ridges.
        const ridge = 0.5 + 0.5 * Math.sin(a * 7 + p.y * 2.3 + Math.sin(p.y * 1.7) * 2.0);
        if (rng.next() > 0.45 + 0.55 * ridge) continue;
      }
      const rr = 0.55 + 0.45 * Math.sqrt(rng.next());
      p.addScaledVector(n, Math.cos(a) * r * rr).addScaledVector(b, Math.sin(a) * r * rr);
      const pathN = (path.pathStart + u * path.length) / maxPath;
      if (rng.chance(path.kind === 'trunk' ? 0.012 : 0.03)) {
        push(p, 2, 0, rng.range(1.1, 2.0), rng.range(0.045, 0.07), pathN, 0.45);
      } else {
        const deep = rng.chance(path.kind === 'trunk' ? 0.55 : 0.3);
        const inCrown = 1 - 0.45 * smoothstep(0.55, 0.85, crownNorm(p));
        push(p, 1, deep ? 1 : 0, rng.range(g0, g1) * 0.8 * inCrown, rng.range(s0, s1), pathN, 0);
      }
      made++;
    }
  }
  const woodCount = pts.pos.length / 3;

  // Foliage: each clump is a few overlapping puffs (a cauliflower outline), lit from above and
  // brighter on the outside of the crown.
  for (const c of clumps) {
    const puffs = [{ p: c.p.clone(), r: c.R * 0.72 }];
    const np = 3 + rng.int(3);
    for (let s = 0; s < np; s++) {
      rng.dir(tmp);
      tmp.y = Math.abs(tmp.y) * 0.6 + 0.1;
      tmp.normalize();
      puffs.push({ p: c.p.clone().addScaledVector(tmp, c.R * rng.range(0.25, 0.5)), r: c.R * rng.range(0.42, 0.62) });
    }
    const n = Math.round(lerp(260, 520, clamp((c.R - 0.45) / 0.5, 0, 1)) * density);
    const path0 = c.pathEnd / maxPath;
    for (let k = 0; k < n; k++) {
      const pf = puffs[rng.int(puffs.length)];
      rng.dir(tmp);
      const rr = pf.r * Math.pow(rng.next(), 0.45);
      const p = new Vector3(pf.p.x + tmp.x * rr, pf.p.y + tmp.y * rr * 0.8, pf.p.z + tmp.z * rr);
      const h = clamp((p.y - c.p.y) / c.R, -1, 1);
      const lit = 0.55 + 0.45 * h;
      const ao = 0.42 + 0.58 * smoothstep(0.5, 1.0, crownNorm(p));
      const path = path0 + rng.range(0, 0.05);
      const roll = rng.next();
      if (roll < 0.012) {
        push(p, 8, 4, rng.range(0.7, 1.4), rng.range(0.05, 0.07), path, 0);
      } else if (roll < 0.035) {
        push(p, 7, 3, rng.range(0.7, 1.1) * ao, rng.range(0.055, 0.075), path, 0.15);
      } else if (roll < 0.25) {
        push(p, 7, rng.chance(0.5) ? 3 : 2, rng.range(0.28, 0.55) * lit * ao, rng.range(0.045, 0.065), path, rng.range(0, 0.25));
      } else {
        push(p, 7, rng.chance(0.4) ? 3 : 2, rng.range(0.1, 0.22) * lit * ao, rng.range(0.035, 0.055), path, rng.range(0, 0.25));
      }
    }
  }

  // ---------- Lantern buffers ----------
  // Their own random stream, so the lanterns (swing phase, scatter target, ink pattern) are the
  // same at every density and a live quality switch only changes the points.
  const lrng = new RNG(seed + 101);
  const lan = { pos: [], scatter: [], l: [], t: [], center: [] };
  for (const l of lanterns) {
    lan.pos.push(l.hang.x, l.hang.y, l.hang.z);
    const th = lrng.range(0, Math.PI * 2);
    const rr = lrng.range(3.5, 12.5);
    lan.scatter.push(Math.cos(th) * rr, lrng.range(5.5, 14), Math.sin(th) * rr);
    lan.l.push(l.L, l.S, lrng.next(), l.rank);
    lan.t.push(l.shape, l.group, l.glyph, lrng.next());
    lan.center.push(l.center.x, l.center.y, l.center.z);
  }

  const f32 = (a) => new Float32Array(a);
  return {
    maxPath,
    points: { pos: f32(pts.pos), scatter: f32(pts.scatter), a: f32(pts.a), b: f32(pts.b), la: f32(pts.la), lb: f32(pts.lb) },
    lanterns: { pos: f32(lan.pos), scatter: f32(lan.scatter), l: f32(lan.l), t: f32(lan.t), center: f32(lan.center) },
    counts: { wood: woodCount, leaves: pts.pos.length / 3 - woodCount, clumps: clumps.length, lanterns: lanterns.length },
  };
}
