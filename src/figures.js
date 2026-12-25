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
// them. They stay at every zoom and camera height (owner's choice): pinching in, they grow with the
// scene and slide down out of the picture. While the fireworks show plays he tips his head back a
// little to the sky at the right, his chest lifting with it, and lowers it afterwards; she stands
// still, looking ahead (figures-art.js). In the intro they are drawn from the feet up as
// the tree grows. Their rim light dims with the tree for the countdown and follows the theme's gold.
//
// When the small goat of the show comes up to them (animals.js: petting), they are drawn from the
// frames of figures-act.js instead: she crouches and pats it, he turns to her, and they take each
// other's hand again as it leaps away.
//
// By themselves they play (figures-play.js), once the frames for it are drawn: sparklers after the
// intro and after every show (he lights hers from his, then they hold them up hand in hand), a
// string of firecrackers through the countdown of every show; a tap on them starts the one or the
// other in turn. exp emits 'play' { kind, seconds } for the sound (main.js).
//
// One quad and one small ground shadow; a 1024-wide atlas uploaded once. His head and neck turn in
// the shader, and his chest goes from one shape to the other there too, through two distance
// fields (figures-art.js), so the texture is never redrawn.
// Depth: the silhouette writes depth where it is solid, so the tree and the sky behind it are
// hidden, while the floor dust in front of their feet still draws over them.
import * as THREE from '../vendor/three.module.min.js';
import { buildAtlas, LAYER_ORDER, poseAt, SDF_R } from './figures-art.js';
import { Book, BOOK_R, crouchAt, FRAME_COUNT, frameAt } from './figures-act.js';
import { buildSolid } from './figures-solid.js';
import { ACT, patAt } from './figures-time.js';
import { CRACKER, crackerFrames, PLAY_BOX, PLAY_DRAWS, PLAY_PX, pole, SPARKLER, sparklerFrames, sparklers, STRING } from './figures-play.js';
import { PlayFx } from './figures-play-fx.js';
import { THEMES } from './themes.js';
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
const SHOW_TURN = 1.5; // seconds to look up at the sky or back
const DARK = [0.0036, 0.0039, 0.0068]; // linear: a little lighter than the night sky's top
const RIM_GAIN = 0.34; // of the theme's gold (themes.js palette[0], HDR)
const RIM_PX = 1.7; // rim width in screen pixels (at least RIM_MIN_CM)
const RIM_MIN_CM = 0.7;
// Looking down from higher than the standard view a flat outline would be a card on edge, so there
// they are solid (figures-solid.js, the same outlines given their depth): the one dissolves into
// the other over the first of the way up (SOLID: radians above the standard view). They also stand
// further out from the trunk by then, clear of the crown (world units per radian).
const SOLID = [0.02, 0.14];
const STEP_OUT = { landscape: 0.8, portrait: 2.4 };
const RISE = [0.04, 0.86]; // of the tree's growth in the intro (u_grow), while they are drawn

const GRAIN = 'float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }';

