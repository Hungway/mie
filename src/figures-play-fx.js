// The light of 人影 at play (figures-play.js): what they hold, sparks off the sparklers, the string of
// firecrackers with its flashes, smoke and red paper. Drawn in the plane of the two (cm), a child of
// their mesh. Every particle knows from the clock alone where it is: born at the source where that
// was at the time (u_v: how fast the source moves), and only while the source burns (u_on, u_off).
import * as THREE from '../vendor/three.module.min.js';
import { STRING } from './figures-play.js';

// a streak or a soft round light: a quad from tail to head (aC.x), widened across (aC.y)
const SPARK_VS = /* glsl */ `
attribute vec3 aK; // source (0, 1), kind (0 spark, 1 glow, 2 flash, 3 smoke, 4 paper), seed
attribute vec4 aM; // direction, reach (cm), rate (1/s), size (cm)
attribute vec2 aC; // corner: along 0..1, across -1..1
attribute vec4 aCol; // w: takes the source's tint
uniform float u_t;
uniform float u_cmPx; // cm to a screen pixel
uniform float u_gain;
uniform float u_z;
uniform vec2 u_o[2]; // the sources (cm)
uniform vec2 u_v[2]; // their speed (cm/s)
uniform vec3 u_lit[2]; // lit at, out at, how bright now
uniform vec3 u_tint[2];
varying vec2 vC;
varying vec3 vCol;
varying float vK;
float h1(float n) { return fract(sin(n * 91.345) * 47453.545); }
void main() {
  float kind = aK.y;
  bool two = aK.x > 0.5;
  vec2 src = two ? u_o[1] : u_o[0];
  vec2 vel = two ? u_v[1] : u_v[0];
  vec3 lit = two ? u_lit[1] : u_lit[0];
  float cyc = u_t * aM.z + aK.z * 17.0;
  float life = fract(cyc);
  float n = mod(floor(cyc), 97.0) + aK.z * 131.0;
  float born = u_t - life / aM.z;
  float gain = step(lit.x, born) * step(born, lit.y);
  vec2 p;
  vec2 at = src - vel * min(life / aM.z, 0.5);
  if (kind < 0.5) {
    // a needle of light flying out, slowing, falling a little as it dies
    float a = aM.x + (h1(n) - 0.5) * 1.6;
    float R = aM.y * (0.35 + 0.65 * h1(n + 3.1));
    vec2 dir = vec2(cos(a), sin(a));
    float l0 = max(life - 0.22, 0.0);
    vec2 A = dir * R * (1.0 - pow(1.0 - life, 2.2)) - vec2(0.0, 13.0 * life * life);
    vec2 B = dir * R * (1.0 - pow(1.0 - l0, 2.2)) - vec2(0.0, 13.0 * l0 * l0);
    vec2 along = A - B;
    vec2 side = normalize(vec2(-along.y, along.x) + 1e-4);
    p = at + mix(B, A, aC.x) + side * aC.y * max(aM.w, 0.9 * u_cmPx);
    gain *= pow(1.0 - life, 0.8) * (0.6 + 0.9 * h1(n + 7.7));
  } else if (kind < 1.5) {
    p = src + vec2(aC.x * 2.0 - 1.0, aC.y) * aM.w * (0.92 + 0.08 * sin(u_t * 31.0 + aK.z * 50.0));
    gain = lit.z;
  } else if (kind < 2.5) {
    // firecrackers going off: short and hard, here and there round the end of the string
    float a = h1(n) * 6.2831;
    p = at + vec2(cos(a), sin(a) * 1.15) * aM.y * sqrt(h1(n + 1.7)) + vec2(aC.x * 2.0 - 1.0, aC.y) * aM.w * (0.5 + h1(n + 2.2));
    gain *= pow(1.0 - life, 3.0) * step(0.25, h1(n + 9.0)) * 1.5;
  } else if (kind < 3.5) {
    p = at + vec2((h1(n) - 0.5) * 34.0 - life * 26.0, life * aM.y) + vec2(aC.x * 2.0 - 1.0, aC.y) * aM.w * (0.45 + life);
    gain *= smoothstep(0.0, 0.2, life) * (1.0 - life);
  } else {
    // red paper: thrown out, then fluttering to the ground
    float a = h1(n) * 6.2831;
    float R = aM.y * (0.3 + 0.7 * h1(n + 3.1));
    vec2 c0 = at + vec2(cos(a), sin(a) * 0.8 + 0.35) * R * (1.0 - pow(1.0 - life, 3.0));
    c0.y = max(c0.y - (30.0 + src.y) * life * life, -7.0 + 20.0 * h1(n + 5.0));
    float r = n + life * 14.0;
    vec2 c = vec2(aC.x * 2.0 - 1.0, aC.y * 0.62 * (0.35 + 0.65 * abs(sin(r * 1.3))));
    p = c0 + vec2(cos(r) * c.x - sin(r) * c.y, sin(r) * c.x + cos(r) * c.y) * max(aM.w, 1.1 * u_cmPx);
    gain *= 1.0 - smoothstep(0.9, 1.0, life);
  }
  gain *= u_gain;
  vC = aC;
  vK = kind;
  vCol = mix(aCol.rgb, two ? u_tint[1] : u_tint[0], aCol.w) * gain;
  gl_Position = gain > 0.0 ? projectionMatrix * modelViewMatrix * vec4(p, u_z, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`;
