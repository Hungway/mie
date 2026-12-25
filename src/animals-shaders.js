// GLSL for the particle horse and goat (animals.js). GLSL1 style, like shaders.js.

export const NB = 28; // bones per animal

const KERNEL = /* glsl */ `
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

const HASH = /* glsl */ `
float hash11(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;

// Each bone is a 2D affine map in the animal's side plane: p' = R(c, s) p + t, packed as (c, s, tx, ty).
// A particle blends two bones (linear blend skinning). z (towards the camera side) is kept.
export const ANIMAL_VS = /* glsl */ `
#define NB ${NB}
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform vec3 u_col[5];  // body, rim, hair (mane / tail / beard), accent (hooves), horn
uniform vec4 u_bone[NB];
uniform vec4 u_state;  // x visibility, y hair flutter, z dissolve progress (0 = whole), w world units per rig unit
uniform float u_bold;  // 0..1: small on the ground beside the two figures, drawn as a small body of light, without an outline
uniform vec4 u_dis;    // dissolve: x rear of the body, y length (rig units), z time since start; w stride phase (horse)

attribute vec4 aSkin;  // bone a, bone b, weight of b, role (0 body, 1 rim, 2 hair, 3 horn, 4 eye, 5 hoof)
attribute vec4 aInfo;  // size (rig units), gain, random, flutter weight

varying vec3 vColor;
varying float vPx;
${HASH}
vec2 skin(vec4 b, vec2 p) {
  return vec2(b.x * p.x - b.y * p.y, b.y * p.x + b.x * p.y) + b.zw;
}

void main() {
  vec2 p0 = position.xy;
  vec2 pa = skin(u_bone[int(aSkin.x + 0.5)], p0);
  vec2 pb = skin(u_bone[int(aSkin.y + 0.5)], p0);
  vec3 p = vec3(mix(pa, pb, aSkin.z), position.z);
  float role = aSkin.w;
  float rnd = aInfo.z;
  float fl = aInfo.w * u_state.y;
  if (fl > 0.0) {
    // hair: waves running back along the strand
    float ph = u_time * 8.5 - p0.x * 7.0 + rnd * 1.7;
    p.y += fl * sin(ph);
    p.x += fl * 0.45 * cos(ph * 0.83 + 1.3);
    p.z += fl * 0.7 * sin(ph * 0.71 + rnd * 6.28);
    // follow-through of the gallop (u_dis.w: stride phase + 2 pi, 0 = none): the hair lags the
    // body's rise and fall, later towards its ends, so mane and tail swing after each bound
    if (u_dis.w > 0.0) p.y += fl * 1.3 * cos(u_dis.w - 6.0 - 32.0 * aInfo.w);
  }

  float gain = aInfo.y;
  float size = aInfo.x;
  // gentle, unsynchronised shimmer; a rare glint
  gain *= 0.84 + 0.16 * sin(u_time * (1.7 + rnd * 4.0) + rnd * 37.0);
  gain *= 1.0 + 1.4 * step(0.985, hash11(rnd * 91.0 + floor(u_time * 6.0 + rnd * 13.0)));

  // dissolve into stardust, sweeping from the rear to the head
  float dis = u_state.z;
  if (dis > 0.0) {
    float along = clamp((p0.x - u_dis.x) / u_dis.y, 0.0, 1.0);
    float k = clamp((dis * 1.7 - along * 0.5 - rnd * 0.35) / 0.85, 0.0, 1.0);
    vec3 dir = vec3(hash11(rnd * 17.0) - 0.5, hash11(rnd * 29.0) - 0.25, hash11(rnd * 43.0) - 0.5);
    p += dir * (1.6 * k) + vec3(-0.25 * k, -0.9 * k * k, 0.0);
    gain *= (1.0 + 2.2 * exp(-k * 9.0) * step(0.001, k)) * pow(1.0 - k, 1.6);
    size *= 1.0 - 0.45 * k;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = size * u_state.w * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  float fade = 1.0;
  if (px < 1.5) {
    fade = mix((px / 1.5) * (px / 1.5), 1.0, 0.6 * u_bold);
    px = 1.5;
  }
#ifdef OCCLUDE
  // a soft dark body behind the lights: the animal hides what is behind it
  // a 40% subset of the points is enough for a smooth dark body (less overdraw)
  if (rnd > 0.4) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  px = px * mix(3.2, 2.4, u_bold) + 2.0;
  gl_PointSize = min(px, 40.0);
  vPx = gl_PointSize;
  if (role > 0.5 && role < 1.5) fade *= 1.0 - u_bold; // nor a dark line round it
  float occ = role > 1.5 && role < 2.5 ? 0.35 : role > 3.5 ? 0.0 : 1.0;
  vColor = vec3(clamp(aInfo.y * 2.2, 0.0, 1.0) * occ * u_state.x * fade * (dis > 0.0 ? pow(1.0 - clamp(dis * 1.3, 0.0, 1.0), 2.0) : 1.0));
  return;
#endif
  // no drawn outline: the edge lights sink into the body's, which carry the form
  px *= 1.0 + 0.2 * u_bold;
  float inner = aSkin.x > 3.5 ? 0.75 : mix(0.45, 3.0, smoothstep(0.02, 0.07, abs(position.z)));
  gain *= mix(1.0, role > 0.5 && role < 1.5 ? 0.05 : role < 0.5 ? inner : 1.0, u_bold);
  gl_PointSize = min(px, 14.0);
  vPx = gl_PointSize;

  vec3 col = u_col[0];
  if (role > 0.5 && role < 1.5) col = u_col[1];
  else if (role > 1.5 && role < 2.5) col = u_col[2];
  else if (role > 2.5 && role < 3.5) col = u_col[4];
  else if (role > 3.5 && role < 4.5) col = vec3(2.6, 2.45, 2.2);
  else if (role > 4.5) col = mix(u_col[1], u_col[3], 0.6);
  vColor = col * gain * fade * u_state.x;
}
`;

export const ANIMAL_FS = /* glsl */ `
varying vec3 vColor;
varying float vPx;
${KERNEL}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
#ifdef OCCLUDE
  gl_FragColor = vec4(0.0, 0.0, 0.0, vColor.x * 0.6 * exp(-rr * 2.0) * (1.0 - rr));
#else
  gl_FragColor = vec4(vColor * lightKernel(q, vPx), 1.0);
#endif
}
`;

// Stardust shed by the animals: written once into a ring buffer, animated from the birth data.
export const DUST_VS = /* glsl */ `
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform vec3 u_dcol[4]; // horse dust, goat dust, horse spark, goat spark

attribute vec4 aB;  // velocity xyz, birth time
attribute float aL; // life
attribute vec4 aC;  // colour (0 horse dust, 1 goat dust, 2 horse spark, 3 goat spark), size (world), seed, gain

varying vec3 vColor;
varying float vPx;
${HASH}
void main() {
  float birth = aB.w;
  float life = aL;
  float age = u_time - birth;
  if (age < 0.0 || age > life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float x = age / life;
  float seed = aC.z;
  // drag, then a slow sink; a faint sideways drift
  vec3 p = position.xyz + aB.xyz * (age * (1.0 - 0.5 * x));
  p.y -= 0.12 * age * age;
  p.x += 0.06 * sin(age * 2.3 + seed * 40.0);
  p.z += 0.06 * cos(age * 1.9 + seed * 23.0);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = aC.y * (1.0 - 0.55 * x);
  float px = size * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  float fade = 1.0;
  if (px < 1.4) {
    fade = (px / 1.4) * (px / 1.4);
    px = 1.4;
  }
  gl_PointSize = min(px, 10.0);
  vPx = gl_PointSize;

  float c = aC.x;
  vec3 col = u_dcol[int(clamp(aC.x, 0.0, 3.0) + 0.5)];
  float tw = 0.55 + 0.45 * sin(u_time * (6.0 + seed * 9.0) + seed * 50.0);
  float glint = step(0.93, hash11(seed * 77.0 + floor(u_time * 9.0 + seed * 7.0)));
  float b = smoothstep(0.0, 0.06, age) * pow(1.0 - x, 1.5) * (tw + glint * 1.2);
  vColor = col * aC.w * b * fade;
}
`;

export const DUST_FS = /* glsl */ `
varying vec3 vColor;
varying float vPx;
${KERNEL}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
  gl_FragColor = vec4(vColor * lightKernel(q, vPx), 1.0);
}
`;
