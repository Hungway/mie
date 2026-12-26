// Star names (星名): an overlay that names the bright stars, the constellations (with faint
// figure lines) and the Milky Way, the Magellanic Clouds and the Pleiades, at their true places
// in the sky of that night (scenery.js). Off by default; the settings panel switches it.
//
// Labels are page elements placed every frame by projecting their sky directions with the
// camera; the figure lines are one LineSegments in the scene. Both hide where the sky itself is
// hidden (behind the galaxy floor, below the horizon unless seen past the floor's rim), step
// aside from the crown, fade towards the edges of the view, and step back for the fireworks show.
// Every name keeps one place in the sky and moves only with it (owner: a constellation's name that
// slid along with the part in view could not be told apart from the sky, and hid where it was).
// No two labels ever overlap, nor a label and the page's own texts: they are placed in the order of
// the list (figures, well known stars, areas, less known stars), and one that finds no room waits
// unseen until the view moves or is zoomed in.
//
// URL: ?stars switches it on at load (stills).
import * as THREE from '../vendor/three.module.min.js';
import { eqToWorld, galToEq } from './scenery.js';
import { CROWN } from './tree.js';
import { THEMES } from './themes.js';

const DIST = 140;

// Named stars: name, RA (hours), Dec (degrees), 1 for a less known one.
export const NAMES = [
  ['天狼星', 6.752, -16.716],
  ['参宿四', 5.919, 7.407],
  ['参宿七', 5.242, -8.202],
  ['南河三', 7.655, 5.225],
  ['毕宿五', 4.599, 16.509],
  ['五车二', 5.278, 45.998],
  ['北河二', 7.577, 31.888],
  ['北河三', 7.755, 28.026],
  ['老人星（寿星）', 6.399, -52.696],
  ['织女星', 18.616, 38.784],
  ['牛郎星', 19.846, 8.868],
  ['南门二（半人马座 α）', 14.66, -60.834],
  // round 8 (the owner asked for many more): the well known ones, and the seven of the Big Dipper.
  // 参宿三星 is Orion's belt, the 三星 of 「三星高照，新年来到」; the name sits by its western star
  ['北极星', 2.53, 89.264], ['大角星', 14.261, 19.182], ['角宿一', 13.42, -11.161], ['心宿二（大火）', 16.49, -26.432],
  ['轩辕十四', 10.14, 11.967], ['五帝座一', 11.818, 14.572], ['北落师门', 22.961, -29.622], ['天津四', 20.691, 45.28],
  ['十字架二', 12.443, -63.099], ['星宿一', 9.46, -8.659], ['大陵五', 3.136, 40.956], ['帝星', 14.845, 74.156],
  ['天枢', 11.062, 61.751], ['天璇', 11.031, 56.382], ['天玑', 11.897, 53.695], ['天权', 12.257, 57.033], ['玉衡', 12.9, 55.96],
  ['开阳', 13.399, 54.925], ['摇光', 13.792, 49.313], ['贯索四', 15.578, 26.715], ['尾宿八', 17.56, -37.104],
  ['斗宿四', 18.921, -26.297], ['参宿三星（福禄寿）', 5.533, -0.299],
  // less known ones, written smaller
  ['水委一', 1.629, -57.237, 1], ['马腹一', 14.064, -60.373, 1], ['十字架三', 12.795, -59.689, 1], ['参宿五', 5.419, 6.35, 1],
  ['参宿六', 5.796, -9.67, 1], ['五车五', 5.438, 28.608, 1], ['五车三', 5.992, 44.947, 1], ['井宿三', 6.629, 16.399, 1],
  ['军市一', 6.378, -17.956, 1], ['弧矢七', 6.977, -28.972, 1], ['娄宿三', 2.12, 23.462, 1], ['土司空', 0.726, -17.987, 1],
  ['壁宿二', 0.14, 29.09, 1], ['奎宿九', 1.162, 35.621, 1], ['天大将军一', 2.065, 42.33, 1], ['室宿一', 23.079, 15.205, 1],
  ['室宿二', 23.063, 28.083, 1], ['危宿三', 21.736, 9.875, 1], ['天船三', 3.405, 49.861, 1], ['王良一', 0.153, 59.15, 1],
  ['王良四', 0.675, 56.537, 1], ['天棓四', 17.943, 51.489, 1], ['辇道增七', 19.512, 27.96, 1], ['常陈一', 12.934, 38.318, 1],
  ['梗河一', 14.75, 27.074, 1], ['氐宿四', 15.283, -9.383, 1], ['氐宿一', 14.848, -16.042, 1], ['房宿四', 16.091, -19.805, 1],
  ['箕宿三', 18.403, -34.385, 1], ['垒壁阵四', 21.784, -16.127, 1], ['虚宿一', 21.526, -5.571, 1], ['危宿一', 22.096, -0.32, 1],
  ['轸宿一', 12.263, -17.542, 1], ['天社一', 8.159, -47.337, 1], ['南船五', 9.22, -69.717, 1], ['海石一', 8.375, -59.51, 1],
  ['孔雀十一', 20.427, -56.735, 1], ['鹤一', 22.137, -46.961, 1], ['三角形三', 16.811, -69.028, 1], ['外屏七', 2.034, 2.764, 1],
  // (with these every one of the 二十八宿 has a star named)
  ['亢宿一', 14.215, -10.274, 1], ['牛宿一', 20.35, -14.781, 1], ['女宿一', 20.795, -9.496, 1], ['胃宿三', 2.833, 27.261, 1],
  ['觜宿一', 5.586, 9.934, 1], ['鬼宿四', 8.745, 18.154, 1], ['柳宿六', 8.923, 5.946, 1], ['张宿一', 9.858, -14.847, 1],
  ['翼宿一', 10.996, -18.299, 1], ['轩辕十二', 10.333, 19.841, 1], ['角宿二', 13.578, -0.596, 1], ['房宿三', 16.006, -22.622, 1],
  ['五车一', 4.95, 33.166, 1], ['河鼓三', 19.771, 10.613, 1], ['天津一', 20.37, 40.257, 1], ['天津九', 20.77, 33.97, 1],
  ['渐台二', 18.835, 33.363, 1], ['太子', 15.345, 71.834, 1], ['天船一', 2.845, 55.895, 1], ['壁宿一', 0.221, 15.184, 1],
];

