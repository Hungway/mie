// 人影: the two under the tree (figures-art.js draws them), a dark silhouette standing between the
// camera and the tree, hand in hand, with a faint rim of the lanterns' light round its edges.
// 蓦然回首，那人却在，灯火阑珊处: seeing the lanterns is something the two do together.
//
//   const figures = new Figures(exp);  // adds itself to exp.scene, hidden
//   figures.setOn(on, now)             show / hide (a short fade; now: no fade)
// Hidden, they are left out of the scene's drawing altogether. Shown during the fireworks show,
// they are already looking up as far as the show has gone.
//
// They never turn with the tree: every frame they are put on the ground between the trunk and the
// camera (PLACE), facing it, so they keep their place on screen while the tree turns in front of
// them. Pinching in, they grow with the scene and fade only near the closest zoom (ZOOM_FADE);
// looking down from high up they fade too, and looking up at the sky they simply leave the
// picture, being on the ground. While the fireworks show plays the two look up at the sky to the
// right and back afterwards: he tips his head back, his chest lifting a little; she turns her
// shoulders to it, her head turned right and tipped back (figures-art.js). Their rim light comes
// up with the tree's lights in the intro, dims with the tree for the countdown and follows the
// theme's gold.
//
// One quad and one small ground shadow; a 1024-wide atlas uploaded once. His head and neck turn in
// the shader, and a shape that changes (his chest; her upper body as she turns) goes from one to
// the other there too, through two distance fields (figures-art.js), so the texture is never
// redrawn.
// Depth: the silhouette writes depth where it is solid, so the tree and the sky behind it are
// hidden, while the floor dust in front of their feet still draws over them.
import * as THREE from '../vendor/three.module.min.js';
import { buildAtlas, LAYER_ORDER, mixAt, poseAt, SDF_R, swellAt } from './figures-art.js';
import { clamp, smoothstep, easeInOutCubic } from './util.js';

const N = LAYER_ORDER.length;
const PX = 4; // atlas pixels per cm
// Where they stand: r world units from the trunk towards the camera, side units across the view
// (negative: to the left on screen), height: his 173 cm in world units (the tree is about 10).
// In front of the crown and left of the trunk, so the crown and the fireworks are up to their
// right, where they look; he stands about 3.5 to 4 times as tall as the lanterns look on average
// in the standard view, clear of the page's text, the hint and the buttons. Phones held upright
// frame the tree from further away, so the two are drawn a little larger there.
const PLACE = {
  landscape: { r: 3.6, side: -2.1, height: 1.7 },
  portrait: { r: 2.6, side: -1.4, height: 1.75 },
};
const WIDE = 1.6; // wider landscape screens than this move them out as far (side * aspect / WIDE)
const HIS_CM = 173;
// fades (orbit.zoom: 1 is the standard framing, smaller is closer; elevation in radians). Pinching
// in, they grow with the scene and slide down out of the picture; they fade only near the closest
// zoom (landscape), or where an upright phone's letter would come over them (portrait).
const ZOOM_FADE = { landscape: [0.58, 0.66], portrait: [0.75, 0.85] };
const HIGH_FADE = [0.42, 0.6];
const SHOW_TURN = 1.5; // seconds to look up at the sky or back
const HER_TURN = [0.2, 0.8]; // of that, while she turns (0.9 s)
const DARK = [0.0036, 0.0039, 0.0068]; // linear: a little lighter than the night sky's top
const RIM_GAIN = 0.34; // of the theme's gold (themes.js palette[0], HDR)
const RIM_PX = 1.7; // rim width in screen pixels (at least RIM_MIN_CM)
const RIM_MIN_CM = 0.7;

