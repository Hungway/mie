// Fireworks lab: a dark stage with the main page's camera and bloom, for tuning and screenshots.
//
//   ?type=willow        one burst of a type at t=0 (also e.g. type=peony+crackle); add &rocket to launch it
//   ?show               playShow() from t=0
//   ?text=新春快乐       text firework bursting at t=0 (add &rocket to launch it)
//   ?grid               one burst of every type across the sky at t=0
//   ?t=<s>              start at this time; ?still freezes it
//   ?ambient            ambient distant bursts
//   ?u= ?v= ?d=         with ?type: screen position of the burst (NDC -1..1), depth behind the tree
//   ?az= ?el= ?zoom=    camera orbit like the main page; ?seed= ?dpr= ?bloom= ?scale= ?cap= ?density=
//   ?focus=<dist>       with ?type: aim the camera at the burst from <dist> units (close-up)
//   ?hud                frame / GPU timings; ?proxy draws a faint cone where the tree stands
// Click to launch at the pointer. Keys: 1-9 types, s show, t text, g grid, a ambient.
import * as THREE from 'three';
import { Post } from './post.js';
import { Fireworks, FIREWORK_TYPES } from './fireworks.js';

const P = new URLSearchParams(location.search);
const TARGET = new THREE.Vector3(0, 4.8, 0);
const canvas = document.getElementById('c');
const hud = document.getElementById('hud');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
const dpr = Math.min(window.devicePixelRatio || 1, Number(P.get('dpr')) || 2);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
const post = new Post(renderer);
if (P.has('bloom')) post.compMat.uniforms.uBloom.value = Number(P.get('bloom'));

const fw = new Fireworks({ capacity: Number(P.get('cap') ?? 90000), dpr, seed: Number(P.get('seed') ?? 7), density: Number(P.get('density') ?? 1) });
window.__fw = fw;
const scene = new THREE.Scene();
scene.add(fw.object);

// ---------------------------------------------------------------- sky
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    uTop: { value: new THREE.Vector3(0.0012, 0.0018, 0.0048) },
    uHorizon: { value: new THREE.Vector3(0.0034, 0.0048, 0.011) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = position.xy * 0.5 + 0.5;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uTop;
    uniform vec3 uHorizon;
    varying vec2 vUv;
    void main() {
      vec3 c = mix(uHorizon, uTop, smoothstep(0.15, 0.95, vUv.y));
      c += vec3(0.006, 0.004, 0.0028) * exp(-abs(vUv.y - 0.33) * 14.0);
      gl_FragColor = vec4(c, 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
});
const skyGeo = new THREE.BufferGeometry();
skyGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const sky = new THREE.Mesh(skyGeo, skyMat);
sky.frustumCulled = false;
const skyScene = new THREE.Scene();
skyScene.add(sky);
const skyCam = new THREE.Camera();

// ---------------------------------------------------------------- tree proxy (optional)
if (P.has('proxy')) {
  const pts = [];
  for (let i = 0; i < 1600; i++) {
    const h = Math.random();
    const r = (1 - h) * 4.2 * Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    pts.push(Math.cos(a) * r, 0.3 + h * 9.7, Math.sin(a) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color(0.5, 0.33, 0.12), size: 1.6 * dpr, sizeAttenuation: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  scene.add(new THREE.Points(g, m));
}

// ---------------------------------------------------------------- camera (same framing as the main page)
const orbit = {
  az: Number(P.get('az') ?? 0.35),
  el: Number(P.get('el') ?? 0.15),
  zoom: Number(P.get('zoom') ?? 1),
  dist: 20,
};
let pixelScale = 800;
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  post.setSize(Math.round(w * dpr), Math.round(h * dpr));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  pixelScale = Math.round(h * dpr) / (2 * tan);
  const aspect = w / h;
  const needH = aspect < 0.8 ? 12.6 : 14.4;
  const needW = aspect < 0.8 ? 11.4 : 17.0;
  orbit.dist = Math.max(needH / (2 * tan), needW / (2 * tan * aspect)) * orbit.zoom;
  fw.setDpr(dpr);
}
let focus = null;
function placeCamera() {
  const ce = Math.cos(orbit.el);
  const T = focus || TARGET;
  camera.position.set(
    T.x + orbit.dist * ce * Math.sin(orbit.az),
    T.y + orbit.dist * Math.sin(orbit.el),
    T.z + orbit.dist * ce * Math.cos(orbit.az)
  );
  camera.lookAt(T);
  camera.updateMatrixWorld();
}
resize();
placeCamera();
window.addEventListener('resize', () => {
  resize();
  placeCamera();
});

// ---------------------------------------------------------------- scenario
const still = P.has('still');
let time = 0;
fw.update(0, camera, pixelScale);
const scale = Number(P.get('scale') ?? 1);

function single(type) {
  const at = fw.skyPoint(Number(P.get('u') ?? 0), Number(P.get('v') ?? 0.42), Number(P.get('d') ?? 10));
  if (P.has('rocket')) fw.launch({ to: at, type, scale });
  else fw.burst({ at, type, scale });
  if (P.has('focus')) {
    // close-up: aim the camera at the burst from the given distance
    focus = at.clone();
    orbit.dist = Number(P.get('focus')) || 14;
    placeCamera();
  }
}
// NDC point on the camera-facing vertical plane d units behind the tree (no sky limits).
function ndcPoint(u, v, d) {
  const o = camera.position;
  const f = new THREE.Vector3(TARGET.x - o.x, 0, TARGET.z - o.z).normalize();
  const dir = new THREE.Vector3(u, v, 0.5).unproject(camera).sub(o).normalize();
  const s = (TARGET.clone().addScaledVector(f, d).sub(o).dot(f)) / dir.dot(f);
  return o.clone().addScaledVector(dir, s);
}
function grid() {
  FIREWORK_TYPES.forEach((type, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    fw.burst({ at: ndcPoint((col - 1) * 0.64, 0.6 - row * 0.6, 18), type, scale: 0.55 });
  });
}
function text(str) {
  fw.text(str, { rocket: P.has('rocket') });
}

if (P.get('type')) single(P.get('type'));
if (P.has('show')) fw.playShow();
if (P.get('text')) text(P.get('text'));
if (P.has('grid')) grid();
if (P.has('ambient')) fw.setAmbient(true);
time = Number(P.get('t') ?? 0);

// ---------------------------------------------------------------- interaction
const scenario = ['type', 'show', 'text', 'grid'].some((k) => P.has(k));
if (!scenario || P.has('ui')) {
  const bar = document.getElementById('bar');
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      fn();
    });
    bar.appendChild(b);
  };
  for (const t of FIREWORK_TYPES) btn(t, () => fw.launch({ to: fw.skyPoint((Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 0.3, 10), type: t }));
  btn('show', () => fw.playShow());
  btn('新春快乐', () => fw.text('新春快乐'));
  btn('grid', grid);
  btn('ambient', () => fw.setAmbient(!fw._ambient));
}
canvas.addEventListener('pointerdown', (e) => {
  const x = (e.clientX / window.innerWidth) * 2 - 1;
  const y = -(e.clientY / window.innerHeight) * 2 + 1;
  fw.launchAtScreen(x, y, camera);
});
window.addEventListener('keydown', (e) => {
  const i = Number(e.key);
  if (i >= 1 && i <= FIREWORK_TYPES.length) fw.launch({ type: FIREWORK_TYPES[i - 1] });
  if (e.key === 's') fw.playShow();
  if (e.key === 't') fw.text('新春快乐');
  if (e.key === 'g') grid();
  if (e.key === 'a') fw.setAmbient(!fw._ambient);
});

