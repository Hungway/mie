// 人影, solid: the two outlines (figures-art.js, at rest) given their depth, for looking down on
// them. Every point inside an outline is the middle of the largest ball that fits there; all the
// balls joined make round heads, limbs and shoulders whose outline from the front is the drawing
// itself. A ball wider than a body is deep (DEEP) is flattened to that, so the chest and the coat
// are oval. The surface is a grid over the outline, front and back, sewn together along the edge.
// Centimetres, as the drawing; z towards the camera.
import { bounds, coverage, restShapes, signedDistance } from './figures-art.js';

const STEP = 1; // grid spacing (cm)
const PX = 2; // outline pixels per cm
const DEEP = 12.5; // half the depth of a chest (cm)

export function buildSolid() {
  const shapes = restShapes();
  const b = bounds(shapes.flat(), 4);
  const nx = Math.ceil((b[2] - b[0]) / STEP) + 1;
  const ny = Math.ceil((b[3] - b[1]) / STEP) + 1;
  // the outline of all the layers together, and how far inside it every pixel is
  const w = Math.ceil((b[2] - b[0]) * PX);
  const h = Math.ceil((b[3] - b[1]) * PX);
  const cov = coverage(shapes, b, w, h, PX, PX);
  const sd = signedDistance(cov, w, h);
  // distance inside (cm, negative outside) at a point in cm
  const inside = (x, y) => {
    const u = Math.min(w - 1.001, Math.max(0, (x - b[0]) * PX - 0.5));
    const v = Math.min(h - 1.001, Math.max(0, (b[3] - y) * PX - 0.5));
    const i = u | 0;
    const j = v | 0;
    const fu = u - i;
    const fv = v - j;
    const k = j * w + i;
    return -((sd[k] * (1 - fu) + sd[k + 1] * fu) * (1 - fv) + (sd[k + w] * (1 - fu) + sd[k + w + 1] * fu) * fv) / PX;
  };
  const X = new Float32Array(nx * ny);
  const Y = new Float32Array(nx * ny);
  const D = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      X[k] = b[0] + i * STEP;
      Y[k] = b[1] + j * STEP;
      D[k] = inside(X[k], Y[k]);
    }
  }
  // the balls joined
  const Z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const r = D[j * nx + i];
      if (r <= 0.3) continue;
      const flat = Math.min(1, DEEP / r);
      const n = Math.ceil(r / STEP);
      for (let q = Math.max(0, j - n); q <= Math.min(ny - 1, j + n); q++) {
        for (let p = Math.max(0, i - n); p <= Math.min(nx - 1, i + n); p++) {
          const s = r * r - ((p - i) ** 2 + (q - j) ** 2) * STEP * STEP;
          if (s > 0) Z[q * nx + p] = Math.max(Z[q * nx + p], flat * Math.sqrt(s));
        }
      }
    }
  }
  // the joins between the balls smoothed out (on z squared, which runs straight up to the edge)
  let S = Z.map((z) => z * z);
  for (let n = 0; n < 10; n++) {
    const T = S.slice();
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (D[k] <= 0) continue;
        let sum = 4 * S[k];
        let wt = 4;
        for (const q of [k - 1, k + 1, k - nx, k + nx]) {
          if (D[q] <= 0) continue;
          sum += S[q];
          wt++;
        }
        T[k] = sum / wt;
      }
    }
    S = T;
  }
  for (let k = 0; k < Z.length; k++) Z[k] = Math.sqrt(S[k]);
  // the grid points just outside move onto the edge
  const used = new Uint8Array(nx * ny);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const c = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i, (j + 1) * nx + i + 1];
      if (c.some((k) => D[k] > 0)) for (const k of c) used[k] = 1;
    }
  }
  const edge = new Uint8Array(nx * ny);
  for (let k = 0; k < used.length; k++) {
    if (!used[k] || D[k] > 0) continue;
    for (let n = 0; n < 3; n++) {
      const d = inside(X[k], Y[k]);
      const gx = inside(X[k] + 0.5, Y[k]) - inside(X[k] - 0.5, Y[k]);
      const gy = inside(X[k], Y[k] + 0.5) - inside(X[k], Y[k] - 0.5);
      const g = Math.hypot(gx, gy) || 1;
      X[k] -= (gx / g) * d;
      Y[k] -= (gy / g) * d;
    }
    Z[k] = 0;
    edge[k] = 1;
  }
  // front and back share the points on the edge
  const front = new Int32Array(nx * ny).fill(-1);
  const back = new Int32Array(nx * ny).fill(-1);
  const pos = [];
  for (let k = 0; k < used.length; k++) {
    if (!used[k]) continue;
    front[k] = back[k] = pos.length / 3;
    pos.push(X[k], Y[k], Z[k]);
    if (!edge[k]) {
      back[k] = pos.length / 3;
      pos.push(X[k], Y[k], -Z[k]);
    }
  }
  const idx = [];
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const c = [a, a + 1, a + nx + 1, a + nx];
      if (!c.some((k) => D[k] > 0)) continue;
      const f = c.map((k) => front[k]);
      const r = c.map((k) => back[k]);
      idx.push(f[0], f[1], f[2], f[0], f[2], f[3], r[0], r[2], r[1], r[0], r[3], r[2]);
    }
  }
  const position = new Float32Array(pos);
  const index = new Uint32Array(idx);
  // smooth normals: every triangle's, weighted by its area
  const normal = new Float32Array(pos.length);
  for (let t = 0; t < index.length; t += 3) {
    const [p, q, r] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const ux = position[q] - position[p];
    const uy = position[q + 1] - position[p + 1];
    const uz = position[q + 2] - position[p + 2];
    const vx = position[r] - position[p];
    const vy = position[r + 1] - position[p + 1];
    const vz = position[r + 2] - position[p + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const o of [p, q, r]) for (let m = 0; m < 3; m++) normal[o + m] += n[m];
  }
  for (let o = 0; o < normal.length; o += 3) {
    const l = Math.hypot(normal[o], normal[o + 1], normal[o + 2]) || 1;
    normal[o] /= l;
    normal[o + 1] /= l;
    normal[o + 2] /= l;
  }
  return { position, normal, index };
}