const VS = /* glsl */ `
varying vec2 vFig;
void main() {
  vFig = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Coverage of the silhouette at a point (cm): every layer is looked up through its own pose
// (rotation about its pivot, then a shift), and the layers are joined. A layer that becomes other
// shapes (xf2.z from 0 to 1: how far from rest to show) mixes its distance fields by u_w (mixAt),
// grows the result by xf2.w cm (swellAt) and edges it one screen pixel wide (fw: cm per pixel). The rim is the coverage minus the coverage a
// little above and to the sides (the light comes from the tree behind them and the lanterns above).
// Gradients are given explicitly, so the early discard of the empty part of the quad cannot upset
// the mip choice.
const FS = /* glsl */ `
#define NL ${N}
uniform sampler2D u_atlas;
uniform vec4 u_box[NL];
uniform vec4 u_cell[NL];
uniform vec4 u_xf[NL];
uniform vec4 u_xf2[NL];
uniform vec3 u_w[NL];
uniform vec3 u_dark;
uniform vec3 u_rim;
uniform float u_rimK;
uniform float u_alpha;
uniform float u_cut;
uniform float u_rimPx;
uniform vec2 u_side;
varying vec2 vFig;

float cover(vec2 p, vec2 gx, vec2 gy, float fw) {
  float keep = 1.0;
  for (int i = 0; i < NL; i++) {
    vec4 box = u_box[i];
    vec4 xf = u_xf[i];
    vec4 xf2 = u_xf2[i];
    vec2 q = p - xf.xy - xf2.xy;
    q = vec2(xf.z * q.x + xf.w * q.y, -xf.w * q.x + xf.z * q.y);
    q += xf.xy;
    vec2 uv = (q - box.xy) / box.zw;
    vec2 inb = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    vec4 c = u_cell[i];
    vec2 k = c.zw / box.zw;
    vec4 t = textureGrad(u_atlas, c.xy + clamp(uv, 0.0, 1.0) * c.zw, gx * k, gy * k);
    float cv = t.r;
    if (xf2.z >= 0.0) cv = clamp(0.5 + ((dot(t.rgb, u_w[i]) - 0.5) * ${(2 * SDF_R).toFixed(1)} + xf2.w) / fw, 0.0, 1.0);
    keep *= 1.0 - cv * (inb.x * inb.y);
  }
  return 1.0 - keep;
}

