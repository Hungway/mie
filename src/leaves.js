// Fallen leaves (落叶) on the galaxy floor around the tree.
//
// One instanced draw: every leaf is a small quad lying flat on the ground, so perspective
// flattens it, shaded in the fragment shader as an almond with a midrib and a tiny stem. The
// quad is fitted to the leaf on screen with a pixel of margin and every edge is filtered with
// screen-space derivatives; leaves too small to resolve lose their detail and keep a minimum
// footprint at the same total light, so they stay crisp without shimmer at any DPR.
//
// The leaves ride the floor's differential swirl and turn slowly; now and then one stirs in the
// breeze. They spiral in with the floor during the intro, lift and spread in scatter mode and
// settle back, and hop when the tap pulse passes. Colours come from palette slots 0-3 (gold,
// goldDeep, leaf, leafLite), so they follow the theme. Most are dim; the two halves of each
// leaf are folded a little along the midrib, so some catch the lantern light as they turn.
import * as THREE from 'three';
import { RNG } from './util.js';

export const LEAF_COUNT = 4200; // at density 1; the quality tier's density scales it

// Relative number of leaves per unit of floor area at radius r: a heap around the roots, a
// carpet under the crown, a sprinkle out to the rim of the floor.
function areal(r) {
  return 0.05 + Math.exp(-(r - 0.6) / 2.3) + 0.26 * Math.exp(-(r - 0.6) / 7.0);
}

export function generateLeaves({ seed = 2208, density = 1 } = {}) {
  const rng = new RNG(seed);
  const n = Math.max(0, Math.round(LEAF_COUNT * density));
  const g = new Float32Array(n * 4);
  const h = new Float32Array(n * 4);
  const k = new Float32Array(n * 4);
  const R0 = 0.62;
  const R1 = 12.6;
  const top = areal(R0);
  for (let i = 0; i < n; i++) {
    let r;
    do r = Math.sqrt(R0 * R0 + rng.next() * (R1 * R1 - R0 * R0));
    while (rng.next() * top > areal(r));
    let th;
    if (rng.chance(0.3)) {
      // drifted into the galaxy arms (same spiral as the floor)
      const arm = rng.int(3);
      th = arm * ((Math.PI * 2) / 3) + Math.log(r) * 2.1 + rng.normal() * (0.22 + 0.02 * r);
    } else {
      th = rng.range(0, Math.PI * 2);
    }
    const size = rng.range(0.075, 0.125) * (rng.chance(0.08) ? 1.3 : 1) * (1 + 0.012 * r);
    g.set([Math.cos(th) * r, Math.sin(th) * r, rng.range(0, Math.PI * 2), size], i * 4);
    const tone = Math.pow(rng.next(), 1.2);
    const turn = (rng.chance(0.5) ? 1 : -1) * rng.range(0.008, 0.045);
    const glint = rng.chance(0.14) ? rng.range(0.6, 1.0) : rng.range(0.0, 0.12);
    h.set([rng.next(), tone, turn, glint], i * 4);
    const fall = Math.max(0.45, 1.06 - 0.045 * r);
    // brightness: most leaves dim, a few bright
    const gain = (0.06 + 0.16 * Math.pow(rng.next(), 2)) * fall;
    k.set([rng.range(0.33, 0.45), rng.range(-1, 1) * 0.09, gain, rng.chance(0.3) ? 1 : 0], i * 4);
  }
  return { g, h, k, count: n };
}

export function leafGeometry(data) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('aG', new THREE.InstancedBufferAttribute(data.g, 4));
  geo.setAttribute('aH', new THREE.InstancedBufferAttribute(data.h, 4));
  geo.setAttribute('aK', new THREE.InstancedBufferAttribute(data.k, 4));
  geo.instanceCount = data.count;
  return geo;
}

