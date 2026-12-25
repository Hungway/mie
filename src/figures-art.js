// 人影: the two under the tree, hand in hand, seen from a little behind (figures.js puts them in the
// scene). He looks to the right, his glasses showing; she looks straight ahead. The outlines are
// smoothed paths (figures-traced.js), in winter clothes: his short down jacket and wide trousers,
// her knee-length coat and wide trousers.
//
// While the fireworks show plays he tips his head back a little (show), then lowers it (rest); she
// stands still, looking ahead (owner's choice):
//   body        everything else that stays still
//   arms        their outer arms, hanging at their sides: hers clear of the coat, his mostly behind
//               his back
//   hisUpper    his jacket from the chest up: his chest lifts a little as he looks up (two shapes,
//               rest and show, the one becoming the other)
//   hisNeck     his neck; it bends back a little about its root
//   hisHead     his head, cut under the jaw and at the nape; it nods about the base of the skull,
//               carried along by the neck
//   herUpper    her neck, shoulders, arm and coat down to the hips
//   herHead     her head, seen straight from behind
// His neck reaches up behind the head, so a lifted chin shows more throat and no gap.
// A shape that becomes another is kept as two signed distance fields; the outline in between is
// where their mix is zero, so every frame has one clean edge and nothing doubled or see-through.
// Units are centimetres, y up, x to the right on screen, the origin on the ground between the two.
// Paths are SVG path data (absolute M L C Z).
import { TRACED } from './figures-traced.js';

const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
const deg = (d) => (d * Math.PI) / 180;

export function parsePath(d) {
  const out = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m;
  while ((m = re.exec(d))) out.push([m[1]].concat((m[2].match(NUM) || []).map(Number)));
  return out;
}

export function tracePath(ctx, cmds) {
  for (const c of cmds) {
    if (c[0] === 'M') ctx.moveTo(c[1], c[2]);
    else if (c[0] === 'L') for (let i = 1; i < c.length; i += 2) ctx.lineTo(c[i], c[i + 1]);
    else if (c[0] === 'C') for (let i = 1; i < c.length; i += 6) ctx.bezierCurveTo(c[i], c[i + 1], c[i + 2], c[i + 3], c[i + 4], c[i + 5]);
    else if (c[0] === 'Z') ctx.closePath();
  }
}

// A layer's contours come from one traced mask, so they never cross: an outline and the holes in
// it (the gaps between the legs, closed below by the shoes), filled even-odd in one path.
function fill(ctx, parts) {
  ctx.beginPath();
  for (const p of parts) tracePath(ctx, p);
  ctx.fill('evenodd');
}

// How far he looks up for the fireworks (radians, counter-clockwise = the face up, as he faces
// right): the neck bends at its root, the head nods on top of it, about 12 degrees in all.
const HIS_LOOK = { neck: deg(4.5), head: deg(7.5) };
// where their feet are on the ground (cm across), for the shadows
const FEET = [
  [-55, -20],
  [14, 42],
];
// signed distance fields: stored as 0.5 - d / (2 R) in a byte (d in cm, positive outside)
export const SDF_R = 8;
export const LAYER_ORDER = ['body', 'arms', 'hisUpper', 'hisNeck', 'hisHead', 'herUpper', 'herHead'];

// A head on a neck: the neck turns by n about its root, the head by h more about the base of the
// skull, which the neck carries along. As one pose about the base of the skull: turn by n + h, then
// move by where the neck took that point.
function onNeck(neckPivot, headPivot, n, h) {
  const c = Math.cos(n);
  const s = Math.sin(n);
  const vx = headPivot[0] - neckPivot[0];
  const vy = headPivot[1] - neckPivot[1];
  return { a: n + h, dx: neckPivot[0] + c * vx - s * vy - headPivot[0], dy: neckPivot[1] + s * vx + c * vy - headPivot[1] };
}

// A layer that becomes another shape has its rest shape (parts) and its show shape (partsShow); rest
// and show are a layer's poses: turn by a about pivot, then move by dx, dy.
function layers() {
  const T = TRACED.a2;
  const parts = (list) => list.map(parsePath);
  const still = { a: 0 };
  const fixed = (list) => ({ parts: parts(list), pivot: [0, 0], rest: still, show: still });
  return {
    body: fixed(T.body),
    arms: fixed(T.arms),
    hisUpper: { ...fixed(T.hisUpper), partsShow: parts(T.hisUpperUp) },
    hisNeck: { parts: parts(T.hisNeck), pivot: T.hisNeckPivot, rest: still, show: { a: HIS_LOOK.neck } },
    hisHead: { parts: parts(T.hisHead), pivot: T.hisPivot, rest: still, show: onNeck(T.hisNeckPivot, T.hisPivot, HIS_LOOK.neck, HIS_LOOK.head) },
    herUpper: fixed(T.herUpper),
    herHead: fixed(T.herHead),
  };
}

