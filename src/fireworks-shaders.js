// GLSL for the fireworks layer (GLSL1 style; three.js upgrades it for WebGL2).
//
// Every vertex is one renderable sample of one spark. Its whole motion is analytic:
// linear drag + gravity,
//   p(t) = p0 + v0 (1 - e^-kt)/k - g (t/k - (1 - e^-kt)/k^2)
// so the CPU only writes launch data once and the GPU evaluates positions from u_time.
// Each sample is drawn as a tiny capsule between two points of the path (its own
// position and where the spark was a moment earlier): consecutive samples chain into
// a continuous trail while the core stays a crisp, pixel-size-aware line.
//
// Vertex layout (interleaved, 24 floats):
//   position  p0.xyz             burst / launch origin
//   aV        v0.xyz, k          initial velocity, drag   (text: glyph target, drag)
//   aC        rgb, life          linear HDR colour, burning time (s)
//   aM        mode, seed, i, n   behaviour, random seed, sample index, sample count
//   aP        trail, size, gs, flick
//   aX        mode specific (see below)
//   aT        t0                 birth time (s, relative to the layer epoch)
//
// Modes
//   0 STREAK     sliding samples t - i*dt;            aX = colour 2, colour-change time (w > 0)
//                                                    or residue droop (w < 0)
//   1 GLITTER    sample 0 = head, others = sparklets  aX = residue colour, residue gravity
//   2 STROBE     single blinking star                 aX = start, frequency, duty, -
//   3 TEXT       glyph spark                          aX = droop velocity, hold time
//   4 FLASH      soft burst flash sprite
//   5 CRACKLE    micro spark of a crackle pop
//   6 ROCKET     like GLITTER with a rocket envelope
//   7 CROSSETTE  STREAK that splits into four        aX = split velocity, +-split time

// Shared tail of the vertex shaders: projects pA (and pB) and sets up the capsule sprite.
// Expects pA, pB, cA, cB, size, lwA, lwB, head, haloAmp, cap, onTop and sprMax (flash sprite px cap).
const SEGMENT = /* glsl */ `
  if (cA.r + cA.g + cA.b + cB.r + cB.g + cB.b < 1e-4) HIDE

  vec4 clipA = projectionMatrix * modelViewMatrix * vec4(pA, 1.0);
  if (clipA.w < 0.1) HIDE
  float gain = u_gain;
  float px = size * u_pixelScale / clipA.w;

  if (cap > 2.5) {
    float spr = min(px, sprMax);
    gl_Position = clipA;
    gl_PointSize = spr;
    vColA = cA * gain;
    vColB = vColA;
    vSeg = vec4(0.0);
    vRad = vec4(0.0);
    vMisc = vec3(spr, cap, 0.0);
    return;
  }

  vec4 clipB = projectionMatrix * modelViewMatrix * vec4(pB, 1.0);
  vec2 hres = 0.5 * u_res;
  vec2 sA = clipA.xy / clipA.w * hres;
  vec2 sB = clipB.w > 0.1 ? clipB.xy / clipB.w * hres : sA;

  // Keep cores crisp: clamp the diameter, and fade (by area) instead of shrinking below
  // the minimum so distant sparks do not shimmer.
  if (px < u_px.x) {
    float f = px / u_px.x;
    gain *= f * f;
    px = u_px.x;
  }
  px = min(px, u_px.y);
  float rA = 0.5 * px;
  float hr = rA * 1.6 + 0.8 * u_px.w;
  float ext = haloAmp > 0.001 ? 1.9 * hr + 1.0 : max(rA * max(lwA, head), 0.5) + 1.5;
  vec2 d = sB - sA;
  float L = length(d);
  float maxL = max(u_px.z - 2.0 * ext, 0.0);
  if (L > maxL) {
    d *= maxL / L;
    sB = sA + d;
    L = maxL;
  }
  if (cap > 1.5) gain *= smoothstep(0.2, 1.2, L);
  vec2 c = 0.5 * (sA + sB);
  float spr = max(abs(d.x), abs(d.y)) + 2.0 * ext;
  // Text sparks stay where they are on screen but are never hidden behind the tree, so the
  // greeting stays readable.
  float zc = onTop > 0.5 ? -0.999 * clipA.w : clipA.z;
  gl_Position = vec4(c / hres * clipA.w, zc, clipA.w);
  gl_PointSize = spr;
  vSeg = vec4(sA - c, sB - c);
  vRad = vec4(rA * lwA, rA * lwB, hr, haloAmp);
  vColA = cA * gain;
  vColB = cB * gain;
  vMisc = vec3(spr, cap, head * rA);
`;