export const LEAF_VS = /* glsl */ `
uniform float u_time;
uniform float u_diskIn;
uniform float u_scatter;
uniform float u_wind;
uniform vec2 u_res;
uniform vec3 u_pal[6];
uniform vec4 u_pulse;

attribute vec4 aG; // ground x, z, yaw, half length
attribute vec4 aH; // seed, tone, own turn (rad/s), glint
attribute vec4 aK; // half width (in half lengths), midrib bow, gain, stirs in the breeze

varying vec2 vUv;    // leaf space in half lengths: x from the base (-1) to the tip (+1), y across
varying vec3 vColA;  // the two halves, either side of the midrib
varying vec3 vColB;
varying vec3 vRimA;  // light caught by the edge of each half
varying vec3 vRimB;
varying vec3 vRib;   // midrib and stem
varying vec3 vShape; // half width, bow, detail

#define HIDE { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
// dim gold turns grey-beige on screen; a little more saturation keeps it gold
vec3 richer(vec3 c, float k) {
  return max(mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, k), 0.0);
}

void main() {
  float seed = aH.x;
  float k = u_diskIn;
  float vis = smoothstep(0.1 + 0.4 * seed, 0.55 + 0.4 * seed, k);
  if (vis <= 0.001) HIDE

  // ride the floor: the same differential swirl and intro inflow as the galaxy disk
  vec2 g = aG.xy;
  float r = length(g);
  float swirl = u_time * 0.075 / (0.55 + r * 0.16) + (1.0 - k) * 2.8;
  vec2 xz = rot2(g * mix(2.3, 1.0, k), swirl);
  vec3 c = vec3(xz.x, 0.008 + 0.006 * seed, xz.y);
  float yaw = aG.z + swirl + u_time * aH.z;
  // fallen leaves never lie quite flat: one side a little raised
  float pitch = (fract(seed * 57.1) - 0.5) * 0.2;
  float roll = (fract(seed * 41.3) - 0.5) * 0.6;

  // now and then a leaf stirs in the breeze: lifts a little, tips, and settles turned a bit
  if (aK.w > 0.5) {
    float period = 16.0 + 30.0 * fract(seed * 7.13);
    float tt = u_time + seed * 113.0;
    float cyc = floor(tt / period);
    float x = (tt - cyc * period) / 2.2;
    float xs = clamp(x, 0.0, 1.0);
    float dir = fract(seed * 3.7) < 0.5 ? -1.0 : 1.0;
    yaw += (cyc + xs * xs * (3.0 - 2.0 * xs)) * 0.6 * dir;
    if (x < 1.0) {
      float amp = 0.45 + 0.55 * u_wind;
      float b = sin(3.14159 * x);
      c.y += b * b * 0.08 * amp;
      pitch += sin(6.28318 * x) * 0.45 * amp;
      roll += b * 0.4 * amp * dir;
    }
  }

  // scatter: most leaves take to the air with everything else, tumble, and settle back
  float m = 0.0;
  if (u_scatter > 0.001) {
    float h1 = fract(seed * 13.17);
    float h2 = fract(seed * 29.31);
    m = smoothstep(0.0, 1.0, clamp(u_scatter * 1.25 - h1 * 0.25, 0.0, 1.0)) * step(0.28, fract(seed * 5.71));
    float ang = atan(xz.y, xz.x) + u_time * 0.03 + h2;
    float rs = 2.0 + r * 0.8 + h2 * 2.0; // within the scattered galaxy
    vec3 s = vec3(cos(ang) * rs, 0.9 + 7.0 * pow(h1, 1.5) + 0.3 * sin(u_time * 0.55 + seed * 40.0), sin(ang) * rs);
    c = mix(c, s, m);
    c.xz = rot2(c.xz, sin(m * 3.14159) * 1.2);
    pitch += m * 1.3 * sin(u_time * (0.45 + 0.6 * h1) + seed * 31.0);
    roll += m * 1.5 * sin(u_time * (0.35 + 0.5 * h2) + seed * 17.0);
    yaw += m * 1.6 * sin(u_time * 0.21 + seed * 9.0);
  }

  // tap pulse: pushed out, a small hop and a flash
  float boost = 0.0;
  if (u_pulse.w >= 0.0) {
    vec3 d = c - u_pulse.xyz;
    float dist = length(d);
    float band = exp(-pow((dist - u_pulse.w * 9.0) * 1.1, 2.0)) * exp(-u_pulse.w * 1.4);
    c.xz += d.xz / max(length(d.xz), 1e-3) * band * 0.22;
    c.y += band * 0.14;
    pitch += band * (fract(seed * 9.7) - 0.5) * 1.6;
    roll += band * 0.7;
    boost = band * 1.4;
  }

  // leaf frame: along the midrib, across it, and the normal
  vec3 ax = vec3(cos(yaw), 0.0, sin(yaw));
  vec3 sd = vec3(-sin(yaw), 0.0, cos(yaw));
  float cp = cos(pitch);
  float sp = sin(pitch);
  vec3 ax2 = ax * cp + vec3(0.0, sp, 0.0);
  vec3 nr2 = vec3(0.0, cp, 0.0) - ax * sp;
  float cr = cos(roll);
  float sr = sin(roll);
  vec3 sd2 = sd * cr + nr2 * sr;
  vec3 nr3 = nr2 * cr - sd * sr;

  // footprint on screen: pixels per half length along and across the leaf
  float L = aG.w;
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c0 = mvp * vec4(c, 1.0);
  if (c0.w < 0.2) HIDE
  vec2 hres = 0.5 * u_res;
  vec2 s0 = c0.xy / c0.w * hres;
  vec4 c1 = mvp * vec4(c + ax2 * L, 1.0);
  vec4 c2 = mvp * vec4(c + sd2 * L, 1.0);
  vec2 su = c1.xy / c1.w * hres - s0;
  vec2 sv = c2.xy / c2.w * hres - s0;
  // a leaf smaller than a few pixels is drawn at that size with the same total light
  float grow = max(1.0, 1.6 / max(max(length(su), length(sv)), 1e-3));
  L *= grow;
  su *= grow;
  sv *= grow;
  float lu = max(length(su), 1e-3);
  float lv = max(length(sv), 1e-3);
  float det = max(abs(su.x * sv.y - su.y * sv.x), 1e-3);
  float W = aK.x;
  float lenPx = 2.0 * lu;
  float widePx = 2.0 * W * det / lu;
  float detail = smoothstep(7.0, 14.0, lenPx) * smoothstep(1.8, 4.0, widePx);

  // quad corners in leaf space, with 1.2 px of margin for the filtered edges
  float mu = min(1.2 * lv / det, 1.5);
  float mv = min(1.2 * lu / det, 1.5);
  float bow = aK.y;
  float u = position.x < 0.0 ? -1.34 - mu : 1.0 + mu;
  float v = position.y * (W + abs(bow) + 0.04 + mv);
  gl_Position = mvp * vec4(c + (ax2 * u + sd2 * v) * L, 1.0);
  vUv = vec2(u, v);

  // Light from the lantern-lit crown. The leaf is folded a little along the midrib, so each
  // half has its own normal: usually one half and its edge catch a gold sheen while the other
  // stays deep, and the sheen moves as the leaf turns and the view orbits.
  vec3 V = normalize(cameraPosition - c);
  if (dot(nr3, V) < 0.0) nr3 = -nr3;
  vec3 Ld = normalize(vec3(0.0, 6.0, 0.0) - c);
  vec3 Hv = normalize(Ld + V);
  float fold = 0.3 + 0.25 * fract(seed * 23.1);
  vec3 nA = nr3 * cos(fold) - sd2 * sin(fold);
  vec3 nB = nr3 * cos(fold) + sd2 * sin(fold);
  float hA = clamp(dot(nA, Hv), 0.0, 1.0);
  float hB = clamp(dot(nB, Hv), 0.0, 1.0);
  float sA = pow(hA, 10.0);
  float sB = pow(hB, 10.0);
  float gA = pow(hA, 90.0);
  float gB = pow(hB, 90.0);

  float tone = aH.y;
  vec3 base = tone < 0.55 ? mix(u_pal[1], u_pal[2], tone / 0.55) : mix(u_pal[2], u_pal[0], (tone - 0.55) / 0.45);
  vec3 deep = richer(base, 1.3) * (0.5 + 0.5 * clamp(dot(nr3, Ld), 0.0, 1.0));
  vec3 gilt = richer(mix(u_pal[0], u_pal[3], 0.25 + 0.3 * smoothstep(0.85, 1.0, tone)), 1.25);
  float haze = mix(1.1, 0.68, clamp((c0.w - 10.0) / 30.0, 0.0, 1.0));
  // the far side of the floor stays quiet, so the tree keeps the eye
  float far = 1.0 - 0.6 * smoothstep(1.05, 1.55, c0.w / length(cameraPosition - vec3(0.0, 4.8, 0.0)));
  // airborne leaves that drift right up to the lens would be huge: let them fade there
  far *= mix(1.0, smoothstep(5.0, 10.0, c0.w), m);
  float light = vis * haze * far / (grow * grow);
  float gain = aK.z * light * (1.0 + boost);
  float glint = aH.w * 1.6 * light;
  vColA = (deep * 0.36 + gilt * sA * 1.05) * gain + gilt * gA * glint;
  vColB = (deep * 0.36 + gilt * sB * 1.05) * gain + gilt * gB * glint;
  vRimA = gilt * (0.1 + 2.2 * sA) * gain;
  vRimB = gilt * (0.1 + 2.2 * sB) * gain;
  vRib = gilt * gain * 1.25 * detail;
  vShape = vec3(W, bow, detail);
}
`;