// a layer's pose at t (0 rest .. 1 show)
export function poseAt(L, t) {
  const mix = (key) => {
    const r = L.rest[key] || 0;
    return r + ((L.show[key] || 0) - r) * t;
  };
  return { a: mix('a'), dx: mix('dx'), dy: mix('dy') };
}

function posed(cmds, pivot, P) {
  const c = Math.cos(P.a);
  const s = Math.sin(P.a);
  return cmds.map((cmd) => {
    const out = [cmd[0]];
    for (let i = 1; i < cmd.length; i += 2) {
      const x = cmd[i] - pivot[0];
      const y = cmd[i + 1] - pivot[1];
      out.push(pivot[0] + c * x - s * y + P.dx, pivot[1] + s * x + c * y + P.dy);
    }
    return out;
  });
}

// all the shapes a layer has
const shapesOf = (L) => L.parts.concat(L.partsShow || []);

// every shape at rest, as one list of parts per layer (figures-solid.js)
export const restShapes = () => {
  const L = layers();
  return LAYER_ORDER.map((n) => L[n].parts);
};

// Bounding box [x0, y0, x1, y1] of a list of paths (control points included, so it is generous).
export function bounds(parts, pad = 0) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const cmds of parts) {
    for (const c of cmds) {
      for (let i = 1; i < c.length; i += 2) {
        x0 = Math.min(x0, c[i]);
        x1 = Math.max(x1, c[i]);
        y0 = Math.min(y0, c[i + 1]);
        y1 = Math.max(y1, c[i + 1]);
      }
    }
  }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

// ---------------------------------------------------------------- signed distance fields
const INF = 1e20;

// One line of the squared distance transform (Felzenszwalb and Huttenlocher: the lower envelope of
// parabolas), in place: g[off], g[off + step], ... (n values); f, v, z are scratch.
function edtLine(g, off, step, n, f, v, z) {
  for (let q = 0; q < n; q++) f[q] = g[off + q * step];
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let r = v[k];
    let s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r));
    while (s <= z[k]) {
      k--;
      r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r));
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    g[off + q * step] = (q - r) * (q - r) + f[r];
  }
}

function edt(g, w, h) {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) edtLine(g, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) edtLine(g, y * w, 1, w, f, v, z);
}

// Signed distance (pixels, positive outside) from a coverage image (0..1; an edge pixel's coverage
// places the edge within it).
export function signedDistance(a, w, h) {
  const out = new Float64Array(w * h);
  const inn = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const c = a[i];
    out[i] = c >= 1 ? 0 : c <= 0 ? INF : Math.pow(Math.max(0, 0.5 - c), 2);
    inn[i] = c >= 1 ? INF : c <= 0 ? 0 : Math.pow(Math.max(0, c - 0.5), 2);
  }
  edt(out, w, h);
  edt(inn, w, h);
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]);
  return d;
}

// The coverage of some layers' parts drawn into a w x h image, sx, sy pixels per cm, the box's top left at
// the image's top left.
export function coverage(layers, box, w, h, sx, sy) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(sx, 0, 0, -sy, -box[0] * sx, box[3] * sy);
  ctx.fillStyle = '#fff';
  for (const parts of layers) fill(ctx, parts);
  const data = ctx.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = data[i * 4 + 3] / 255;
  return a;
}