const SPARK_FS = /* glsl */ `
varying vec2 vC;
varying vec3 vCol;
varying float vK;
void main() {
  float g;
  if (vK < 0.5) g = (1.0 - vC.y * vC.y) * smoothstep(0.0, 0.7, vC.x);
  else if (vK > 3.5) g = 1.0;
  else {
    vec2 q = vec2(vC.x * 2.0 - 1.0, vC.y);
    float r = dot(q, q);
    if (r > 1.0) discard;
    g = vK < 1.5 ? exp(-r * 60.0) * 1.7 + exp(-r * 5.0) * 0.07 * (1.0 - r) : vK < 2.5 ? exp(-r * 9.0) * (1.0 - r) : exp(-r * 2.6) * (1.0 - r);
  }
  gl_FragColor = vec4(vCol * g, 1.0);
}
`;

// a stick (or the pole): lit from its burning end
const STICK_VS = /* glsl */ `
attribute vec3 aS; // which, along 0..1, across -1..1
uniform vec4 u_line[2]; // from, to (cm)
uniform vec2 u_a; // how solid each is
uniform float u_w;
uniform float u_cmPx;
uniform float u_z;
varying vec3 vS;
void main() {
  bool two = aS.x > 0.5;
  vec4 l = two ? u_line[1] : u_line[0];
  vec2 d = l.zw - l.xy;
  vec2 n = normalize(vec2(-d.y, d.x) + 1e-4);
  vS = vec3(two ? u_a.y : u_a.x, aS.yz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(l.xy, l.zw, aS.y) + n * aS.z * max(u_w, 0.6 * u_cmPx), u_z, 1.0);
}
`;
const STICK_FS = /* glsl */ `
uniform vec3 u_col;
uniform vec2 u_tone; // brightness at the hand, at the end
varying vec3 vS;
void main() {
  gl_FragColor = vec4(u_col * mix(u_tone.x, u_tone.y, vS.y * vS.y) * (1.0 - 0.35 * vS.z), vS.x);
}
`;