export const LEAF_FS = /* glsl */ `
uniform float u_dpr;
varying vec2 vUv;
varying vec3 vColA;
varying vec3 vColB;
varying vec3 vRimA;
varying vec3 vRimB;
varying vec3 vRib;
varying vec3 vShape;

// A line of half width hw (leaf units) at distance d, drawn at least a pixel wide with the same light.
float hairline(float d, float hw, float px) {
  float w = hw / px;
  float wd = max(w, 0.5);
  return clamp(wd + 0.5 - d / px, 0.0, 1.0) * (w / wd);
}

void main() {
  float u = vUv.x;
  float W = vShape.x;
  float v = vUv.y - vShape.y * (1.0 - u * u); // the midrib bows a little
  vec2 du = vec2(dFdx(u), dFdy(u));
  vec2 dv = vec2(dFdx(v), dFdy(v));
  float pu = max(length(du), 1e-6);
  float pv = max(length(dv), 1e-6);

  // almond outline: rounded base at u = -1, a drawn-out point at the tip u = +1
  float t = clamp(u, -0.999, 0.999);
  float w = W * 0.884 * pow(1.0 - t, 1.2) * pow(1.0 + t, 0.55);
  float f1 = abs(v) - w;
  float f2 = abs(u) - 1.0;
  float dist;
  if (f1 > f2) {
    float dw = clamp(w * (0.55 / (1.0 + t) - 1.2 / (1.0 - t)), -6.0, 6.0);
    dist = f1 / max(length(sign(v) * dv - dw * du), 1e-6);
  } else {
    dist = f2 / pu;
  }
  float cov = clamp(0.5 - dist, 0.0, 1.0);

  // two halves folded along the midrib, a little brighter towards it
  float detail = vShape.z;
  float side = mix(0.5, clamp(0.5 + v / pv, 0.0, 1.0), detail);
  float shade = 0.8 + 0.3 * (1.0 - clamp(abs(v) / max(w, 1e-3), 0.0, 1.0));
  vec3 body = mix(vColB, vColA, side) * mix(1.0, shade, detail);
  // a fine line of light along the edge (strong on the half that catches the sheen)
  float rim = cov * clamp(1.0 + dist / max(0.85 * u_dpr, 1.0), 0.0, 1.0) * mix(0.35, 1.0, detail);
  vec3 rimCol = mix(vRimB, vRimA, side);

  float rib = hairline(abs(v), 0.03 - 0.008 * (u + 1.0), pv) * (1.0 - smoothstep(0.55, 0.92, u)) * cov;
  float stem = hairline(abs(v), 0.022, pv) * clamp(0.5 + (u + 1.3) / pu, 0.0, 1.0) * clamp(0.5 - (u + 0.96) / pu, 0.0, 1.0);

  vec3 col = body * cov + rimCol * rim + vRib * (rib + stem);
  if (col.r + col.g + col.b < 1e-4) discard;
  gl_FragColor = vec4(col, 1.0);
}
`;