// The layers drawn into one atlas as signed distance fields (opaque, so no premultiplied edges):
// rest in green, show in blue (the same where a layer keeps its shape). px: pixels per cm (the hair carries fine detail). Returns
// { canvas, layers, bounds, feet } with each layer's box (cm), cell (uv in the atlas, v up), pivot,
// rest, show and morph (two shapes).
export function buildAtlas(px = 4) {
  const L = layers();
  const GUT = 24; // pixels between cells (the small mip levels must not bleed across)
  const ALIGN = 32;
  const W = 1024;
  const cells = LAYER_ORDER.map((name) => {
    const layer = L[name];
    const box = bounds(shapesOf(layer), SDF_R);
    const w = Math.ceil(((box[2] - box[0]) * px) / ALIGN) * ALIGN;
    const h = Math.ceil(((box[3] - box[1]) * px) / ALIGN) * ALIGN;
    return { name, layer, box, w, h };
  });
  // shelf packing, tallest first
  let x = GUT;
  let y = GUT;
  let rowH = 0;
  for (const c of cells.slice().sort((a, b) => b.h - a.h)) {
    if (x + c.w + GUT > W) {
      x = GUT;
      y += rowH + GUT;
      rowH = 0;
    }
    c.x = x;
    c.y = y;
    x += c.w + GUT;
    rowH = Math.max(rowH, c.h);
  }
  let H = 64;
  while (H < y + rowH + GUT) H *= 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const fields = [];
  const out = cells.map((c) => {
    // the cell's box fills it exactly (stretched a hair to the aligned size)
    const sx = c.w / (c.box[2] - c.box[0]);
    const sy = c.h / (c.box[3] - c.box[1]);
    const toByte = 255 / (2 * SDF_R * ((sx + sy) / 2));
    const enc = (parts) => {
      const d = signedDistance(coverage([parts], c.box, c.w, c.h, sx, sy), c.w, c.h);
      const b = new Uint8ClampedArray(d.length);
      for (let i = 0; i < d.length; i++) b[i] = Math.round(127.5 - d[i] * toByte);
      return b;
    };
    const g = enc(c.layer.parts);
    fields.push({ c, g, b: c.layer.partsShow ? enc(c.layer.partsShow) : g });
    return {
      name: c.name,
      box: c.box,
      cell: [c.x / W, 1 - (c.y + c.h) / H, c.w / W, c.h / H],
      pivot: c.layer.pivot,
      rest: c.layer.rest,
      show: c.layer.show,
      morph: !!c.layer.partsShow,
    };
  });
  for (const { c, g, b } of fields) {
    const img = ctx.getImageData(c.x, c.y, c.w, c.h);
    const d = img.data;
    for (let i = 0; i < c.w * c.h; i++) {
      d[i * 4 + 1] = g[i];
      d[i * 4 + 2] = b[i];
    }
    ctx.putImageData(img, c.x, c.y);
  }
  // the quad covers every pose (the heads turn through an arc, so a few steps of it), a little padded
  const posedParts = [];
  for (const c of cells) {
    for (let k = 0; k <= 1.0001; k += 0.125) {
      for (const p of shapesOf(c.layer)) posedParts.push(posed(p, c.layer.pivot, poseAt(c.layer, k)));
    }
  }
  const all = bounds(posedParts);
  const box = [all[0] - 4, -3, all[2] + 4, all[3] + 4];
  return { canvas, layers: out, bounds: box, feet: FEET };
}

// A layer that becomes another shape, part way (m) from rest to show, as a mask with px pixels per
// cm: for the lab page (the scene does the same in its shader).
const morphCache = new Map();
function morphMask(name, layer, m, px) {
  const key = name + ':' + px;
  let f = morphCache.get(key);
  if (!f) {
    const box = bounds(shapesOf(layer), SDF_R);
    const w = Math.ceil((box[2] - box[0]) * px);
    const h = Math.ceil((box[3] - box[1]) * px);
    const sd = (parts) => signedDistance(coverage([parts], box, w, h, px, px), w, h);
    f = { box, w, h, rest: sd(layer.parts), show: sd(layer.partsShow) };
    morphCache.set(key, f);
  }
  const cv = document.createElement('canvas');
  cv.width = f.w;
  cv.height = f.h;
  const c2 = cv.getContext('2d');
  const img = c2.createImageData(f.w, f.h);
  for (let i = 0; i < f.w * f.h; i++) {
    const d = f.rest[i] + (f.show[i] - f.rest[i]) * m;
    img.data[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - d)));
  }
  c2.putImageData(img, 0, 0);
  return { cv, box: f.box };
}

// The two drawn flat into a 2D context (cm, y up already set by the caller), in a pose between rest
// (k 0) and looking at the fireworks (k 1). For the lab page.
export function drawPose(ctx, k = 0) {
  const L = layers();
  const T = ctx.getTransform();
  const px = Math.round(Math.hypot(T.a, T.b) * 100) / 100;
  for (const name of LAYER_ORDER) {
    const layer = L[name];
    const P = poseAt(layer, k);
    const { pivot } = layer;
    ctx.save();
    ctx.translate(pivot[0] + P.dx, pivot[1] + P.dy);
    ctx.rotate(P.a);
    ctx.translate(-pivot[0], -pivot[1]);
    if (layer.partsShow && k > 0 && k < 1) {
      // the mask, coloured like the rest of the drawing
      const { cv, box } = morphMask(name, layer, k, px);
      const tint = document.createElement('canvas');
      tint.width = cv.width;
      tint.height = cv.height;
      const tc = tint.getContext('2d');
      tc.fillStyle = ctx.fillStyle;
      tc.fillRect(0, 0, cv.width, cv.height);
      tc.globalCompositeOperation = 'destination-in';
      tc.drawImage(cv, 0, 0);
      ctx.translate(box[0], box[3]);
      ctx.scale(1 / px, -1 / px);
      ctx.drawImage(tint, 0, 0);
    } else fill(ctx, layer.partsShow && k >= 1 ? layer.partsShow : layer.parts);
    ctx.restore();
  }
}

// The two looking up at the sky, filled as above (figures-act.js: how the act begins and ends).
export const showParts = (ctx) => drawPose(ctx, 1);
