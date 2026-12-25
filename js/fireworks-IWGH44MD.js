/* three.js: Copyright 2010-2026 Three.js Authors, MIT (vendor/three.LICENSE) */
import{a as et}from"./chunk-GRKWXWK7.js";import{E as N,H as ft,I as Bt,J as Ct,P as _t,S as ut,d as ct,t as At,u as U,v as Ht,w as Rt,x as w,z as St}from"./chunk-HW6MKEC7.js";var Pt=`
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
`,Dt=`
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
${Pt}}
`,dt=`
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
`,Vt=`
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
uniform vec3 u_dens;      // brightness of \u4E09, \u4E8C, \u4E00 (denser numerals are dimmed a little)

attribute vec4 aB;
attribute vec4 aD;
attribute vec4 aE;
attribute vec3 aG;        // how near the stroke outline the spark sits in \u4E09, \u4E8C, \u4E00 (0 inside .. 1 edge)
attribute vec4 aL;        // lit in \u4E09, \u4E8C, \u4E00, the burst (0 / 1): each numeral shows as many as its ink needs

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
${Pt}}
`;var st=24,at=0,$t=1,Zt=2,Jt=3,Ft=4,te=5,ee=6,It=7,G=4,K=.72,Q=2.6,nt=2,Lt=.12,j=new w(0,4.8,0),qt=new w(0,10,0),se=new w(0,7.9,0),pt=4.6,Kt="Noto Serif SC",ie=600,oe=`"${Kt}", "Songti SC", "STSong", "SimSun", serif`,Ot={family:Kt,weight:ie,stack:oe},Y={family:"Zhi Mang Xing",weight:400,stack:'"Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif'},rt=["peony","chrysanthemum","willow","ring","crossette","strobe","brocade","palm","crackle","saturn","senrin","multibreak","horsetail","jellyfish"],jt=et.gilded.fireworks,Tt=[2.3,1.52,.66],ae=[2.05,1.02,.3],ne=[2.2,1.28,.44],re=[2.5,1.85,.95],le=[1.95,2.05,2.35],he=[1.85,1.92,2.1],W=[2.4,2.25,2],ce=[2.4,1.75,1],fe=[2.2,1.3,.5],mt=[3,2.75,2.3],xt=[2.35,1.6,.74],gt=[2.3,2.02,1.6],Qt=[1,.93,.8],it=[1,.36,.08];function _e(R,t,e){if(e)return[Qt,it];let s=Math.max(...t)||1,o=t.map(n=>.55+.45*(n/s)),i=Math.max(...o),a=Math.min(...R),r=R.map(n=>Math.max(0,n-.6*a)),l=(r[0]+r[1]+r[2])/3||1,c=(it[0]+it[1]+it[2])/3;return[o.map(n=>n/i),r.map(n=>n/l*c*1.1)]}var Xt={peony:0,saturn:1,ring:1,chrysanthemum:2,brocade:3,willow:3,horsetail:4,palm:5,crossette:6,multibreak:6,senrin:7,crackle:7,strobe:8,jellyfish:9},Wt={willowHead:ne,willowTrail:ae,brocadeHead:re,brocadeTrail:[2.4,1.5,.55],palmHead:[2.6,1.9,.9],palmTrail:[2.35,1.4,.5],residue:[2.3,1.55,.72],rocketHead:ce,rocketDust:fe,strobe:le,jellyBell:[2.4,2.2,1.82],jellyTrail:[2.3,1.48,.66],white:W,gold:Tt,accent:Tt,goldShare:0},ue=[[0,"peony",-.48,.42,9,.82,0],[1.1,"chrysanthemum",.5,.46,11,.86,1],[2.3,"saturn",-.08,.6,15,.86,0],[3.3,"strobe",.64,.26,9,.78],[3.9,"multibreak",-.64,.3,10,.86,2],[5,"ring",-.34,.56,12,.95,3],[5.12,"peony",.34,.56,12,.95,1],[6.2,"jellyfish",-.7,.44,12,.95],[7.3,"senrin",.02,.62,13,.9,0],[7.7,"brocade",.55,.42,12,.95],[8.8,"horsetail",.04,.5,15,1.05,4],[9.35,"palm",.3,.64,14,.85],[9.9,"peony",-.74,.22,10,.75,3],[10.1,"crossette",.74,.22,10,.75,1],[10.3,"strobe",-.36,.64,13,.8],[10.5,"saturn",.4,.62,13,.8,5],[10.7,"chrysanthemum+crackle",0,.66,16,.9,6],[10.9,"senrin",-.52,.44,11,.85,2],[11.1,"multibreak",.52,.44,11,.85,0],[11.45,"willow",-.5,.5,13,1],[11.6,"horsetail",.5,.46,13,.95,1],[11.8,"willow+crackle",0,.58,16,1.12]],zt=[],de=1.2;{let R=0,t=(o,i,a,r,l,c,n,_)=>zt.push([o,i,a,r,l,c*de,n,_]),e=(o,i,a,r,l,c,n)=>{R++,t(o,i,-a,r,l,c,n,R),t(o+.05,i,a,r,l,c,n,R)},s=(o,i,a,r,l,c,n=.16)=>{R++,a.forEach(([_,f],h)=>t(o+h*n,i,_,f,r,l,c[h%c.length],R))};t(.1,"peony",.8,.14,18,.62,1),t(.3,"ring",-.82,.2,20,.6,2),s(.8,"peony",[[.6,-.02],[.7,.14],[.8,.3]],16,.5,[1,0,1]),t(.9,"senrin",.86,.62,24,.6,3),e(1.6,"peony",.66,-.05,15,.55,3),t(2.25,"peony",-.8,.4,20,.58,2),t(2.4,"strobe",-.86,.6,24,.55),t(2.7,"crossette",-.6,.25,18,.58),t(3.1,"chrysanthemum",.7,.3,20,.66,2),t(3.35,"crossette",-.8,.3,18,.62),t(3.6,"ring",0,.84,28,.66,1),t(4.2,"peony",-.85,.08,16,.58,0),e(4.6,"strobe",.84,.66,24,.5),t(4.95,"strobe",.86,.62,24,.5),t(5.15,"peony",-.8,.05,16,.55,1),t(5.3,"saturn",.78,.6,22,.62,3),t(5.6,"senrin",-.2,.84,26,.55,1),t(6,"peony",.72,.1,15,.6,1),t(6.5,"multibreak",.86,.68,24,.55),t(7,"ring",.32,.84,26,.62,2),t(7.5,"crossette",.82,.04,15,.55),t(7.8,"peony",.86,.2,18,.6,1),e(8.1,"peony",.45,.84,28,.55,1),s(8.6,"peony",[[.86,0],[.76,.18],[.66,.36]],17,.5,[0,1,0]),t(9.1,"willow",-.84,.62,24,.62),t(9.35,"strobe",.86,.66,24,.5),t(9.4,"senrin",.84,.32,20,.6,3),t(9.6,"peony",-.8,.1,16,.55,0),t(9.9,"ring",0,.86,28,.6,1),e(10.25,"peony",.62,0,14,.55,3),e(10.7,"strobe",.86,.7,24,.5),t(10.32,"palm",-.86,.45,22,.62),t(10.45,"chrysanthemum",.86,.3,22,.62,2),s(11,"peony",[[-.32,.86],[0,.88],[.32,.86]],28,.5,[1,0,1],.12),t(11.05,"peony",-.86,.2,18,.6,1),e(11.4,"crossette",.8,.22,18,.55),t(11.9,"palm",-.85,.45,22,.62),t(12.1,"palm",.85,.45,22,.62),e(11.7,"peony",.86,.5,24,.55,1),t(12.2,"ring",0,.86,28,.6,2),e(12.4,"peony",.62,.76,26,.55,1),e(12.8,"ring",.86,.12,20,.55,1),t(13.05,"ring",-.86,.12,20,.55,1),t(13.6,"strobe",-.86,.7,24,.5),t(13.9,"strobe",.86,.7,24,.5),e(14.3,"willow",.82,.1,22,.6),t(14.9,"senrin",-.84,.42,22,.55,3),t(15.3,"crossette",.84,.42,22,.55),e(15.8,"peony",.7,-.08,16,.55,0),t(16.2,"ring",-.86,.74,24,.55,1),t(16.5,"ring",.86,.74,24,.55,1),e(16.9,"chrysanthemum",.8,.3,22,.62,2),e(17.6,"peony",.55,.8,26,.6,1),t(18.2,"saturn",0,.84,28,.62,3),e(18.5,"strobe",.85,.2,22,.5),zt.sort((o,i)=>o[0]-i[0])}var pe=.9,yt=.5,me=20,xe=17.5,ge=1,wt=12.9,vt=1.3,bt="\u65B0\u6625\u5FEB\u4E50",Mt=["\u4E09","\u4E8C","\u4E00"],$=3,ye=2,we=.9,ve=.55,Yt=[1,1.18,.75],be=Yt,Me=.22,ke=.7,Ee=.8,Te=.85,kt=.19,Gt=1.36,ze=.5,O=(R,t,e)=>Math.min(e,Math.max(t,R)),lt=(R,t,e)=>{let s=O((e-R)/(t-R),0,1);return s*s*(3-2*s)};function Ae(R){let t=R>>>0;return function(){t=t+1831565813|0;let s=Math.imul(t^t>>>15,1|t);return s=s+Math.imul(s^s>>>7,61|s)^s,((s^s>>>14)>>>0)/4294967296}}function ht(R,t){return R?R.isVector3?t.copy(R):Array.isArray(R)?t.set(R[0],R[1],R[2]):t.set(R.x,R.y,R.z):null}function Et(R){return R[2]>R[0]*.92}function Ut(){return{px:0,py:0,pz:0,vx:0,vy:0,vz:0,k:1,r:1,g:1,b:1,life:1,mode:0,seed:0,n:1,trail:0,size:.05,gs:1,flick:0,x0:0,x1:0,x2:0,x3:0,t0:0}}var Nt=class{constructor({capacity:t=9e4,dpr:e=1,seed:s,density:o=1}={}){this.capacity=this._poolCapacity=Math.max(2e3,t|0),this.dpr=e,this.density=o,this._rand=Ae(s??Math.random()*2**31|0),this.palette=jt.map(i=>i.slice()),this.tone={...Wt},this.textColors=[xt,gt],this.geometry=this._makePool(),this.uniforms={u_time:{value:0},u_pixelScale:{value:800},u_res:{value:new Ht(1280,720)},u_g:{value:G},u_gain:{value:1},u_px:{value:new St},u_txA:{value:new w(...xt)},u_txB:{value:new w(...gt)},u_txHot:{value:new w(...Qt)},u_txEmber:{value:new w(...it)}},this.material=new ut({uniforms:this.uniforms,vertexShader:Dt,fragmentShader:dt,blending:ct,transparent:!0,depthWrite:!1,depthTest:!0}),this.object=new _t(this.geometry,this.material),this.object.frustumCulled=!1,this.object.renderOrder=10,this._maxPoint=256,this.object.onBeforeRender=i=>{if(this._hwChecked)return;this._hwChecked=!0;let a=i.getContext(),r=a.getParameter(a.ALIASED_POINT_SIZE_RANGE);r&&r[1]&&(this._maxPoint=r[1],this._applyDpr())},this._applyDpr(),this.now=0,this._epoch=null,this._cursor=0,this._rangeStart=0,this._high=0,this._busyUntil=-1/0,this._queue=[],this._pending=[],this._listeners={},this._ambient=!1,this._nextAmbient=0,this._showEnd=-1/0,this._showText=null,this._thin=0,this._thinAt=-1/0,this._okFor=0,this._fillSkipped=0,this._ftWin=[],this._ftSum=0,this._ftAvg=0,this._wallLast=null,this._clobbered=0,this.frameGuard=!(typeof location<"u"&&/[?&]fwguard=0\b/.test(location.search)),this._camera=null,this._camPos=new w(0,7.5,20),this._fwd=new w(0,0,-1),this._right=new w(1,0,0),this._camDistH=20,this._tanHalf=Math.tan(U.degToRad(20)),this._aspect=1.6,this._S=Ut(),this._C=Ut(),this._d=new w,this._u=new w,this._w=new w,this._p=new w,this._cp=new w,this._q=new Rt,this._vEnd=new w,this._tc=new w,this._tmpA=new w,this._tmpB=new w,this._jView=new w,this._jVel=new w,this._fonts=new Map,this.fontReady=this.preloadFont(bt),this._cd=null,this._cdStart=null,this._ensureFont(Mt.join(""),Y).then(()=>setTimeout(()=>this._countdownCloud(Mt,this._cdCount()).catch(()=>{}),200))}setDpr(t){this.dpr=t,this._applyDpr()}setQuality({capacity:t,density:e}){this.density=e,this._poolCapacity=t}setPalette(t,e){let s=typeof e=="string"?et[e]:e||Object.values(et).find(i=>i.fireworks===t)||(t?null:et.gilded),o=(t||(s==null?void 0:s.fireworks)||[]).map(i=>this._toColor(i)).filter(Boolean);if(this.palette=o.length?o:jt.map(i=>i.slice()),s||!t){this.tone={...Wt,...(s==null?void 0:s.fireworkTone)||{}};let i=s==null?void 0:s.textColors;this.textColors=(i==null?void 0:i.length)>=2?[i[0].slice(),i[1].slice()]:[xt,gt],this._vivid=!!(s!=null&&s.vivid),this._bag=[],this._textWarm=!s||s.id==="gilded",this._applyTextColors()}}_applyTextColors(){let[t,e]=this.textColors,[s,o]=_e(t,e,this._textWarm!==!1);this._txGoal=[t,e,s,o].map(i=>new w(...i)),this._cdCol=this._cdExplicit?this._cdCol:t}_easeTextColors(t){let e=this._txGoal;if(!e)return;let s=this.uniforms,o=t>0?1-Math.exp(-t*7):1,i=[s.u_txA.value,s.u_txB.value,s.u_txHot.value,s.u_txEmber.value],a=!0;i.forEach((r,l)=>{r.lerp(e[l],o),r.distanceToSquared(e[l])>1e-6?a=!1:r.copy(e[l])}),this._cd&&!this._cdExplicit&&(this._cd.uniforms.u_colA.value.copy(s.u_txA.value),this._cd.uniforms.u_colB.value.copy(s.u_txB.value)),a&&(this._txGoal=null)}setAmbient(t){this._ambient=!!t,this._nextAmbient=this.now+1.5+this._rand()*3}on(t,e){return(this._listeners[t]||=[]).push(e),()=>this.off(t,e)}off(t,e){let s=this._listeners[t];s&&(this._listeners[t]=s.filter(o=>o!==e))}update(t,e,s){if(this._epoch===null&&(this._epoch=t),this._watchFrames(),this._txGoal&&this._easeTextColors(Math.min(.1,t-this.now)),this.now=t,this._poolCapacity!==this.capacity&&t>this._busyUntil&&!this.showPlaying&&(this.geometry.dispose(),this.capacity=this._poolCapacity,this.geometry=this.object.geometry=this._makePool(),this._cursor=this._rangeStart=this._high=0),e&&(this._camera=e,this._camPos.setFromMatrixPosition(e.matrixWorld),s)){let o=s*2*Math.tan(U.degToRad(e.fov)/2);this.uniforms.u_res.value.set(o*e.aspect,o)}if(s&&(this.uniforms.u_pixelScale.value=s),this._cdStart!==null&&this._cdFrame(),this._dimmer&&(this._dimmer.value=this.treeDim),this._pending.length){let o=this._pending;this._pending=[];for(let[i,a,r]of o)this[i](a,r)}for(;this._queue.length&&this._queue[0].at<=t+Lt;)this._runItem(this._queue.shift());this._ambient&&t>=this._nextAmbient&&(t>this._showEnd-2&&this._ambientShell(),this._nextAmbient=t+5+this._rand()*7),t-this._epoch>300&&t>this._busyUntil+.25&&(this._epoch=t,this._cursor=0,this._rangeStart=0,this._high=0,this.geometry.setDrawRange(0,0)),this.uniforms.u_time.value=t-this._epoch}launch(t={}){if(this._epoch===null)return this._pending.push(["launch",t]),null;let{type:e,crackle:s}=this._parseType(t.type),o=t.to?ht(t.to,new w):this._randomSky(new w),i=t.from?ht(t.from,new w):this._groundBelow(o,new w),a=t.delay||0,r=t.gain??1,l=t.flight??this._flightTime(i,o),c=this._rocket(i,o,this.now+a,l,r,e==="palm"||e==="horsetail");this._fire("launch",{position:i.clone(),to:o.clone(),delay:a,flight:l,type:e,ambient:!!t.ambient,minor:!!t.minor});let n=this._burstAt(o,e,{minor:!!t.minor,colors:t.colors,scale:t.scale??this._fitScale(),gain:r,crackle:s||!!t.crackle,delay:a+l,inherit:c,ambient:!!t.ambient});return this._flush(),{position:o,burstDelay:a+l,duration:a+l+n.life}}burst(t={}){if(this._epoch===null)return this._pending.push(["burst",t]),null;let{type:e,crackle:s}=this._parseType(t.type),o=t.at?ht(t.at,new w):this._randomSky(new w),i=t.delay||0,a=this._burstAt(o,e,{colors:t.colors,scale:t.scale??this._fitScale(),gain:t.gain??1,crackle:s||!!t.crackle,delay:i,inherit:null,ambient:!!t.ambient});return this._flush(),{position:o,burstDelay:i,duration:i+a.life}}launchAtScreen(t,e,s=this._camera,o={}){if(!s)return null;s.updateMatrixWorld();let i=o.scale??(.78+.25*this._rand())*this._fitScale(),a=this._tmpA.setFromMatrixPosition(s.matrixWorld),r=O(a.distanceTo(j)+5,14,30),l=pt*i/(r*Math.tan(U.degToRad(s.fov)/2)),c=Math.max(.3,.95-l/s.aspect),n=this._tmpB.set(O(t,-c,c),Math.min(e,Math.max(.9-l,.3)),.5).unproject(s).sub(a).normalize(),_=6.2;a.y+n.y*r<_&&n.y>.001&&(r=O((_+.8-a.y)/n.y,r,30));let f=new w().copy(a).addScaledVector(n,r);return f.y<_&&(f.y=_+this._rand()*1.2),this.launch({to:f,type:o.type,colors:o.colors,scale:i,delay:o.delay})}async text(t,e={}){var S,I,L,y;if(this._epoch===null)return this._pending.push(["text",t,e]),0;let s=e.camera||this._camera,o=e.delay||0,i=new w(1,0,0),a=new w(0,1,0),r=new w(0,0,1),l=new w().copy(this._camPos);s&&(s.updateMatrixWorld(),s.matrixWorld.extractBasis(i,a,r),l.setFromMatrixPosition(s.matrixWorld));let c=!e.center&&!e.height&&this._shortLand(s),n=e.center?ht(e.center,new w):this._textCentre(s,new w),_=this.now+o,f=_;if(e.rocket!==!1){let B=this._groundBelow(n,new w),F=e.flight??this._flightTime(B,n);this._rocket(B,n,_,F,1,!1),this._fire("launch",{position:B,to:n.clone(),delay:o,flight:F,type:"text",ambient:!1}),f+=F}let h=n.distanceTo(l),g={position:n.clone(),type:"text",scale:1,delay:f-this.now,distance:h,fallAt:K+Q,life:K+Q+.45+nt};this._fire("burst",g),this._flush();let x=await this._glyphPoints(String(t),e.points??2400);if(!x)return 0;let b=e.height;if(!b){let B=s?Math.tan(U.degToRad(s.fov)/2):this._tanHalf,F=s?s.aspect:this._aspect,u=2*h*B,m=F<.8?.68:.8;b=Math.min(u*(c?kt/2:.155),2*h*B*F*m/(x.wPx/x.hPx),3.2)}c&&(this._textDim={at:f,end:f+K+Q+.2});let M=b/x.hPx;g.width=x.wPx*M,g.height=b;let E=x.step*M,A=O(E*.85,.03,.07),k=(S=e.colors)!=null&&S[0]?this._toColor(e.colors[0]):this.textColors[0],d=(I=e.colors)!=null&&I[1]?this._toColor(e.colors[1]):this.textColors[1],v=!((L=e.colors)!=null&&L[0])&&!((y=e.colors)!=null&&y[1]),z=e.gain??1,H=x.wPx*M/2,V=this._rand,T=x.pts;for(let B=0;B<T.length;B+=2){let F=(T[B]-x.cx)*M,u=-(T[B+1]-x.cy)*M,m=this._spec(f);m.mode=Jt,m.px=n.x,m.py=n.y,m.pz=n.z,m.vx=n.x+i.x*F+a.x*u,m.vy=n.y+i.y*F+a.y*u,m.vz=n.z+i.z*F+a.z*u,m.k=1.25;let q=.38+.4*V()+.1*(u/b);v?(m.r=q,m.g=z,m.b=-1):(m.r=(k[0]+(d[0]-k[0])*q)*z,m.g=(k[1]+(d[1]-k[1])*q)*z,m.b=(k[2]+(d[2]-k[2])*q)*z);let P=Q+.22*V()+.22*(F/H+1)*.5;m.life=K+P+nt*(.85+.15*V()),m.trail=.06,m.size=A,m.gs=.55,m.flick=.55,m.x0=(V()-.5)*.35,m.x1=.08+V()*.3,m.x2=(V()-.5)*.35,m.x3=P,this._emit(m)}let p=this._ctx(n,f,Math.max(.6,H/5.2),[k,W],.5*z,!1,null,.55);return this._textAccent(p,H*1.15,k),this._flash(p,k,1.1),this._flush(),f-this.now+K+Q+.45+nt}async countdown(t={}){var i,a,r,l;let e=await this._countdownCloud(Mt,this._cdCount(t.density));if(!e)return 0;let s=(i=t.colors)!=null&&i[0]?this._toColor(t.colors[0]):this.textColors[0],o=(a=t.colors)!=null&&a[1]?this._toColor(t.colors[1]):this.textColors[1];return this._cdCol=s,this._cdExplicit=!!((r=t.colors)!=null&&r[0]||(l=t.colors)!=null&&l[1]),e.uniforms.u_colA.value.set(...s),e.uniforms.u_colB.value.set(...o),this._cdDist=t.distance||0,this._cdStart=this.now,this._cdBurst=!1,this._cdFrame(),$}stopCountdown(){this._cdStart=null,this._cd&&(this._cd.uniforms.u_cd.value=-1)}get treeDim(){let t=1,e=this.countdownTime;e>=0&&(t=1-(1-Me)*lt(0,ke,e)*(1-lt($,$+Ee,e)));let s=this._textDim;return s&&(this.now>s.end+1?this._textDim=null:t*=1-(1-ze)*lt(s.at-.2,s.at+.5,this.now)*(1-lt(s.end,s.end+1,this.now))),t}bindDimmer(t){this._dimmer=t||null}get countdownPlaying(){return this._cdStart!==null}get countdownTime(){return this._cdStart===null?-1:this.now-this._cdStart}playShow(t={}){let e=wt+vt+K+Q+.45+nt;if(this._epoch===null)return this._pending.push(["playShow",t]),e;this.stopShow();let s=this.now,o=this._typeDeck(rt.filter(n=>n!=="jellyfish")),i=this._typeDeck(rt.filter(n=>n!=="jellyfish"&&n!=="crackle")),a=(n,_)=>n[1]==="jellyfish"||n[1].includes("+")?n[1]:_();for(let n of ue)this._enqueue({at:s+n[0],show:!0,kind:"shell",type:a(n,o),u:n[2],v:n[3],d:n[4],scale:n[5],color:n[6]});let r=0,l=new Map;for(let n of zt){let _=n[7]??n;l.has(_)||l.set(_,a(n,i)),this._enqueue({at:s+n[0],show:!0,fill:!0,n:r++,kind:"shell",type:l.get(_),u:n[2],v:n[3],d:n[4],scale:n[5],color:n[6]})}let c=t.text||bt;return this._enqueue({at:s+wt,show:!0,kind:"text",text:c,textOptions:t.textOptions}),this._showText={burst:s+wt+vt,len:Math.max(1,[...c].length),custom:!!t.textOptions},this._thin=0,this._fillSkipped=0,this._showEnd=s+e,e}stopShow(){this._queue=this._queue.filter(t=>!t.show),this._showEnd=-1/0,this._showText=null}get showTextIn(){let t=this._showText,e=t?t.burst-this.now:null;return e!==null&&e>-5?e:null}get showPlaying(){return this.now<this._showEnd}preloadFont(t=bt){return this._ensureFont(t)}skyPoint(t,e,s=12,o=new w){return this._showPos(t,e,s,o)}stats(){return{capacity:this.capacity,used:this._high,cursor:this._cursor,busyFor:Math.max(0,this._busyUntil-this.now),queued:this._queue.length,overwritten:this._clobbered,thin:this._thin,fillSkipped:this._fillSkipped,frameMs:+this._ftAvg.toFixed(2)}}dispose(){this.geometry.dispose(),this.material.dispose(),this._queue.length=0,this._listeners={}}_enqueue(t){this._queue.push(t),this._queue.sort((e,s)=>e.at-s.at)}_runItem(t){let e=t.at-this.now;if(t.kind==="text"){this.text(t.text,{flight:vt,...t.textOptions,delay:e});return}if(t.fill&&(this._thin>=2||this._thin===1&&t.n%2)){this._fillSkipped++;return}let s=t.scale*this._fitScale(),o=t.u,i=t.v+this._skyLift();if(t.fill){let l=this._clearOfText(o,i,t.d,s,t.at+1.3);if(!l){this._fillSkipped++;return}[o,i]=l}let a=this._framedPos(o,i,t.d,s,new w),r=t.color===void 0?void 0:[this.palette[t.color%this.palette.length]];this.launch({to:a,type:t.type,scale:s,colors:r,delay:e,gain:t.fill?pe:1,minor:!!t.fill})}_clearOfText(t,e,s,o,i){let a=this._showText,r=this._camera;if(!a||a.custom||!r||i<a.burst-1||i>a.burst+K+Q+.4)return[t,e];this._frame();let l=this._aspect,c=this._tanHalf,n=this._textCentre(r,this._tc).project(r),_=this._shortLand(r),f=this._camPos.distanceTo(j),h=1.08*a.len,g=Math.min(_?kt:.31,2*l*(l<.8?.68:.8)/h,3.2/(f*c)),x=g*h/2/l+.05,b=n.y-g/2-.05,M=n.y+g*(Gt+.2),E=pt*o/((this._camDistH+s)*c),A=E/l;if(((H,V)=>Math.abs(H-n.x)>=x+A||V+E<=b||V-E>=M)(t,e))return[t,e];let d=Math.sign(t-n.x)||1,v=n.x+d*(x+A);if(Math.abs(v)<=.95-A)return[v,e];let z=b-E;return z>=-.3?[t,z]:null}_watchFrames(){let t=typeof performance<"u"?performance.now():Date.now(),e=t-(this._wallLast??t);this._wallLast=t;let s=this._ftWin;if(!(e>0)||e>250){s.length=0,this._ftSum=0;return}for(s.push(t,e),this._ftSum+=e;s.length>2&&t-s[0]>yt*1e3;)this._ftSum-=s[1],s.splice(0,2);let o=s.length/2;this._ftAvg=this._ftSum/o,!(t-s[0]<yt*800||!this.showPlaying||this.frameGuard===!1)&&(this._ftAvg>me?(this._okFor=0,this._thin<2&&t-this._thinAt>yt*1e3&&(this._thin++,this._thinAt=t,console.log(`[glt] show: frames at ${this._ftAvg.toFixed(1)} ms, fill shells ${this._thin===1?"halved":"off"}`))):this._ftAvg<xe&&this._thin>0?(this._okFor+=e,this._okFor>ge*1e3&&(this._thin--,this._okFor=0,this._thinAt=t,console.log(`[glt] show: frames at ${this._ftAvg.toFixed(1)} ms, fill shells ${this._thin===1?"halved":"back"}`))):this._okFor=0)}_ambientShell(){this._frame();let t=this._rand,e=Math.atan2(this._fwd.z,this._fwd.x)+(t()-.5)*1.9,s=35+25*t(),o=new w(Math.cos(e)*s,5.5+6*t(),Math.sin(e)*s),i=this._randomType(),a=.55+.25*t();t()<.6?this.launch({to:o,type:i,scale:a,gain:.7,ambient:!0}):this.burst({at:o,type:i,scale:a,gain:.7,ambient:!0})}_frame(){let t=this._camera;t&&(t.updateMatrixWorld(),this._camPos.setFromMatrixPosition(t.matrixWorld),this._tanHalf=Math.tan(U.degToRad(t.fov)/2),this._aspect=t.aspect);let e=this._fwd;e.set(j.x-this._camPos.x,0,j.z-this._camPos.z);let s=e.length();s<.001?e.set(0,0,-1):e.divideScalar(s),this._right.set(-e.z,0,e.x),this._camDistH=s||20}_viewRay(t,e,s){if(this._camera)return s.set(t,e,.5).unproject(this._camera).sub(this._camPos).normalize();let o=this._tanHalf;return s.copy(this._fwd).addScaledVector(this._right,t*o*this._aspect).add(this._tmpB.set(0,e*o,0)).normalize()}_showPos(t,e,s,o){this._frame();let i=this._fwd,a=this._camPos,r=this._viewRay(t,e,this._tmpA),l=r.x*i.x+r.z*i.z,c=(j.x+i.x*s-a.x)*i.x+(j.z+i.z*s-a.z)*i.z,n=l>.05?c/l:this._camDistH+s;o.copy(a).addScaledVector(r,Math.min(n,120));let _=(o.x-j.x)*this._right.x+(o.z-j.z)*this._right.z;return Math.abs(_)>17&&o.addScaledVector(this._right,Math.sign(_)*17-_),o.y=O(o.y,5.5,30),o}_framedPos(t,e,s,o,i){this._frame();let a=pt*o/((this._camDistH+s)*this._tanHalf),r=a/this._aspect,l=Math.max(0,.95-r),c=.9-a;return this._showPos(O(t,-l,l),Math.min(e,Math.max(c,-.2)),s,i)}_skyLift(){if(!this._camera)return 0;this._frame();let t=this._tmpB.copy(qt).project(this._camera).y;return O((.78-t)*.7,0,.26)}_fitScale(){this._frame();let t=(this._camDistH+12)*this._tanHalf*this._aspect;return O(t/13,.62,1)}_randomSky(t){let e=this._rand;return this._framedPos((e()-.5)*1.4,.22+.38*e()+this._skyLift(),8+6*e(),this._fitScale(),t)}_textCentre(t,e){if(!t)return e.set(0,11,-6);t.updateMatrixWorld();let s=this._tmpB.copy(qt).project(t).y,o=s<.62?Math.min(s+.18,.76):.55;this._shortLand(t)&&(o=Te-Gt*kt);let i=this._tmpA.setFromMatrixPosition(t.matrixWorld),a=this._tmpB.set(0,o,.5).unproject(t).sub(i).normalize();return e.copy(i).addScaledVector(a,i.distanceTo(j))}_shortLand(t=this._camera){return!t||t.aspect<=1?!1:this.uniforms.u_res.value.y/Math.max(this.dpr,.5)<500}_groundBelow(t,e){let s=this._rand;e.set(t.x+(s()-.5)*1.4,-.3,t.z+(s()-.5)*1.4);let o=Math.hypot(e.x,e.z);return o<4.2&&(this._frame(),o<.5?e.set(this._fwd.x*4.2,-.3,this._fwd.z*4.2):e.set(e.x*4.2/o,-.3,e.z*4.2/o)),e}_flightTime(t,e){return O(.82+.036*Math.max(0,e.y-t.y)+.008*Math.hypot(e.x-t.x,e.z-t.z),1,1.85)}_applyDpr(){let t=this.dpr;this.uniforms.u_px.value.set(.85+.45*t,.55+1.7*t,Math.min(this._maxPoint,96*t),t)}_spec(t){let e=this._S;return e.px=e.py=e.pz=0,e.vx=e.vy=e.vz=0,e.k=1,e.r=e.g=e.b=1,e.life=1,e.mode=at,e.seed=this._rand(),e.n=1,e.trail=0,e.size=.05,e.gs=1,e.flick=0,e.x0=e.x1=e.x2=e.x3=0,e.t0=t,e}_makePool(){this.array=new Float32Array(this.capacity*st),this.buffer=new Bt(this.array,st),this.buffer.setUsage(At);let t=new ft,e=(s,o,i)=>t.setAttribute(s,new Ct(this.buffer,o,i));return e("position",3,0),e("aV",4,3),e("aC",4,7),e("aM",4,11),e("aP",4,15),e("aX",4,19),e("aT",1,23),t.setDrawRange(0,0),t}_reserve(t){this._cursor+t>this.capacity&&(this._flush(),this._cursor=0,this._rangeStart=0);let e=this._cursor;return this._cursor+=t,this._cursor>this._high&&(this._high=this._cursor),e}_emit(t){let e=Math.min(t.n,this.capacity),s=this._high,o=this._reserve(e),i=this.array,a=t.t0-this._epoch,r=this.now-this._epoch;for(let c=0;c<e;c++){let n=(o+c)*st;o+c<s&&i[n+23]+i[n+10]+i[n+15]>r&&this._clobbered++,i[n]=t.px,i[n+1]=t.py,i[n+2]=t.pz,i[n+3]=t.vx,i[n+4]=t.vy,i[n+5]=t.vz,i[n+6]=t.k,i[n+7]=t.r,i[n+8]=t.g,i[n+9]=t.b,i[n+10]=t.life,i[n+11]=t.mode,i[n+12]=t.seed,i[n+13]=c,i[n+14]=e,i[n+15]=t.trail,i[n+16]=t.size,i[n+17]=t.gs,i[n+18]=t.flick,i[n+19]=t.x0,i[n+20]=t.x1,i[n+21]=t.x2,i[n+22]=t.x3,i[n+23]=a}let l=t.t0+t.life+t.trail+.1;l>this._busyUntil&&(this._busyUntil=l)}_flush(){let t=this._rangeStart,e=this._cursor;e>t&&(this.buffer.addUpdateRange(t*st,(e-t)*st),this.buffer.needsUpdate=!0),this._rangeStart=e,this.geometry.setDrawRange(0,this._high)}_fire(t,e){let s=this._listeners[t];if(s)for(let o of s)o(e)}_toColor(t){return t==null?null:typeof t=="number"?this.palette[(t%this.palette.length+this.palette.length)%this.palette.length]:Array.isArray(t)?[t[0],t[1],t[2]]:t.isColor?[t.r,t.g,t.b]:t.isVector3?[t.x,t.y,t.z]:null}_dealHue(t){if(!this._bag.length){this._bag=this.palette.slice(0,6);for(let o=this._bag.length-1;o>0;o--){let i=Math.floor(this._rand()*(o+1));[this._bag[o],this._bag[i]]=[this._bag[i],this._bag[o]]}}let e=this._bag.findIndex(o=>o!==t&&o!==this._lastHue),s=this._bag.splice(Math.max(0,e),1)[0];return this._lastHue=s,s}_varyTone([t,e]){let s=this.tone.white,o=(i,a,r)=>i.map((l,c)=>l+(a[c]-l)*r);Object.assign(this.tone,{willowHead:o(t,s,.25),willowTrail:t,brocadeHead:o(e,s,.35),brocadeTrail:t,palmHead:o(e,s,.2),palmTrail:t,jellyBell:o(e,s,.25),jellyTrail:t,residue:o(t,s,.15),accent:e})}_pickColor(t){if(this._vivid)return this._dealHue(t);let e=this.palette,s=0;for(let i=0;i<e.length;i++)e[i]!==t&&(s+=i<4?1:.45);let o=this._rand()*s;for(let i=0;i<e.length;i++)if(e[i]!==t&&(o-=i<4?1:.45,o<=0))return e[i];return e[0]}_colors(t){let e=(t==null?void 0:t[0])!=null?this._toColor(t[0]):null,s=(t==null?void 0:t[1])!=null?this._toColor(t[1]):null,o=e||this._pickColor();if(s)return[o,s];let i=this._rand(),a=this.tone;return i<a.goldShare?[o,a.gold]:a.goldShare>0&&i<a.goldShare+.35?[o,a.white]:[o,this._pickColor(o)]}_randomType(){return(this._types||=this._typeDeck(rt))()}_typeDeck(t){let e=[],s=-1;return()=>{if(!e.length){e=t.slice();for(let a=e.length-1;a>0;a--){let r=Math.floor(this._rand()*(a+1));[e[a],e[r]]=[e[r],e[a]]}}let o=e.findIndex(a=>Xt[a]!==s),i=e.splice(Math.max(0,o),1)[0];return s=Xt[i],i}}_parseType(t){let e=String(t||"").toLowerCase().trim(),s=!1,o=/[+\s]crackle$/.exec(e);return o&&e!=="crackle"&&(s=!0,e=e.slice(0,o.index)),rt.includes(e)||(e=this._randomType(),!t&&e!=="crackle"&&this._rand()<.12&&(s=!0)),{type:e,crackle:s}}_normal(){let t=0;for(;t===0;)t=this._rand();return Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*this._rand())}_randomQuat(){let t=this._rand,e=t(),s=t()*Math.PI*2,o=t()*Math.PI*2,i=Math.sqrt(1-e),a=Math.sqrt(e);return this._q.set(i*Math.sin(s),i*Math.cos(s),a*Math.sin(o),a*Math.cos(o))}_sphereDir(t,e,s,o,i){let a=1-2*(t+.5)/e,r=Math.sqrt(Math.max(0,1-a*a)),l=t*2.399963229728653;if(i.set(Math.cos(l)*r,a,Math.sin(l)*r).applyQuaternion(s),o>0){let c=this._rand;i.x+=(c()-.5)*2*o,i.y+=(c()-.5)*2*o,i.z+=(c()-.5)*2*o,i.normalize()}return i}_posAt(t,e,s){let o=(1-Math.exp(-t.k*e))/t.k;return s.set(t.px+t.vx*o,t.py+t.vy*o-G*t.gs*(e-o)/t.k,t.pz+t.vz*o)}_ctx(t,e,s,o,i,a,r,l=1){return{x:t.x,y:t.y,z:t.z,t0:e,scale:s,sz:Math.pow(s,.3),colors:o,gain:i,crackle:a,ivx:r?r.x*.45:0,ivy:r?r.y*.45:0,ivz:r?r.z*.45:0,density:l*this.density,crackleAt:1/0}}_count(t,e,s=1.2){return Math.max(6,Math.round(t*Math.pow(e.scale,s)*e.density))}_place(t,e,s,o,i){t.px=e.x,t.py=e.y,t.pz=e.z,t.vx=s.x*o+e.ivx,t.vy=s.y*o+e.ivy,t.vz=s.z*o+e.ivz,t.k=i}_col(t,e,s){t.r=e[0]*s,t.g=e[1]*s,t.b=e[2]*s}_aux(t,e,s,o){t.x0=e[0]*s,t.x1=e[1]*s,t.x2=e[2]*s,t.x3=o}_rocket(t,e,s,o,i,a){let c=Math.exp(-.75*o),n=(1-c)/.75,_=(o-n)/.75,f=this._spec(s);return f.mode=ee,f.px=t.x,f.py=t.y,f.pz=t.z,f.vx=(e.x-t.x)/n,f.vy=(e.y-t.y+G*1.7*_)/n,f.vz=(e.z-t.z)/n,f.k=.75,f.gs=1.7,f.life=o,this._col(f,this.tone.rocketHead,i),f.n=1+(a?56:40),f.trail=a?.8:.55,f.size=a?.06:.046,f.flick=.55,this._aux(f,this.tone.rocketDust,i,.6),this._emit(f),f.mode=at,this._col(f,this.tone.rocketDust,i*(a?.6:.45)),f.n=8,f.trail=a?.42:.3,f.size=a?.05:.038,f.flick=-1,f.x0=f.x1=f.x2=f.x3=0,this._emit(f),this._vEnd.set(f.vx*c,f.vy*c-G*1.7*(1-c)/.75,f.vz*c)}_flash(t,e,s=1){let o=this._spec(t.t0);o.mode=Ft,o.px=t.x,o.py=t.y,o.pz=t.z;let i=.3*s*t.gain;o.r=(e[0]*.55+W[0]*.45)*i,o.g=(e[1]*.55+W[1]*.45)*i,o.b=(e[2]*.55+W[2]*.45)*i,o.life=.16,o.size=2.2*t.scale,o.x0=26,this._emit(o),o.r*=.12,o.g*=.12,o.b*=.12,o.life=.5,o.size=6*t.scale,o.x0=56,this._emit(o)}_crackleFrom(t,e,s=2){let o=this._rand,i=this._cp,a=this._C;for(let r=0;r<s;r++){let l=t.life*(.86+.24*o());this._posAt(t,l,i),i.x+=(o()-.5)*.3*e.scale,i.y+=(o()-.5)*.3*e.scale,i.z+=(o()-.5)*.3*e.scale;let c=3+(o()<.5?1:0),n=t.t0+l+.03*o();n-e.t0<e.crackleAt&&(e.crackleAt=n-e.t0);for(let _=0;_<c;_++){let f=o()*2-1,h=o()*Math.PI*2,g=Math.sqrt(1-f*f),x=(.9+1.6*o())*Math.sqrt(e.scale);a.px=i.x,a.py=i.y,a.pz=i.z,a.vx=Math.cos(h)*g*x,a.vy=f*x,a.vz=Math.sin(h)*g*x,a.k=7,a.gs=.3,a.r=mt[0]*e.gain,a.g=mt[1]*e.gain,a.b=mt[2]*e.gain,a.life=.06+.07*o(),a.mode=te,a.seed=o(),a.n=1,a.trail=0,a.size=.032*e.sz,a.flick=0,a.x0=a.x1=a.x2=a.x3=0,a.t0=n,this._emit(a)}}}_burstAt(t,e,s){let o=this.now+s.delay,i=this._colors(this._vivid&&!s.explicit?void 0:s.colors);this._vivid&&this._varyTone(i);let a=this._ctx(t,o,s.scale,i,s.gain,s.crackle,s.inherit);a.explicit=!!(s.colors&&s.colors.length);let r;switch(e){case"chrysanthemum":r=this._chrysanthemum(a);break;case"willow":r=this._willow(a);break;case"ring":r=this._ring(a);break;case"crossette":r=this._crossette(a);break;case"strobe":r=this._strobe(a);break;case"brocade":r=this._brocade(a);break;case"palm":r=this._palm(a);break;case"crackle":r=this._dragonEggs(a);break;case"saturn":r=this._saturn(a);break;case"senrin":r=this._senrin(a);break;case"multibreak":r=this._multibreak(a);break;case"horsetail":r=this._horsetail(a);break;case"jellyfish":r=this._jellyfish(a);break;default:r=this._peony(a)}let l=t.distanceTo(this._camPos);return this._fire("burst",{position:t.clone(),type:e,scale:s.scale,delay:s.delay,distance:l,ambient:!!s.ambient,minor:!!s.minor,life:r,crackle:!!s.crackle}),a.crackleAt<1/0&&this._fire("crackle",{position:t.clone(),delay:s.delay+a.crackleAt,distance:l,ambient:!!s.ambient,minor:!!s.minor,type:e,scale:s.scale,life:r-a.crackleAt}),{life:r}}_peony(t){let e=this._rand,s=this._count(150,t),o=4.3*t.scale,i=2.6,[a,r]=t.colors,l=e()<.35,c=this._randomQuat(),n=this._d,_=0;for(let f=0;f<s;f++){this._sphereDir(f,s,c,.045,n);let h=this._spec(t.t0);this._place(h,t,n,o*i*(1+.03*this._normal()),i),this._col(h,a,t.gain),h.life=(1.6+.4*e())*Math.pow(t.scale,.25),h.n=3,h.trail=.07,h.size=.056*t.sz,h.gs=.6,l&&this._aux(h,r,t.gain,h.life*(.42+.12*e())),this._emit(h),_=Math.max(_,h.life),t.crackle&&e()<.6&&this._crackleFrom(h,t)}if(!l&&e()<.55){let f=Math.round(s*.3),h=this._randomQuat();for(let g=0;g<f;g++){this._sphereDir(g,f,h,.05,n);let x=this._spec(t.t0);this._place(x,t,n,o*.42*i*(1+.04*this._normal()),i),this._col(x,r,t.gain*.95),x.life=(1.2+.25*e())*Math.pow(t.scale,.25),x.n=3,x.trail=.06,x.size=.05*t.sz,x.gs=.5,this._emit(x)}}return this._flash(t,a),_}_glitterStar(t,e,s){let o=this._rand,i=this._spec(t.t0);return i.mode=$t,this._place(i,t,e,s.speed,s.k),this._col(i,s.head,t.gain*s.headGain),i.life=s.life[0]+(s.life[1]-s.life[0])*o(),i.n=1+s.sparks,i.trail=s.period,i.size=s.size*t.sz,i.gs=s.gs,i.flick=s.flick,this._aux(i,s.residue,t.gain,s.droop),this._emit(i),s.streak&&(i.mode=at,this._col(i,s.residue,t.gain*s.streak.gain),i.n=s.streak.n,i.trail=s.streak.trail,i.size=s.streak.size*t.sz,i.flick=s.streak.flick??0,i.x0=i.x1=i.x2=0,i.x3=-s.droop,this._emit(i)),t.crackle&&o()<.6&&this._crackleFrom(i,t),i.life}_chrysanthemum(t){let e=this._count(120,t),s=1.9,o=4.5*t.scale,i=t.colors[0],a=this._randomQuat(),r=this._d,l={k:s,speed:0,head:i,headGain:1,residue:Et(i)&&!this._vivid?he:this.tone.residue,life:[2.2*Math.pow(t.scale,.25),2.6*Math.pow(t.scale,.25)],sparks:14,period:.8,size:.05,gs:.5,flick:.55,droop:.3,streak:{n:12,trail:1,size:.036,gain:.55}},c=0;for(let n=0;n<e;n++)this._sphereDir(n,e,a,.05,r),l.speed=o*s*(1+.035*this._normal()),c=Math.max(c,this._glitterStar(t,r,l));return this._flash(t,i),c+l.period}_willow(t){let e=this._count(100,t),s=1.5,o=4.4*t.scale,i=this._randomQuat(),a=this._d,r=Math.pow(t.scale,.2),l={k:s,speed:0,head:t.explicit?t.colors[0]:this.tone.willowHead,headGain:.85,residue:t.explicit?t.colors[0]:this.tone.willowTrail,life:[4.6*r,5.6*r],sparks:56,period:3.4,size:.048,gs:.6,flick:.25,droop:.3,streak:{n:16,trail:2.4,size:.03,gain:.32,flick:.15}},c=0;for(let n=0;n<e;n++)this._sphereDir(n,e,i,.06,a),a.y+=.22,a.normalize(),l.speed=o*s*(1+.05*this._normal()),c=Math.max(c,this._glitterStar(t,a,l));return this._flash(t,this.tone.accent,.8),c+l.period}_brocade(t){let e=this._count(140,t),s=2.1,o=5*t.scale,i=this._randomQuat(),a=this._d,r={k:s,speed:0,head:t.explicit?t.colors[0]:this.tone.brocadeHead,headGain:1,residue:t.explicit?t.colors[0]:this.tone.brocadeTrail,life:[3*Math.pow(t.scale,.2),3.5*Math.pow(t.scale,.2)],sparks:28,period:1.5,size:.055,gs:.8,flick:.8,droop:.4,streak:{n:10,trail:1,size:.03,gain:.26,flick:.3}},l=0;for(let c=0;c<e;c++)this._sphereDir(c,e,i,.05,a),r.speed=o*s*(1+.04*this._normal()),l=Math.max(l,this._glitterStar(t,a,r));return this._flash(t,this.tone.accent,.9),l+r.period}_palm(t){let e=this._rand,s=Math.max(8,Math.round(12*Math.pow(t.scale,.8))),o=1.6,i=5.6*t.scale,a=this._d,r={k:o,speed:0,head:t.explicit?t.colors[0]:this.tone.palmHead,headGain:1,residue:t.explicit?t.colors[0]:this.tone.palmTrail,life:[2.4*Math.pow(t.scale,.2),2.8*Math.pow(t.scale,.2)],sparks:42,period:1.15,size:.08,gs:1.3,flick:.45,droop:.45,streak:{n:12,trail:.8,size:.06,gain:.75}},l=e()*Math.PI*2,c=0;for(let n=0;n<s;n++){let _=l+n/s*Math.PI*2+(e()-.5)*.35,f=-.3+1.2*e();a.set(Math.cos(_)*Math.cos(f),Math.sin(f),Math.sin(_)*Math.cos(f)),r.speed=i*o*(.9+.2*e()),c=Math.max(c,this._glitterStar(t,a,r))}return this._flash(t,this.tone.accent,1.1),c+r.period}_ring(t){let e=this._rand,s=this._count(64,t,1.1),o=2.7,i=4.1*t.scale,[a,r]=t.colors,l=this._tmpA.set(t.x,t.y,t.z).sub(this._camPos).normalize(),c=this._tmpB.set(e()-.5,e()-.5,e()-.5).cross(l).normalize(),n=.55+.55*e(),_=this._w.copy(l).multiplyScalar(Math.cos(n)).addScaledVector(c,Math.sin(n)).normalize(),f=this._u.set(_.y,-_.x,0);f.lengthSq()<1e-4&&f.set(1,0,0),f.normalize();let h=this._p.copy(_).cross(f).normalize(),g=this._d,x=e()*Math.PI*2,b=0,M=(k,d,v,z,H)=>{for(let V=0;V<k;V++){let T=x+V/k*Math.PI*2;g.copy(f).multiplyScalar(Math.cos(T)).addScaledVector(h,Math.sin(T));let p=this._spec(t.t0);this._place(p,t,g,d*o*(1+.015*this._normal()),o),this._col(p,v,t.gain*z),p.life=(1.75+.25*e())*Math.pow(t.scale,.25),p.n=5,p.trail=.2,p.size=.052*t.sz*H,p.gs=.55,this._emit(p),b=Math.max(b,p.life),t.crackle&&e()<.6&&this._crackleFrom(p,t)}};M(s,i,a,1,1),e()<.4&&M(Math.round(s*.6),i*.55,r,.9,.9);let E=this._randomQuat(),A=Math.max(10,Math.round(22*t.scale));for(let k=0;k<A;k++){this._sphereDir(k,A,E,.1,g);let d=this._spec(t.t0);this._place(d,t,g,i*.22*o,o),this._col(d,r,t.gain*.8),d.life=1.1+.2*e(),d.n=3,d.trail=.12,d.size=.04*t.sz,d.gs=.5,this._emit(d)}return this._flash(t,a),b}_crossette(t){let e=this._rand,s=this._count(34,t,1.1),o=1.9,i=4.4*t.scale,a=Et(t.colors[0])?this.tone.strobe:t.colors[0],r=this._randomQuat(),l=this._d,c=this._u,n=this._w,_=this._p,f=0,h=1/0;for(let g=0;g<s;g++){this._sphereDir(g,s,r,.08,l);let x=i*o*(1+.05*this._normal()),b=(2.1+.3*e())*Math.pow(t.scale,.25),M=b*(.4+.08*e());h=Math.min(h,M);let E=Math.exp(-o*M);c.set((l.x*x+t.ivx)*E,(l.y*x+t.ivy)*E-G*.6*(1-E)/o,(l.z*x+t.ivz)*E);let A=c.lengthSq()>1e-6?c.normalize():c.set(0,1,0);n.set(A.y,-A.x,0),n.lengthSq()<1e-4&&n.set(1,0,0),n.normalize(),_.copy(A).cross(n).normalize();let k=e()*Math.PI*2,d=3.8*t.scale;for(let v=0;v<4;v++){let z=k+v*Math.PI/2,H=this._spec(t.t0);this._place(H,t,l,x,o),H.mode=It,this._col(H,a,t.gain),H.life=b,H.n=6,H.trail=.2,H.size=.05*t.sz,H.gs=.6,H.x0=(n.x*Math.cos(z)+_.x*Math.sin(z)+A.x*.3)*d,H.x1=(n.y*Math.cos(z)+_.y*Math.sin(z)+A.y*.3)*d,H.x2=(n.z*Math.cos(z)+_.z*Math.sin(z)+A.z*.3)*d,H.x3=v===0?M:-M,this._emit(H)}f=Math.max(f,b)}return t.crackleAt=Math.min(t.crackleAt,h),this._flash(t,a),f}_strobe(t){let e=this._rand,s=this._count(170,t),o=3.2,i=3.7*t.scale,a=t.colors[0]&&Et(t.colors[0])?t.colors[0]:this.tone.strobe,r=this._randomQuat(),l=this._d,c=0;for(let n=0;n<s;n++){this._sphereDir(n,s,r,.12,l);let _=this._spec(t.t0);this._place(_,t,l,i*o*(.82+.3*e()),o),_.mode=Zt,this._col(_,a,t.gain*1.1),_.life=(2.4+.8*e())*Math.pow(t.scale,.2),_.size=.045*t.sz,_.gs=.32,_.x0=.35+.3*e(),_.x1=6+7*e(),_.x2=.22+.1*e(),this._emit(_),c=Math.max(c,_.life),t.crackle&&e()<.4&&this._crackleFrom(_,t,1)}return this._flash(t,this.tone.strobe,.9),c}_saturn(t){let e=this._rand,s=4.3*t.scale,o=2.7,[i,a]=t.colors,r=this._d,l=0,c=this._randomQuat(),n=this._count(110,t);for(let k=0;k<n;k++){this._sphereDir(k,n,c,.04,r);let d=this._spec(t.t0);this._place(d,t,r,s*.46*o*(1+.03*this._normal()),o),this._col(d,i,t.gain),d.life=(1.7+.3*e())*Math.pow(t.scale,.25),d.n=3,d.trail=.07,d.size=.05*t.sz,d.gs=.5,this._emit(d),l=Math.max(l,d.life),t.crackle&&e()<.5&&this._crackleFrom(d,t)}let _=this._tmpA.set(t.x,t.y,t.z).sub(this._camPos).normalize(),f=this._tmpB.set(-_.z,0,_.x).normalize(),h=1.15+.25*e(),g=this._w.copy(_).multiplyScalar(Math.cos(h)).add(this._p.set(0,Math.sin(h),0));g.addScaledVector(f,(e()-.5)*.7).normalize();let x=this._u.copy(f).addScaledVector(g,-f.dot(g)).normalize(),b=this._p.copy(g).cross(x).normalize(),M=this._count(80,t,1.1),E=a===i?this.tone.white:a,A=e()*Math.PI*2;for(let k=0;k<M;k++){let d=A+k/M*Math.PI*2;r.copy(x).multiplyScalar(Math.cos(d)).addScaledVector(b,Math.sin(d));let v=this._spec(t.t0);this._place(v,t,r,s*1.12*o*(1+.012*this._normal()),o),this._col(v,E,t.gain),v.life=(1.85+.25*e())*Math.pow(t.scale,.25),v.n=4,v.trail=.14,v.size=.05*t.sz,v.gs=.5,this._emit(v),l=Math.max(l,v.life)}return this._flash(t,i),l}_senrin(t){let e=this._rand,[s,o]=t.colors,i=Math.max(7,Math.round(15*Math.pow(t.scale,.8)*Math.sqrt(t.density))),a=Math.max(8,Math.round(14*Math.sqrt(t.density))),r=2.2,l=4*t.scale,c=this._randomQuat().clone(),n=this._d,_=this._u,f=this._cp,h=this._C,g=0;for(let x=0;x<i;x++){this._sphereDir(x,i,c,.12,n);let b=.38+.85*(x+e())/i,M=this._spec(t.t0);this._place(M,t,n,l*r*(.75+.5*e()),r),this._col(M,this.tone.rocketDust,t.gain*.35),M.life=b,M.n=3,M.trail=.1,M.size=.03*t.sz,M.gs=.5,M.flick=.5,this._emit(M),this._posAt(M,b,f),b<t.crackleAt&&(t.crackleAt=b);let E=x%3===2?o:s,A=(.95+.3*e())*t.scale;for(let k=0;k<a;k++){this._sphereDir(k,a,this._randomQuat(),.08,_);let d=A*3.4*(1+.05*this._normal());h.px=f.x,h.py=f.y,h.pz=f.z,h.vx=_.x*d,h.vy=_.y*d,h.vz=_.z*d,h.k=3.4,h.gs=.45,h.r=E[0]*t.gain,h.g=E[1]*t.gain,h.b=E[2]*t.gain,h.life=.75+.3*e(),h.mode=at,h.seed=e(),h.n=3,h.trail=.08,h.size=.042*t.sz,h.flick=.3,h.x0=h.x1=h.x2=h.x3=0,h.t0=t.t0+b,this._emit(h),g=Math.max(g,b+h.life)}h.mode=Ft,h.r=(E[0]*.5+W[0]*.5)*.22*t.gain,h.g=(E[1]*.5+W[1]*.5)*.22*t.gain,h.b=(E[2]*.5+W[2]*.5)*.22*t.gain,h.vx=h.vy=h.vz=0,h.k=1,h.n=1,h.trail=0,h.life=.14,h.size=.9*t.scale,h.x0=16,h.t0=t.t0+b,this._emit(h)}return this._flash(t,s,.5),g}_multibreak(t){let e=this._rand,s=Math.max(7,Math.round(12*Math.pow(t.scale,.8)*Math.sqrt(t.density))),o=Math.max(8,Math.round(13*Math.sqrt(t.density))),i=1.9,a=4.3*t.scale,[r,l]=t.colors,c=l===r?this.tone.white:l,n=this._randomQuat().clone(),_=this._d,f=this._w,h=0,g=1/0;for(let x=0;x<s;x++){this._sphereDir(x,s,n,.07,_);let b=a*i*(1+.05*this._normal()),M=(2+.3*e())*Math.pow(t.scale,.25),E=.62+.12*e();g=Math.min(g,E);let A=2.9*t.scale,k=this._randomQuat();for(let d=0;d<o;d++){let v=this._spec(t.t0);this._place(v,t,_,b,i),v.mode=It,this._col(v,d===0?r:c,t.gain),v.life=M,v.n=d===0?6:3,v.trail=d===0?.24:.09,v.size=(d===0?.066:.05)*t.sz,v.gs=.6,this._sphereDir(d,o,k,.1,f),v.x0=f.x*A,v.x1=f.y*A,v.x2=f.z*A,v.x3=d===0?E:-E,this._emit(v)}h=Math.max(h,M)}return t.crackleAt=Math.min(t.crackleAt,g),this._flash(t,r),h}_horsetail(t){let e=this._rand,s=this._count(44,t),o=.95,i=3.3*t.scale,a=this._d,r={k:o,speed:0,head:t.explicit?t.colors[0]:this.tone.palmHead,headGain:.9,residue:t.explicit?t.colors[0]:this.tone.palmTrail,life:[2.6*Math.pow(t.scale,.2),3.2*Math.pow(t.scale,.2)],sparks:26,period:1.3,size:.055,gs:1.25,flick:.35,droop:.5,streak:{n:14,trail:1.25,size:.04,gain:.55,flick:.15}},l=(e()-.5)*.5,c=0;for(let n=0;n<s;n++){let _=e()*Math.PI*2,f=.72+.6*e();a.set(Math.cos(_)*Math.cos(f)+l,Math.sin(f),Math.sin(_)*Math.cos(f)).normalize(),r.speed=i*o*(.75+.5*e()),c=Math.max(c,this._glitterStar(t,a,r))}return this._flash(t,this.tone.accent,.8),c+r.period}_jellyfish(t){let e=this._rand,s=2.5,o=4.1*t.scale,i=Math.pow(t.scale,.2),a=t.explicit?t.colors[0].map((p,S)=>.45*p+.55*this.tone.white[S]):this.tone.jellyBell,r=t.explicit?t.colors[0]:this.tone.jellyTrail,l=this._d,c=this._jView.set(t.x,t.y,t.z).sub(this._camPos).normalize(),n=(e()-.5)*.3,_=Math.cos(n),f=Math.sin(n),h=.68,g=e()*Math.PI*2,x=(p,S,I)=>{let L=Math.sqrt(Math.max(0,1-p*p)),y=1/Math.sqrt(L*L+p*p/(h*h)),B=Math.cos(S)*L*y,F=p*y;return I.set(B*_-F*f,B*f+F*_,Math.sin(S)*L*y)},b=0,M=this._count(300,t);for(let p=0;p<M;p++){let S=.08+.92*(1-(p+.5)/M);x(S,g+p*2.399963229728653,l);let I=l.length(),L=Math.abs(l.dot(c))/I;if(e()>.2+.8*Math.pow(1-L,1.3))continue;let y=this._spec(t.t0);l.divideScalar(I),this._place(y,t,l,I*o*s*(1+.025*this._normal()),s),this._col(y,a,t.gain*(.85+.3*(1-S))),y.life=(3+.6*e())*i,y.n=3,y.trail=.12,y.size=.054*t.sz,y.gs=.2,y.flick=.45,this._emit(y),b=Math.max(b,y.life)}let E=this._count(52,t),A=.62,k=Math.exp(-s*A),d={k:1.5,speed:0,head:r,headGain:.9,residue:r,life:[4.2*i,5.2*i],sparks:44,period:3,size:.044,gs:.55,flick:.35,droop:.22,streak:{n:16,trail:2.6,size:.032,gain:.4,flick:.12}},v={...t,t0:t.t0+A,ivx:0,ivy:0,ivz:0},z=this._jVel;for(let p=0;p<E;p++){let S=g+(p+.6*(e()-.5))/E*Math.PI*2,I=.03+.06*e();x(I,S,l);let L=o*s*(1+.04*this._normal()),y=this._spec(t.t0);this._place(y,t,l,L,s),this._col(y,a,t.gain*1.1),y.life=(3.2+.4*e())*i,y.n=3,y.trail=.08,y.size=.058*t.sz,y.gs=.22,this._emit(y);let B=(1-k)/s;v.x=t.x+y.vx*B,v.y=t.y+y.vy*B-G*y.gs*(A-B)/s,v.z=t.z+y.vz*B,z.set(y.vx*k,y.vy*k-G*y.gs*(1-k)/s,y.vz*k),z.multiplyScalar(.45+.3*e()),z.y-=o*(.1+.16*e()),d.speed=z.length(),d.k=1.35+.4*e(),d.gs=.45+.2*e(),b=Math.max(b,A+this._glitterStar(v,z.normalize(),d))}let H=Math.max(3,Math.round(6*Math.min(1,t.density+.2))),V={...d,head:a,residue:a,headGain:.6,life:[2.4*i,3*i],sparks:30,period:2.2,streak:null},T={...t,t0:t.t0+.2,y:t.y-.12*o};for(let p=0;p<H;p++){let S=p/H*Math.PI*2+e();l.set(Math.cos(S)*.1,-1,Math.sin(S)*.1).normalize(),V.speed=o*(.25+.2*e()),V.k=1.6,V.gs=.3,b=Math.max(b,.2+this._glitterStar(T,l,V))}return this._flash(t,a,.85),b+d.period}_dragonEggs(t){let e=this._rand,s=this._count(70,t),o=2.8,i=2.8*t.scale,a=this._randomQuat(),r=this._d,l=0;for(let c=0;c<s;c++){this._sphereDir(c,s,a,.15,r);let n=this._spec(t.t0);this._place(n,t,r,i*o*(.8+.4*e()),o),this._col(n,this.tone.willowTrail,t.gain*.75),n.life=.8+.3*e(),n.n=4,n.trail=.22,n.size=.04*t.sz,n.gs=.5,n.flick=.4,this._emit(n),this._crackleFrom(n,t,3),l=Math.max(l,n.life+.4)}return this._flash(t,this.tone.accent,.6),l}_textAccent(t,e,s=Tt){let o=this._count(80,t,.6),i=2.8,a=this._randomQuat(),r=this._d,l={k:i,speed:0,head:s,headGain:.8,residue:s,life:[1,1.4],sparks:10,period:.45,size:.045,gs:.6,flick:.7,droop:.4,streak:null};for(let c=0;c<o;c++)this._sphereDir(c,o,a,.05,r),l.speed=e*i*(1+.04*this._normal()),this._glitterStar(t,r,l)}_cdCount(t=this.density){return Math.round(O(2300*t,900,2600))}async _countdownCloud(t,e){var B,F;let s=t.join("")+":"+e,o=t.map((u,m)=>Math.round(e*(be[m]??1))),i=Math.max(e,...o);if(((B=this._cd)==null?void 0:B.key)===s&&(this._cd.fontOk||!((F=document.fonts)!=null&&F.check(`${Y.weight} 100px "${Y.family}"`,t.join("")))))return this._cd;if(typeof document>"u")return null;let a=await this._ensureFont(t.join(""),Y);a||(this._fonts.delete(Y.family+"|"+t.join("")),a=await this._ensureFont(t.join(""),Y,6e3),a||console.warn("[glt] countdown font not loaded, using a system font"));let r=[],l=0,c=0,n=0;for(let u of t){let m=await this._glyphPoints(u,i,Y);if(!m)return null;l||(l=m.hPx,c=m.step),r.push(m),n=Math.max(n,m.step)}let _=r.map((u,m)=>m===0?[1,1]:[Math.min(1,we*r[0].wPx/u.wPx),0]);for(let u of _)u[1]=Math.pow(u[0],ve);_.forEach((u,m)=>u[0]*=Yt[m]??1);let f=r.map((u,m)=>Math.pow(u.step*Math.sqrt(_[m][0]*_[m][1]*(i/o[m]))/(n*Math.sqrt(i/e)),.45)),h=this._rand,g=Math.max(8,Math.round(Math.sqrt(i)*.8)),x=r.map((u,m)=>{let[q,P]=_[m],D=[];for(let C=0;C<u.pts.length;C+=2)D.push([(u.pts[C]-u.cx)/l*q,-(u.pts[C+1]-u.cy)/l*P,u.edge(u.pts[C],u.pts[C+1])]);for(let C=D.length-1;C>0;C--){let X=Math.floor(h()*(C+1));[D[C],D[X]]=[D[X],D[C]]}D.length=Math.min(D.length,i);let ot=D.length,Z=u.step/l*.35*Math.sqrt(q*P);for(;D.length<i;){let C=D[Math.floor(h()*ot)];D.push([C[0]+(h()-.5)*Z,C[1]+(h()-.5)*Z,C[2]])}D.sort((C,X)=>X[1]-C[1]);let J=[];for(let C=0;C<i;C+=g)J.push(...D.slice(C,C+g).sort((X,tt)=>X[0]-tt[0]));return J}),b=new Float32Array(i*3),M=new Float32Array(i*4),E=new Float32Array(i*4),A=new Float32Array(i*4),k=new Float32Array(i*3),d=new Float32Array(i*4),v=u=>{let m=Array.from({length:i},(P,D)=>D);for(let P=i-1;P>0;P--){let D=Math.floor(h()*(P+1));[m[P],m[D]]=[m[D],m[P]]}let q=new Uint8Array(i);for(let P=0;P<Math.min(u,i);P++)q[m[P]]=1;return q},z=t.map((u,m)=>v(o[m])),H=z[z.length-1].slice(),V=e-H.reduce((u,m)=>u+m,0);for(let u=0;u<20*i&&V>0;u++){let m=Math.floor(h()*i);H[m]||(H[m]=1,V--)}z.push(H);for(let u=0;u<i;u++)d.set([z[0][u],z[1][u],z[2][u],z[3][u]],u*4);let T=.06;for(let u=0;u<i;u++){let[m,q,P]=x;b.set([m[u][0],m[u][1],(h()-.5)*T],u*3),M.set([q[u][0],q[u][1],(h()-.5)*T,h()],u*4),k.set([m[u][2],q[u][2],P[u][2]],u*3),E.set([P[u][0],P[u][1],(h()-.5)*T,.38+.4*h()+.1*P[u][1]],u*4);let D=h()*2-1,ot=h()*Math.PI*2,Z=Math.sqrt(1-D*D),J=Math.cos(ot)*Z+P[u][0]*1.2,C=Math.sin(ot)*Z+P[u][1]*.6+.15,X=D*.8,tt=Math.hypot(J,C,X)||1;A.set([J/tt,C/tt,X/tt,1.6+.9*h()],u*4)}let p=new ft;p.setAttribute("position",new N(b,3)),p.setAttribute("aB",new N(M,4)),p.setAttribute("aD",new N(E,4)),p.setAttribute("aE",new N(A,4)),p.setAttribute("aG",new N(k,3)),p.setAttribute("aL",new N(d,4));let S=this.uniforms,I={u_time:S.u_time,u_pixelScale:S.u_pixelScale,u_res:S.u_res,u_gain:S.u_gain,u_px:S.u_px,u_cd:{value:-1},u_centre:{value:new w},u_right:{value:new w(1,0,0)},u_up:{value:new w(0,1,0)},u_back:{value:new w(0,0,1)},u_scale:{value:3},u_size:{value:.05},u_gl:{value:1},u_colA:{value:new w(...this.textColors[0])},u_colB:{value:new w(...this.textColors[1])},u_txHot:S.u_txHot,u_txEmber:S.u_txEmber,u_dens:{value:new w(...f)}},L=new ut({uniforms:I,vertexShader:Vt,fragmentShader:dt,blending:ct,transparent:!0,depthWrite:!1,depthTest:!1}),y=new _t(p,L);return y.frustumCulled=!1,y.renderOrder=10,y.visible=!0,this._cd&&(this.object.remove(this._cd.points),this._cd.points.geometry.dispose(),this._cd.points.material.dispose()),this.object.add(y),this._cd={key:s,points:y,uniforms:I,step:c/l*Math.sqrt(i/e),fontOk:a},this._cd}_cdFrame(){let t=this._cd,e=this._camera;if(!t||!e)return;let s=this.now-this._cdStart;if(s>$+ye){this.stopCountdown();return}let o=t.uniforms;e.updateMatrixWorld();let i=this._tmpA.setFromMatrixPosition(e.matrixWorld);e.matrixWorld.extractBasis(o.u_right.value,o.u_up.value,o.u_back.value);let a=e.aspect<.8,r=this._cdDist||i.distanceTo(j),l=Math.tan(U.degToRad(e.fov)/2),c=.22,n=.84-c;if(!a){let h=this._tmpB.copy(i).sub(j).normalize().multiplyScalar(-r).add(se).sub(j),g=h.dot(o.u_up.value)/Math.max(.001,-h.dot(o.u_back.value))/l;c=.3,n=O(g,-.2,.93-c)}let _=c*2*r*l;if(o.u_centre.value.copy(i).addScaledVector(o.u_back.value,-r).addScaledVector(o.u_up.value,n*r*l),o.u_scale.value=_,o.u_size.value=O(t.step*_*.75,.028,.07)*Math.max(1,r/20),o.u_gl.value=G*.45/_,o.u_cd.value=Math.max(0,s),!this._cdBurst&&s>=$-Lt){this._cdBurst=!0;let f=$-s,h=o.u_centre.value.clone(),g=this._cdCol||this.textColors[0],x=this._ctx(h,this.now+f,Math.max(.6,_/3.2),[g,W],.6,!1,null,.6);this._textAccent(x,_*.85,g),this._flash(x,g,1.2),this._flush(),this._fire("burst",{position:h,type:"countdown",scale:1,delay:f,distance:r,ambient:!1})}}_ensureFont(t,e=Ot,s=3500){if(typeof document>"u"||!document.fonts)return Promise.resolve(!1);let o=e.family+"|"+t;if(!this._fonts.has(o)){let i=`${e.weight} 100px "${e.family}"`,a=async()=>{let l=await document.fonts.load(i,t).catch(()=>[]);return l.length||(await document.fonts.ready,l=await document.fonts.load(i,t).catch(()=>[])),l.length>0},r=new Promise(l=>setTimeout(()=>l(!1),s));this._fonts.set(o,Promise.race([a(),r]))}return this._fonts.get(o)}async _glyphPoints(t,e,s=Ot){await this._ensureFont(t,s);let o=t.split(`
`).filter(T=>T.length);if(!o.length)return null;let i=150,a=this._glyphCanvas||(this._glyphCanvas=document.createElement("canvas")),r=a.getContext("2d",{willReadFrequently:!0}),l=`${s.weight} ${i}px ${s.stack}`;r.font=l;let c=1;for(let T of o)c=Math.max(c,r.measureText(T).width);let n=i*1.12,_=Math.ceil(c+i*.6),f=Math.ceil(n*o.length+i*.6);a.width=_,a.height=f,r=a.getContext("2d",{willReadFrequently:!0}),r.font=l,r.fillStyle="#fff",r.textAlign="center",r.textBaseline="middle",o.forEach((T,p)=>r.fillText(T,_/2,f/2+(p-(o.length-1)/2)*n));let h=r.getImageData(0,0,_,f).data,g=0,x=_,b=f,M=0,E=0;for(let T=0;T<f;T++)for(let p=0;p<_;p++)h[(T*_+p)*4+3]>127&&(g++,p<x&&(x=p),p>M&&(M=p),T<b&&(b=T),T>E&&(E=T));if(!g)return null;let A=this._rand,k=T=>{let p=[];for(let S=b;S<=E;S+=T)for(let I=x;I<=M;I+=T)for(let L=0;L<4;L++){let y=Math.floor(I+A()*T),B=Math.floor(S+A()*T);if(y<=M&&B<=E&&h[(B*_+y)*4+3]>127){p.push(y+.5,B+.5);break}}return p},d=Math.sqrt(g/e),v=k(d),z=v.length/2;(z<e*.9||z>e*1.12)&&(d*=Math.sqrt(z/e),v=k(d));let H=(T,p)=>T>=0&&p>=0&&T<_&&p<f&&h[(p*_+T)*4+3]>127;return{pts:v,edge:(T,p)=>{let S=Math.floor(T),I=Math.floor(p),L=Math.max(2,d*1.6);for(let y of[.5,1]){let B=Math.round(L*y);for(let F=0;F<8;F++){let u=F*Math.PI/4;if(!H(S+Math.round(Math.cos(u)*B),I+Math.round(Math.sin(u)*B)))return y===.5?1:.55}}return 0},step:d,cx:(x+M+1)/2,cy:(b+E+1)/2,wPx:M-x+1,hPx:E-b+1}}};export{rt as FIREWORK_TYPES,Nt as Fireworks,jt as GILDED_PALETTE};