// the string, painted: pairs of crackers off a cord, a knot of red silk at the top
function stringTexture(len) {
  const k = 8;
  const W = 32;
  const cv = document.createElement('canvas');
  cv.width = W * k;
  cv.height = Math.ceil(len * k);
  const c = cv.getContext('2d');
  c.scale(k, k);
  c.fillStyle = '#7a4a18';
  c.fillRect(W / 2 - 0.5, 0, 1, len);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const one = (x, y, a) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const g = c.createLinearGradient(0, -2.1, 0, 2.1);
    g.addColorStop(0, '#ff5a3c');
    g.addColorStop(0.45, '#e0261c');
    g.addColorStop(1, '#7e0d10');
    c.fillStyle = g;
    c.fillRect(0, -2.1, 11.5, 4.2);
    c.fillStyle = '#ffcf6e';
    c.fillRect(1.2, -2.1, 1.3, 4.2);
    c.fillRect(9.6, -2.1, 1.3, 4.2);
    c.restore();
  };
  for (let y = 11; y < len - 6; y += 4.7) {
    one(W / 2, y, 0.5 + (rnd() - 0.5) * 0.3);
    c.save();
    c.translate(W, 0);
    c.scale(-1, 1);
    one(W / 2, y + 2.2, 0.5 + (rnd() - 0.5) * 0.3);
    c.restore();
  }
  c.fillStyle = '#e8b04e';
  c.beginPath();
  c.arc(W / 2, 6, 4.4, 0, 7);
  c.fill();
  c.fillStyle = '#d3221b';
  c.beginPath();
  c.arc(W / 2, 6, 3.3, 0, 7);
  c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { t, W };
}


const WHITE = [2.6, 2.3, 1.7, 0];
const GOLD = [2.7, 1.55, 0.5, 0];
const TINT = [2.7, 1.55, 0.5, 1];
const QUAD = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]];