// ---------------------------------------------------------------- timing HUD
const showHud = P.has('hud');
const gl = renderer.getContext();
const timer = showHud ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
const pending = [];
const perf = { frames: 0, acc: 0, js: 0, gpu: 0, gpuN: 0, gpuMax: 0, last: performance.now(), text: '' };
function pollGpu() {
  while (pending.length) {
    const q = pending[0];
    if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
    if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
      const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      perf.gpu += ms;
      perf.gpuN++;
      perf.gpuMax = Math.max(perf.gpuMax, ms);
    }
    gl.deleteQuery(q);
    pending.shift();
  }
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t0 = performance.now();
  if (!still) time += dt;
  fw.update(time, camera, pixelScale);
  post.begin();
  renderer.render(skyScene, skyCam);
  let q = null;
  if (timer && pending.length < 8) {
    q = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
  }
  renderer.render(scene, camera);
  if (q) {
    gl.endQuery(timer.TIME_ELAPSED_EXT);
    pending.push(q);
  }
  post.end(time);
  if (showHud) {
    perf.js += performance.now() - t0;
    perf.frames++;
    if (timer) pollGpu();
    const now = performance.now();
    if (now - perf.last > 1000) {
      const s = fw.stats();
      const n = perf.frames;
      perf.text =
        `t ${time.toFixed(2)}s  fps ${((n * 1000) / (now - perf.last)).toFixed(0)}  js ${(perf.js / n).toFixed(2)}ms` +
        (perf.gpuN ? `  fw-gpu ${(perf.gpu / perf.gpuN).toFixed(2)}ms (max ${perf.gpuMax.toFixed(2)})` : '') +
        `\nverts ${s.used}/${s.capacity}  queued ${s.queued}  dpr ${dpr}  ${Math.round(innerWidth * dpr)}x${Math.round(innerHeight * dpr)}`;
      hud.textContent = perf.text;
      console.log('[perf]', perf.text.replace('\n', ' | '));
      perf.frames = 0;
      perf.js = 0;
      perf.gpu = 0;
      perf.gpuN = 0;
      perf.gpuMax = 0;
      perf.last = now;
    }
  }
}
requestAnimationFrame(frame);