export const FW_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform vec2 u_res;
uniform float u_g;
uniform float u_gain;
uniform vec4 u_px; // min core px, max core px, max sprite px, dpr
// sky text colours of the current theme: main, highlight, ignition white, burnt-out ember.
// Themed glyph sparks carry (mix, gain, -1) in aC.rgb and are coloured from these, so the text
// follows a theme change at any stage.
uniform vec3 u_txA;
uniform vec3 u_txB;
uniform vec3 u_txHot;
uniform vec3 u_txEmber;

attribute vec4 aV;
attribute vec4 aC;
attribute vec4 aM;
attribute vec4 aP;
attribute vec4 aX;
attribute float aT;

varying vec3 vColA;
varying vec3 vColB;
varying vec4 vSeg;
varying vec4 vRad;
varying vec3 vMisc;

#define HIDE { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }

const float TEXT_FLY = 0.72;
const vec3 EMBER = vec3(1.0, 0.36, 0.08);
const vec3 HOT = vec3(1.0, 0.93, 0.8);

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 randDir(float s) {
  float z = hash11(s * 7.13 + 0.17) * 2.0 - 1.0;
  float a = hash11(s * 3.71 + 0.53) * 6.2831853;
  float r = sqrt(max(0.0, 1.0 - z * z));
  return vec3(r * cos(a), z, r * sin(a));
}

vec3 traj(vec3 p0, vec3 v0, float k, float gs, float t) {
  float a = (1.0 - exp(-k * t)) / k;
  return p0 + v0 * a - vec3(0.0, u_g * gs * (t - a) / k, 0.0);
}
vec3 trajVel(vec3 v0, float k, float gs, float t) {
  float e = exp(-k * t);
  return v0 * e - vec3(0.0, u_g * gs * (1.0 - e) / k, 0.0);
}

// Crossette children follow the parent until the split, then add their own kick.
// Drag is linear, so a child is simply the parent path plus a decaying offset.
vec3 starPos(float t, float cross) {
  vec3 p = traj(position, aV.xyz, aV.w, aP.z, t);
  float split = abs(aX.w);
  if (cross > 0.5 && t > split) {
    float k = aV.w;
    p += aX.xyz * (1.0 - exp(-k * (t - split))) / k;
  }
  return p;
}

float lum(vec3 c) {
  return dot(c, vec3(0.3333));
}

// Brightness envelope of a burning star.
float starEnv(float t, float life) {
  float x = clamp(t / life, 0.0, 1.0);
  return smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.78, 1.0, x)) * mix(1.05, 0.72, x);
}

// White-hot at ignition, main colour, then a dim ember as the star burns out.
vec3 starColor(vec3 base, float t, float life) {
  float x = clamp(t / life, 0.0, 1.0);
  float l = lum(base);
  vec3 c = mix(base, HOT * max(l * 1.3, 1.9), exp(-t * 7.5) * 0.9);
  c = mix(c, EMBER * l * 0.8, smoothstep(0.6, 1.0, x) * 0.7);
  return c * starEnv(t, life);
}

// Flicker. amt 0 = soft charcoal shimmer, 1 = hard glitter sparkle.
float twinkle(float r, float rate, float amt) {
  float h = hash21(vec2(r * 97.31, floor(u_time * rate + r * 13.0)));
  float soft = 0.45 + 1.1 * h;
  float hard = h > 0.58 ? 0.6 + 2.6 * (h - 0.58) / 0.42 : 0.07;
  return mix(soft, hard, amt);
}