// kind: 'sparkler' (two sources, the tips) or 'cracker' (one, the burning end of the string)
export class PlayFx {
  constructor(kind) {
    this.kind = kind;
    this.group = new THREE.Group();
    this.group.visible = false;
    const crackers = kind === 'cracker';
    const k = [];
    const m = [];
    const c = [];
    const col = [];
    const add = (src, kd, dir, reach, rate, size, rgb) => {
      const s = Math.random();
      for (const [u, v] of QUAD) {
        k.push(src, kd, s);
        m.push(dir, reach, rate, size);
        c.push(u, v);
        col.push(...(rgb.length > 3 ? rgb : [...rgb, 0]));
      }
    };
    if (crackers) {
      for (let j = 0; j < 9; j++) add(0, 3, 0, 120, 0.3 + Math.random() * 0.2, 34, [0.05, 0.043, 0.045]);
      add(0, 1, 0, 0, 1, 74, [1.9, 0.9, 0.35]);
      for (let j = 0; j < 24; j++) add(0, 2, 0, 30, 5 + Math.random() * 5, 5 + Math.random() * 7, [2.9, 2.2, 1.35]);
      for (let j = 0; j < 120; j++) add(0, 0, (j / 120) * 6.2832, 62, 2.4 + Math.random() * 2.8, 0.4, j % 3 ? GOLD : WHITE);
      for (let j = 0; j < 210; j++) add(0, 4, 0, 74, 0.4 + Math.random() * 0.4, 1.9, Math.random() < 0.14 ? [2.4, 1.5, 0.45] : [2.5, 0.24, 0.13]);
    } else {
      for (const i of [0, 1]) {
        for (let j = 0; j < 160; j++) {
          const r = Math.random();
          add(i, 0, (j / 160) * 6.2832, r < 0.6 ? 26 : 52, 2 + Math.random() * 2.6, 0.32, r < 0.35 ? WHITE : r < 0.72 ? GOLD : TINT);
        }
        add(i, 1, 0, 0, 1, 44, [2.6, 1.75, 0.85]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(k.length), 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(m, 4));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4));
    const v2 = () => [new THREE.Vector2(), new THREE.Vector2()];
    const cmPx = { value: 1 };
    // the sparklers are held just behind the two, so the light never washes over their outline
    const z = { value: crackers ? 1.2 : -1.5 };
    this.u = {
      u_t: { value: 0 },
      u_cmPx: cmPx,
      u_gain: { value: 1 },
      u_z: z,
      u_o: { value: v2() },
      u_v: { value: v2() },
      u_lit: { value: [new THREE.Vector3(1e6, 1e6, 0), new THREE.Vector3(1e6, 1e6, 0)] },
      u_tint: { value: [new THREE.Vector3(...GOLD), new THREE.Vector3(...GOLD)] },
    };
    const part = (geo, mat, order) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.group.add(mesh);
      return mesh;
    };
    part(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: SPARK_VS, fragmentShader: SPARK_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 7);
    const sg = new THREE.BufferGeometry();
    const sp = [];
    for (const i of crackers ? [0] : [0, 1]) for (const [u, v] of QUAD) sp.push(i, u, v);
    sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(sp.length), 3));
    sg.setAttribute('aS', new THREE.Float32BufferAttribute(sp, 3));
    this.stick = {
      u_line: { value: [new THREE.Vector4(), new THREE.Vector4()] },
      u_a: { value: new THREE.Vector2() },
      u_w: { value: crackers ? 1.15 : 0.45 },
      u_cmPx: cmPx,
      u_z: { value: z.value - 0.3 },
      u_col: { value: new THREE.Vector3(1, 0.62, 0.26) },
      u_tone: { value: new THREE.Vector2(crackers ? 0.28 : 0.12, crackers ? 0.5 : 0.55) },
    };
    part(sg, new THREE.ShaderMaterial({ uniforms: this.stick, vertexShader: STICK_VS, fragmentShader: STICK_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 5);
    if (crackers) {
      const { t, W } = stringTexture(STRING);
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
      mat.color.setRGB(1.35, 1.2, 1.1);
      mat.toneMapped = false;
      this.W = W;
      this.string = part(new THREE.PlaneGeometry(1, 1), mat, 6);
      this.string.position.z = 0.6;
    }
    this.last = [null, null];
  }

  // a new go: nothing burns yet
  start() {
    this.u.u_t.value = 0;
    this.last = [null, null];
    for (const l of this.u.u_lit.value) l.set(1e6, 1e6, 0);
    this.group.visible = true;
  }

  // S: what they hold (figures-play.js), burning at `at` (its end unless given)
  step(dt, S, gain) {
    const u = this.u;
    const t = (u.u_t.value += dt);
    u.u_gain.value = gain;
    const a = [0, 0];
    S.forEach((s, i) => {
      const [x, y] = s.at || s.to;
      const was = this.last[i];
      if (was && dt > 0) {
        const v = u.u_v.value[i];
        const f = 1 - Math.exp(-dt / 0.06);
        v.x += ((x - was[0]) / dt - v.x) * f;
        v.y += ((y - was[1]) / dt - v.y) * f;
      }
      this.last[i] = [x, y];
      u.u_o.value[i].set(x, y);
      const lit = u.u_lit.value[i];
      if (s.g > 0.02 && lit.x > 1e5) lit.x = t;
      if (s.g <= 0.02 && lit.x < 1e5 && lit.y > 1e5) lit.y = t;
      lit.z = s.g;
      this.stick.u_line.value[i].set(s.from[0], s.from[1], s.to[0], s.to[1]);
      a[i] = s.a * gain;
    });
    this.stick.u_a.value.set(a[0], a[1]);
  }

  // the string: hanging from (x, top), this much of it left (0..1), its last cm on the ground
  hang(x, top, left, alpha) {
    const q = this.string;
    const len = Math.max(0.01, Math.min(STRING * left, top - 1));
    q.scale.set(this.W, len, 1);
    q.position.set(x, top - len / 2, 0.6);
    const uv = q.geometry.attributes.uv;
    const v = 1 - len / STRING;
    if (Math.abs(uv.getY(2) - v) > 1e-4) {
      uv.setY(2, v);
      uv.setY(3, v);
      uv.needsUpdate = true;
    }
    q.material.opacity = alpha;
    q.visible = left > 0.02 && alpha > 0.01;
  }
}
