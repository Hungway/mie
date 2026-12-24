// Shooting stars (流星) crossing the far night sky.
//
// All meteors share one draw call: SLOTS screen-aligned quads whose data live in uniforms. The
// vertex shader builds each quad around the projected streak; the fragment shader draws a thin
// bright head with a small halo (bright enough to reach the bloom) and a tapered train that
// fades out behind it. A meteor is spawned in world space on a far sphere, inside the current
// view, mostly in its upper part and clear of the page text and the crown. Its path is kept in
// the sky frame relative to the camera (like the stars, see Experience._updateSky), so turning or
// zooming the view never sweeps it across the tree or the camera; it is drawn only well above
// the horizon and fades out wherever it would pass behind the crown.
//
// Timing runs on the page clock, so it pauses with the tab and freezes with ?still: nothing until
// the scene is revealed, then about one every 6 s (never closer than 2.5 s), and now and then a
// second one right after the first. Lengths vary (in units of the screen's shorter side, so a
// phone and a monitor look alike): most are medium (0.35-0.65 of it, burning about a second),
// some short, and about one in seven to ten is a long one (0.85-1.6, about two seconds) that crosses most
// of the sky. A long one that finds no clear path (text, crown) becomes a medium one.
//
// URL, for stills:
//   ?meteor        keep a meteor on screen; with ?still it is frozen mid-flight
//   ?meteor=0.7    the same, frozen at that point of its flight (0 = just lit, 1 = burnt out)
import * as THREE from '../vendor/three.module.min.js';
import { CROWN } from './tree.js';
import { mulberry32, clamp } from './util.js';

const SLOTS = 4;
const DIST = 92; // distance from the camera at spawn, in front of the star sphere
const AVOID = '.title-block, .poem, .letter, .top-right';

const CROWN_GLSL = /* glsl */ `
// Dim what lies behind the crown: how close the camera ray to P passes to the crown's centre,
// in crown radii (the crown is a cloud of lights, so it never hides completely).
float crownVis(vec3 P) {
  vec3 rad = vec3(${CROWN.rx.toFixed(2)}, ${CROWN.ry.toFixed(2)}, ${CROWN.rx.toFixed(2)});
  vec3 o = (cameraPosition - vec3(0.0, ${CROWN.cy.toFixed(2)}, 0.0)) / rad;
  vec3 d = (P - cameraPosition) / rad;
  float t = clamp(-dot(o, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  return smoothstep(0.85, 1.1, length(o + d * t));
}
`;

export const METEOR_VS = /* glsl */ `
#define SLOTS ${SLOTS}
uniform float u_time;
uniform float u_fade;
uniform float u_dpr;
uniform vec2 u_res;
uniform float u_skyRot;
uniform vec3 u_pal[6];
uniform vec4 u_mA[SLOTS]; // start xyz (sky frame, from the camera), birth time
uniform vec4 u_mB[SLOTS]; // velocity xyz, life
uniform vec4 u_mC[SLOTS]; // train time, gain, head half width (css px), -

varying vec2 vQ;    // px from the head
varying vec2 vSeg;  // px from the head to the end of the train
varying vec4 vT;    // age, time the head reached, time the end of the train was laid, train time
varying vec4 vL;    // life, half width px, head radius px, gain
varying vec3 vHW;   // world head / train end, for the crown test
varying vec3 vTW;
varying vec3 vHead;
varying vec3 vTail;
varying float vSky;

vec3 toWorld(vec3 q) {
  float c = cos(u_skyRot);
  float s = sin(u_skyRot);
  return cameraPosition + vec3(c * q.x - s * q.z, q.y, s * q.x + c * q.z);
}

#define HIDE { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

void main() {
  int i = int(position.z + 0.5);
  vec4 A = u_mA[i];
  vec4 B = u_mB[i];
  vec4 C = u_mC[i];
  float age = u_time - A.w;
  float life = B.w;
  float tau = C.x;
  if (age < 0.0 || age > life + tau) HIDE
  float th = min(age, life);
  float tt = clamp(age - tau, 0.0, life);
  vec3 H = toWorld(A.xyz + B.xyz * th);
  vec3 T = toWorld(A.xyz + B.xyz * tt);
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 cH = mvp * vec4(H, 1.0);
  vec4 cT = mvp * vec4(T, 1.0);
  if (cH.w < 0.5 || cT.w < 0.5) HIDE
  vec2 hres = 0.5 * u_res;
  vec2 sH = cH.xy / cH.w * hres;
  vec2 sT = cT.xy / cT.w * hres;
  vec2 d = sH - sT;
  float len = length(d);
  vec2 dir;
  if (len > 0.5) {
    dir = d / len;
  } else {
    vec4 cN = mvp * vec4(toWorld(A.xyz + B.xyz * (th + 0.05)), 1.0);
    vec2 m = cN.xy / cN.w * hres - sH;
    dir = m / max(length(m), 1e-4);
  }
  vec2 nrm = vec2(-dir.y, dir.x);
  float w = C.z * u_dpr;
  float rh = 1.3 * w + 0.35 * u_dpr;
  float halo = 8.0 * u_dpr;
  vec2 a = sT - dir * 2.0;
  vec2 b = sH + dir * halo;
  vec2 s = mix(a, b, position.x) + nrm * position.y * halo;
  gl_Position = vec4(s / hres * cH.w, cH.z, cH.w);
  vQ = s - sH;
  vSeg = sT - sH;
  vT = vec4(age, th, tt, tau);
  vL = vec4(life, w, rh, C.y * u_fade);
  vHW = H;
  vTW = T;
  // only well above the horizon (the tree's trunk and the floor lie below it)
  float elev = min(normalize(H - cameraPosition).y, normalize(T - cameraPosition).y);
  vSky = smoothstep(0.02, 0.045, elev);
  // warm white with a hint of the theme's glint colour
  vec3 warm = vec3(2.25, 2.0, 1.66);
  vHead = mix(warm, u_pal[4], 0.2);
  vTail = mix(warm, u_pal[4], 0.42) * 0.85;
}
`;