vec3 textPos(float t) {
  if (t < TEXT_FLY) {
    float x = t / TEXT_FLY;
    float f = (1.0 - exp(-4.6 * x)) / (1.0 - exp(-4.6));
    return mix(position, aV.xyz, f);
  }
  float th = t - TEXT_FLY - aX.w;
  if (th <= 0.0) return aV.xyz;
  return traj(aV.xyz, aX.xyz, aV.w, aP.z, th);
}

void main() {
  float mode = aM.x;
  float seed = aM.y;
  float idx = aM.z;
  float n = aM.w;
  float life = aC.w;
  float trail = aP.x;
  float age = u_time - aT;
  if (age < 0.0 || age > life + trail + 0.05) HIDE

  vec3 base = aC.rgb;
  vec3 pA = position;
  vec3 pB = position;
  vec3 cA = vec3(0.0);
  vec3 cB = vec3(0.0);
  float size = aP.y;
  float lwA = 1.0; // line radius at A / B, relative to the head radius
  float lwB = 1.0;
  float head = 0.0; // draw a round head dot at A
  float haloAmp = 0.1;
  float cap = 0.0;

  if (mode < 0.5 || mode > 6.5) {
    // STREAK / CROSSETTE: sample i shows where the star was i*dt seconds ago.
    float cross = step(6.5, mode);
    float dt = trail / n;
    float ta = age - idx * dt;
    float tb = ta - dt;
    if (ta < 0.0 || tb > life) HIDE
    ta = min(ta, life);
    tb = max(tb, 0.0);
    pA = starPos(ta, cross);
    pB = starPos(tb, cross);
    if (cross < 0.5 && aX.w < 0.0) {
      // the trail is residue shed i*dt seconds ago: let it sag like the glitter does
      float dr = -aX.w * u_g;
      float sa = age - ta;
      float sb = age - tb;
      pA.y -= dr * (sa / 3.2 - (1.0 - exp(-3.2 * sa)) / 10.24);
      pB.y -= dr * (sb / 3.2 - (1.0 - exp(-3.2 * sb)) / 10.24);
    }
    vec3 colA = base;
    vec3 colB = base;
    if (cross < 0.5 && aX.w > 0.0) {
      // colour-changing star
      colA = mix(base, aX.rgb, smoothstep(aX.w - 0.06, aX.w + 0.06, ta));
      colB = mix(base, aX.rgb, smoothstep(aX.w - 0.06, aX.w + 0.06, tb));
    }
    float fa = pow(max(1.0 - idx / n, 0.0), 1.5);
    float fb = pow(max(1.0 - (idx + 1.0) / n, 0.0), 1.5);
    float fl = 1.0;
    if (aP.w > 0.0) fl = mix(1.0, 0.45 + 1.1 * hash21(vec2(seed * 61.0 + idx, floor(u_time * 26.0))), aP.w);
    if (aP.w < 0.0) {
      // rocket tail: steady while the shell climbs, gone shortly after the burst
      float k = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.0, 0.12, age - life));
      cA = colA * fa * k;
      cB = colB * fb * k;
    } else {
      cA = starColor(colA, ta, life) * fa * fl;
      cB = starColor(colB, tb, life) * fb * fl;
    }
    if (cross > 0.5) {
      float split = abs(aX.w);
      if (aX.w < 0.0) {
        if (ta < split) cA = vec3(0.0);
        if (tb < split) cB = vec3(0.0);
      }
      cA *= ta > split ? 1.0 + 2.2 * exp(-(ta - split) * 9.0) : 1.0;
      cB *= tb > split ? 1.0 + 2.2 * exp(-(tb - split) * 9.0) : 1.0;
    }
    lwA = 0.46 * (1.0 - 0.55 * idx / n);
    lwB = 0.46 * (1.0 - 0.55 * (idx + 1.0) / n);
    head = 1.0 - step(0.5, idx);
    cap = idx < 0.5 ? (n < 1.5 ? 0.0 : 1.0) : 2.0;
    haloAmp = idx < 0.5 ? 0.13 : 0.0;
  } else if (mode < 1.5 || mode > 5.5) {
    // GLITTER / ROCKET: a moving emitter that sheds twinkling sparklets.
    float rocket = step(5.5, mode);
    if (idx < 0.5) {
      if (age > life) HIDE
      pA = traj(position, aV.xyz, aV.w, aP.z, age);
      pB = traj(position, aV.xyz, aV.w, aP.z, max(age - 0.05, 0.0));
      vec3 c;
      if (rocket > 0.5) {
        c = base * smoothstep(0.0, 0.1, age) * (0.8 + 0.4 * hash21(vec2(seed, floor(u_time * 30.0))));
      } else {
        c = starColor(base, age, life);
      }
      cA = c;
      cB = c * 0.2;
      head = 1.0;
      lwA = 0.42;
      lwB = 0.3;
      haloAmp = 0.14;
    } else {
      // Sparklet j is re-emitted every P seconds (staggered), so it stays where it was
      // shed, falls slowly, cools and twinkles, then is reborn at the head.
      float m = n - 1.0;
      float j = idx - 1.0;
      float P = trail;
      float off = (j + 0.92 * hash11(seed * 17.0 + j * 1.618)) / m * P;
      float cyc = floor((age - off) / P);
      float tau = cyc * P + off;
      if (tau < 0.0 || tau > life) HIDE
      float s = age - tau;
      float r = hash21(vec2(seed * 13.1 + j * 0.37, cyc));
      vec3 e = traj(position, aV.xyz, aV.w, aP.z, tau);
      vec3 v = trajVel(aV.xyz, aV.w, aP.z, tau);
      vec3 vr = v * 0.2 + randDir(r) * size * (4.0 + 7.0 * hash11(r * 5.3));
      float kr = 3.2;
      pA = traj(e, vr, kr, aX.w, s);
      pB = traj(e, vr, kr, aX.w, max(s - 0.022, 0.0));
      float x = clamp(s / P, 0.0, 1.0);
      float env = rocket > 0.5 ? 1.0 : starEnv(tau, life) / mix(1.05, 0.72, clamp(tau / life, 0.0, 1.0));
      float tw = twinkle(r, 16.0 + 10.0 * hash11(r * 3.1), aP.w);
      // born white-hot for a moment, then the residue colour, cooling to ember
      vec3 c = mix(aX.rgb, HOT * 2.2, exp(-s * 12.0));
      c = mix(c, EMBER * lum(aX.rgb) * 0.9, smoothstep(0.4, 1.0, x));
      c *= pow(max(1.0 - x, 0.0), 1.25) * env * tw;
      cA = c;
      cB = c * 0.3;
      size *= 0.6 * (1.0 - 0.35 * x);
      head = 1.0;
      lwA = 0.5;
      lwB = 0.35;
      haloAmp = 0.05;
    }
  } else if (mode < 2.5) {
    // STROBE: silver stars that blink on and off once they have spread out.
    if (age > life) HIDE
    float st = aX.x;
    pA = traj(position, aV.xyz, aV.w, aP.z, age);
    float x = age / life;
    if (age < st) {
      pB = traj(position, aV.xyz, aV.w, aP.z, max(age - 0.04, 0.0));
      float b = 0.55 * (1.0 - smoothstep(0.0, st, age)) * smoothstep(0.0, 0.02, age);
      cA = mix(base, HOT * 2.0, exp(-age * 8.0)) * b;
      cB = cA * 0.25;
    } else {
      float ph = fract((age - st) * aX.y + seed * 7.0);
      if (ph > aX.z) HIDE
      pB = pA;
      cA = base * (1.0 - smoothstep(0.85, 1.0, x)) * (1.6 + 0.6 * hash11(seed * 5.0 + floor((age - st) * aX.y)));
      cB = cA;
    }
    head = 1.0;
    lwA = 0.45;
    lwB = 0.3;
    haloAmp = 0.16;
  } else if (mode < 3.5) {
    // TEXT: fly to the glyph point, hold and twinkle, then droop and fade.
    pA = textPos(age);
    pB = textPos(max(age - 0.03, 0.0));
    float hold = aX.w;
    float fall = max(life - TEXT_FLY - hold, 0.01);
    float th = age - TEXT_FLY - hold;
    float tw = hash21(vec2(seed * 53.0, floor(u_time * 7.0 + seed * 17.0)));
    float glint = step(0.975, hash21(vec2(seed * 71.0, floor(u_time * 12.0 + seed * 5.0))));
    if (aC.z < -0.5) base = mix(u_txA, u_txB, aC.x) * aC.y;
    vec3 col = mix(base, u_txHot * 2.0, exp(-age * 5.5) * 0.7);
    float b;
    if (th < 0.0) {
      // dimmer while flying out (thousands of streaks overlap), full once the glyphs settle
      b = smoothstep(0.0, 0.06, age) * (0.42 + 0.58 * smoothstep(0.3, 0.95, age / TEXT_FLY));
      if (age > TEXT_FLY) b *= (1.0 - aP.w * 0.5) + aP.w * 0.75 * tw + glint * 1.3;
    } else {
      float x = th / fall;
      b = pow(max(1.0 - x, 0.0), 1.35) * (0.75 + 0.5 * tw);
      col = mix(col, u_txEmber * lum(base) * 0.85, smoothstep(0.05, 0.85, x));
    }
    cA = col * b;
    cB = cA * 0.3;
    head = 1.0;
    lwA = 0.36;
    lwB = 0.25;
    haloAmp = 0.07;
  } else if (mode < 4.5) {
    // FLASH: brief soft light at the burst centre.
    if (age > life) HIDE
    float x = min(age / life, 1.0);
    cA = base * smoothstep(0.0, 0.012, age) * (1.0 - x) * (1.0 - x);
    cB = cA;
    cap = 3.0;
  } else {
    // CRACKLE: a micro spark of a crackle pop.
    if (age > life) HIDE
    pA = traj(position, aV.xyz, aV.w, aP.z, age);
    pB = traj(position, aV.xyz, aV.w, aP.z, max(age - 0.022, 0.0));
    float x = age / life;
    cA = base * smoothstep(0.0, 0.008, age) * pow(max(1.0 - x, 0.0), 1.4);
    cB = cA * 0.3;
    head = 1.0;
    lwA = 0.5;
    lwB = 0.35;
    haloAmp = 0.2;
  }

  float onTop = abs(mode - 3.0) < 0.5 ? 1.0 : 0.0;
  // flash sprites carry their own size cap (CSS px, aX.x): a burst flash stays a soft glint on
  // screen however close the camera is, never a big blob of light
  float sprMax = cap > 2.5 && aX.x > 0.0 ? aX.x * u_px.w : u_px.z;
