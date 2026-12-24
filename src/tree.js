// Procedural 灯树: a broad tree whose full crown is a cloud of small lights, hung with silk lanterns.
// Everything is deterministic for a given seed, so the tree looks the same on every device.
import { Vector3 } from '../vendor/three.module.min.js';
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
  assignScenes(lanterns);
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

// ---------- Paintings on the tall lanterns ----------
// Eight Hangzhou scenes in ink and light colour, one per tall lantern (the personal one keeps its
// inscription). generateTree spreads them so no two neighbours share one; paintScenes draws them
// into an atlas (experience.js) that LANTERN_FS maps onto the silk.
// The atlas is SCENE_ATLAS.cols x rows cells; a scene is drawn in a 100 x 176 frame (the silk of a
// tall lantern, so its units are square on screen) as four layers that add up independently:
//   red = ink, green = warm colour (sunset, peach blossom, seal), blue = cool colour (water,
//   willow, jade), green and blue together = light (moon, snow, sun), lighter than the silk.
// Each scene is one bold silhouette that reads at the closest zoom (some 40 x 70 px of silk) with
// a small brush-written title and seal; the finer strokes only add to it when the texture is larger.
export const SCENES = ['雷峰夕照', '断桥残雪', '三潭印月', '拱宸桥', '良渚古城', '晓风残月', '苏堤春晓', '钱塘潮涌'];
const ROOMY = [0, 1, 2, 4, 7]; // scenes on three lanterns rather than two (assignScenes)
export const SCENE_BASE = 9; // aT.z (the glyph slot) of a painted lantern: SCENE_BASE + scene
export const SCENE_ATLAS = { size: 1024, cols: 4, rows: 2 };
// How dark each scene's ink is (LANTERN_FS, one level per scene, in SCENES order): the ink is a
// soft grey wash now, not near-black. Thin strokes blur into the silk at lantern size and need
// darker ink than solid silhouettes, so each scene has its own level: the darkest strokes of every
// painting (not their average) read about as dark as the strokes of 安 and 宁 on the real render
// (tools/lanternink.mjs; owner round 7: "调到跟安字宁字差不多浅").
export const SCENE_INK = [0.49, 0.49, 0.38, 0.48, 0.45, 0.5, 0.36, 0.39];

// Gives each painted lantern a scene: every scene at least once, the same scene as far apart as
// possible (no random numbers, so the tree itself is unchanged).
function assignScenes(lanterns) {
  const tall = lanterns.filter((l) => l.shape === SHAPE.TALL && l.glyph < 0).sort((a, b) => b.S - a.S);
  // as even as the count allows; the scenes in ROOMY take the odd ones over (21 = 5 x 3 + 3 x 2)
  const base = Math.floor(tall.length / SCENES.length);
  const extra = tall.length % SCENES.length;
  const cap = SCENES.map((_, s) => base + (ROOMY.indexOf(s) >= 0 && ROOMY.indexOf(s) < extra ? 1 : 0));
  for (let s = 0, left = tall.length - cap.reduce((x, y) => x + y, 0); left > 0; s++, left--) cap[s % SCENES.length]++;
  const used = SCENES.map(() => []);
  for (const l of tall) {
    let best = 0;
    let bestScore = -1;
    for (let s = 0; s < SCENES.length; s++) {
      if (used[s].length >= cap[s]) continue;
      let near = 1e3;
      for (const o of used[s]) near = Math.min(near, o.center.distanceTo(l.center));
      const score = near - used[s].length * 1e-3;
      if (score > bestScore) [best, bestScore] = [s, score];
    }
    used[best].push(l);
    l.scene = best;
  }
  // then swap pairs while that pushes equal scenes further apart (sum of 1 / d^2 over the pairs)
  const n = tall.length;
  const d2 = tall.map((a) => tall.map((b) => Math.max(a.center.distanceToSquared(b.center), 1e-3)));
  const cost = (i, s) => {
    let c = 0;
    for (let j = 0; j < n; j++) if (j !== i && tall[j].scene === s) c += 1 / d2[i][j];
    return c;
  };
  for (let sweep = 0, better = true; better && sweep < 12; sweep++) {
    better = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const si = tall[i].scene;
        const sj = tall[j].scene;
        if (si === sj) continue;
        const before = cost(i, si) + cost(j, sj);
        tall[i].scene = sj;
        tall[j].scene = si;
        const after = cost(i, sj) + cost(j, si);
        if (after < before - 1e-9) better = true;
        else [tall[i].scene, tall[j].scene] = [si, sj];
      }
    }
  }
  for (const l of tall) l.glyph = SCENE_BASE + l.scene;
}

const INK = '255,0,0';
const WARM = '0,255,0';
const COOL = '0,0,255';
const LIGHT = '0,255,255';
const BRUSH_FONT = '"Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif';