export const METEOR_FS = /* glsl */ `
uniform float u_dpr;
varying vec2 vQ;
varying vec2 vSeg;
varying vec4 vT;
varying vec4 vL;
varying vec3 vHW;
varying vec3 vTW;
varying vec3 vHead;
varying vec3 vTail;
varying float vSky;
${CROWN_GLSL}
// Brightness over the flight: quick to light, a slight swell, gone at the end.
float env(float t, float life) {
  float x = clamp(t / life, 0.0, 1.0);
  return smoothstep(0.0, 0.15, x) * (1.0 - smoothstep(0.65, 1.0, x)) * (0.7 + 0.5 * smoothstep(0.15, 0.6, x));
}
void main() {
  vec2 d = vSeg;
  float L2 = dot(d, d);
  float h = L2 > 0.25 ? clamp(dot(vQ, d) / L2, 0.0, 1.0) : 0.0;
  float dist = length(vQ - d * h);
  float age = vT.x;
  // each bit of the train glows as bright as the head was when it passed, then fades
  float te = mix(vT.y, vT.z, h);
  float fresh = clamp(1.0 - (age - te) / max(vT.w, 1e-3), 0.0, 1.0);
  float train = env(te, vL.x) * pow(fresh, 1.6);
  float w = vL.y * (0.3 + 0.7 * fresh);
  float wd = max(w, 0.6);
  float core = clamp(wd + 0.5 - dist, 0.0, 1.0) * (w / wd);
  float gs = 1.7 * u_dpr;
  float glow = exp(-dist * dist / (2.0 * gs * gs)) * 0.16;
  vec3 col = vTail * train * (core + glow);
  if (age < vL.x) {
    float e = env(age, vL.x);
    float r = length(vQ);
    float hs = 2.6 * u_dpr;
    float hc = clamp(vL.z + 0.5 - r, 0.0, 1.0);
    col += vHead * e * (hc * 1.5 + exp(-r * r / (2.0 * hs * hs)) * 0.28);
  }
  col *= crownVis(mix(vHW, vTW, h)) * vL.w * vSky;
  if (col.r + col.g + col.b < 1e-4) discard;
  gl_FragColor = vec4(col, 1.0);
}
`;