${SEGMENT}}
`;

export const FW_FS = /* glsl */ `
varying vec3 vColA;
varying vec3 vColB;
varying vec4 vSeg;
varying vec4 vRad;
varying vec3 vMisc;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * vMisc.x;
  q.y = -q.y;
  if (vMisc.y > 2.5) {
    float r = length(q) / (0.5 * vMisc.x);
    float g = exp(-r * r * 5.5) * (1.0 - smoothstep(0.8, 1.0, r));
    gl_FragColor = vec4(vColA * g, 1.0);
    return;
  }
  vec2 a = vSeg.xy;
  vec2 ba = vSeg.zw - a;
  float l2 = dot(ba, ba);
  float h = l2 > 1e-3 ? dot(q - a, ba) / l2 : 0.0;
  float inside = 1.0;
  if (vMisc.y > 0.5 && h > 1.0) inside = 0.0;
  if (vMisc.y > 1.5 && h < 0.0) inside = 0.0;
  float hc = clamp(h, 0.0, 1.0);
  float d = length(q - a - ba * hc);
  float r = mix(vRad.x, vRad.y, hc);
  float cov = clamp(r + 0.5 - d, 0.0, 1.0) * inside;
  vec3 col = mix(vColA, vColB, hc);
  float hd = d;
  if (vMisc.z > 0.0) {
    // round head dot at A, the line trails behind it
    float da = length(q - a);
    float hcov = clamp(vMisc.z + 0.5 - da, 0.0, 1.0);
    col = mix(col, vColA, hcov);
    cov = max(cov, hcov);
    hd = da;
  }
  float halo = vRad.w * exp(-hd * hd / (vRad.z * vRad.z)) * inside;
  gl_FragColor = vec4(col * cov + vColA * halo, 1.0);
}
`;

// Countdown: one cloud of glyph sparks that forms 三, flows into 二 and 一, then bursts.
// The digits are laid out in a camera-facing frame (u_centre + right/up/back * u_scale), so
// they keep their place on screen while the camera settles; local units: height of 三 = 1.
//   position  P3 (三)          aB  P2.xyz (二), seed
//   aD        P1.xyz (一), colour mix   aE  burst direction xyz, speed factor
export const CD_VS = /* glsl */ `
uniform float u_time;
uniform float u_cd;       // countdown time (s), < 0: hidden
uniform float u_pixelScale;
uniform vec2 u_res;
uniform float u_gain;
uniform vec4 u_px;
uniform vec3 u_centre;
uniform vec3 u_right;
uniform vec3 u_up;
uniform vec3 u_back;
uniform float u_scale;    // world units per digit height
uniform float u_size;     // spark diameter (world)
uniform float u_gl;       // gravity in digit heights / s^2
uniform vec3 u_colA;
uniform vec3 u_colB;
uniform vec3 u_txHot;
uniform vec3 u_txEmber;
uniform vec3 u_dens;      // brightness of 三, 二, 一 (denser numerals are dimmed a little)