function brush(ctx, rng) {
  const c = (ch, a) => `rgba(${ch},${a})`;
  const smooth = (pts) => {
    ctx.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    }
    const e = pts[pts.length - 1];
    ctx.lineTo(e[0], e[1]);
  };
  const b = {
    ctx,
    rng,
    shape(ch, a, draw, rule = 'nonzero') {
      ctx.fillStyle = c(ch, a);
      ctx.beginPath();
      draw(ctx);
      ctx.fill(rule);
    },
    poly(ch, a, pts) {
      b.shape(ch, a, () => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))));
    },
    rect(ch, a, x, y, w, h) {
      ctx.fillStyle = c(ch, a);
      ctx.fillRect(x, y, w, h);
    },
    disc(ch, a, x, y, r) {
      b.shape(ch, a, () => ctx.arc(x, y, r, 0, Math.PI * 2));
    },
    // a polyline, or a smooth one through the points
    line(ch, a, w, pts, curve = false) {
      ctx.strokeStyle = c(ch, a);
      ctx.lineWidth = w;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      if (curve) smooth(pts);
      else pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    },
    // a stroke that thins from w0 to w1 along the points (branches, trunks)
    taper(ch, a, w0, w1, pts) {
      for (let i = 1; i < pts.length; i++) b.line(ch, a, lerp(w0, w1, i / (pts.length - 1)), [pts[i - 1], pts[i]]);
    },
    // a soft round wash
    glow(ch, a, x, y, r) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c(ch, a));
      g.addColorStop(1, c(ch, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
    // a wash fading from a at y0 to a1 at y1, across the whole frame
    wash(ch, a, y0, y1, a1 = 0) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, c(ch, a));
      g.addColorStop(1, c(ch, a1));
      ctx.fillStyle = g;
      ctx.fillRect(0, Math.min(y0, y1), 100, Math.abs(y1 - y0));
    },
    // a ridge line through the points, filled down to y = base
    hill(ch, a, base, pts) {
      b.shape(ch, a, () => {
        ctx.moveTo(pts[0][0], base);
        smooth(pts);
        ctx.lineTo(pts[pts.length - 1][0], base);
        ctx.closePath();
      });
    },
    // short level strokes on water
    ripples(a, y0, y1, n, x0 = 4, x1 = 96) {
      for (let k = 0; k < n; k++) {
        const y = lerp(y0, y1, (k + rng.next()) / n);
        const x = rng.range(x0, x1);
        const L = rng.range(5, 16);
        b.line(INK, a, 0.8, [[x - L / 2, y], [x + L / 2, y + rng.range(-0.3, 0.3)]]);
      }
    },
    // the title down a column from (x, y), and a small vermilion seal under it
    title(text, x, y, size) {
      ctx.font = `${size}px ${BRUSH_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c(INK, 0.9);
      const chars = [...text];
      chars.forEach((ch, i) => ctx.fillText(ch, x, y + size * (i + 0.5) * 1.02));
      const s = size * 0.78;
      const sy = y + size * chars.length * 1.02 + size * 0.3;
      b.rect(WARM, 1, x - s / 2, sy, s, s * 1.12);
      ctx.strokeStyle = c(COOL, 0.85);
      ctx.lineWidth = 0.55;
      ctx.strokeRect(x - s / 2 + 1, sy + 1, s - 2, s * 1.12 - 2);
      b.line(COOL, 0.85, 0.6, [[x, sy + 2], [x, sy + s * 1.12 - 2]]);
      b.line(COOL, 0.85, 0.6, [[x - s / 2 + 2, sy + s * 0.56], [x + s / 2 - 2, sy + s * 0.56]]);
    },
  };
  return b;
}

// An octagonal storeyed pagoda (雷峰塔): base (cx, y), height h, width w at the bottom storey.
function pagoda(b, cx, y, h, w, tiers = 5, glowA = 0.7) {
  b.rect(INK, 1, cx - w * 0.6, y - h * 0.05, w * 1.2, h * 0.05);
  y -= h * 0.05;
  const sh = (h * 0.8) / tiers;
  for (let i = 0; i < tiers; i++) {
    const bw = w * (0.66 - i * 0.065);
    const bh = sh * 0.66;
    const gw = bw * 0.22;
    const gh = bh * 0.55;
    // the storey, with a lit doorway
    b.rect(INK, 1, cx - bw / 2, y - bh, bw / 2 - gw / 2, bh);
    b.rect(INK, 1, cx + gw / 2, y - bh, bw / 2 - gw / 2, bh);
    b.rect(INK, 1, cx - gw / 2, y - bh, gw, bh - gh);
    b.rect(WARM, glowA, cx - gw / 2, y - gh, gw, gh);
    y -= bh;
    // the eave, its corners flicked up
    const ew = bw * 1.62;
    const et = sh * 0.2;
    b.poly(INK, 1, [
      [cx - ew / 2 - 2.2, y - et - 2],
      [cx - ew / 2 + 1.5, y + 0.4],
      [cx + ew / 2 - 1.5, y + 0.4],
      [cx + ew / 2 + 2.2, y - et - 2],
      [cx + bw * 0.4, y - et - sh * 0.14],
      [cx - bw * 0.4, y - et - sh * 0.14],
    ]);
    y -= et + sh * 0.14;
  }
  // the finial
  b.line(INK, 1, 1.3, [[cx, y + 1], [cx, y - h * 0.15]]);
  for (let k = 0; k < 3; k++) b.disc(INK, 1, cx, y - h * (0.035 + k * 0.035), 1.5 - k * 0.25);
}

// Paints all the scenes into the atlas canvas (SCENE_ATLAS.size square).
export function paintScenes(ctx) {
  const { size, cols, rows } = SCENE_ATLAS;
  const cw = size / cols;
  const ch = size / rows;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'lighter';
  PAINTERS.forEach((paint, i) => {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    ctx.save();
    // a blank margin, so the mipmaps do not bleed one scene into the next
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, cw - 6, ch - 6);
    ctx.clip();
    ctx.setTransform(cw / 100, 0, 0, ch / 176, x, y);
    paint(brush(ctx, new RNG(31 + i)));
    ctx.restore();
  });
  ctx.globalCompositeOperation = 'source-over';
}

const PAINTERS = [
  // 雷峰夕照: the pagoda dark on its hill against the setting sun
  (b) => {
    b.glow(WARM, 0.6, 24, 82, 60);
    b.glow(WARM, 0.35, 24, 82, 22);
    b.disc(WARM, 0.4, 24, 82, 10.5);
    b.disc(LIGHT, 0.9, 24, 82, 9);
    b.hill(INK, 0.24, 140, [[0, 118], [12, 110], [26, 116], [40, 108], [100, 108]]);
    b.hill(INK, 0.75, 152, [[-2, 150], [18, 142], [38, 132], [56, 128], [74, 131], [92, 138], [102, 142]]);
    pagoda(b, 56, 131, 116, 36);
    b.rect(INK, 0.8, 0, 151, 100, 2.4);
    for (let k = 0; k < 5; k++) {
      const y = 157 + k * 3.2;
      const w = 12 - k * 1.8;
      b.line(LIGHT, 0.6, 1.3, [[24 - w / 2, y], [24 + w / 2, y]]);
      b.line(WARM, 0.4, 2, [[24 - w * 0.8, y + 1], [24 + w * 0.8, y + 1]]);
    }
    b.ripples(0.25, 156, 170, 6, 44, 96);
    b.title('雷峰夕照', 88, 12, 8);
  },
  // 断桥残雪: a low single-arch bridge, snow left on its two slopes (the crown has thawed, so the
  // bridge looks broken), snow on the far hills
  (b) => {
    const { ctx } = b;
    const W0 = 132;
    b.wash(INK, 0.32, 0, 100);
    const ridge = [[0, 80], [12, 70], [24, 76], [40, 58], [54, 70], [68, 63], [84, 73], [100, 66]];
    b.hill(INK, 0.5, 104, ridge);
    ctx.save();
    ctx.translate(0, 1.8);
    for (const [i, j] of [[0, 3], [4, 7]]) b.line(LIGHT, 0.95, 2.6, ridge.slice(i, j + 1), true);
    ctx.restore();
    b.hill(INK, 0.3, 106, [[0, 96], [12, 90], [28, 95], [40, 106]]);
    const top = [[-2, 122], [18, 115], [50, 104], [82, 115], [102, 122]];
    const body = (flip) =>
      b.shape(INK, flip ? 0.3 : 1, () => {
        const m = (y) => (flip ? 2 * W0 - y : y);
        ctx.moveTo(-2, m(W0));
        ctx.lineTo(top[0][0], m(top[0][1]));
        for (let i = 1; i < top.length - 1; i++) {
          ctx.quadraticCurveTo(top[i][0], m(top[i][1]), (top[i][0] + top[i + 1][0]) / 2, m((top[i][1] + top[i + 1][1]) / 2));
        }
        ctx.lineTo(102, m(top[top.length - 1][1]));
        ctx.lineTo(102, m(W0));
        ctx.closePath();
        ctx.moveTo(50 + 17, m(W0));
        ctx.arc(50, m(W0), 17, 0, Math.PI, !flip);
        ctx.closePath();
      }, 'evenodd');
    body(false);
    body(true);
    // the parapet and its posts
    const deckY = (x) => {
      const t = Math.abs(x - 50) / 52;
      return lerp(104, 122, t * t * 0.35 + t * 0.65);
    };
    const rail = [];
    for (let x = -2; x <= 102; x += 4) rail.push([x, deckY(x) - 4.2]);
    b.line(INK, 0.9, 1.3, rail, true);
    for (let x = 4; x <= 96; x += 8) b.line(INK, 0.9, 1.3, [[x, deckY(x) - 4.2], [x, deckY(x)]]);
    // the remaining snow: the two slopes (not the crown) and the banks
    const snow = (x0, x1) => {
      const pts = [];
      for (let x = x0; x <= x1; x += 3) pts.push([x, deckY(x) - 0.6]);
      b.line(LIGHT, 1, 3.4, pts, true);
    };
    snow(-2, 36);
    snow(64, 102);
    for (const x0 of [-2, 4, 10, 20, 70, 84, 92]) b.line(LIGHT, 0.95, 1.6, [[x0, deckY(x0) - 4.4], [x0 + 3, deckY(x0 + 3) - 4.4]]);
    // a bare willow on the left bank, snow on its boughs
    b.taper(INK, 0.95, 3, 1, [[8, 118], [9, 102], [7, 88], [11, 76]]);
    b.taper(INK, 0.95, 1.6, 0.5, [[8, 98], [17, 88], [21, 81]]);
    b.taper(INK, 0.95, 1.4, 0.5, [[8, 91], [2, 82]]);
    for (const [x, y] of [[17, 87], [11, 76], [3, 82], [9, 95]]) b.disc(LIGHT, 0.9, x, y - 0.8, 1.5);
    b.ripples(0.24, 150, 170, 7);
    b.title('断桥残雪', 88, 12, 8);
  },
  // 三潭印月: three gourd-shaped stone towers in the lake under a full moon, candles in their holes
  (b) => {
    const { ctx } = b;
    b.wash(INK, 0.55, 0, 96, 0.14);
    b.glow(LIGHT, 0.3, 46, 40, 28);
    b.disc(LIGHT, 1, 46, 40, 15);
    b.hill(INK, 0.6, 100, [[0, 93], [16, 86], [30, 91], [46, 83], [64, 90], [80, 84], [100, 91]]);
    b.wash(INK, 0.18, 100, 170, 0.06);
    // the moon's path on the water, broken where the middle tower stands in it
    for (let y = 104; y < 170; y += 4) {
      const w = lerp(14, 5, (y - 104) / 66) * b.rng.range(0.6, 1.1);
      const x = 48 + b.rng.range(-1.5, 1.5);
      if (y < 104 || y > 156) b.line(LIGHT, 0.8, 1.4, [[x - w / 2, y], [x + w / 2, y]]);
    }
    const tower = (cx, base, s, a, flip) => {
      const Y = (d) => (flip ? base + d * s * 0.5 : base - d * s);
      const R = (r) => r * s;
      const box = (hw, d0, d1) => b.rect(INK, a, cx - R(hw), Math.min(Y(d0), Y(d1)), R(hw * 2), Math.abs(Y(d1) - Y(d0)));
      const ball = (r, d) => b.shape(INK, a, () => ctx.ellipse(cx, Y(d), R(r), R(r) * (flip ? 0.5 : 1), 0, 0, Math.PI * 2));
      box(5.8, 0, 2.6);
      box(2.8, 2.6, 5.6);
      const sc = Y(12.8);
      const holes = [-3.9, 0, 3.9].map((dx) => [cx + R(dx), sc]);
      b.shape(INK, a, () => {
        ctx.ellipse(cx, sc, R(7.8), R(7.8) * (flip ? 0.5 : 1), 0, 0, Math.PI * 2);
        if (!flip) for (const [x, y] of holes) {
          ctx.moveTo(x + R(1.4), y);
          ctx.arc(x, y, R(1.4), 0, Math.PI * 2);
        }
      }, 'evenodd');
      if (!flip) for (const [x, y] of holes) {
        b.disc(WARM, 0.85, x, y, R(1.4));
        b.disc(LIGHT, 0.4, x, y, R(0.9));
      }
      box(5, 20.4, 22.2);
      ball(3.2, 25.2);
      ball(2.1, 29.8);
      b.line(INK, a, R(1.3), [[cx, Y(28)], [cx, Y(35)]]);
    };
    for (const [cx, base, s] of [[17, 146, 1.05], [48, 154, 1.3], [81, 146, 1.05]]) {
      tower(cx, base, s, 1, false);
      tower(cx, base, s, 0.3, true);
    }
    b.title('三潭印月', 89, 12, 7.5);
  },
  // 拱宸桥: the three-arch bridge over the Grand Canal, its arches and their reflections making rings
  (b) => {
    const { ctx } = b;
    // houses along the far bank
    let x = -2;
    while (x < 100) {
      const w = b.rng.range(9, 15);
      const h = b.rng.range(6, 11);
      const y = 100;
      b.rect(INK, 0.24, x + 1, y - h, w - 2, h);
      b.poly(INK, 0.32, [[x - 1.5, y - h - 0.5], [x + w * 0.5, y - h - 5], [x + w + 1.5, y - h - 0.5], [x + w + 2.2, y - h - 2.2], [x + w * 0.5, y - h - 6.6], [x - 2.2, y - h - 2.2]]);
      x += w + b.rng.range(1, 4);
    }
    const W0 = 118;
    b.wash(COOL, 0.34, W0, 170, 0.1);
    const top = [[-2, 104], [12, 98], [30, 80], [50, 70], [70, 80], [88, 98], [102, 104]];
    const arches = [[50, 19], [18, 12.5], [82, 12.5]];
    const body = (flip) =>
      b.shape(INK, flip ? 0.34 : 1, () => {
        const m = (y) => (flip ? 2 * W0 - y : y);
        ctx.moveTo(-2, m(W0));
        ctx.lineTo(top[0][0], m(top[0][1]));
        for (let i = 1; i < top.length - 1; i++) {
          ctx.quadraticCurveTo(top[i][0], m(top[i][1]), (top[i][0] + top[i + 1][0]) / 2, m((top[i][1] + top[i + 1][1]) / 2));
        }
        ctx.lineTo(102, m(top[top.length - 1][1]));
        ctx.lineTo(102, m(W0));
        ctx.closePath();
        for (const [ax, r] of arches) {
          ctx.moveTo(ax + r, m(W0));
          ctx.arc(ax, m(W0), r, 0, Math.PI, !flip);
          ctx.closePath();
        }
      }, 'evenodd');
    body(false);
    body(true);
    // the parapet and its posts, the arch rings picked out
    const deckY = (px) => {
      const t = Math.abs(px - 50) / 52;
      return lerp(70, 104, t < 0.4 ? t * t * 1.6 : t * 1.25 - 0.256);
    };
    const rail = [];
    for (let px = -2; px <= 102; px += 4) rail.push([px, deckY(px) - 4]);
    b.line(INK, 0.9, 1.3, rail, true);
    for (let px = 2; px <= 98; px += 8) b.line(INK, 0.9, 1.1, [[px, deckY(px) - 4], [px, deckY(px) + 0.5]]);
    for (const [ax, r] of arches) {
      ctx.strokeStyle = `rgba(${LIGHT},0.3)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ax, W0, r + 2, Math.PI, 0);
      ctx.stroke();
    }
    // a covered boat
    b.shape(INK, 0.95, () => {
      ctx.moveTo(4, 152);
      ctx.quadraticCurveTo(17, 158, 32, 151);
      ctx.lineTo(30, 155);
      ctx.quadraticCurveTo(17, 161, 6, 155);
      ctx.closePath();
    });
    b.shape(INK, 0.8, () => {
      ctx.moveTo(10, 153.6);
      ctx.quadraticCurveTo(17, 144.5, 25, 153.2);
      ctx.closePath();
    });
    b.ripples(0.26, 146, 170, 8, 36, 96);
    b.title('拱宸桥', 88, 12, 8.5);
  },
  // 良渚古城: the ancient city's palace terrace (莫角山) under the Dazhe hills, a few post stumps of
  // the halls on it, the long earthen wall before it, its moat and the paddies; a jade cong
  // (square outside, round bore, its sections only) hangs in the sky where the moon would
  (b) => {
    const { ctx, rng } = b;
    b.wash(INK, 0.26, 0, 98, 0.06);
    // the cong, squat like the great one of Fanshan: a round collar with its bore on a square body
    // in two sections, the near corner down the middle; deep green jade, outlined in ink, dark
    // against the pale sky the way the moon is light against the dark one in 三潭印月
    const cx = 44;
    const top = 33;
    const hw = 15.5;
    const h = 21;
    const edge = (x, y0) => y0 + 2.9 * (1 - Math.abs(x - cx) / hw);
    const my = top + 2 + (h - 2) / 2;
    const quad = (x0, x1, ya, yb) => [[x0, edge(x0, ya)], [x1, edge(x1, ya)], [x1, edge(x1, yb)], [x0, edge(x0, yb)]];
    const left = quad(cx - hw, cx, top + 2, top + h);
    const right = quad(cx, cx + hw, top + 2, top + h);
    const collar = () => {
      ctx.rect(cx - 9, top - 1.6, 18, 3.6);
      ctx.moveTo(cx + 9, top - 1.6);
      ctx.ellipse(cx, top - 1.6, 9, 2.4, 0, 0, Math.PI * 2);
    };
    const foot = () => ctx.rect(cx - 8.1, top + h + 2, 16.2, 3);
    for (const draw of [collar, foot]) {
      b.shape(COOL, 0.9, draw);
      b.shape(INK, 0.4, draw);
    }
    b.poly(COOL, 0.9, left);
    b.poly(COOL, 0.9, right);
    b.poly(INK, 0.4, left);
    b.poly(INK, 0.62, right);
    // a faint sheen down the lit face
    b.line(LIGHT, 0.3, 0.9, [[cx - hw + 2.6, edge(cx - hw + 2.6, top + 2) + 1.5], [cx - hw + 2.6, edge(cx - hw + 2.6, top + h) - 1.5]]);
    // ink: the outline, the corner, the groove between the sections, the bore
    ctx.strokeStyle = `rgba(${INK},0.8)`;
    ctx.lineWidth = 1.1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    [...left.slice(0, 1), [cx, edge(cx, top + 2)], [cx + hw, edge(cx + hw, top + 2)], [cx + hw, edge(cx + hw, top + h)], [cx, edge(cx, top + h)], [cx - hw, edge(cx - hw, top + h)]]
      .forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.moveTo(cx + 9, top - 1.6);
    ctx.ellipse(cx, top - 1.6, 9, 2.4, 0, 0, Math.PI * 2);
    ctx.moveTo(cx - 9, top - 1.6);
    ctx.lineTo(cx - 9, top + 2);
    ctx.moveTo(cx + 9, top - 1.6);
    ctx.lineTo(cx + 9, top + 2);
    ctx.rect(cx - 8.1, top + h + 2, 16.2, 3);
    ctx.stroke();
    b.line(INK, 0.7, 0.8, [[cx, edge(cx, top + 2)], [cx, edge(cx, top + h)]]);
    b.line(INK, 1, 1.5, [[cx - hw, edge(cx - hw, my)], [cx, edge(cx, my)], [cx + hw, edge(cx + hw, my)]]);
    b.shape(INK, 1, () => ctx.ellipse(cx, top - 1.6, 5.4, 1.4, 0, 0, Math.PI * 2));
    // 大遮山: the long ridge behind, and a fainter one beyond
    b.hill(INK, 0.2, 104, [[-2, 82], [14, 76], [30, 80], [52, 74], [72, 79], [102, 76]]);
    b.hill(INK, 0.42, 108, [[-2, 92], [16, 86], [34, 90], [50, 85], [66, 89], [84, 84], [102, 88]]);
    // 莫角山: the broad flat rammed-earth terrace, the post stumps of the halls on it
    const terrace = [[4, 127], [16, 111], [84, 111], [96, 127]];
    b.poly(INK, 1, terrace);
    b.poly(INK, 1, [[30, 111.4], [34, 106.6], [62, 106.6], [66, 111.4]]);
    for (const [x, ph] of [[36, 6.5], [40.5, 4.5], [47, 7], [55, 3.5], [60, 6], [20, 4], [26, 2.6], [76, 4.4]]) {
      const y0 = x > 30 && x < 66 ? 106.8 : 111.2;
      b.line(INK, 1, 1.5, [[x, y0], [x, y0 - ph]]);
    }
    // the earthen wall / dam: a long low ridge right across
    b.shape(INK, 0.72, () => {
      ctx.moveTo(-2, 132);
      ctx.lineTo(-2, 128.4);
      ctx.quadraticCurveTo(50, 125.6, 102, 128.4);
      ctx.lineTo(102, 132);
      ctx.closePath();
    });
    // the moat, the terrace upside down in it
    b.poly(INK, 0.26, [[4, 133], [16, 145], [84, 145], [96, 133]]);
    b.ripples(0.3, 136, 148, 6);
    b.line(LIGHT, 0.4, 1, [[30, 140], [44, 140]]);
    b.line(LIGHT, 0.35, 1, [[54, 143], [64, 143]]);
    // the paddies: their banks running away, young rice in rows, reeds at the corners
    const banks = [[150, -8, 108], [156, -14, 114], [163, -20, 120]];
    for (const [y, x0, x1] of banks) b.line(INK, 0.55, 1.1, [[x0, y + 2], [50, y], [x1, y + 2]], true);
    for (let r = 0; r < 3; r++) {
      const y = 152.6 + r * 6.4;
      for (let x = 3 + (r % 2) * 2.5; x < 98; x += 5) b.line(COOL, 0.42, 0.9, [[x, y + 1], [x + 0.5, y - 1.4]]);
    }
    b.line(INK, 0.5, 0.9, [[50, 149.4], [44, 172]]);
    for (const [x0, dir] of [[3, 1], [97, -1]]) {
      for (let k = 0; k < 6; k++) {
        const x = x0 + dir * k * 1.6;
        const h = rng.range(16, 26);
        const lean = dir * rng.range(1, 4);
        b.line(INK, 0.85, 0.9, [[x, 174], [x + lean * 0.4, 174 - h * 0.6], [x + lean, 174 - h]], true);
        b.line(INK, 0.85, 1.8, [[x + lean, 174 - h], [x + lean * 1.3, 174 - h - 3.4]]);
      }
    }
    b.title('良渚古城', 88, 12, 8);
  },
  // 晓风残月: a willow on the bank, its strands blown by the dawn wind, a waning moon low in the west
  (b) => {
    const { ctx, rng } = b;
    b.wash(INK, 0.38, 0, 104);
    ctx.save();
    ctx.beginPath();
    ctx.arc(68, 36, 12.5, 0, Math.PI * 2);
    ctx.clip();
    b.shape(LIGHT, 1, () => {
      ctx.rect(50, 18, 36, 36);
      ctx.moveTo(73.5 + 11.5, 33);
      ctx.arc(73.5, 33, 11.5, 0, Math.PI * 2);
    }, 'evenodd');
    ctx.restore();
    b.glow(LIGHT, 0.18, 66, 37, 24);
    b.hill(INK, 0.36, 118, [[30, 118], [44, 112], [62, 113], [80, 110], [102, 112]]);
    for (let y = 124; y < 148; y += 4) {
      const w = lerp(10, 3, (y - 124) / 24);
      b.line(LIGHT, 0.55, 1.1, [[66 - w / 2, y], [66 + w / 2, y]]);
    }
    b.ripples(0.2, 122, 150, 6, 40, 96);
    // the bank
    b.shape(INK, 0.9, () => {
      ctx.moveTo(-2, 178);
      ctx.lineTo(-2, 142);
      ctx.quadraticCurveTo(24, 135, 46, 146);
      ctx.quadraticCurveTo(72, 156, 102, 158);
      ctx.lineTo(102, 178);
      ctx.closePath();
    });
    for (let k = 0; k < 14; k++) {
      const px = rng.range(2, 60);
      const py = px < 24 ? 140 - (24 - px) * 0.1 : 140 + (px - 24) * 0.3;
      b.line(INK, 0.85, 0.8, [[px, py + 1], [px + rng.range(1, 3), py - rng.range(3, 6)]]);
    }
    // the willow: canopy haze, trunk and boughs, then the strands
    b.glow(COOL, 0.55, 32, 84, 34);
    b.glow(INK, 0.2, 32, 84, 28);
    b.taper(INK, 1, 7, 3, [[14, 146], [20, 124], [18, 104], [24, 82], [28, 64]]);
    b.taper(INK, 1, 3.4, 1.1, [[20, 104], [38, 76], [52, 62]]);
    b.taper(INK, 1, 3, 1, [[24, 84], [11, 66], [4, 56]]);
    b.taper(INK, 1, 2, 0.8, [[28, 66], [30, 48]]);
    for (let k = 0; k < 30; k++) {
      const ax = lerp(2, 58, k / 29) + rng.range(-2, 2);
      const ay = 48 + Math.abs(ax - 30) * 0.45 + rng.range(0, 8);
      const len = rng.range(48, 84);
      const sway = rng.range(10, 20) * (len / 64);
      const pts = [[ax, ay], [ax + 1, ay + len * 0.45], [ax + sway * 0.55, ay + len * 0.8], [ax + sway, ay + len]];
      b.line(COOL, 0.6, 2.8, pts, true);
      b.line(INK, 0.75, 1.2, pts, true);
    }
    b.title('晓风残月', 89, 58, 7.5);
  },
  // 苏堤春晓: the causeway with its willows and peach trees across the lake, Baoshu Pagoda on its
  // hill beyond, a peach bough in blossom in front
  (b) => {
    const { ctx, rng } = b;
    b.hill(INK, 0.22, 106, [[-2, 88], [12, 80], [26, 86], [40, 92], [52, 106]]);
    b.hill(INK, 0.6, 106, [[26, 106], [42, 96], [56, 88], [68, 85], [84, 89], [102, 96]]);
    // 保俶塔: slim, tapering, the finial tall
    b.poly(INK, 1, [[62.4, 88], [69.6, 88], [67.6, 42], [64.4, 42]]);
    for (let y = 84; y > 44; y -= 5) {
      const hw = lerp(5, 2.8, (88 - y) / 46);
      b.line(INK, 1, 1.3, [[66 - hw, y], [66 + hw, y]]);
    }
    b.line(INK, 1, 1.3, [[66, 43], [66, 30]]);
    b.disc(INK, 1, 66, 36, 1.4);
    b.ripples(0.16, 108, 118, 4);
    // the causeway, a hump bridge in it
    b.shape(INK, 0.7, () => {
      ctx.moveTo(-2, 138);
      ctx.lineTo(-2, 131);
      ctx.lineTo(40, 130.6);
      ctx.quadraticCurveTo(50, 121, 60, 130.6);
      ctx.lineTo(102, 130.2);
      ctx.lineTo(102, 138);
      ctx.closePath();
      ctx.moveTo(55, 138);
      ctx.arc(50, 138, 5, 0, Math.PI, true);
      ctx.closePath();
    }, 'evenodd');
    b.wash(INK, 0.18, 139, 150);
    const willow = (x) => {
      b.taper(INK, 0.9, 2, 1, [[x, 131], [x - 0.5, 110]]);
      for (let k = 0; k < 8; k++) {
        const sx = x - 7 + k * 2;
        const pts = [[sx, 105 + Math.abs(sx - x) * 0.45], [sx + 1.6, 127 - rng.range(0, 5)]];
        b.line(COOL, 0.7, 2, pts);
        b.line(INK, 0.45, 0.8, pts);
      }
    };
    const peach = (x) => {
      b.taper(INK, 0.9, 2, 1, [[x, 131], [x + 0.6, 116], [x + 3, 110]]);
      for (let k = 0; k < 18; k++) {
        const a = rng.range(0, Math.PI * 2);
        const r = Math.sqrt(rng.next()) * 6.5;
        b.disc(WARM, 0.8, x + Math.cos(a) * r, 111 + Math.sin(a) * r * 0.75, 2);
      }
    };
    // (apart, so the pink and the green never add up to the light layer)
    [5, 36, 64, 95].forEach(willow);
    [20.5, 79.5].forEach(peach);
    b.ripples(0.2, 150, 170, 6);
    // the peach bough in front
    b.taper(INK, 1, 3.6, 1.2, [[-2, 18], [12, 26], [26, 29], [40, 40], [48, 52]]);
    b.taper(INK, 1, 1.8, 0.7, [[22, 28], [28, 16], [34, 10]]);
    b.taper(INK, 1, 1.5, 0.6, [[36, 37], [46, 33]]);
    for (const [px, py, r] of [[14, 23, 3.4], [27, 18, 3], [34, 10, 2.8], [30, 33, 3.4], [45, 33, 2.8], [42, 44, 3.2], [48, 52, 2.6], [7, 27, 2.8], [20, 31, 2.4]]) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + px;
        b.disc(WARM, 0.9, px + Math.cos(a) * r * 0.55, py + Math.sin(a) * r * 0.55, r * 0.55);
      }
      b.disc(INK, 0.85, px, py, r * 0.22);
    }
    b.title('苏堤春晓', 89, 12, 7.5);
  },
  // 钱塘潮涌: the tidal bore, one white line right across the river, the churned water behind it and
  // calm water still before it; Liuhe Pagoda small and faint on the far hills, a pale moon at dusk
  (b) => {
    const { ctx, rng } = b;
    b.wash(INK, 0.46, 0, 92, 0.12);
    b.glow(WARM, 0.22, 66, 86, 34);
    b.glow(LIGHT, 0.16, 26, 32, 16);
    b.disc(LIGHT, 0.85, 26, 32, 7);
    // the far bank: Yuelun hills, the pagoda on them (a landmark only: small and grey)
    b.hill(INK, 0.24, 92, [[-2, 82], [14, 78], [30, 82], [46, 86], [62, 84], [102, 86]]);
    b.hill(INK, 0.5, 94, [[40, 94], [56, 86], [70, 80], [82, 81], [94, 85], [102, 88]]);
    const px = 75;
    const py = 81;
    b.poly(INK, 0.42, [[px - 2.2, py], [px + 2.2, py], [px + 1.1, py - 10.5], [px - 1.1, py - 10.5]]);
    for (let k = 0; k < 6; k++) {
      const y = py - 1.3 - k * 1.7;
      const w = lerp(3.2, 1.9, k / 5);
      b.line(INK, 0.42, 0.6, [[px - w, y], [px + w, y]]);
    }
    b.line(INK, 0.42, 0.6, [[px, py - 10.5], [px, py - 13.5]]);
    b.rect(INK, 0.5, 0, 93.6, 100, 1.2);
    // the river beyond the bore, roughening as it comes on
    b.ripples(0.22, 96, 104, 5);
    const crest = (x) => 112 - x * 0.1 + Math.sin(x * 0.45) * 0.8 + Math.sin(x * 1.3 + 1) * 0.4;
    const churn = [];
    for (let k = 0; k < 26; k++) {
      const x = rng.range(-2, 100);
      const y = lerp(102, crest(x) - 4, Math.sqrt(rng.next()));
      churn.push([x, y, rng.range(4, 11) * (0.5 + (y - 100) / 20)]);
    }
    b.shape(INK, 0.55, () => {
      ctx.moveTo(-2, 100);
      ctx.lineTo(102, 100);
      for (let x = 102; x >= -2; x -= 4) ctx.lineTo(x, crest(x) - 1);
      ctx.closePath();
    });
    for (const [x, y, L] of churn) b.line(LIGHT, 0.55, 0.9, [[x, y], [x + L, y - L * 0.06]], false);
    for (let k = 0; k < 14; k++) {
      const x = rng.range(0, 96);
      const y = lerp(104, crest(x) - 3, rng.next());
      b.line(INK, 0.7, 1.1, [[x, y + 0.6], [x + rng.range(3, 7) / 2, y - 0.4], [x + rng.range(4, 8), y + 0.4]], true);
    }
    // the bore: the steep dark face, the white crest over it, spray thrown up off the top
    // (in strips, so the face darkens towards the crest like a wash and fades into the calm water)
    for (let k = 0; k < 10; k++) {
      const d0 = 2 + k * 1.3;
      const d1 = d0 + 1.3;
      b.shape(INK, k < 3 ? 1 : (1 - (k - 3) / 7) ** 1.3, () => {
        ctx.moveTo(-2, crest(-2) + d0);
        for (let x = -2; x <= 102; x += 2) ctx.lineTo(x, crest(x) + d0 + (k ? Math.sin(x * 0.31 + k) * 0.25 * k : 0));
        for (let x = 102; x >= -2; x -= 2) ctx.lineTo(x, crest(x) + d1 + Math.sin(x * 0.31 + k + 1) * 0.25 * (k + 1));
        ctx.closePath();
      });
    }
    b.shape(LIGHT, 1, () => {
      ctx.moveTo(-2, crest(-2) + 2.6);
      for (let x = -2; x <= 102; x += 2) ctx.lineTo(x, crest(x) - 1.4 - Math.abs(Math.sin(x * 0.9)) * 1.4);
      for (let x = 102; x >= -2; x -= 2) ctx.lineTo(x, crest(x) + 2.6);
      ctx.closePath();
    });
    for (let k = 0; k < 70; k++) {
      const x = rng.range(-2, 102);
      const up = Math.pow(rng.next(), 1.6) * 7;
      b.disc(LIGHT, rng.range(0.5, 0.95), x, crest(x) - 1.6 - up, rng.range(0.4, 1.1) * (1 - up / 10));
    }
    // foam sliding down the face
    for (let k = 0; k < 16; k++) {
      const x = rng.range(0, 100);
      b.line(LIGHT, 0.45, 0.8, [[x, crest(x) + 2.4], [x + rng.range(-0.6, 0.6), crest(x) + rng.range(4, 7)]]);
    }
    // calm water before it
    b.ripples(0.2, 124, 150, 8);
    b.line(LIGHT, 0.3, 0.8, [[18, 132], [34, 132]]);
    b.line(LIGHT, 0.25, 0.8, [[56, 140], [70, 140]]);
    // the old stone seawall in front
    b.shape(INK, 0.9, () => {
      ctx.moveTo(-2, 178);
      ctx.lineTo(-2, 150);
      ctx.lineTo(44, 158);
      ctx.lineTo(102, 170);
      ctx.lineTo(102, 178);
      ctx.closePath();
    });
    for (const [x0, y0, x1, y1] of [[-2, 156, 40, 163.4], [-2, 162, 36, 168.6], [-2, 168, 30, 173.4]]) b.line(INK, 1, 0.6, [[x0, y0], [x1, y1]]);
    b.line(LIGHT, 0.3, 0.7, [[-2, 150.6], [44, 158.6], [102, 170.6]]);
    b.title('钱塘潮涌', 88, 12, 8);
  },
];