void main() {
  vec2 gx = dFdx(vFig);
  vec2 gy = dFdy(vFig);
  float fw = max(max(length(gx), length(gy)), 1e-3);
  float here = cover(vFig, gx, gy, fw);
  float a = here * u_alpha;
  if (a < u_cut) discard;
  float d = max(u_rimPx * fw, ${RIM_MIN_CM.toFixed(2)});
  float up = cover(vFig + vec2(0.0, d), gx, gy, fw);
  float lf = cover(vFig + vec2(-d, 0.0), gx, gy, fw);
  float rt = cover(vFig + vec2(d, 0.0), gx, gy, fw);
  float rim = clamp((here - up) + u_side.x * (here - lf) + u_side.y * (here - rt), 0.0, 1.0);
  vec3 col = u_dark + u_rim * (rim * u_rimK);
  gl_FragColor = vec4(col * a, a);
}
`;

// The shadow they cast towards the camera (the light is the tree behind them): soft and faint,
// multiplied into the floor dust after it is drawn.
const SHADOW_VS = /* glsl */ `
varying vec2 vP;
void main() {
  vP = vec2(position.x, -position.y); // the quad lies face up, its -y towards the camera
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const SHADOW_FS = /* glsl */ `
uniform vec4 u_feet; // his x0, x1, her x0, x1 (cm)
uniform float u_k;
varying vec2 vP; // x across (cm), y towards the camera (cm)
float pool(vec2 p, float x0, float x1) {
  float cx = (x0 + x1) * 0.5;
  float hw = (x1 - x0) * 0.5 + 6.0;
  float t = clamp(p.y / 70.0, 0.0, 1.0);
  float w = hw * (1.0 + 0.5 * t);
  float across = 1.0 - smoothstep(0.55, 1.0, abs(p.x - cx) / w);
  float along = smoothstep(-12.0, 4.0, p.y) * (1.0 - smoothstep(10.0, 72.0, p.y));
  return across * along;
}
void main() {
  float s = max(pool(vP, u_feet.x, u_feet.y), pool(vP, u_feet.z, u_feet.w));
  gl_FragColor = vec4(vec3(1.0 - u_k * s), 1.0);
}
`;

export class Figures {
  constructor(exp) {
    this.exp = exp;
    this.on = false;
    this.onK = 0;
    this.showK = 0; // 0 at rest .. 1 looking at the fireworks (linear; eased when used)
    this.place = { landscape: { ...PLACE.landscape }, portrait: { ...PLACE.portrait } };
    this.fadeAt = { landscape: ZOOM_FADE.landscape.slice(), portrait: ZOOM_FADE.portrait.slice() };
    this._frame = -1;
    this._last = null;
    this.u = {
      u_atlas: { value: null },
      u_box: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_cell: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_xf: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_xf2: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_w: { value: Array.from({ length: N }, () => new THREE.Vector3()) },
      u_dark: { value: new THREE.Vector3(...DARK) },
      u_rim: { value: new THREE.Vector3() },
      u_rimK: { value: 0 },
      u_alpha: { value: 0 },
      u_cut: { value: 0.3 },
      u_rimPx: { value: RIM_PX },
      u_side: { value: new THREE.Vector2(0.55, 0.7) },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: VS,
      fragmentShader: FS,
      transparent: false,
      depthTest: true,
      depthWrite: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.mesh.name = 'figures';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1; // after the lanterns, before the additive points
    this.shadowU = { u_feet: { value: new THREE.Vector4() }, u_k: { value: 0 } };
    this.shadow = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        uniforms: this.shadowU,
        vertexShader: SHADOW_VS,
        fragmentShader: SHADOW_FS,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
      })
    );
    this.shadow.name = 'figures-shadow';
    this.shadow.frustumCulled = false;
    this.shadow.renderOrder = 2; // after the floor dust
    const tick = (renderer) => this._tick(renderer);
    this.mesh.onBeforeRender = tick;
    this.shadow.onBeforeRender = tick;
    this.mesh.visible = this.shadow.visible = false; // until shown (setOn)
    this._build();
    exp.scene.add(this.mesh, this.shadow);
  }

  setOn(on, now = false) {
    this.on = !!on;
    if (this.on && !this.mesh.visible) {
      // their clock stood still while they were away: catch up with the show
      this.showK = this._showNow();
      this._last = null;
      this.mesh.visible = this.shadow.visible = true;
    }
    if (now) this.onK = this.on ? 1 : 0;
  }

  // how far they have looked up by now: the show's camera stage starts with the countdown, as
  // their turn does (_tick); after it (the last of the show) they have long finished turning
  _showNow() {
    const exp = this.exp;
    if (exp._stage) return clamp(exp._stage.t / SHOW_TURN, 0, 1);
    return exp.fireworks?.showPlaying ? 1 : 0;
  }

  _build() {
    const A = buildAtlas(PX);
    this.atlas = A;
    const tex = new THREE.CanvasTexture(A.canvas);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.NoColorSpace;
    this.u.u_atlas.value = tex;
    const u = this.u;
    this.layers = LAYER_ORDER.map((name) => A.layers.find((l) => l.name === name));
    this.layers.forEach((L, i) => {
      u.u_box.value[i].set(L.box[0], L.box[1], L.box[2] - L.box[0], L.box[3] - L.box[1]);
      u.u_cell.value[i].set(...L.cell);
    });
    // the quad: the whole drawing, every pose included
    const [bx0, by0, bx1, by1] = A.bounds;
    this.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute([bx0, by0, 0, bx1, by0, 0, bx1, by1, 0, bx0, by0, 0, bx1, by1, 0, bx0, by1, 0], 3));
    // the shadow: from behind their heels to well in front of them, on the ground
    const sx0 = bx0 - 20;
    const sx1 = bx1 + 20;
    this.shadow.geometry.setAttribute('position', new THREE.Float32BufferAttribute([sx0, -90, 0, sx1, -90, 0, sx1, 16, 0, sx0, -90, 0, sx1, 16, 0, sx0, 16, 0], 3));
    this.shadowU.u_feet.value.set(A.feet[0][0], A.feet[0][1], A.feet[1][0], A.feet[1][1]);
  }

  _tick(renderer) {
    const frame = renderer.info.render.frame;
    if (frame === this._frame) return;
    this._frame = frame;
    const exp = this.exp;
    const now = exp.time;
    const dt = this._last === null ? 0 : clamp(now - this._last, 0, 0.1);
    this._last = now;
    this.onK = clamp(this.onK + (this.on ? dt : -dt) / 0.6, 0, 1);
    if (!this.on && this.onK === 0) {
      // faded out: drawn this once more with nothing in it, then left out of the scene
      this.mesh.geometry.setDrawRange(0, 0);
      this.shadow.geometry.setDrawRange(0, 0);
      this.mesh.visible = this.shadow.visible = false;
      return;
    }
    // the fireworks show: from the countdown to the last spark (main.js stageCamera)
    const show = !!exp._stage || !!exp.fireworks?.showPlaying;
    this.showK = clamp(this.showK + (show ? dt : -dt) / SHOW_TURN, 0, 1);
    const k = easeInOutCubic(this.showK);

    const o = exp.orbit;
    const zf = this.fadeAt[exp.portrait ? 'portrait' : 'landscape'];
    const fade = this.onK * smoothstep(zf[0], zf[1], o.zoom) * (1 - smoothstep(HIGH_FADE[0], HIGH_FADE[1], o.elevation));
    const draw = fade > 0.002;
    this.mesh.geometry.setDrawRange(0, draw ? Infinity : 0);
    this.shadow.geometry.setDrawRange(0, draw ? Infinity : 0);
    if (!draw) return;

    // place them: on the ground between the trunk and the camera, facing it
    const place = this.place[exp.portrait ? 'portrait' : 'landscape'];
    const side = place.side * (exp.portrait ? 1 : Math.max(1, exp.camera.aspect / WIDE));
    const az = o.azimuth;
    const sa = Math.sin(az);
    const ca = Math.cos(az);
    const x = sa * place.r + ca * side;
    const z = ca * place.r - sa * side;
    const s = place.height / HIS_CM;
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.set(0, az, 0);
    this.mesh.scale.setScalar(s);
    this.mesh.updateMatrixWorld(true);
    this.shadow.position.set(x, 0.004, z);
    this.shadow.rotation.set(-Math.PI / 2, az, 0, 'YXZ');
    this.shadow.scale.setScalar(s);
    this.shadow.updateMatrixWorld(true);

    // poses: his head and neck turn up to the sky and back, his chest with them; she turns
    const u = this.u;
    const turn = smoothstep(HER_TURN[0], HER_TURN[1], this.showK);
    this.layers.forEach((L, i) => {
      const P = poseAt(L, L.morph === 'turn' ? turn : k);
      const m = L.morph === 'turn' ? turn : L.morph ? k : -1;
      u.u_xf.value[i].set(L.pivot[0], L.pivot[1], Math.cos(P.a), Math.sin(P.a));
      u.u_xf2.value[i].set(P.dx, P.dy, m, m > 0 ? swellAt(L, m) : 0);
      if (m >= 0) u.u_w.value[i].set(...mixAt(L, m));
    });

    // light: the rim comes up with the tree's lights, dims with it for the countdown, softens
    // while the tree is scattered; it takes the theme's gold
    const eu = exp.u;
    const grown = smoothstep(0.08, 0.95, eu.u_grow.value) * (0.6 + 0.4 * clamp(eu.u_ignite.value, 0, 1));
    const dim = 0.45 + 0.55 * (eu.u_treeDim?.value ?? 1);
    u.u_rimK.value = grown * dim * (1 - 0.45 * exp.scatter);
    const gold = exp.pal[0];
    u.u_rim.value.set(gold.x, gold.y, gold.z).multiplyScalar(RIM_GAIN);
    u.u_alpha.value = fade;
    u.u_cut.value = 0.3;
    this.shadowU.u_k.value = 0.5 * fade * smoothstep(0.0, 0.6, eu.u_diskIn.value);
  }

  dispose() {
    this.exp.scene.remove(this.mesh, this.shadow);
    this.mesh.geometry.dispose();
    this.shadow.geometry.dispose();
    this.material.dispose();
    this.shadow.material.dispose();
    this.u.u_atlas.value?.dispose();
  }
}