attribute vec4 aB;
attribute vec4 aD;
attribute vec4 aE;
attribute vec3 aG;        // how near the stroke outline the spark sits in 三, 二, 一 (0 inside .. 1 edge)
attribute vec4 aL;        // lit in 三, 二, 一, the burst (0 / 1): each numeral shows as many as its ink needs

varying vec3 vColA;
varying vec3 vColB;
varying vec4 vSeg;
varying vec4 vRad;
varying vec3 vMisc;

#define HIDE { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }

const float FLY = 0.72;
const float MORPH = 0.62;
const float BURST = 3.0;
const vec3 EMBER = vec3(1.0, 0.36, 0.08);
const vec3 HOT = vec3(1.0, 0.93, 0.8);

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float ease3(float x) {
  x = clamp(x, 0.0, 1.0);
  return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) * 0.5;
}

// Flight from a to b: the sparks of a stroke slide along it together (a shared sideways sweep,
// a little faster for some), dip in depth, and only a light wobble of their own.
vec3 flow(vec3 a, vec3 b, float f, float s, float dirX) {
  float sweep = dirX * (0.16 + 0.12 * hash11(s * 41.3));
  vec3 off = vec3(sweep, 0.0, 0.0) + vec3(cos(s * 71.0), sin(s * 53.0), 1.6 * sin(s * 29.0)) * 0.03;
  return mix(a, b, f) + off * sin(3.14159265 * f);
}