// Constellations: name, stars (RA h, Dec), lines between them (indices). The label sits in the middle
// of the part that is in view, clear of the figure's own stars.
export const FIGURES = [
  {
    name: '猎户座',
    stars: [[5.919, 7.407], [5.419, 6.35], [5.585, 9.934], [5.679, -1.943], [5.604, -1.202], [5.533, -0.299], [5.796, -9.67], [5.242, -8.202]],
    lines: [[2, 0], [2, 1], [0, 3], [1, 5], [3, 4], [4, 5], [3, 6], [5, 7]],
  },
  {
    name: '大犬座',
    stars: [[6.752, -16.716], [6.378, -17.956], [7.14, -26.393], [6.977, -28.972], [7.401, -29.303], [7.05, -23.834]],
    lines: [[1, 0], [0, 5], [5, 2], [2, 3], [2, 4]],
  },
  { name: '小犬座', stars: [[7.655, 5.225], [7.453, 8.289]], lines: [[0, 1]] },
  {
    name: '金牛座',
    stars: [[4.599, 16.509], [4.477, 19.18], [4.382, 17.543], [4.33, 15.628], [5.438, 28.607], [5.627, 21.143]],
    lines: [[3, 2], [2, 1], [1, 4], [3, 0], [0, 5]],
  },
  {
    name: '御夫座',
    stars: [[5.278, 45.998], [5.992, 44.948], [5.995, 37.213], [5.438, 28.607], [4.95, 33.166]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
  },
  {
    name: '北斗七星（大熊座）',
    stars: [[11.062, 61.751], [11.031, 56.382], [11.897, 53.695], [12.257, 57.033], [12.9, 55.96], [13.399, 54.925], [13.792, 49.313]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  {
    name: '南十字座',
    stars: [[12.443, -63.099], [12.519, -57.113], [12.795, -59.689], [12.252, -58.749]],
    lines: [[0, 1], [2, 3]],
  },
  {
    // 天蝎座: 房宿 (the head: 房宿四 房宿三 房宿一 房宿二), 心宿 (心宿一 心宿二 心宿三) and 尾宿 (the
    // tail and its hook). That night it lies 62-83° under the eastern horizon, so only the head
    // and 心宿二 come into view, looking down past the floor.
    name: '天蝎座',
    stars: [
      [16.091, -19.806], [16.006, -22.622], [15.981, -26.114], [15.949, -29.214], [16.353, -25.593], [16.49, -26.432], [16.598, -28.216],
      [16.836, -34.293], [16.865, -38.047], [16.91, -42.362], [17.203, -43.239], [17.622, -42.998], [17.793, -40.127], [17.708, -39.03], [17.56, -37.104], [17.513, -37.296],
    ],
    lines: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15]],
  },
  {
    name: '半人马座',
    stars: [[14.66, -60.834], [14.064, -60.373], [13.665, -53.466], [12.692, -48.96], [14.111, -36.37], [13.926, -47.288]],
    lines: [[0, 1], [1, 2], [2, 3], [2, 5], [5, 4]],
  },
  // the rest of the zodiac (owner, round 8)
  { name: '双子座', stars: [[7.577, 31.888], [7.186, 30.245], [6.732, 25.131], [6.383, 22.514], [6.248, 22.507], [7.755, 28.026], [7.599, 26.896], [7.335, 21.982], [7.068, 20.57], [6.629, 16.399]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 6], [5, 6], [6, 7], [7, 8], [8, 9]] },
  { name: '巨蟹座', stars: [[8.778, 28.76], [8.721, 21.468], [8.745, 18.154], [8.975, 11.858], [8.275, 9.185]], lines: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  { name: '狮子座', stars: [[9.764, 23.774], [9.879, 26.007], [10.278, 23.417], [10.333, 19.841], [10.122, 16.763], [10.14, 11.967], [11.237, 15.43], [11.818, 14.572], [11.235, 20.524]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 3], [8, 6]] },
  { name: '处女座', stars: [[11.845, 1.765], [12.332, -0.667], [12.694, -1.449], [12.927, 3.397], [13.036, 10.959], [13.166, -5.539], [13.42, -11.161], [13.578, -0.596]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [3, 7], [7, 6]] },
  { name: '天秤座', stars: [[14.848, -16.042], [15.283, -9.383], [15.592, -14.79], [15.068, -25.282]], lines: [[0, 1], [1, 2], [0, 3]] },
  { name: '射手座', stars: [[18.097, -30.424], [18.403, -34.385], [18.35, -29.828], [18.466, -25.422], [18.761, -26.991], [18.921, -26.297], [19.116, -27.67], [19.044, -29.88]], lines: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7], [7, 4], [7, 1]] },
  { name: '摩羯座', stars: [[20.301, -12.545], [20.35, -14.781], [20.768, -25.271], [20.864, -26.919], [21.444, -22.411], [21.784, -16.127], [21.668, -16.662], [21.371, -16.834], [21.099, -17.233]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0]] },
  { name: '水瓶座', stars: [[20.795, -9.496], [21.526, -5.571], [22.096, -0.32], [22.361, -1.387], [22.481, -0.02], [22.589, -0.117], [22.281, -7.783], [22.877, -7.58], [22.911, -15.821]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 8]] },
  { name: '双鱼座', stars: [[23.286, 3.282], [23.466, 6.379], [23.666, 5.626], [23.701, 1.78], [23.449, 1.256], [23.989, 6.863], [0.811, 7.585], [1.049, 7.89], [1.691, 5.488], [2.034, 2.764], [1.757, 9.158], [1.525, 15.346], [1.229, 24.584], [1.194, 30.09]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]] },
  { name: '白羊座', stars: [[1.892, 19.294], [1.911, 20.808], [2.12, 23.462], [2.833, 27.261]], lines: [[0, 1], [1, 2], [2, 3]] },
  // and the best known of the others
  { name: '仙后座', stars: [[0.153, 59.15], [0.675, 56.537], [0.945, 60.717], [1.43, 60.235], [1.907, 63.67]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: '英仙座', stars: [[2.845, 55.895], [3.08, 53.506], [3.405, 49.861], [3.715, 47.788], [3.964, 40.01], [3.902, 31.884], [3.136, 40.956]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]] },
  { name: '小熊座', stars: [[2.53, 89.264], [17.537, 86.587], [16.766, 82.037], [15.734, 77.794], [16.292, 75.755], [15.345, 71.834], [14.845, 74.156]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: '飞马座', stars: [[23.079, 15.205], [23.063, 28.083], [0.14, 29.09], [0.221, 15.184], [22.691, 10.831], [22.17, 6.198], [21.736, 9.875]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 6]] },
  { name: '仙女座', stars: [[0.14, 29.09], [0.655, 30.861], [1.162, 35.621], [2.065, 42.33]], lines: [[0, 1], [1, 2], [2, 3]] },
  { name: '天鹅座', stars: [[20.691, 45.28], [20.37, 40.257], [19.938, 35.083], [19.512, 27.96], [19.75, 45.131], [20.77, 33.97]], lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
  { name: '天琴座', stars: [[18.616, 38.784], [18.746, 37.605], [18.835, 33.363], [18.982, 32.69], [18.908, 36.899]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { name: '天鹰座', stars: [[19.771, 10.613], [19.846, 8.868], [19.922, 6.407], [19.09, 13.864], [19.425, 3.115], [19.104, -4.883]], lines: [[0, 1], [1, 2], [1, 4], [4, 3], [4, 5]] },
  { name: '牧夫座', stars: [[14.261, 19.182], [14.75, 27.074], [15.258, 33.315], [15.032, 40.391], [14.535, 38.308], [14.53, 30.371]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
];

// Areas: name, direction (from galactic or equatorial coordinates).
export const AREAS = [
  ['银河', 'gal', 240, 0],
  ['银河', 'gal', 150, 0],
  ['银河（鹊桥）', 'gal', 56, 0],
  ['银河', 'gal', 305, 0],
  ['大麦哲伦云', 'eq', 5.39, -69.75],
  ['小麦哲伦云', 'eq', 0.877, -72.83],
  ['昴星团', 'eq', 3.791, 24.105],
  ['鬼星团', 'eq', 8.673, 19.67],
  ['猎户座大星云', 'eq', 5.588, -5.39],
  ['仙女座大星系', 'eq', 0.712, 41.269],
];

// the page's own texts and buttons, which the labels keep clear of
const PAGE_TEXTS = ['.title-block', '.poem', '#letter-to', '#letter-lines', '.top-right', '.brand', '.hint'];
const PAD = 5; // px kept free around a label
const HYST = 7; // ... and this much more before a label that had to go comes back

const CLEAR = 0.05; // radians (about 60 px) of free sky a figure's name would like around it

const NOWHERE = [0, 0, 0];
const dirEq = (raH, dec) => eqToWorld(raH * 15, dec);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hexToLinear = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2));
};

const LINE_VS = /* glsl */ `
uniform float u_skyRot;
uniform float u_floorSee;
attribute vec3 aD;
varying vec3 vP;
varying float vSky;
float pastFloor(vec3 d) {
  if (d.y >= 0.0) return smoothstep(-0.01, 0.05, d.y);
  vec2 hit = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  return max(smoothstep(14.0, 18.0, length(hit)), u_floorSee * 0.8 * smoothstep(7.0, 12.5, length(hit))) * smoothstep(0.01, 0.06, -d.y);
}
void main() {
  vec3 d = aD;
  float c = cos(u_skyRot);
  float s = sin(u_skyRot);
  d.xz = vec2(c * d.x - s * d.z, s * d.x + c * d.z);
  vP = cameraPosition + d * ${DIST.toFixed(1)};
  vSky = pastFloor(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`;
const LINE_FS = /* glsl */ `
uniform vec3 u_col;
uniform float u_alpha;
varying vec3 vP;
varying float vSky;
float crownVis(vec3 P) {
  vec3 rad = vec3(${CROWN.rx.toFixed(2)}, ${CROWN.ry.toFixed(2)}, ${CROWN.rx.toFixed(2)});
  vec3 o = (cameraPosition - vec3(0.0, ${CROWN.cy.toFixed(2)}, 0.0)) / rad;
  vec3 d = (P - cameraPosition) / rad;
  float t = clamp(-dot(o, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  return smoothstep(1.0, 1.25, length(o + d * t));
}
void main() {
  gl_FragColor = vec4(u_col * u_alpha * vSky * crownVis(vP), 1.0);
}
`;

export class StarNames {
  // exp: the Experience (camera, scene, uniforms, viewSize, themeId).
  constructor(exp) {
    this.exp = exp;
    this.on = false;
    this.alpha = 0;
    this.items = [];
    this._v = new THREE.Vector3();

    // figure lines, each pulled back a little from its stars so the dots stay clear
    const dirs = [];
    const named = NAMES.map(([, ra, de]) => new THREE.Vector3(...dirEq(ra, de)));
    for (const f of FIGURES) {
      const ds = f.stars.map(([ra, de]) => dirEq(ra, de));
      for (const [a, b] of f.lines) {
        const A = new THREE.Vector3(...ds[a]);
        const B = new THREE.Vector3(...ds[b]);
        const ang = A.angleTo(B);
        const gap = Math.min(0.012, ang * 0.2);
        const a1 = A.clone().lerp(B, gap / ang).normalize();
        const b1 = B.clone().lerp(A, gap / ang).normalize();
        dirs.push(a1.x, a1.y, a1.z, b1.x, b1.y, b1.z);
      }
      this.items.push({ text: f.name, d: f.at ? dirEq(...f.at) : figureSpot(ds, f.lines, named), kind: 'figure' });
    }
    for (const [text, ra, de, minor] of NAMES) if (!minor) this.items.push({ text, d: dirEq(ra, de), kind: 'star' });
    for (const [text, sys, a, b] of AREAS) {
      const d = sys === 'gal' ? eqToWorld(...galToEq(a, b)) : dirEq(a, b);
      this.items.push({ text, d, kind: 'area', below: sys === 'gal' ? 0 : 20 }); // px: a cluster or cloud stays clear
    }
    for (const [text, ra, de, minor] of NAMES) if (minor) this.items.push({ text, d: dirEq(ra, de), kind: 'star', minor });
    this._taken = []; // rectangles given away this frame: x0, y0, x1, y1
    this._page = [];
    this._pageAt = -Infinity;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(dirs.length), 3));
    geo.setAttribute('aD', new THREE.Float32BufferAttribute(dirs, 3));
    this.uniforms = {
      u_skyRot: exp.u.u_skyRot,
      u_floorSee: exp.u.u_floorSee,
      u_col: { value: new THREE.Vector3() },
      u_alpha: { value: 0 },
    };
    this.lines = new THREE.LineSegments(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: LINE_VS,
        fragmentShader: LINE_FS,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.lines.frustumCulled = false;
    this.lines.renderOrder = -1;
    this.lines.visible = false;
    exp.scene.add(this.lines);

    // the labels: one layer right above the canvas, never in the way of a touch
    const layer = document.createElement('div');
    layer.className = 'star-names';
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      pointerEvents: 'none',
      display: 'none',
    });
    for (const it of this.items) {
      const el = document.createElement('span');
      el.textContent = it.text;
      const big = it.kind === 'figure';
      Object.assign(el.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        whiteSpace: 'nowrap',
        color: 'var(--ui)',
        fontSize: big ? '13px' : it.minor ? '11px' : '12px',
        letterSpacing: big ? '0.22em' : '0.08em',
        lineHeight: '1',
        textShadow: '0 0 6px rgba(4, 6, 12, 0.95), 0 0 2px rgba(4, 6, 12, 0.9)',
        opacity: '0',
        willChange: 'transform, opacity',
      });
      it.el = el;
      it.shown = -1;
      it.room = 0; // eases to 1 while the label has its place
      it.left = false; // a star's name stands left of it
      layer.appendChild(el);
    }
    exp.canvas.after(layer);
    this.layer = layer;
    if (new URLSearchParams(location.search).has('stars')) this.setOn(true, true);
  }

  // The labels' widths, taken anew: their own font has come in (main.js).
  measure() {
    for (const it of this.items) it.w = 0;
  }

  setOn(on, now = false) {
    this.on = !!on;
    if (now) this.alpha = this.on ? 1 : 0;
  }

  update(dt) {
    const exp = this.exp;
    // the fireworks show has the sky to itself
    const want = this.on && !exp.fireworks?.showPlaying ? 1 : 0;
    this.alpha += (want - this.alpha) * (dt > 0 ? 1 - Math.exp(-dt * 5) : 1);
    if (want === 0 && this.alpha < 0.01) this.alpha = 0;
    const live = this.alpha > 0;
    this.lines.visible = live;
    this.layer.style.display = live ? '' : 'none';
    if (!live) return;

    const ui = THEMES[exp.themeId]?.ui || '#f2d29b';
    if (ui !== this._ui) {
      this._ui = ui;
      const c = hexToLinear(ui);
      this.uniforms.u_col.value.set(c[0], c[1], c[2]).multiplyScalar(0.15);
    }
    this.uniforms.u_alpha.value = this.alpha;

    const cam = exp.camera;
    const cp = cam.position;
    const rot = exp.u.u_skyRot.value;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const { w, h } = exp.viewSize();
    const taken = this._taken;
    taken.length = 0;
    for (const r of this._pageRects()) taken.push(r);
    const ease = dt > 0 ? 1 - Math.exp(-dt * 7) : 1;
    for (const it of this.items) {
      const [a, x, y] = this._at(it.d, cp, c, s, cam, w, h);
      let op = a * this.alpha * (it.kind === 'figure' ? 0.66 : it.kind === 'area' ? 0.55 : it.minor ? 0.6 : 0.82);
      let x0 = 0;
      let y0 = 0;
      if (op >= 0.01) {
        it.w ||= it.el.offsetWidth || 60;
        y0 = y - 6.5 + (it.below || 0);
        const pad = it.room > 0 ? PAD : PAD + HYST;
        const free = (l) => this._free(l - pad, y0 - pad, l + it.w + pad, y0 + 13 + pad);
        let ok;
        if (it.kind === 'star') {
          // a star's name sits just right of it; left of it where that runs off the view or is taken
          const at = (left) => (left ? x - 9 - it.w : x + 9);
          const fits = (left) => at(left) > 10 && at(left) + it.w < w - 10 && free(at(left));
          ok = fits(it.left);
          if (!ok && fits(!it.left)) {
            it.left = !it.left;
            it.room = 0; // fades in at its new side
            ok = true;
          }
          x0 = at(it.left);
        } else {
          x0 = x - it.w / 2; // the others are centred on their place
          ok = free(x0);
        }
        if (ok) taken.push([x0, y0, x0 + it.w, y0 + 13]);
        it.room += ((ok ? 1 : 0) - it.room) * ease;
        if (!ok && it.room < 0.02) it.room = 0;
        // fade out before the label itself reaches an edge of the view
        op *= it.room * smooth(0, 36, Math.min(x0, w - x0 - it.w, y0 - 4, h - y0 - 16));
      } else it.room = 0;
      if (op < 0.01) {
        if (it.shown !== 0) {
          it.el.style.opacity = '0';
          it.shown = 0;
        }
        continue;
      }
      it.el.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
      it.el.style.opacity = op.toFixed(3);
      it.shown = 1;
    }
  }

  // [how visible, x, y] of a direction in the sky: 0 behind the camera, off screen, below the floor
  // or behind the crown.
  _at(d, cp, c, s, cam, w, h) {
    const dx = c * d[0] - s * d[2];
    const dz = s * d[0] + c * d[2];
    const dy = d[1];
    const a = this._skyVis(cp, dx, dy, dz);
    if (a <= 0) return NOWHERE;
    const v = this._v.set(cp.x + dx * DIST, cp.y + dy * DIST, cp.z + dz * DIST).project(cam);
    if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) return NOWHERE;
    return [a * smooth(0.98, 1.18, crownMiss(cp, dx, dy, dz)), ((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
  }

  _free(x0, y0, x1, y1) {
    for (const r of this._taken) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false;
    return true;
  }

  // Where the page's own texts are, in the page's frame (it may be drawn turned a quarter): looked
  // up twice a second.
  _pageRects() {
    const now = performance.now();
    if (now - this._pageAt < 500) return this._page;
    this._pageAt = now;
    this._page = [];
    for (const sel of PAGE_TEXTS) {
      const el = document.querySelector(sel);
      if (!el?.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const [ax, ay] = this.exp.toView(r.left, r.top);
      const [bx, by] = this.exp.toView(r.right, r.bottom);
      this._page.push([Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]);
    }
    return this._page;
  }

  // How much of the sky in direction d shows (the same rule as the sky shaders' pastFloor).
  _skyVis(cp, dx, dy, dz) {
    if (dy >= 0) return smooth(0.005, 0.05, dy);
    const k = cp.y / -dy;
    const r = Math.hypot(cp.x + dx * k, cp.z + dz * k);
    const pass = Math.max(smooth(14, 18, r), this.exp.u.u_floorSee.value * 0.8 * smooth(7, 12.5, r));
    return pass * smooth(0.01, 0.06, -dy);
  }
}

// Where a figure's name goes: near the middle of its stars, at the spot clearest of them, of the
// lines and of other named stars. A distance all round, since near the zenith the figure turns under
// the upright name.
function figureSpot(ds, lines, named) {
  const stars = ds.map((d) => new THREE.Vector3(...d));
  const mid = stars.reduce((m, v) => m.add(v), new THREE.Vector3()).normalize();
  const reach = Math.max(...stars.map((v) => v.angleTo(mid)));
  const marks = [...stars, ...named.filter((v) => v.angleTo(mid) < reach + CLEAR)];
  for (const [a, b] of lines) for (let k = 1; k < 8; k++) marks.push(stars[a].clone().lerp(stars[b], k / 8).normalize());
  const e1 = new THREE.Vector3(0, 1, 0).cross(mid).normalize();
  const e2 = mid.clone().cross(e1);
  const at = new THREE.Vector3();
  let best = -Infinity;
  let spot = mid;
  for (let i = 0; i < 97; i++) {
    const off = (0.55 * reach * Math.ceil(i / 16)) / 6;
    const th = ((i % 16) * Math.PI) / 8;
    at.copy(mid).addScaledVector(e1, off * Math.cos(th)).addScaledVector(e2, off * Math.sin(th)).normalize();
    let near = CLEAR;
    for (const v of marks) near = Math.min(near, v.angleTo(at));
    const score = near / CLEAR - (0.6 * off) / reach;
    if (score > best) {
      best = score;
      spot = at.clone();
    }
  }
  return [spot.x, spot.y, spot.z];
}

// How close the camera ray along d passes to the crown's centre, in crown radii.
function crownMiss(cp, dx, dy, dz) {
  const ox = cp.x / CROWN.rx;
  const oy = (cp.y - CROWN.cy) / CROWN.ry;
  const oz = cp.z / CROWN.rx;
  const ex = dx / CROWN.rx;
  const ey = dy / CROWN.ry;
  const ez = dz / CROWN.rx;
  const t = Math.max(0, -(ox * ex + oy * ey + oz * ez) / (ex * ex + ey * ey + ez * ez));
  return Math.hypot(ox + ex * t, oy + ey * t, oz + ez * t);
}