const VS = /* glsl */ `
varying vec2 vFig;
void main() {
  vFig = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Coverage of the silhouette at a point (cm): every layer is looked up through its own pose
// (rotation about its pivot, then a shift), and the layers are joined. A layer is two distance
// fields mixed by xf2.z (0 rest .. 1 show), edged one screen pixel wide (fw: cm per pixel).
// The rim is the coverage minus the coverage a little above and to the sides (the light comes from
// the tree behind them and the lanterns above).
// In the intro they are drawn from the feet up in grains, with the tree (u_rise: how high, cm).
// Gradients are given explicitly, so the early discard of the empty part of the quad cannot upset
// the mip choice.
const FS = /* glsl */ `
#define NL ${N}
uniform sampler2D u_atlas;
uniform vec4 u_box[NL];
uniform vec4 u_cell[NL];
uniform vec4 u_xf[NL];
uniform vec4 u_xf2[NL];
uniform vec3 u_dark;
uniform vec3 u_rim;
uniform float u_rimK;
uniform float u_alpha;
uniform float u_cut;
uniform float u_rimPx;
uniform vec2 u_side;
uniform float u_solid;
uniform float u_rise;
uniform vec3 u_gold;
uniform float u_bookOn;
uniform sampler2D u_book;
uniform vec4 u_bookBox; // x0, y0, width, height (cm)
uniform vec4 u_bookA; // a frame's place in the texture
uniform vec4 u_bookB; // the next one's
uniform vec4 u_bookSa; // and which channel it is in
uniform vec4 u_bookSb;
uniform float u_bookK;
uniform vec3 u_lamp[2]; // a sparkler's or the firecrackers' light on them: x, y (cm), strength
varying vec2 vFig;
${GRAIN}
float act(vec2 p, float fw) {
  vec2 uv = (p - u_bookBox.xy) / u_bookBox.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  uv = clamp(uv, 0.004, 0.996);
  float a = dot(textureLod(u_book, u_bookA.xy + uv * u_bookA.zw, 0.0), u_bookSa);
  float b = dot(textureLod(u_book, u_bookB.xy + uv * u_bookB.zw, 0.0), u_bookSb);
  return clamp(0.5 + (mix(a, b, u_bookK) - 0.5) * ${(2 * BOOK_R).toFixed(1)} / fw, 0.0, 1.0);
}
float cover(vec2 p, vec2 gx, vec2 gy, float fw) {
  if (u_bookOn > 0.5) return act(p, fw);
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
    float cv = clamp(0.5 + (mix(t.g, t.b, xf2.z) - 0.5) * ${(2 * SDF_R).toFixed(1)} / fw, 0.0, 1.0);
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
  if (grain(gl_FragCoord.xy) < u_solid) discard;
  float risen = clamp((u_rise - vFig.y) / 80.0, 0.0, 1.0);
  if (risen < 1.0 && grain(floor(vFig / 1.5)) >= risen) discard;
  float d = max(u_rimPx * fw, ${RIM_MIN_CM.toFixed(2)});
  float up = cover(vFig + vec2(0.0, d), gx, gy, fw);
  float lf = cover(vFig + vec2(-d, 0.0), gx, gy, fw);
  float rt = cover(vFig + vec2(d, 0.0), gx, gy, fw);
  float rim = clamp((here - up) + u_side.x * (here - lf) + u_side.y * (here - rt), 0.0, 1.0);
  // her arm held out slopes gently: its underside would catch a broken line of dots
  if (u_bookOn > 0.5) rim *= smoothstep(0.22, 0.5, rim);
  float near = 0.0;
  for (int i = 0; i < 2; i++) near += u_lamp[i].z * exp(-length(vFig - u_lamp[i].xy) / 42.0);
  vec3 col = u_dark + vec3(0.030, 0.017, 0.007) * near + vec3(1.5, 0.85, 0.35) * (rim * near) + u_rim * (rim * u_rimK) + u_gold * (0.6 * pow(1.0 - risen, 2.5));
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

const SOLID_VS = /* glsl */ `
varying vec3 vN;
varying vec3 vE;
varying float vUp;
varying vec2 vP;
void main() {
  vP = position.xy;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  vN = normalMatrix * normal;
  vE = -e.xyz;
  vUp = normal.y;
  gl_Position = projectionMatrix * e;
}
`;
const SOLID_FS = /* glsl */ `
uniform vec3 u_dark;
uniform vec3 u_rim;
uniform float u_rimK;
uniform float u_solid;
uniform float u_edge;
uniform float u_rise;
uniform vec3 u_gold;
varying vec3 vN;
varying vec3 vE;
varying float vUp;
varying vec2 vP;
${GRAIN}
void main() {
  if (grain(gl_FragCoord.xy) >= u_solid) discard;
  float risen = clamp((u_rise - vP.y) / 80.0, 0.0, 1.0);
  if (risen < 1.0 && grain(floor(vP / 1.5)) >= risen) discard;
  // on a round edge the cosine falls to 0 as the square root of the distance from the outline; the
  // u_edge (figures.js _tick) is that for a line about as wide as the drawing's
  float t = clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0);
  float rim = 1.0 - smoothstep(u_edge * 0.55, u_edge * 1.05, t);
  gl_FragColor = vec4(u_dark + u_rim * u_rimK * (rim + 0.05 * max(vUp, 0.0)) + u_gold * (0.6 * pow(1.0 - risen, 2.5)), 1.0);
}
`;

export class Figures {
  constructor(exp) {
    this.exp = exp;
    this.on = false;
    this.onK = 0;
    this.showK = 0; // 0 at rest .. 1 looking at the fireworks (linear; eased when used)
    this.place = { landscape: { ...PLACE.landscape }, portrait: { ...PLACE.portrait } };
    this._frame = -1;
    this._last = null;
    this.u = {
      u_atlas: { value: null },
      u_box: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_cell: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_xf: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_xf2: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
      u_dark: { value: new THREE.Vector3(...DARK) },
      u_rim: { value: new THREE.Vector3() },
      u_rimK: { value: 0 },
      u_alpha: { value: 0 },
      u_cut: { value: 0.3 },
      u_rimPx: { value: RIM_PX },
      u_side: { value: new THREE.Vector2(0.55, 0.7) },
      u_solid: { value: 0 },
      u_rise: { value: 0 },
      u_gold: { value: new THREE.Vector3() },
      u_bookOn: { value: 0 },
      u_book: { value: null },
      u_bookBox: { value: new THREE.Vector4() },
      u_bookA: { value: new THREE.Vector4() },
      u_bookB: { value: new THREE.Vector4() },
      u_bookSa: { value: new THREE.Vector4() },
      u_bookSb: { value: new THREE.Vector4() },
      u_bookK: { value: 0 },
      u_lamp: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    };
    this._above = 0; // the camera, over the standard view (radians)
    this.actT = null; // where they are in the goat's visit (show seconds), null: not in it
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
    // seen from above: dark, edged where they turn away from the eye, a breath of the lanterns' light
    // on what faces up
    const { u_dark, u_rim, u_rimK, u_solid, u_rise, u_gold } = this.u;
    this.edge = { value: 0.3 };
    this.solid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { u_dark, u_rim, u_rimK, u_solid, u_rise, u_gold, u_edge: this.edge }, vertexShader: SOLID_VS, fragmentShader: SOLID_FS }));
    this.solid.name = 'figures-solid';
    this.solid.frustumCulled = false;
    this.solid.renderOrder = 1;
    this.shadow.name = 'figures-shadow';
    this.shadow.frustumCulled = false;
    this.shadow.renderOrder = 2; // after the floor dust
    const tick = (renderer) => this._tick(renderer);
    this.mesh.onBeforeRender = tick;
    this.shadow.onBeforeRender = tick;
    this.solid.onBeforeRender = tick;
    this.mesh.visible = this.shadow.visible = this.solid.visible = false; // until shown (setOn)
    this._build();
    exp.scene.add(this.mesh, this.shadow, this.solid);
    // at play: { kind, t, .. }, null at rest
    this.play = null;
    this.fx = {};
    // waiting for its moment: 'sparkler' | 'cracker'; ?play=.. (tests) asks for one at once
    this._wish = exp.params?.get('play') || 'sparkler';
    this._wishIn = 1.5; // seconds of peace before the sparklers come out
    this._next = 'sparkler'; // what a tap starts
    this._staged = false;
  }

  setOn(on, now = false) {
    this.on = !!on;
    if (this.on && !this.mesh.visible) {
      // their clock stood still while they were away: catch up with the show
      this.showK = this._showNow();
      this._last = null;
      this.mesh.visible = this.shadow.visible = true;
      this.solid.visible = !!this._solidReady;
      // the intro is over by then
      if (!this._solidReady) setTimeout(() => this._buildSolid(), 9000);
      if (!this.book) {
        this.book = new Book();
        setTimeout(() => this._fillBook(), 9400);
      }
    }
    if (now) this.onK = this.on ? 1 : 0;
  }

  // how far he has looked up by now: the show's camera stage starts with the countdown, as
  // his look does (_tick); after it (the last of the show) he has long finished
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
    const boxes = [A.bounds, Book.box, PLAY_BOX];
    const [bx0, by0] = [0, 1].map((i) => Math.min(...boxes.map((x) => x[i])));
    const [bx1, by1] = [2, 3].map((i) => Math.max(...boxes.map((x) => x[i])));
    this.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute([bx0, by0, 0, bx1, by0, 0, bx1, by1, 0, bx0, by0, 0, bx1, by1, 0, bx0, by1, 0], 3));
    // the shadow: from behind their heels to well in front of them, on the ground
    const sx0 = Math.min(A.bounds[0], Book.box[0]) - 20;
    const sx1 = Math.max(A.bounds[2], Book.box[2]) + 20;
    this.shadow.geometry.setAttribute('position', new THREE.Float32BufferAttribute([sx0, -90, 0, sx1, -90, 0, sx1, 16, 0, sx0, -90, 0, sx1, 16, 0, sx0, 16, 0], 3));
    this.shadowU.u_feet.value.set(A.feet[0][0], A.feet[0][1], A.feet[1][0], A.feet[1][1]);
  }

  // The frames of the goat's visit and then those of their play, one at a time between other work; a
  // show that starts before the goat's are done has _act finish them.
  _fillBook() {
    if (!this.book) return;
    const B = this.book.tex ? (this.playBook ||= new Book(PLAY_DRAWS, PLAY_BOX, PLAY_PX)) : this.book;
    if (B.tex) return;
    B.step();
    if (B.ready) this._bookDone(B);
    if (!this.playBook?.tex) setTimeout(() => this._fillBook(), 50);
    else this._warm = ['sparkler', 'cracker'];
  }

  _bookDone(B) {
    const tex = new THREE.DataTexture(B.data, B.W, B.H, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    B.tex = tex;
    // on the graphics card before it is first wanted
    this._upload = tex;
  }

  // draw them from a book: frame i, k of the way to frame j
  _open(B, i, j, k) {
    const u = this.u;
    const put = (n, cell, sel) => {
      const c = n >> 2;
      cell.set(((c % B.cols) * B.w) / B.W, (Math.floor(c / B.cols) * B.h) / B.H, B.w / B.W, B.h / B.H);
      sel.set(0, 0, 0, 0).setComponent(n & 3, 1);
    };
    u.u_book.value = B.tex;
    u.u_bookBox.value.set(B.box[0], B.box[1], B.box[2] - B.box[0], B.box[3] - B.box[1]);
    put(i, u.u_bookA.value, u.u_bookSa.value);
    put(j, u.u_bookB.value, u.u_bookSb.value);
    u.u_bookK.value = k;
    u.u_bookOn.value = 1;
  }

  // Where they are in the goat's visit: with the show's clock; should the show end early, they
  // finish on their own (she stands up, they take hands).
  _act(dt) {
    const A = this.exp.animals;
    const ts = A && A.petting && A.t0 !== null ? this.exp.time - A.t0 : null;
    if (ts !== null && !this.book?.tex && ts > 0.5 && (this._rush = ((this._rush || 0) + 1) % 3) === 0) this._fillBook();
    let t = this.actT;
    if (ts !== null && (t === null || ts > t - 0.3)) t = ts >= ACT.from && ts < ACT.to ? ts : null;
    else if (t !== null) {
      t = Math.max(t, 0) + dt * 1.4;
      if (t > ACT.pat && t < ACT.up && patAt(t) === 0) t = ACT.up; // from a hand at rest
      if (t >= ACT.to) t = null;
    }
    this.actT = t;
    const u = this.u;
    const on = t !== null && !!this.book?.tex;
    u.u_bookOn.value = on ? 1 : 0;
    const feet = this.atlas.feet;
    const q = on ? crouchAt(t) : 0;
    this.shadowU.u_feet.value.set(feet[0][0], feet[0][1], feet[1][0] - 16 * q, feet[1][1] + 6 * q);
    if (!on) return;
    const f = frameAt(t);
    const i = Math.min(FRAME_COUNT - 1, Math.floor(f));
    this._open(this.book, i, Math.min(FRAME_COUNT - 1, i + 1), f - i);
  }

  // A tap at a screen point (normalized device coordinates): on the two, it sets them playing
  // (true), unless they are busy.
  tapped(ndc) {
    if (!this.on || !this.playBook?.tex || this.play || this.actT !== null || this.showK > 0 || this._above > SOLID[1]) return false;
    const p = new THREE.Vector3(ndc.x, ndc.y, 0.5).unproject(this.exp.camera);
    const o = this.exp.camera.position.clone();
    this.mesh.worldToLocal(p);
    this.mesh.worldToLocal(o);
    const k = o.z / (o.z - p.z);
    const x = o.x + (p.x - o.x) * k;
    const y = o.y + (p.y - o.y) * k;
    // generous: a fingertip is wider than they are on a phone
    if (!(k > 0 && x > -72 && x < 66 && y > -12 && y < 190)) return false;
    this._start(this._next);
    this._wish = null;
    return true;
  }

  _fx(kind) {
    const fx = (this.fx[kind] ||= new PlayFx(kind));
    if (!fx.group.parent) this.mesh.add(fx.group);
    return fx;
  }

  // Drawn once with nothing lit in a quiet moment, so that the graphics card has its programs ready
  // and the first play starts without a hitch.
  _warmUp() {
    if (this._warmed && this._warmed !== this.fxNow) this._warmed.group.visible = false;
    this._warmed = null;
    if (!this._warm?.length || this.play || this.fxNow || this.exp._stage) return;
    this._warmed = this._fx(this._warm.shift());
    this._warmed.start();
    this._warmed.u.u_gain.value = 0;
    this._warmed.stick.u_a.value.set(0, 0);
    if (this._warmed.string) this._warmed.string.material.opacity = 0;
  }

  _start(kind, show = false) {
    const fx = this._fx(kind);
    const tint = THEMES[this.exp.themeId]?.sparks;
    if (kind === 'sparkler') fx.u.u_tint.value.forEach((v, i) => v.set(...(tint ? tint[i] : [2.7, 1.55, 0.5])));
    fx.start();
    // k: the string held out; lit, out: when it burns (its own seconds); left: of the string
    this.play = { kind, show, t: 0, k: 0, lit: null, out: null, left: 1, stage: 0 };
    this._next = kind === 'sparkler' ? 'cracker' : 'sparkler';
    this.fxT = 0;
    this.fxNow = fx;
    if (kind === 'sparkler') this.exp._emit('play', { kind, at: 0.9, seconds: SPARKLER.out - 1.2 });
  }

  // What they do by themselves, and where they are in it.
  _playing(dt, solid) {
    const exp = this.exp;
    const ready = !!this.playBook?.tex;
    const stage = !!exp._stage;
    if (stage && !this._staged) this._wish = 'cracker';
    if (!stage && this._staged) [this._wish, this._wishIn] = ['sparkler', 1];
    this._staged = stage;
    if (!exp._introDone && this.play) this.play = null; // the intro again: they are drawn anew
    const busy = stage || exp.fireworks?.showPlaying || this.showK > 0 || this.actT !== null;
    const count = exp.fireworks?.countdownTime ?? -1;
    const begun = !!exp.fireworks?.showPlaying;
    if (ready && this._wish && exp._introDone && this.actT === null && !this.play) {
      if (this._wish === 'cracker') {
        // only while there is time for it before the numerals are over
        if (stage && !begun && count < 1.2) this._start('cracker', true);
        if (this.play || begun || !stage) this._wish = null;
      } else if (busy || solid > 0 || exp.scatter > 0.3) this._wishIn = Math.max(this._wishIn, 1);
      else if ((this._wishIn -= dt) <= 0) {
        this._start(this._wish);
        this._wish = null;
      }
    }
    const P = this.play;
    if (P && this.actT !== null) this.play = null; // the goat is here
    else if (P) this[P.kind === 'sparkler' ? '_sparkle' : '_crack'](P, dt, 1 - solid, count, begun);
    this._afterglow(dt, 1 - solid);
  }

  _sparkle(P, dt, gain) {
    const S = SPARKLER;
    // a show is about to start: they put them away quickly (back to rest the shorter way)
    if (!this._staged) P.t += dt;
    else if (P.t < 3) P.t -= dt * 4;
    else if (P.t < S.part) P.t = S.part;
    else if (P.t < S.up) P.t += dt * 4;
    else P.t = Math.max(P.t, S.out - 0.1) + dt * 3;
    if (P.t < 0 || P.t >= S.end) {
      this.play = null;
      this._put(sparklers(P.t < 0 ? 0 : S.end), dt, gain);
      return;
    }
    this._open(this.playBook, ...sparklerFrames(P.t));
    this._put(sparklers(P.t), dt, gain);
  }

  _crack(P, dt, gain, count, begun) {
    P.t += dt;
    if (P.out === null) P.k = Math.min(1, P.k + dt / CRACKER.up);
    // lit under 三 of the countdown and gone just after its last burst, or as soon as it is out
    if (P.lit === null && P.k >= 0.92 && (!P.show || count > 0.9 || P.t > 3)) {
      P.lit = P.t;
      P.burn = P.show ? clamp(3.3 - Math.max(count, 0.9), 1.6, 2.6) : CRACKER.burn;
      this.exp._emit('play', { kind: 'cracker', at: 0, seconds: P.burn });
    }
    if (P.lit !== null && P.out === null) {
      P.left = Math.max(0, 1 - (P.t - P.lit) / P.burn);
      if (P.left <= 0) P.out = P.t;
    }
    if (P.out !== null && P.t > P.out + 0.25) P.k -= dt / CRACKER.down;
    if (P.k <= 0 && P.out !== null) {
      this.play = null;
      P.k = 0;
    } else this._open(this.playBook, ...crackerFrames(P.k, P.out !== null && (begun || this.showK > 0.5)));
    const s = pole(P.k, begun);
    const [x, y] = s.to;
    s.at = [x, Math.max(3, y - STRING * P.left)];
    s.g = P.lit !== null && P.out === null ? 1 : 0;
    this._put([s], dt, gain);
    this.fxNow.hang(x, y, P.left, s.a * gain);
  }

  _put(S, dt, gain) {
    this.fxNow.step(dt, S, gain);
    this._held = S;
    const flick = 0.85 + 0.15 * Math.sin(this.exp.time * 37) * Math.sin(this.exp.time * 23);
    this.u.u_lamp.value.forEach((l, i) => (S[i] ? l.set(...(S[i].at || S[i].to), S[i].g * flick * gain * (S.length === 1 ? 1.6 : 1)) : l.set(0, 0, 0)));
    this.fxT = 0;
  }

  // the last sparks and the red paper go on falling when they are done
  _afterglow(dt, gain) {
    if (this.play || !this.fxNow) return;
    this.fxT += dt;
    for (const s of this._held) s.a = s.g = 0;
    this.fxNow.step(dt, this._held, gain);
    this.u.u_lamp.value.forEach((l) => (l.z = 0));
    if (this.fxT > 2.6) {
      this.fxNow.group.visible = false;
      this.fxNow = null;
    }
  }

  // the solid ones, made in a spare moment after the first showing (or as soon as they are needed)
  _buildSolid() {
    if (this._solidReady) return;
    this._solidReady = true;
    const S = buildSolid();
    this.solid.geometry.setAttribute('position', new THREE.BufferAttribute(S.position, 3));
    this.solid.geometry.setAttribute('normal', new THREE.BufferAttribute(S.normal, 3));
    this.solid.geometry.setIndex(new THREE.BufferAttribute(S.index, 1));
    this.solid.visible = this.mesh.visible;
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
      this.solid.geometry.setDrawRange(0, 0);
      this.mesh.visible = this.shadow.visible = this.solid.visible = false;
      return;
    }
    // the fireworks show: from the countdown to the last spark (main.js stageCamera)
    const show = !!exp._stage || !!exp.fireworks?.showPlaying;
    this.showK = clamp(this.showK + (show ? dt : -dt) / SHOW_TURN, 0, 1);
    const k = easeInOutCubic(this.showK);

    const o = exp.orbit;
    const fade = this.onK;
    const draw = fade > 0.002;
    this.mesh.geometry.setDrawRange(0, draw ? Infinity : 0);
    this.shadow.geometry.setDrawRange(0, draw ? Infinity : 0);
    if (!draw) return;

    // place them: on the ground between the trunk and the camera, facing it
    const view = exp.portrait ? 'portrait' : 'landscape';
    const place = this.place[view];
    const side = place.side * (exp.portrait ? 1 : Math.max(1, exp.camera.aspect / WIDE));
    const az = o.azimuth;
    const sa = Math.sin(az);
    const ca = Math.cos(az);
    const above = (this._above = Math.max(0, o.elevation - exp._homeEl));
    const r = place.r + STEP_OUT[view] * above;
    const x = sa * r + ca * side;
    const z = ca * r - sa * side;
    const s = place.height / HIS_CM;
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.set(0, az, 0);
    // while she crouches only the drawing moves: the solid ones, standing, wait (the show keeps
    // the camera level anyway, a drag gives a little)
    const flat = (this._flat = clamp((this._flat || 0) + (this.actT !== null ? 0.05 : -0.04), 0, 1));
    const solid = smoothstep(SOLID[0], SOLID[1], above) * (1 - flat);
    this.u.u_solid.value = solid;
    this.solid.position.copy(this.mesh.position);
    this.solid.rotation.copy(this.mesh.rotation);
    this.solid.scale.setScalar(s);
    this.solid.updateMatrixWorld(true);
    this.solid.geometry.setDrawRange(0, solid > 0 ? Infinity : 0);
    if (solid > 0) {
      this._buildSolid();
      // cm per device pixel where they stand; their bodies are about 9 cm round
      const cm = (2 * exp.camera.position.distanceTo(this.mesh.position)) / (exp.camera.projectionMatrix.elements[5] * renderer.domElement.height * s);
      // kept below the cosine of an upright surface from here, which is no edge
      const c = exp.camera.position;
      const upright = Math.cos(Math.atan2(c.y - this.mesh.position.y, Math.hypot(c.x - x, c.z - z)));
      this.edge.value = clamp(Math.sqrt((2 * RIM_PX * cm) / 9), 0.2, Math.min(0.46, 0.8 * upright));
    }
    this.mesh.scale.setScalar(s);
    this.mesh.updateMatrixWorld(true);
    this.shadow.position.set(x, 0.004, z);
    this.shadow.rotation.set(-Math.PI / 2, az, 0, 'YXZ');
    this.shadow.scale.setScalar(s);
    this.shadow.updateMatrixWorld(true);

    // poses: his head and neck turn up to the sky and back, his chest with them; she stands still
    const u = this.u;
    this.layers.forEach((L, i) => {
      const P = poseAt(L, k);
      u.u_xf.value[i].set(L.pivot[0], L.pivot[1], Math.cos(P.a), Math.sin(P.a));
      u.u_xf2.value[i].set(P.dx, P.dy, L.morph ? k : 0, 0);
    });

    this._act(dt);
    this._warmUp();
    this._playing(dt, solid);
    if (this.fxNow) this.fxNow.u.u_cmPx.value = (2 * exp.camera.position.distanceTo(this.mesh.position)) / (exp.camera.projectionMatrix.elements[5] * renderer.domElement.height * s);
    if (this._upload) {
      renderer.initTexture(this._upload);
      this._upload = null;
    }

    // light: the rim dims with the tree for the countdown, softens while the tree is scattered; it
    // takes the theme's gold. In the intro they are drawn with the tree, from the ground up.
    const eu = exp.u;
    const grown = 0.6 + 0.4 * clamp(eu.u_ignite.value, 0, 1);
    const rise = clamp((eu.u_grow.value - RISE[0]) / (RISE[1] - RISE[0]), 0, 1);
    u.u_rise.value = rise < 1 ? rise * 260 : 1e3;
    const dim = 0.45 + 0.55 * (eu.u_treeDim?.value ?? 1);
    u.u_rimK.value = grown * dim * (1 - 0.45 * exp.scatter);
    const gold = exp.pal[0];
    u.u_rim.value.set(gold.x, gold.y, gold.z).multiplyScalar(RIM_GAIN);
    u.u_gold.value.set(gold.x, gold.y, gold.z);
    u.u_alpha.value = fade;
    u.u_cut.value = 0.3;
    this.shadowU.u_k.value = 0.5 * fade * rise;
  }

  dispose() {
    this.exp.scene.remove(this.mesh, this.shadow, this.solid);
    this.mesh.geometry.dispose();
    this.shadow.geometry.dispose();
    this.solid.geometry.dispose();
    this.solid.material.dispose();
    this.material.dispose();
    this.shadow.material.dispose();
    this.u.u_atlas.value?.dispose();
    this.book?.tex?.dispose();
    this.playBook?.tex?.dispose();
    this.book = this.playBook = null;
  }
}