float fDigit1;
float fDigit2;
vec3 cdPos(float t, out float burstAge, out float morphing) {
  float seed = aB.w;
  float d = 0.12 * hash11(seed * 7.7);
  burstAge = -1.0;
  morphing = 0.0;
  float x = clamp(t / FLY, 0.0, 1.0);
  float f0 = (1.0 - exp(-4.6 * x)) / (1.0 - exp(-4.6));
  vec3 p = mix(aE.xyz * 0.05, position, f0);
  float f1 = ease3((t - 1.0 - d) / MORPH);
  if (f1 > 0.0) p = flow(position, aB.xyz, f1, seed, 1.0);
  float f2 = ease3((t - 2.0 - d) / MORPH);
  if (f2 > 0.0) p = flow(aB.xyz, aD.xyz, f2, seed + 0.37, -1.0);
  morphing = sin(3.14159265 * f1) + sin(3.14159265 * f2);
  fDigit1 = f1;
  fDigit2 = f2;
  float s = t - BURST - 0.05 * hash11(seed * 3.3);
  if (s > 0.0) {
    float k = 2.3;
    float a = (1.0 - exp(-k * s)) / k;
    p = aD.xyz + aE.xyz * aE.w * a - vec3(0.0, u_gl * (s - a) / k, 0.0);
    burstAge = s;
  }
  return p;
}