// How close the camera ray to P passes to the crown's centre, in crown radii (< 1: behind it).
function crownMiss(cam, P) {
  const ox = cam.x / CROWN.rx;
  const oy = (cam.y - CROWN.cy) / CROWN.ry;
  const oz = cam.z / CROWN.rx;
  const dx = (P.x - cam.x) / CROWN.rx;
  const dy = (P.y - cam.y) / CROWN.ry;
  const dz = (P.z - cam.z) / CROWN.rx;
  const t = clamp(-(ox * dx + oy * dy + oz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(ox + dx * t, oy + dy * t, oz + dz * t);
}

export class Meteors {
  // shared: the scene uniforms (u_time, u_fade, u_dpr, u_res, u_pal).
  // force: null, or the flight progress (0..1) at which to hold a meteor on screen (?meteor).
  constructor(shared, { force = null } = {}) {
    const vec4s = (w) => Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, 0, w));
    this.uniforms = {
      u_time: shared.u_time,
      u_fade: shared.u_fade,
      u_dpr: shared.u_dpr,
      u_res: shared.u_res,
      u_skyRot: shared.u_skyRot,
      u_pal: shared.u_pal,
      u_mA: { value: vec4s(-1e6) },
      u_mB: { value: vec4s(1) },
      u_mC: { value: vec4s(0) },
    };
    const pos = [];
    const index = [];
    for (let s = 0; s < SLOTS; s++) {
      pos.push(0, -1, s, 1, -1, s, 1, 1, s, 0, 1, s);
      index.push(s * 4, s * 4 + 1, s * 4 + 2, s * 4, s * 4 + 2, s * 4 + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    geo.setDrawRange(0, 0);
    this.geometry = geo;
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: METEOR_VS,
      fragmentShader: METEOR_FS,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Always in the scene (so its shader is compiled up front); with no meteor in flight the
    // draw range is empty and nothing is drawn.
    this.object = new THREE.Mesh(geo, this.material);
    this.object.frustumCulled = false;
    this.ends = new Array(SLOTS).fill(-Infinity);
    this.next = null;
    this.queue = [];
    this.force = force;
    this.rand = Math.random;
    this.stillRand = mulberry32(20260217);
    this._p = new THREE.Vector3();
  }

  // time: page clock (s). live: the scene has been revealed. quiet: hold off (fireworks show).
  // frozen: the page clock is stopped (?still).
  update(time, camera, { live = true, quiet = false, frozen = false } = {}) {
    if (!live) {
      this.next = null;
      this.queue.length = 0;
    } else {
      if (this.next === null) this.next = time + 1.5 + this.rand() * 3;
      if (!quiet && !document.hidden) {
        while (this.queue.length && this.queue[0].at <= time) this._spawn(time, camera, this.rand, this.queue.shift().like);
        if (time >= this.next) {
          const m = this._spawn(time, camera, this.rand);
          if (m && this.rand() < 0.2) this.queue.push({ at: time + 0.18 + this.rand() * 0.5, like: m });
          // on average every ~6 s, at random, never closer than 2.5 s
          this.next = time + (m ? Math.min(16, 2.5 - Math.log(1 - this.rand()) * 3.5) : 1);
        }
      } else if (time >= this.next) {
        this.next = time + 1.5;
      }
      if (this.force !== null && !this._busy(time)) {
        this._spawn(time, camera, frozen ? this.stillRand : this.rand, null, frozen ? this.force : 0);
      }
    }
    this.geometry.setDrawRange(0, this._busy(time) ? SLOTS * 6 : 0);
  }

  get active() {
    return this.geometry.drawRange.count > 0;
  }

  _busy(time) {
    return this.ends.some((e) => e > time);
  }

  _spawn(time, camera, rand, like = null, progress = 0) {
    const slot = this.ends.findIndex((e) => e <= time);
    if (slot < 0) return null;
    const m = this._plan(camera, rand, like) || (this.force !== null && !like ? this._plan(camera, rand, null, false) : null);
    if (!m) return null;
    // the path is stored in the sky frame, relative to the camera
    const rot = -this.uniforms.u_skyRot.value;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const cam = camera.position;
    for (const p of [m.p0, m.p1]) {
      p.sub(cam);
      const x = c * p.x - s * p.z;
      p.z = s * p.x + c * p.z;
      p.x = x;
    }
    const birth = time - progress * m.life;
    const tau = (m.life * m.tail) / m.travel;
    const u = this.uniforms;
    u.u_mA.value[slot].set(m.p0.x, m.p0.y, m.p0.z, birth);
    u.u_mB.value[slot].set((m.p1.x - m.p0.x) / m.life, (m.p1.y - m.p0.y) / m.life, (m.p1.z - m.p0.z) / m.life, m.life);
    u.u_mC.value[slot].set(tau, m.gain, m.width, 0);
    this.ends[slot] = birth + m.life + tau;
    return m;
  }

  // Pick a path on screen (NDC), then put it on the far sky. A companion follows a path nearly
  // parallel to its leader's, a little way off.
  _plan(camera, rand, like, avoidText = true) {
    const avoid = avoidText ? this._textBoxes() : [];
    // travel is in shorter-side units; kx, ky turn it into NDC along x and y
    const W = typeof window === 'undefined' ? 1 : window.innerWidth;
    const H = typeof window === 'undefined' ? 1 : window.innerHeight;
    const S = Math.min(W, H);
    const kx = (2 * S) / W;
    const ky = (2 * S) / H;
    const roll = rand();
    const wanted = roll < 0.14 ? 'long' : roll < 0.3 ? 'short' : 'medium';
    for (let tries = 0; tries < 90; tries++) {
      const size = wanted === 'long' && tries >= 50 ? 'medium' : wanted;
      let x0;
      let y0;
      let ang;
      let travel;
      let tail;
      let life;
      if (like) {
        ang = like.ang + (rand() - 0.5) * 0.1;
        const off = (0.05 + rand() * 0.08) * (rand() < 0.5 ? -1 : 1);
        const back = (rand() - 0.3) * 0.12;
        x0 = like.x0 + (-Math.sin(ang) * off + Math.cos(ang) * back) * kx;
        y0 = like.y0 + (Math.cos(ang) * off + Math.sin(ang) * back) * ky;
        travel = like.travel * (0.75 + rand() * 0.3);
        tail = like.tail * (0.8 + rand() * 0.3);
        life = like.life * (0.7 + rand() * 0.35);
      } else if (size === 'long') {
        // from near one side, high up, shallow down across most of the sky: as far as the frame
        // lets it (on a phone held upright that is about the whole width)
        const right = rand() < 0.5;
        x0 = (right ? -1 : 1) * (0.78 + rand() * 0.16);
        y0 = 0.6 + rand() * 0.34;
        const slope = ((5 + 20 * rand()) * Math.PI) / 180;
        ang = right ? -slope : Math.PI + slope;
        const room = Math.min((0.94 + Math.abs(x0)) / (Math.cos(slope) * kx), (y0 - 0.14) / (Math.sin(slope) * ky));
        travel = Math.min(1.6, room * (0.82 + rand() * 0.16));
        if (travel < 0.85) continue;
        tail = travel * (0.4 + rand() * 0.2);
        life = 1.5 + rand() * 0.7;
      } else {
        // mostly high and shallow, skimming the top of the sky; now and then a steeper one
        const high = rand() < 0.7;
        x0 = (rand() * 2 - 1) * 0.88;
        y0 = high ? 0.68 + rand() * 0.27 : 0.25 + rand() * 0.6;
        // fall sideways and down, into the frame
        const right = x0 < -0.25 ? true : x0 > 0.25 ? false : rand() < 0.5;
        const slope = ((high ? 6 + 18 * rand() : 18 + 30 * rand()) * Math.PI) / 180;
        ang = right ? -slope : Math.PI + slope;
        const short = size === 'short';
        travel = short ? 0.2 + rand() * 0.12 : 0.35 + rand() * 0.3;
        tail = travel * (0.38 + rand() * 0.17);
        life = short ? 0.5 + rand() * 0.3 : 0.7 + rand() * 0.5 + travel * 0.4;
      }
      const x1 = x0 + Math.cos(ang) * travel * kx;
      const y1 = y0 + Math.sin(ang) * travel * ky;
      if (!this._clear(camera, x0, y0, x1, y1, avoid)) continue;
      const p0 = this._sky(camera, x0, y0, new THREE.Vector3());
      const p1 = this._sky(camera, x1, y1, new THREE.Vector3());
      const bright = size === 'long' ? 1.2 + rand() * 0.2 : rand() < 0.12 ? 1.35 : 0.75 + rand() * 0.35;
      return { x0, y0, ang, travel, tail, life, p0, p1, gain: bright, width: (size === 'long' ? 0.72 : 0.62) + rand() * 0.2, size };
    }
    return null;
  }

  _sky(camera, x, y, out) {
    out.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    return out.multiplyScalar(DIST).add(camera.position);
  }

  // The whole path in frame, in the sky above the horizon, off the page text and not behind the crown.
  _clear(camera, x0, y0, x1, y1, boxes) {
    let hidden = 0;
    for (let i = 0; i <= 6; i++) {
      const f = i / 6;
      const x = x0 + (x1 - x0) * f;
      const y = y0 + (y1 - y0) * f;
      if (Math.abs(x) > 0.96 || y > 0.96 || y < 0.12) return false;
      for (const b of boxes) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return false;
      const p = this._sky(camera, x, y, this._p);
      if (p.y < camera.position.y + DIST * 0.045) return false; // about 2.6° up
      if (crownMiss(camera.position, p) < 1.12) hidden++;
    }
    return hidden === 0;
  }

  // Page text and buttons (NDC boxes), so meteors cross open sky.
  _textBoxes() {
    const out = [];
    if (typeof document === 'undefined') return out;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const pad = 12;
    for (const el of document.querySelectorAll(AVOID)) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      out.push([((r.left - pad) / W) * 2 - 1, 1 - ((r.bottom + pad) / H) * 2, ((r.right + pad) / W) * 2 - 1, 1 - ((r.top - pad) / H) * 2]);
    }
    return out;
  }
}
