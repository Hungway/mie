// Star names (星名): an overlay that names the bright stars, the constellations (with faint
// figure lines) and the Milky Way, the Magellanic Clouds and the Pleiades, at their true places
// in the sky of that night (scenery.js). Off by default; the settings panel switches it.
//
// Labels are page elements placed every frame by projecting their sky directions with the
// camera; the figure lines are one LineSegments in the scene. Both hide where the sky itself is
// hidden (behind the galaxy floor, below the horizon unless seen past the floor's rim), step
// aside from the crown, fade towards the edges of the view, and step back for the fireworks show.
//
// URL: ?stars switches it on at load (stills).
import * as THREE from '../vendor/three.module.min.js';
import { eqToWorld, galToEq } from './scenery.js';
import { CROWN } from './tree.js';
import { THEMES } from './themes.js';

const DIST = 140;

// Named stars: name, RA (hours), Dec (degrees).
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
];

// Constellations: name, stars (RA h, Dec), lines between them (indices). The label sits at the
// middle of the figure, moved by `off` (css px) where that middle is crowded.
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
    off: [0, 30], // a small figure: its name sits under the cross, not across it
    stars: [[12.443, -63.099], [12.519, -57.113], [12.795, -59.689], [12.252, -58.749]],
    lines: [[0, 1], [2, 3]],
  },
  {
    // 天蝎座: 房宿 (the head: 房宿四 房宿三 房宿一 房宿二), 心宿 (心宿一 心宿二 心宿三) and 尾宿 (the
    // tail and its hook). That night it lies 62-83° under the eastern horizon, so only the head
    // and 心宿二 come into view, looking down past the floor; the name sits by them (mid).
    name: '天蝎座',
    stars: [
      [16.091, -19.806], [16.006, -22.622], [15.981, -26.114], [15.949, -29.214], [16.353, -25.593], [16.49, -26.432], [16.598, -28.216],
      [16.836, -34.293], [16.865, -38.047], [16.91, -42.362], [17.203, -43.239], [17.622, -42.998], [17.793, -40.127], [17.708, -39.03], [17.56, -37.104], [17.513, -37.296],
    ],
    lines: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15]],
    mid: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: '半人马座',
    stars: [[14.66, -60.834], [14.064, -60.373], [13.665, -53.466], [12.692, -48.96], [14.111, -36.37], [13.926, -47.288]],
    lines: [[0, 1], [1, 2], [2, 3], [2, 5], [5, 4]],
  },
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
];

const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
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
      const mid = norm((f.mid ? f.mid.map((i) => ds[i]) : ds).reduce((m, d) => [m[0] + d[0], m[1] + d[1], m[2] + d[2]], [0, 0, 0]));
      this.items.push({ text: f.name, d: mid, kind: 'figure', off: f.off || [0, 0] });
    }
    for (const [text, ra, de] of NAMES) this.items.push({ text, d: dirEq(ra, de), kind: 'star' });
    for (const [text, sys, a, b] of AREAS) {
      const d = sys === 'gal' ? eqToWorld(...galToEq(a, b)) : dirEq(a, b);
      this.items.push({ text, d, kind: 'area' });
    }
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
        fontSize: big ? '13px' : '12px',
        letterSpacing: big ? '0.22em' : '0.08em',
        lineHeight: '1',
        textShadow: '0 0 6px rgba(4, 6, 12, 0.95), 0 0 2px rgba(4, 6, 12, 0.9)',
        opacity: '0',
        willChange: 'transform, opacity',
        fontStyle: it.kind === 'area' ? 'normal' : 'normal',
      });
      it.el = el;
      it.shown = -1;
      layer.appendChild(el);
    }
    exp.canvas.after(layer);
    this.layer = layer;
    if (new URLSearchParams(location.search).has('stars')) this.setOn(true, true);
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
    const v = this._v;
    for (const it of this.items) {
      const dx = c * it.d[0] - s * it.d[2];
      const dz = s * it.d[0] + c * it.d[2];
      const dy = it.d[1];
      let a = this._skyVis(cp, dx, dy, dz);
      if (a > 0) {
        v.set(cp.x + dx * DIST, cp.y + dy * DIST, cp.z + dz * DIST).project(cam);
        // behind the camera, or well off screen
        if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) a = 0;
        else {
          // step aside from the crown
          a *= smooth(0.98, 1.18, crownMiss(cp, dx, dy, dz));
        }
      }
      const op = a * this.alpha * (it.kind === 'figure' ? 0.62 : it.kind === 'area' ? 0.55 : 0.8);
      if (op < 0.01) {
        if (it.shown !== 0) {
          it.el.style.opacity = '0';
          it.shown = 0;
        }
        continue;
      }
      const x = ((v.x + 1) / 2) * w + (it.off?.[0] || 0);
      const y = ((1 - v.y) / 2) * h + (it.off?.[1] || 0);
      // fade out before the label itself reaches an edge of the view
      it.w ||= it.el.offsetWidth || 60;
      // a star name that would run off the right edge goes to the star's left instead
      const left = it.kind === 'star' && x + 9 + it.w > w - 10;
      const x0 = it.kind === 'star' ? (left ? x - 9 - it.w : x + 9) : x - it.w / 2;
      const edge = Math.min(x0, w - x0 - it.w, y - 10, h - y - 10);
      const opEdge = op * smooth(0, 36, edge);
      if (opEdge < 0.01) {
        if (it.shown !== 0) {
          it.el.style.opacity = '0';
          it.shown = 0;
        }
        continue;
      }
      // star names sit just right of their star; the others are centred on their place
      it.el.style.transform =
        it.kind === 'star' ? `translate(${x0.toFixed(1)}px, ${(y - 6).toFixed(1)}px)` : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      it.el.style.opacity = opEdge.toFixed(3);
      it.shown = 1;
    }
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
