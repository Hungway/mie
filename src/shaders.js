// GLSL for every layer. Written in GLSL1 style; three.js upgrades it to GLSL 3.00 for WebGL2.

const COMMON = /* glsl */ `
vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
float treeSway(vec3 p, float t) {
  return sin(t * 0.55 + p.y * 0.35) * 0.016 * max(p.y - 2.5, 0.0);
}
`;

// Round light point: a sharp anti-aliased core with a faint halo once it is a few pixels wide,
// a soft gaussian while it is tiny (so it never shimmers).
const LIGHT_KERNEL = /* glsl */ `
float lightKernel(vec2 q, float px) {
  float rr = dot(q, q);
  float r = sqrt(rr);
  float w = 1.0 / max(px, 1.0);
  float crisp = 1.0 - smoothstep(0.45 - w, 0.45 + w, r);
  crisp += 0.2 * exp(-rr * 6.0);
  float soft = exp(-rr * 4.2);
  return mix(soft, crisp, smoothstep(2.6, 5.0, px));
}
`;

// Sky seen past the floor: 0 where the line of sight lands on the galaxy floor, rising to 1 just
// beyond its rim, a little dimmer near the horizon (on both sides). The floor's rim is the horizon
// one sees; the sky below the horizon (the southern sky) shows only past it, from high up.
// Seen from high up (u_floorSee, 0..1, set by Experience from the camera's elevation) the floor's
// outer ring lets most of the sky behind it through; its middle always hides it. FLOOR_PASS is
// shared with the sky shader and starnames.js (floorPass).
const FLOOR_PASS = /* glsl */ `
uniform float u_floorSee;
float floorPass(float r) {
  return max(smoothstep(14.0, 18.0, r), u_floorSee * 0.8 * smoothstep(7.0, 12.5, r));
}
`;
const PAST_FLOOR = /* glsl */ `
${FLOOR_PASS}
float pastFloor(vec3 d) {
  if (d.y >= 0.0) return mix(0.6, 1.0, smoothstep(-0.03, 0.12, d.y));
  vec2 hit = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  return floorPass(length(hit)) * mix(0.6, 1.0, smoothstep(0.06, 0.25, -d.y));
}
`;

// ---------------------------------------------------------------- scenery points
// kinds: 0 galaxy floor, 3 ripple, 4 star, 6 far sky lantern, 7 rising spark, 8 Milky Way dust
// Stars and the Milky Way are world directions placed at a fixed distance from the camera, so
// they behave like a sky at infinity; near the horizon they sink into the floor's glow.
export const POINTS_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform float u_dpr;
uniform float u_diskIn;
uniform float u_fade;
uniform mat3 u_bandFrame;
uniform float u_skyRot; // turns the whole sky about the vertical (the tree's facing, scenery.js FACING)
uniform float u_skyMag; // the sky's zoom (experience.js): its sprites grow less than the view
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec4 u_pulse; // xyz origin, w age (seconds, <0 = off)

attribute vec4 aA; // kind, role, gain, phase
attribute vec4 aB; // size, path, speed, tint

