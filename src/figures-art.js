// 人影: the two under the tree, hand in hand, seen from a little behind (figures.js puts them in the
// scene). He looks ahead, his glasses showing; she looks down at their hands. The outlines are
// smoothed paths (figures-traced.js), in winter clothes: his short down jacket and wide trousers,
// her knee-length coat and wide trousers.
//
// While the fireworks show plays both look up at the sky to the right (show), then back (rest):
//   body        everything that stays still
//   hisUpper    his jacket from the chest up: his chest lifts a little as he looks up (two shapes,
//               rest and show, the one becoming the other)
//   hisNeck     his neck; it bends back a little about its root
//   hisHead     his head, cut under the jaw and at the nape; it nods about the base of the skull,
//               carried along by the neck
//   herUpper    her neck, shoulders, arm and coat down to the hips: she turns her upper body to the
//               fireworks, her shoulders squared to us
//   herHead     her head: turned right and tipped back a little for the fireworks, the same hair and
//               the same size (the shapes are kept upright on the head at rest, so the head in
//               between is a whole head; the layer tips it and carries it across while she turns)
// Her turn goes through three keys (figures-traced.js herTurn): at rest, halfway the back of her
// head straight on as she looks up, at the end her face turned right. Each half takes half the time,
// eased so that the outline moves on through the middle key at the same speed (k).
// The necks reach up behind the heads, so a lifted chin shows more throat and no gap.
// A shape that becomes another is kept as signed distance fields (two, or three with a middle key);
// the outline in between is where their mix is zero, so every frame has one clean edge and nothing
// doubled or see-through.
// Units are centimetres, y up, x to the right on screen, the origin on the ground between the two.
// Paths are SVG path data (absolute M L C Z).
import { TRACED } from './figures-traced.js';

const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
const deg = (d) => (d * Math.PI) / 180;

function parse(d) {
  const out = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m;
  while ((m = re.exec(d))) out.push([m[1]].concat((m[2].match(NUM) || []).map(Number)));
  return out;
}