void main() {
  float t = u_cd;
  if (t < 0.0) HIDE
  float seed = aB.w;
  float life = 1.15 + 0.7 * hash11(seed * 13.1);
  if (t > BURST + 0.05 + life) HIDE
  float ba;
  float mo;
  float bb;
  float mb;
  vec3 qb = cdPos(max(t - 0.03 - (t > BURST ? 0.015 : 0.0), 0.0), bb, mb);
  vec3 qa = cdPos(t, ba, mo);
  float dens = mix(mix(u_dens.x, u_dens.y, fDigit1), u_dens.z, fDigit2);
  // brush strokes: a bright rim and a softer inside, so the shape of each stroke reads
  float edge = mix(mix(aG.x, aG.y, fDigit1), aG.z, fDigit2);
  dens *= ba < 0.0 ? 0.55 + 0.75 * edge : 1.0;
  // sparks a numeral has no room for fade out as they flow into it (and in again for the next)
  float lit = ba < 0.0 ? mix(mix(aL.x, aL.y, fDigit1), aL.z, fDigit2) : mix(aL.z, aL.w, smoothstep(0.0, 0.12, ba));
  if (lit <= 0.001) HIDE
  dens *= lit;
  vec3 pA = u_centre + (u_right * qa.x + u_up * qa.y + u_back * qa.z) * u_scale;
  vec3 pB = u_centre + (u_right * qb.x + u_up * qb.y + u_back * qb.z) * u_scale;

  vec3 base = mix(u_colA, u_colB, aD.w);
  float tw = hash21(vec2(seed * 53.0, floor(u_time * 7.0 + seed * 17.0)));
  float glint = step(0.975, hash21(vec2(seed * 71.0, floor(u_time * 12.0 + seed * 5.0))));
  vec3 col = mix(base, u_txHot * 2.0, exp(-t * 5.5) * 0.7);
  float b;
  if (ba < 0.0) {
    b = smoothstep(0.0, 0.06, t) * (0.42 + 0.58 * smoothstep(0.3, 0.95, t / FLY));
    if (t > FLY) b *= 0.725 + 0.41 * tw + glint * 1.3;
    // a little hotter while flowing from one digit to the next
    col = mix(col, u_txHot * 2.1, 0.3 * mo);
    b *= 1.0 + 0.25 * mo;
  } else {
    float xb = ba / life;
    col = mix(base, u_txHot * 2.1, 0.75 * exp(-ba * 9.0));
    col = mix(col, u_txEmber * dot(base, vec3(0.3333)) * 0.85, smoothstep(0.1, 0.9, xb));
    b = pow(max(1.0 - xb, 0.0), 1.3) * (0.8 + 0.4 * tw) * (1.0 + 0.7 * exp(-ba * 10.0));
  }
  vec3 cA = col * b * dens;
  vec3 cB = cA * 0.3;
  float size = u_size * (ba > 0.0 ? 1.0 - 0.35 * clamp(ba / life, 0.0, 1.0) : 1.0);
  float head = 1.0;
  float lwA = 0.36;
  float lwB = 0.25;
  float haloAmp = 0.07;
  float cap = 0.0;
  float onTop = 1.0;
  float sprMax = u_px.z;
${SEGMENT}}
`;