// a many-coloured theme (themes.js hues): the colour of a light by its place t (turns), six hues
// round a ring, one flowing into the next; u_multi 0 leaves a theme's own colours alone
uniform vec3 u_hues[6];
uniform float u_multi;
uniform vec2 u_hueMix; // white mixed in, gain
vec3 hueAt(float t) {
  float x = fract(t) * 6.0;
  int i = int(min(floor(x), 5.0));
  int j = i > 4 ? 0 : i + 1;
  float f = fract(x);
  return mix(u_hues[i], u_hues[j], f * f * (3.0 - 2.0 * f));
}
varying vec3 vColor;
varying float vKind;
varying float vPx;
${COMMON}
${PAST_FLOOR}
void main() {
  float kind = aA.x;
  float gain = aA.z;
  float phase = aA.w;
  float speed = aB.z;
  float tint = aB.w;
  vec3 p = position;
  float vis = 1.0;
  float boost = 0.0;
  bool sky = false;

  if (kind < 0.5) {
    // galaxy floor: differential rotation, spiral inflow during the intro
    float r = length(p.xz);
    float spin = u_time * 0.075 / (0.55 + r * 0.16);
    float k = u_diskIn;
    p.xz = rot2(p.xz * mix(2.3, 1.0, k), spin + (1.0 - k) * 2.8);
    p.y *= k;
    vis = smoothstep(0.0, 0.6, k);
    float tw = 0.5 + 0.5 * sin(u_time * (0.8 + speed) + phase * 40.0);
    // most grains breathe softly, the sparkling ones flash now and then
    gain *= aB.y > 0.5 ? 0.25 + 2.2 * pow(tw, 10.0) : 0.8 + 0.2 * tw;
  } else if (kind < 3.5) {
    // ripples spreading over the floor
    float span = 12.0;
    float r = 1.7 + mod(u_time * 0.42 + p.y * span, span);
    float ang = p.x + u_time * 0.02;
    float rr = r + p.z;
    vis = smoothstep(1.7, 3.2, r) * (1.0 - smoothstep(7.5, 13.7, r)) * u_diskIn;
    p = vec3(cos(ang) * rr, 0.015, sin(ang) * rr);
  } else if (kind < 4.5) {
    sky = true;
    vec3 d = normalize(p);
    d.xz = rot2(d.xz, u_skyRot);
    p = cameraPosition + d * length(position);
    vis = u_fade * pastFloor(d);
    gain *= 0.62 + 0.38 * sin(u_time * (0.8 + speed * 1.7) + phase * 60.0);
  } else if (kind < 6.5) {
    // far sky lanterns rising
    float y = mod(p.y + u_time * speed, 70.0) - 4.0;
    p.y = y;
    p.x += sin(u_time * 0.2 + phase * 20.0) * 1.6;
    p.z += cos(u_time * 0.17 + phase * 13.0) * 1.6;
    vis = u_fade * smoothstep(-2.0, 8.0, y) * (1.0 - smoothstep(48.0, 64.0, y));
    gain *= 0.85 + 0.15 * sin(u_time * 7.0 + phase * 30.0) * sin(u_time * 3.1 + phase * 11.0);
  } else if (kind < 7.5) {
    // sparks rising slowly around the roots, curling with the floor's swirl
    float life = fract(p.y + u_time * speed * 0.18);
    float h = life * 4.2;
    float ang = p.x + u_time * 0.05 + life * 1.2;
    float r = p.z * (1.0 + 0.12 * life);
    p = vec3(cos(ang) * r, 0.05 + h, sin(ang) * r);
    p.x += sin(u_time * 0.7 + phase * 30.0) * 0.12;
    vis = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * smoothstep(0.5, 1.0, u_diskIn);
    gain *= 0.7 + 0.3 * sin(u_time * 3.0 + phase * 50.0);
  } else {
    // Milky Way dust, in band coordinates
    sky = true;
    vec3 d = u_bandFrame * p;
    d.xz = rot2(d.xz, u_skyRot);
    p = cameraPosition + d * aB.y;
    vis = u_fade * pastFloor(d);
    gain *= 0.7 + 0.3 * sin(u_time * (0.6 + speed) + phase * 60.0);
  }

  if (u_pulse.w >= 0.0 && kind < 3.5) {
    vec3 d = p - u_pulse.xyz;
    float dist = length(d);
    float wr = u_pulse.w * 9.0;
    float band = exp(-pow((dist - wr) * 1.1, 2.0)) * exp(-u_pulse.w * 1.4);
    p += (dist > 0.001 ? d / dist : vec3(0.0, 1.0, 0.0)) * band * 0.3;
    boost += band * 1.6;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float px = aB.x * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  if (sky) px *= pow(u_skyMag, -0.5);
  float fade = 1.0;
  if (px < 1.5) {
    fade = (px / 1.5) * (px / 1.5);
    px = 1.5;
  }
  // Nothing near the camera may bloom into a big blob: hard size caps, and fade out up close.
  float cap = sky ? 42.0 : (kind > 5.5 && kind < 6.5 ? 14.0 * u_dpr : 3.2 * u_dpr);
  gl_PointSize = min(px, cap);
  vPx = gl_PointSize;
  if (!sky) fade *= smoothstep(2.0, 5.0, depth);

  vec3 base = u_pal[int(aA.y + 0.5)];
  float l = dot(base, vec3(0.3333));
  vec3 col = mix(base, vec3(l * 1.25 + 0.35), tint);
  if (u_multi > 0.001 && kind < 3.5) {
    float at = atan(position.x, position.z) / 6.28318 + length(position.xz) * 0.06 + phase * 0.10;
    vec3 h = hueAt(kind < 0.5 ? at : phase);
    col = mix(col, mix(h, vec3(dot(h, vec3(0.3333)) * 1.3), 0.12 + 0.5 * tint) * (0.55 + 0.45 * l), u_multi * 0.6);
  }
  if (kind > 5.5 && kind < 6.5) col = mix(u_lanTop[0], vec3(2.6, 1.9, 1.0), 0.35);
  float haze = sky ? 1.0 : mix(1.1, 0.68, clamp((depth - 10.0) / 30.0, 0.0, 1.0));
  vColor = col * gain * vis * fade * haze * (1.0 + boost);
  vKind = kind;
  // sky behind the floor costs no pixels
  if (sky && vis < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export const POINTS_FS = /* glsl */ `
varying vec3 vColor;
varying float vKind;
varying float vPx;
${LIGHT_KERNEL}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
  float g;
  if (vKind > 5.5 && vKind < 6.5) {
    vec2 s = q * vec2(1.75, 1.2);
    g = exp(-dot(s, s) * 3.0) * 1.2 + 0.12 * exp(-rr * 3.0);
  } else if (vKind > 3.5 && vKind < 4.5 || vKind > 7.5) {
    g = exp(-rr * 22.0) + 0.03 * exp(-rr * 3.0);
  } else {
    g = lightKernel(q, vPx);
  }
  gl_FragColor = vec4(vColor * g, 1.0);
}
`;

// ---------------------------------------------------------------- tree points
// kinds: 1 wood, 2 glitter on wood, 7 foliage light, 8 silver glint in the foliage
export const TREE_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform float u_dpr;
uniform float u_grow;
uniform float u_scatter;
uniform float u_flow;
uniform float u_ignite;
uniform float u_lanLight;
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec4 u_pulse;

attribute vec3 aScatter;
attribute vec4 aA; // kind, palette slot, gain, phase
attribute vec4 aB; // size, path, speed, tint
attribute vec3 aLa; // lantern light, colour groups 0-2
attribute vec3 aLb; // lantern light, colour groups 3-5

// a many-coloured theme (themes.js hues): the colour of a light by its place t (turns), six hues
// round a ring, one flowing into the next; u_multi 0 leaves a theme's own colours alone
uniform vec3 u_hues[6];
uniform float u_multi;
uniform vec2 u_hueMix; // white mixed in, gain
vec3 hueAt(float t) {
  float x = fract(t) * 6.0;
  int i = int(min(floor(x), 5.0));
  int j = i > 4 ? 0 : i + 1;
  float f = fract(x);
  return mix(u_hues[i], u_hues[j], f * f * (3.0 - 2.0 * f));
}
varying vec3 vColor;
varying float vPx;
${COMMON}
void main() {
  float kind = aA.x;
  float gain = aA.z;
  float phase = aA.w;
  float path = aB.y;
  float speed = aB.z;
  vec3 p = position;

  // grow from the roots to the twig tips, foliage opens last
  float front = u_grow * 1.13 - 0.05;
  float appear = smoothstep(path - 0.035, path + 0.005, front);
  if (appear <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float boost = (1.0 - smoothstep(0.0, 0.09, front - path)) * 2.0 * (1.0 - smoothstep(0.95, 1.1, front));
  float wave = fract(u_time * 0.07) * 1.6 - 0.3;
  boost += exp(-pow((wave - path) * 9.0, 2.0)) * 0.5 * u_flow;
  if ((kind > 1.5 && kind < 2.5) || kind > 7.5) {
    float tw = pow(0.5 + 0.5 * sin(u_time * (1.4 + speed * 2.2) + phase * 37.0), 8.0);
    gain *= 0.15 + 1.6 * tw;
  } else if (kind > 6.5) {
    gain *= 0.84 + 0.16 * sin(u_time * (0.9 + speed) + phase * 50.0);
  }
  float sw = treeSway(p, u_time);
  p.x += sw;
  p.z += sw * 0.6;

  if (u_scatter > 0.001) {
    float m = smoothstep(0.0, 1.0, clamp(u_scatter * 1.25 - phase * 0.25, 0.0, 1.0));
    vec3 s = aScatter;
    s.xz = rot2(s.xz, u_time * 0.03 + speed * 0.02);
    s.y += 0.2 * sin(u_time * 0.6 + phase * 20.0);
    p = mix(p, s, m);
    p.xz = rot2(p.xz, sin(m * 3.14159) * 1.2);
    // keep the scattered galaxy airy: most foliage lights dim to dust, a few stay as stars
    if (kind > 6.5 && kind < 7.5) gain *= mix(1.0, fract(phase * 7.31) < 0.26 ? 1.3 : 0.035, m);
    else if (kind < 1.5) gain *= mix(1.0, 0.7, m);
  }

  if (u_pulse.w >= 0.0) {
    vec3 d = p - u_pulse.xyz;
    float dist = length(d);
    float wr = u_pulse.w * 9.0;
    float band = exp(-pow((dist - wr) * 1.1, 2.0)) * exp(-u_pulse.w * 1.4);
    p += (dist > 0.001 ? d / dist : vec3(0.0, 1.0, 0.0)) * band * 0.3;
    boost += band * 1.6;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aB.x * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  float fade = 1.0;
  if (px < 1.5) {
    fade = (px / 1.5) * (px / 1.5);
    px = 1.5;
  }
  // Points stay small and sharp when the camera comes close; they brighten a little instead.
  float cap = u_dpr * ((kind > 7.5 || (kind > 1.5 && kind < 2.5)) ? 4.4 : 3.2);
  if (px > cap) {
    fade *= sqrt(px / cap);
    px = cap;
  }
  gl_PointSize = px;
  vPx = px;

  vec3 base = u_pal[int(aA.y + 0.5)];
  vec3 col = mix(base, vec3(dot(base, vec3(0.3333)) * 1.2 + 0.25), aB.w);
  if (u_multi > 0.001) {
    // the crown in drifts of colour; the wood keeps its gold, with a little of the colour near it
    float at = atan(position.x, position.z) / 6.28318 * 2.0 + position.y * 0.035 + 0.09 * sin(position.x * 1.5 + position.y * 2.1) * sin(position.z * 1.7 + 0.8) + (phase - 0.5) * 0.17;
    vec3 h = hueAt(at);
    float lite = aA.y > 2.5 && aA.y < 3.5 ? u_hueMix.x : 0.0;
    h = mix(h, vec3(dot(h, vec3(0.3333)) * 1.45), lite + 0.2 * aB.w) * u_hueMix.y;
    col = mix(col, h, u_multi * (kind > 6.5 && kind < 7.5 ? 1.0 : kind > 7.5 ? 0.35 : 0.12));
  }
  vec3 lan = aLa.x * u_lanTop[0] + aLa.y * u_lanTop[1] + aLa.z * u_lanTop[2]
           + aLb.x * u_lanTop[3] + aLb.y * u_lanTop[4] + aLb.z * u_lanTop[5];
  col += min(lan, vec3(4.0)) * u_lanLight * smoothstep(0.0, 1.0, u_ignite) * (1.0 - u_scatter);
  float depth = -mv.z;
  float haze = mix(1.08, 0.7, clamp((depth - 10.0) / 30.0, 0.0, 1.0));
  vColor = col * gain * appear * fade * haze * (1.0 + boost);
}
`;

export const TREE_FS = /* glsl */ `
uniform float u_treeDim; // lights down for the fireworks countdown (1 = normal)
varying vec3 vColor;
varying float vPx;
${LIGHT_KERNEL}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (dot(q, q) > 1.0) discard;
  gl_FragColor = vec4(vColor * (lightKernel(q, vPx) * u_treeDim), 1.0);
}
`;

// ---------------------------------------------------------------- lanterns
const LANTERN_COMMON = /* glsl */ `
uniform float u_time;
uniform float u_ignite;
uniform float u_scatter;
uniform float u_wind;
attribute vec4 aL; // thread length, sprite size, phase, ignite order
attribute vec4 aSw; // fling from turning the tree (world x, z offsets per unit drop), tassel lag x, z
vec3 swingDir(float phase, float len, out float tilt) {
  float w = 1.25 / sqrt(max(len, 0.15) + 0.6);
  float ax = 0.07 * sin(u_time * w + phase * 6.2831) + u_wind * 0.1 * sin(u_time * 0.4 + phase * 3.0);
  float az = 0.055 * sin(u_time * w * 0.83 + phase * 11.0) + u_wind * 0.07;
  vec3 d = vec3(0.0, -1.0, 0.0);
  d.yz = rot2(d.yz, ax);
  d.xy = rot2(d.xy, az);
  tilt = az;
  // the fling: the lantern leans out and back as if the tree were spinning (Experience._swing)
  d = normalize(d / max(-d.y, 0.3) + vec3(aSw.x, 0.0, aSw.y));
  return d;
}
float litAmount() {
  return clamp((u_ignite - aL.w * 0.85) / 0.15, 0.0, 1.0);
}
vec3 floatUp(vec3 p, vec3 target, float phase) {
  float m = smoothstep(0.0, 1.0, clamp(u_scatter * 1.3 - phase * 0.3, 0.0, 1.0));
  vec3 t = target;
  t.xz = rot2(t.xz, u_time * 0.02);
  t.y += sin(u_time * 0.5 + phase * 20.0) * 0.35;
  return mix(p, t, m);
}
`;

export const LANTERN_VS = /* glsl */ `
uniform float u_pixelScale;
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec3 u_lanBot[6];
attribute vec3 aScatter;
attribute vec4 aT; // shape, colour group, glyph (-1 none, 8 the personal one, 9+ a scene), seed
varying vec3 vTop;
varying vec3 vBot;
varying vec3 vGold;
varying vec3 vTassel;
varying vec4 vInfo; // shape, glyph, seed, opacity
varying float vTilt;
varying float vBend;
varying float vPx;
uniform vec2 u_res;
${COMMON}
${LANTERN_COMMON}
// Screen angle (counter-clockwise from straight down) of the world direction d hanging from p.
float screenAngle(vec3 p, vec3 d, vec4 cP, float fallback) {
  vec4 cQ = projectionMatrix * modelViewMatrix * vec4(p + d * 0.3, 1.0);
  vec2 v = (cQ.xy / cQ.w - cP.xy / cP.w) * u_res;
  return dot(v, v) > 1e-6 ? atan(v.x, -v.y) : fallback;
}
void main() {
  float lit = litAmount();
  if (lit <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float tilt;
  vec3 d = swingDir(aL.z, aL.x, tilt);
  vec3 p = position + d * (aL.x + aL.y * 0.49);
  float sw = treeSway(position, u_time);
  p.x += sw;
  p.z += sw * 0.6;
  if (u_scatter > 0.001) p = floatUp(p, aScatter, aL.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // turn the sprite so its hook points back up the thread as seen on screen
  float ang = screenAngle(p, d, gl_Position, tilt);
  vec3 dl = normalize(d + vec3(aSw.z, 0.0, aSw.w));
  vBend = clamp(screenAngle(p, dl, gl_Position, ang) - ang, -0.7, 0.7);
  tilt = mix(ang, tilt, smoothstep(0.0, 1.0, u_scatter));
  gl_PointSize = clamp(aL.y * u_pixelScale / max(gl_Position.w, 0.1), 2.0, 480.0);
  float flick = lit < 1.0
    ? (0.45 + 0.55 * lit) * (0.8 + 0.2 * sin(u_time * 41.0 + aL.z * 90.0))
    : 0.95 + 0.05 * sin(u_time * 2.3 + aL.z * 30.0) * sin(u_time * 5.1 + aL.z * 13.0);
  int g = int(aT.y + 0.5);
  float depth = -mv.z;
  float haze = mix(1.0, 0.8, clamp((depth - 12.0) / 30.0, 0.0, 1.0));
  vTop = u_lanTop[g] * flick * haze;
  vBot = u_lanBot[g] * flick * haze;
  vGold = u_pal[0] * haze;
  vTassel = u_pal[5] * haze * (0.6 + 0.4 * flick);
  vInfo = vec4(aT.x, aT.z, aT.w, smoothstep(0.0, 0.35, lit));
  vTilt = -tilt;
  vPx = gl_PointSize;
}
`;

export const LANTERN_FS = /* glsl */ `
uniform sampler2D u_glyphs;
uniform sampler2D u_note;
uniform sampler2D u_scenes;
uniform float u_sceneInk[8]; // per-scene ink level (tree.js SCENE_INK)
uniform float u_treeDim;
varying vec3 vTop;
varying vec3 vBot;
varying vec3 vGold;
varying vec3 vTassel;
varying vec4 vInfo;
varying float vTilt;
varying float vBend;
varying float vPx;

// Coverage of a signed distance with a one-pixel edge at any zoom.
float fill(float sd) {
  return clamp(0.5 - sd / max(fwidth(sd), 1e-5), 0.0, 1.0);
}
float sdBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 over(vec4 dst, vec3 col, float a) {
  return vec4(col * a, a) + dst * (1.0 - a);
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y = -q.y;
  // the sprite sits on the lantern's centre, so it turns about the centre (everything it draws
  // lies inside the unit circle, so nothing is cut off)
  vec2 pivot = vec2(0.0, 0.0);
  float cs = cos(vTilt);
  float sn = sin(vTilt);
  vec2 rq = q - pivot;
  q = vec2(cs * rq.x - sn * rq.y, sn * rq.x + cs * rq.y) + pivot;

  float shape = vInfo.x;
  float W = 0.6;
  float H = 0.45;
  float P = 2.0;
  float capW = 0.21;
  if (shape > 0.5 && shape < 1.5) {
    W = 0.45; H = 0.54; capW = 0.19;
  } else if (shape > 1.5 && shape < 2.5) {
    W = 0.33; H = 0.58; P = 3.2; capW = 0.3;
  } else if (shape > 2.5) {
    W = 0.44; H = 0.52; capW = 0.17;
  }
  float detail = smoothstep(10.0, 28.0, vPx);

  // silk body
  float v = q.y / H;
  float flare = shape > 2.5 ? 1.0 - 0.3 * v : 1.0;
  float xs = q.x / (W * flare);
  float f = pow(pow(abs(xs), P) + pow(abs(v), P), 1.0 / P) - 1.0;
  float bodyA = fill(f);
  float hw = W * flare * pow(max(1.0 - pow(min(abs(v), 1.0), P), 0.0), 1.0 / P);
  float nx = clamp(q.x / max(hw, 1e-3), -1.0, 1.0);
  vec3 silk = mix(vBot, vTop, smoothstep(-0.85, 0.85, v));
  float core = max(1.0 - nx * nx, 0.0) * max(1.0 - 0.55 * v * v, 0.0);
  vec3 hot = mix(silk, vec3(2.3, 2.0, 1.6), 0.55) * 1.15;
  vec3 col = silk * (0.62 + 0.45 * core) + hot * pow(core, 3.0) * 0.4;
  col *= mix(1.0, 0.76, smoothstep(0.55, 1.0, abs(nx))) * (1.0 - 0.26 * smoothstep(0.78, 1.0, abs(v)));

  if (shape < 1.5 || shape > 2.5) {
    // ribs of the silk panels, converging at the caps
    float ribs = shape < 0.5 ? 10.0 : 8.0;
    float lon = (asin(nx) / 3.14159 + 0.5) * ribs;
    float dSeam = 0.5 - abs(fract(lon) - 0.5);
    float seam = 1.0 - clamp(dSeam / max(fwidth(lon), 1e-4) - 0.4, 0.0, 1.0);
    seam *= (1.0 - smoothstep(0.7, 0.98, abs(v))) * (1.0 - smoothstep(0.9, 1.0, abs(nx)));
    float panel = sin(3.14159 * fract(lon));
    col *= (1.0 - 0.4 * seam * detail) * mix(1.0, 0.9 + 0.1 * panel, detail);
  } else if (vInfo.y > 8.5) {
    // a Hangzhou scene on the tall lanterns (tree.js SCENES, painted into u_scenes): ink, a warm and
    // a cool wash scaled by the silk's own light, so they swing and flicker with it, then the
    // highlights (moon, snow, sun) a little brighter than the silk
    float xw = clamp(q.x / W, -1.0, 1.0);
    float pu = clamp(0.5 + 0.5 * mix(xw, asin(xw) * 0.63662, 0.5), 0.0, 1.0);
    float pt = clamp(0.5 + 0.5 * v, 0.0, 1.0);
    float pid = vInfo.y - 9.0;
    float pc = mod(pid, 4.0);
    float pr = floor(pid / 4.0 + 0.01);
    vec4 sc = texture2D(u_scenes, vec2((pc + pu) * 0.25, (1.0 - pr + pt) * 0.5));
    float hl = min(sc.g, sc.b);
    float lum = dot(col, vec3(0.3, 0.5, 0.2));
    col = mix(col, lum * vec3(0.46, 0.84, 0.68), (sc.b - hl) * 0.72 * detail);
    col = mix(col, lum * vec3(1.35, 0.42, 0.26), (sc.g - hl) * 0.85 * detail);
    // a soft grey ink, each scene at its own level (tree.js SCENE_INK), so the darkest strokes of
    // all eight read about as faintly as the single characters 安 and 宁
    // (picked with constant indices: GLSL ES 1.00 cannot index a uniform array dynamically)
    float inkK = u_sceneInk[0];
    if (pid > 0.5) inkK = u_sceneInk[1];
    if (pid > 1.5) inkK = u_sceneInk[2];
    if (pid > 2.5) inkK = u_sceneInk[3];
    if (pid > 3.5) inkK = u_sceneInk[4];
    if (pid > 4.5) inkK = u_sceneInk[5];
    if (pid > 5.5) inkK = u_sceneInk[6];
    if (pid > 6.5) inkK = u_sceneInk[7];
    col = mix(col, col * inkK * vec3(1.0, 0.89, 0.81), sc.r * detail);
    col = mix(col, max(col, lum * vec3(1.45, 1.38, 1.22) + 0.15), hl * detail);
  }

  // a calligraphy character on some lanterns
  float gs = shape < 0.5 ? 0.3 : 0.27;
  vec2 gq = clamp(q / (2.0 * gs) + 0.5, 0.0, 1.0);
  float inG = step(abs(q.x), gs) * step(abs(q.y), gs) * step(-0.5, vInfo.y) * step(vInfo.y, 7.5);
  float glyph = texture2D(u_glyphs, vec2((min(max(vInfo.y, 0.0), 7.0) + gq.x) / 8.0, gq.y)).a * inG;
  col = mix(col, col * 0.16, glyph * 0.92 * smoothstep(8.0, 18.0, vPx));
  if (vInfo.y > 7.5 && vInfo.y < 8.5) {
    // the personal lantern (tree.js NOTE): its column of characters down the middle (a 1:4
    // texture), a soft warm-brown brush ink (a faint wash, like the scenes) and a heart in a
    // gentle rouge tint of the silk
    vec2 nh = vec2(0.13, 0.52);
    vec2 nq = q / (2.0 * nh) + 0.5;
    float inN = step(abs(q.x), nh.x) * step(abs(q.y), nh.y);
    vec3 nt = texture2D(u_note, vec2(nq.x, nq.y)).rgb * inN;
    float seen = smoothstep(10.0, 24.0, vPx);
    // ink: warm brown, scaled by the silk so it dims and flickers with the lantern
    col = mix(col, col * vec3(0.36, 0.28, 0.23), nt.r * seen);
    col = mix(col, col * vec3(0.92, 0.52, 0.56), nt.g * 0.8 * seen);
  }

  // caps, hook and tassel
  float topY = H + 0.035;
  float botY = -H - 0.03;
  float capT = fill(sdBox(q - vec2(0.0, topY), vec2(capW, 0.038), 0.014));
  float bw = shape > 2.5 ? capW * 1.6 : capW * 0.85;
  float capB = fill(sdBox(q - vec2(0.0, botY), vec2(bw, 0.034), 0.012));
  float hookW = max(0.011, 0.6 * fwidth(q.x));
  float hook = fill(sdBox(q - vec2(0.0, (topY + 0.99) * 0.5), vec2(hookW, (0.99 - topY) * 0.5), 0.0));
  float knotY = botY - 0.075;
  float knot = fill(length(q - vec2(0.0, knotY)) - 0.038);
  // the tassel trails the swing a little (secondary motion about the knot)
  vec2 kq = q - vec2(0.0, knotY);
  float bc = cos(-vBend);
  float bs = sin(-vBend);
  q = vec2(bc * kq.x - bs * kq.y, bs * kq.x + bc * kq.y) + vec2(0.0, knotY);
  float fLen = min(0.36, knotY + 0.94);
  float fy = clamp((knotY - 0.03 - q.y) / fLen, 0.0, 1.0);
  float fw = 0.022 + 0.05 * fy;
  float fr = fill(max(abs(q.x) - fw, max(q.y - (knotY - 0.02), (knotY - 0.03 - fLen) - q.y)));
  fr *= mix(1.0, 0.6 + 0.4 * sin(q.x * 150.0), detail * 0.8);
  vec3 tas = vTassel * (1.15 - 0.5 * fy);

  vec4 acc = vec4(0.0);
  acc = over(acc, vGold * 0.45, hook);
  acc = over(acc, tas, max(knot, fr));
  acc = over(acc, col, bodyA);
  acc = over(acc, vGold * 0.5 + silk * 0.12, max(capT, capB));
  acc *= vInfo.w;
  if (acc.a < 0.004) discard;
  gl_FragColor = vec4(acc.rgb * u_treeDim, acc.a);
}
`;

export const THREAD_VS = /* glsl */ `
uniform vec3 u_pal[6];
attribute float aEnd;
varying vec3 vColor;
${COMMON}
${LANTERN_COMMON}
void main() {
  float lit = litAmount();
  float tilt;
  vec3 d = swingDir(aL.z, aL.x, tilt);
  vec3 p = position + d * aL.x * aEnd;
  float sw = treeSway(position, u_time);
  p.x += sw;
  p.z += sw * 0.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vColor = u_pal[0] * 0.2 * min(lit * 2.0, 1.0) * (1.0 - smoothstep(0.0, 0.3, u_scatter));
}
`;

export const THREAD_FS = /* glsl */ `
uniform float u_treeDim;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor * u_treeDim, 1.0);
}
`;

// ---------------------------------------------------------------- bright stars
// The real bright stars of that night (scenery.js generateSkyStars); brighter ones get a bigger
// core and a soft halo.
export const SKYSTAR_VS = /* glsl */ `
uniform float u_time;
uniform float u_fade;
uniform float u_dpr;
uniform float u_skyDim;
uniform float u_skyRot;
uniform float u_skyMag; // the sky's zoom (experience.js): the stars grow a little with it
attribute vec3 aD; // world direction
attribute float aM; // magnitude
attribute vec3 aC;
varying vec3 vColor;
varying float vHalo;
${COMMON}
${PAST_FLOOR}
void main() {
  vec3 d = aD;
  d.xz = rot2(d.xz, u_skyRot);
  vec4 mv = modelViewMatrix * vec4(cameraPosition + d * 150.0, 1.0);
  gl_Position = projectionMatrix * mv;
  float flux = pow(2.512, -aM);
  // the core is ~0.2 of the sprite: about 6 css px wide for Sirius, 2.5 for the 2nd magnitude
  gl_PointSize = clamp(10.0 + 11.0 * pow(flux, 0.45), 9.0, 32.0) * u_dpr * pow(u_skyMag, 0.3);
  float tw;
  if (aM < 0.0) {
    // Sirius scintillates: a quick, uneven shimmer
    tw = 0.86 + 0.1 * sin(u_time * 9.0) * sin(u_time * 5.3 + 1.0) + 0.06 * sin(u_time * 17.0);
  } else {
    tw = 0.93 + 0.07 * sin(u_time * (1.3 + aD.x) + aD.z * 30.0);
  }
  float gain = 1.0 + 1.1 * pow(flux, 0.5);
  // dimmed into the haze near the horizon; below it only seen past the floor's rim
  float vis = d.y >= 0.0 ? smoothstep(-0.005, 0.06, d.y) : pastFloor(d) * smoothstep(0.005, 0.06, -d.y);
  vColor = aC * gain * tw * u_fade * u_skyDim * vis;
  vHalo = clamp(0.25 + 0.35 * pow(flux, 0.5), 0.0, 1.0);
  if (vis < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export const SKYSTAR_FS = /* glsl */ `
varying vec3 vColor;
varying float vHalo;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
  float core = exp(-rr * 16.0);
  float halo = exp(-rr * 3.5) * 0.1 * vHalo;
  gl_FragColor = vec4(vColor * (core + halo), 1.0);
}
`;

// ---------------------------------------------------------------- sky
export const QUAD_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const SKY_FS = /* glsl */ `
uniform mat4 u_invViewProj;
uniform vec3 u_camPos;
uniform vec3 u_skyTop;
uniform vec3 u_skyHorizon;
uniform vec3 u_horizonGlow;
uniform vec3 u_band;
uniform float u_time;
uniform float u_fade;
uniform mat3 u_bandFrame;
uniform float u_skyRot;
uniform vec3 u_lmc; // the Magellanic Clouds, in the sky frame (scenery.js magellanicDirs)
uniform vec3 u_smc;
varying vec2 vUv;
${FLOOR_PASS}
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
void main() {
  vec4 wp = u_invViewProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize(wp.xyz / wp.w - u_camPos);
  float h = dir.y;
  // below the horizon the sky is seen only past the floor's rim (from high up): there it darkens
  // again away from the horizon, as the sky above does
  float past = 1.0;
  if (h < 0.0) past = floorPass(length(u_camPos.xz + dir.xz * (u_camPos.y / -h)));
  vec3 col = mix(u_skyHorizon, u_skyTop, min(1.0, smoothstep(-0.05, 0.55, h) + past * smoothstep(0.05, 0.6, -h)));
  col += u_horizonGlow * exp(-abs(h - 0.02) * 9.0);
  // The Milky Way in galactic coordinates (u = longitude, v = latitude): a soft glow that follows
  // the star dust, grainy clouds, the dark rift (same curve as laneAt in scenery.js) on the
  // Cygnus side only; the winter half, towards the anticentre, is the fainter one.
  vec3 ld = dir;
  float sc = cos(u_skyRot);
  float ss = sin(u_skyRot);
  ld.xz = vec2(sc * dir.x + ss * dir.z, -ss * dir.x + sc * dir.z);
  vec3 bl = transpose(u_bandFrame) * ld;
  float v = asin(clamp(bl.z, -1.0, 1.0));
  float u = atan(bl.y, bl.x);
  // atan() jumps from +pi to -pi at the anticentre, which stands nearly overhead that night: every
  // term must agree on both sides of it, or the zenith shows a hard seam. So the width wobble uses
  // whole frequencies of u, and the noise is sampled on the band's circle (bl.xy is cos/sin of u)
  // rather than on u itself; arc length along the band matches u, so the look is the same.
  float wob = 1.0 + 0.25 * sin(u * 3.0 + 0.4) + 0.15 * sin(u * 7.0);
  float vw = v / wob;
  float glow = exp(-vw * vw / (2.0 * 0.045 * 0.045)) + 0.3 * exp(-vw * vw / (2.0 * 0.11 * 0.11));
  vec2 ring = bl.xy / max(length(bl.xy), 1e-4);
  float cloud = fbm(vec3(ring * 9.0, v * 22.0 + 3.0));
  float grain = fbm(vec3(ring * 30.0, v * 60.0 + 7.0));
  float lc = 0.012 * sin(u * 2.3 + 0.7) + 0.006 * sin(u * 5.1);
  float lw = 0.015 + 0.006 * sin(u * 3.7 + 1.3);
  float ls = 0.55 + 0.45 * sin(u * 1.9 + 2.1);
  float lane = exp(-pow((v - lc) / lw, 2.0)) * ls * smoothstep(0.35, 0.6, fbm(vec3(ring * 14.0, v * 30.0 + 1.0)) + 0.25);
  lane *= 1.0 - smoothstep(1.2, 1.9, abs(u));
  float rich = 0.45 + 0.55 * (0.5 + 0.5 * cos(u));
  float mw = glow * (0.25 + 1.5 * cloud * cloud) * (0.75 + 0.5 * grain) * (1.0 - 0.8 * lane) * rich;
  // the Magellanic Clouds: two faint, grainy patches of the far southern sky
  float lmc = exp(-(1.0 - dot(ld, u_lmc)) / (0.5 * 0.08 * 0.08));
  float smc = 0.7 * exp(-(1.0 - dot(ld, u_smc)) / (0.5 * 0.045 * 0.045));
  mw += (lmc + smc) * (0.35 + 0.5 * grain) * 0.6;
  col += u_band * mw * 4.0 * past * mix(0.6, 1.0, h >= 0.0 ? smoothstep(-0.03, 0.12, h) : smoothstep(0.06, 0.25, -h));
  col *= mix(0.2, 1.0, u_fade);
  gl_FragColor = vec4(col, 1.0);
}
`;

// ---------------------------------------------------------------- bloom + composite
export const DOWN_FS = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uPrefilter;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
vec3 S(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec3 a = S(vec2(-2.0, 2.0));
  vec3 b = S(vec2(0.0, 2.0));
  vec3 c = S(vec2(2.0, 2.0));
  vec3 d = S(vec2(-2.0, 0.0));
  vec3 e = S(vec2(0.0, 0.0));
  vec3 f = S(vec2(2.0, 0.0));
  vec3 g = S(vec2(-2.0, -2.0));
  vec3 h = S(vec2(0.0, -2.0));
  vec3 i = S(vec2(2.0, -2.0));
  vec3 j = S(vec2(-1.0, 1.0));
  vec3 k = S(vec2(1.0, 1.0));
  vec3 l = S(vec2(-1.0, -1.0));
  vec3 m = S(vec2(1.0, -1.0));
  vec3 res;
  if (uPrefilter > 0.5) {
    vec3 g0 = (j + k + l + m) * 0.25;
    vec3 g1 = (a + b + d + e) * 0.25;
    vec3 g2 = (b + c + e + f) * 0.25;
    vec3 g3 = (d + e + g + h) * 0.25;
    vec3 g4 = (e + f + h + i) * 0.25;
    float w0 = 0.5 / (1.0 + luma(g0));
    float w1 = 0.125 / (1.0 + luma(g1));
    float w2 = 0.125 / (1.0 + luma(g2));
    float w3 = 0.125 / (1.0 + luma(g3));
    float w4 = 0.125 / (1.0 + luma(g4));
    res = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
    float br = max(res.r, max(res.g, res.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    res *= max(soft, br - uThreshold) / max(br, 1e-4);
  } else {
    res = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(res, 1.0);
}
`;

export const UP_FS = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uRadius;
uniform float uWeight;
varying vec2 vUv;
void main() {
  vec2 d = uTexel * uRadius;
  vec3 s = texture2D(tSrc, vUv + vec2(-d.x, d.y)).rgb
    + texture2D(tSrc, vUv + vec2(0.0, d.y)).rgb * 2.0
    + texture2D(tSrc, vUv + d).rgb
    + texture2D(tSrc, vUv + vec2(-d.x, 0.0)).rgb * 2.0
    + texture2D(tSrc, vUv).rgb * 4.0
    + texture2D(tSrc, vUv + vec2(d.x, 0.0)).rgb * 2.0
    + texture2D(tSrc, vUv - d).rgb
    + texture2D(tSrc, vUv + vec2(0.0, -d.y)).rgb * 2.0
    + texture2D(tSrc, vUv + vec2(d.x, -d.y)).rgb;
  gl_FragColor = vec4(s * (uWeight / 16.0), 1.0);
}
`;

export const COMPOSITE_FS = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uExposure;
uniform float uBloom;
uniform float uTime;
uniform float uAspect;
uniform float uVignette;
uniform float uBlack;
varying vec2 vUv;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec3 hdr = texture2D(tScene, vUv).rgb;
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  vec3 c = max(hdr + bloom * uBloom - uBlack, 0.0);
  vec3 pc = 1.0 - exp(-c * uExposure);
  float L = max(c.r, max(c.g, c.b));
  vec3 hp = c * ((1.0 - exp(-L * uExposure)) / max(L, 1e-4));
  c = mix(hp, pc, 0.45);
  vec2 v = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= mix(1.0, smoothstep(1.2, 0.3, length(v)), uVignette);
  c = toSRGB(clamp(c, 0.0, 1.0));
  c += (hash12(gl_FragCoord.xy + fract(uTime * 7.0) * 131.0) - 0.5) * (1.6 / 255.0);
  gl_FragColor = vec4(c, 1.0);
}
`;