function tracePath(ctx, cmds) {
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
// right): the neck bends at its root, the head nods on top of it, about 16 degrees in all.
const HIS_LOOK = { neck: deg(6), head: deg(10) };
// where their feet are on the ground (cm across), for the shadows
const FEET = [
  [-55, -20],
  [14, 42],
];
// signed distance fields: stored as 0.5 - d / (2 R) in a byte (d in cm, positive outside)
export const SDF_R = 4;
export const LAYER_ORDER = ['body', 'hisUpper', 'hisNeck', 'hisHead', 'herUpper', 'herHead'];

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

// A layer that becomes another shape has its rest shape (parts), its show shape (partsShow) and,
// for her, the shape half way (partsMid), each with the layer's pose for it (rest, mid, show:
// turn by a about pivot, then move by dx, dy). The shapes are kept on the rest shape, so the outline
// in between is one whole shape; the pose carries it to where it is. morph: which clock takes it
// from rest to show: 'look' (his, with his head) or 'turn' (hers; figures.js). k: how the two halves
// of a three-shape turn share the time (keyAt).
function layers() {
  const T = TRACED.a2;
  const turn = T.herTurn;
  const parts = (list) => list.map(parse);
  const still = { a: 0 };
  const keyPose = (q) => ({ a: deg(q.a), dx: q.dx, dy: q.dy });
  // a shape where it is -> kept on the head at rest (the pose undone)
  const kept = (list, q) => {
    const P = keyPose(q);
    return parts(list).map((c) => posed(c, [turn.pivot[0] + P.dx, turn.pivot[1] + P.dy], { a: -P.a, dx: -P.dx, dy: -P.dy }));
  };
  const [half, end] = turn.keys;
  const herUpper = {
    parts: parts(T.herUpper),
    partsMid: parts(T[half.upper]),
    partsShow: parts(T[end.upper]),
    morph: 'turn',
    k: turn.k,
    pivot: [0, 0],
    rest: still,
    mid: still,
    show: still,
  };
  const herHead = {
    parts: parts(T.herHead),
    partsMid: kept(T[half.head], half),
    partsShow: kept(T[end.head], end),
    morph: 'turn',
    k: turn.k,
    swell: 0.3,
    pivot: turn.pivot,
    rest: still,
    mid: keyPose(half),
    show: keyPose(end),
  };
  return {
    body: { parts: parts(T.body), pivot: [0, 0], rest: still, show: still },
    hisUpper: { parts: parts(T.hisUpper), partsShow: parts(T.hisUpperUp), morph: 'look', pivot: [0, 0], rest: still, show: still },
    hisNeck: { parts: parts(T.hisNeck), pivot: T.hisNeckPivot, rest: still, show: { a: HIS_LOOK.neck } },
    hisHead: { parts: parts(T.hisHead), pivot: T.hisPivot, rest: still, show: onNeck(T.hisNeckPivot, T.hisPivot, HIS_LOOK.neck, HIS_LOOK.head) },
    herUpper,
    herHead,
  };
}

// Where a layer is at t (0 rest .. 1 show): between which two of its shapes (0 rest, 1 mid, 2
// show) and how far (u). With three, the mid shape comes at t = 0.5 and each half eases so that
// the outline moves on at the same speed through it: k > 0 when the first half has further to go.
export function keyAt(L, t) {
  if (!L.mid) return { a: 0, b: 2, u: t };
  const f = (u) => u * (1 + L.k * (1 - u));
  return t < 0.5 ? { a: 0, b: 1, u: f(2 * t) } : { a: 1, b: 2, u: f(2 * t - 1) };
}

// The weights of the distance fields at t, as stored (red: mid, green: rest, blue: show).
export function mixAt(L, t) {
  const { a, b, u } = keyAt(L, t);
  const w = [0, 0, 0];
  const ch = [1, 0, 2];
  w[ch[a]] += 1 - u;
  w[ch[b]] += u;
  return w;
}

// A mix of distance fields is a little smaller than either shape part way (where the two differ);
// a layer with a swell (cm) is grown by that much half way between two shapes, by nothing at each.
export function swellAt(L, t) {
  const { u } = keyAt(L, t);
  return (L.swell || 0) * 4 * u * (1 - u);
}

// a layer's pose at t (0 rest .. 1 show)
export function poseAt(L, t) {
  const { a, b, u } = keyAt(L, t);
  const P = [L.rest, L.mid, L.show];
  const mix = (key) => {
    const r = P[a][key] || 0;
    return r + ((P[b][key] || 0) - r) * u;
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
const shapesOf = (L) => L.parts.concat(L.partsMid || [], L.partsShow || []);

// Bounding box [x0, y0, x1, y1] of a list of paths (control points included, so it is generous).
function bounds(parts, pad = 0) {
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
function signedDistance(a, w, h) {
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

// The coverage of some parts drawn into a w x h image, sx, sy pixels per cm, the box's top left at
// the image's top left.
function coverage(parts, box, w, h, sx, sy) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.setTransform(sx, 0, 0, -sy, -box[0] * sx, box[3] * sy);
  ctx.fillStyle = '#fff';
  fill(ctx, parts);
  const data = ctx.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = data[i * 4 + 3] / 255;
  return a;
}

// The layers drawn into one atlas (opaque, so no premultiplied edges): a still or turning layer's
// coverage in the red channel; a layer that becomes other shapes has them as signed distance
// fields, rest in green, show in blue, the one half way (if any) in red. px: pixels per cm (the
// hair carries fine detail). Returns { canvas, layers, bounds, feet } with each layer's box (cm),
// cell (uv in the atlas, v up), pivot, rest, mid, show, k, morph and swell.
export function buildAtlas(px = 4) {
  const L = layers();
  const GUT = 24; // pixels between cells (the small mip levels must not bleed across)
  const ALIGN = 32;
  const W = 1024;
  const cells = LAYER_ORDER.map((name) => {
    const layer = L[name];
    const two = !!layer.partsShow;
    const box = bounds(shapesOf(layer), two ? SDF_R : 2);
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
  ctx.fillStyle = '#f00';
  const fields = [];
  const out = cells.map((c) => {
    // the cell's box fills it exactly (stretched a hair to the aligned size)
    const sx = c.w / (c.box[2] - c.box[0]);
    const sy = c.h / (c.box[3] - c.box[1]);
    if (c.layer.partsShow) {
      const toByte = 255 / (2 * SDF_R * ((sx + sy) / 2));
      const enc = (parts) => {
        const d = signedDistance(coverage(parts, c.box, c.w, c.h, sx, sy), c.w, c.h);
        const b = new Uint8ClampedArray(d.length);
        for (let i = 0; i < d.length; i++) b[i] = Math.round(127.5 - d[i] * toByte);
        return b;
      };
      fields.push({ c, g: enc(c.layer.parts), b: enc(c.layer.partsShow), r: c.layer.partsMid ? enc(c.layer.partsMid) : null });
    } else {
      ctx.setTransform(sx, 0, 0, -sy, c.x - c.box[0] * sx, c.y + c.box[3] * sy);
      fill(ctx, c.layer.parts);
    }
    return {
      name: c.name,
      box: c.box,
      cell: [c.x / W, 1 - (c.y + c.h) / H, c.w / W, c.h / H],
      pivot: c.layer.pivot,
      rest: c.layer.rest,
      show: c.layer.show,
      mid: c.layer.mid || null,
      k: c.layer.k || 0,
      morph: c.layer.morph || null,
      swell: c.layer.swell || 0,
    };
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const { c, g, b, r } of fields) {
    const img = ctx.getImageData(c.x, c.y, c.w, c.h);
    const d = img.data;
    for (let i = 0; i < c.w * c.h; i++) {
      if (r) d[i * 4] = r[i];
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

// A layer that becomes other shapes, part way (m) from rest to show, as a mask with px pixels per
// cm: for the lab page (the scene does the same in its shader).
const morphCache = new Map();
function morphMask(name, layer, m, px) {
  const key = name + ':' + px;
  let f = morphCache.get(key);
  if (!f) {
    const box = bounds(shapesOf(layer), SDF_R);
    const w = Math.ceil((box[2] - box[0]) * px);
    const h = Math.ceil((box[3] - box[1]) * px);
    const sd = (parts) => signedDistance(coverage(parts, box, w, h, px, px), w, h);
    f = { box, w, h, d: [layer.partsMid ? sd(layer.partsMid) : null, sd(layer.parts), sd(layer.partsShow)] };
    morphCache.set(key, f);
  }
  const cv = document.createElement('canvas');
  cv.width = f.w;
  cv.height = f.h;
  const c2 = cv.getContext('2d');
  const img = c2.createImageData(f.w, f.h);
  const wt = mixAt(layer, m);
  const grow = swellAt(layer, m) * px;
  for (let i = 0; i < f.w * f.h; i++) {
    let d = -grow;
    for (let j = 0; j < 3; j++) if (wt[j]) d += wt[j] * f.d[j][i];
    img.data[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - d)));
  }
  c2.putImageData(img, 0, 0);
  return { cv, box: f.box };
}

// The two drawn flat into a 2D context (cm, y up already set by the caller), in a pose between rest
// (k 0) and looking at the fireworks (k 1), her upper body part way through its turn by m
// (default: k). For the lab page.
export function drawPose(ctx, k = 0, m = k) {
  const L = layers();
  const T = ctx.getTransform();
  const px = Math.round(Math.hypot(T.a, T.b) * 100) / 100;
  for (const name of LAYER_ORDER) {
    const layer = L[name];
    const t = layer.morph === 'turn' ? m : k;
    const P = poseAt(layer, t);
    const { pivot } = layer;
    ctx.save();
    ctx.translate(pivot[0] + P.dx, pivot[1] + P.dy);
    ctx.rotate(P.a);
    ctx.translate(-pivot[0], -pivot[1]);
    if (layer.partsShow && t > 0 && t < 1) {
      // the mask, coloured like the rest of the drawing
      const { cv, box } = morphMask(name, layer, t, px);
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
    } else fill(ctx, layer.partsShow && t >= 1 ? layer.partsShow : layer.parts);
    ctx.restore();
  }
}
