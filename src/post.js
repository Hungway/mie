// HDR target + mip-chain bloom + tone-mapped composite.
// Cheap mode (the 流畅 tier) starts the bloom chain at quarter resolution and skips the costly
// half-resolution level; the glow is a little softer.
import * as THREE from 'three';
import { QUAD_VS, DOWN_FS, UP_FS, COMPOSITE_FS } from './shaders.js';

const LEVELS = 5;
const WEIGHTS = [1.0, 0.9, 0.68, 0.42, 0.2];

function makeTarget(w, h, depth = false) {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    depthBuffer: depth,
    stencilBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
}

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.camera = new THREE.Camera();
    this.scene = new THREE.Scene();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(geo);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    const base = { vertexShader: QUAD_VS, depthTest: false, depthWrite: false };
    this.downMat = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: DOWN_FS,
      uniforms: {
        tSrc: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uPrefilter: { value: 0 },
        uThreshold: { value: 1.0 },
        uKnee: { value: 0.3 },
      },
      blending: THREE.NoBlending,
    });
    this.upMat = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: UP_FS,
      uniforms: {
        tSrc: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uRadius: { value: 1.0 },
        uWeight: { value: 1.0 },
      },
      blending: THREE.AdditiveBlending,
      transparent: true,
    });
    this.compMat = new THREE.ShaderMaterial({
      ...base,
      fragmentShader: COMPOSITE_FS,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uExposure: { value: 0.92 },
        uBloom: { value: 0.4 },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uVignette: { value: 0.4 },
        uBlack: { value: 0.0006 },
      },
      blending: THREE.NoBlending,
    });
    this.main = null;
    this.mips = [];
    this.cheap = false;
  }

  setCheap(on) {
    on = !!on;
    if (on === this.cheap) return;
    this.cheap = on;
    if (this.main) this.setSize(this.main.width, this.main.height);
  }

  setSize(w, h) {
    this.main?.dispose();
    this.mips.forEach((m) => m.dispose());
    this.main = makeTarget(w, h, true);
    this.mips = [];
    let mw = w;
    let mh = h;
    const levels = this.cheap ? LEVELS - 1 : LEVELS;
    for (let i = 0; i < levels; i++) {
      const f = this.cheap && i === 0 ? 4 : 2;
      mw = Math.max(1, Math.floor(mw / f));
      mh = Math.max(1, Math.floor(mh / f));
      this.mips.push(makeTarget(mw, mh));
    }
    this.compMat.uniforms.uAspect.value = w / h;
  }

  begin() {
    const r = this.renderer;
    r.setRenderTarget(this.main);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, false);
  }

  _pass(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }

  end(time) {
    const r = this.renderer;
    const d = this.downMat.uniforms;
    let src = this.main;
    const n = this.mips.length;
    // in cheap mode the first step is 4x, so its 13 taps spread twice as far
    const skip = this.cheap ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const spread = this.cheap && i === 0 ? 2 : 1;
      d.tSrc.value = src.texture;
      d.uTexel.value.set(spread / src.width, spread / src.height);
      d.uPrefilter.value = i === 0 ? 1 : 0;
      this._pass(this.downMat, this.mips[i]);
      src = this.mips[i];
    }
    const u = this.upMat.uniforms;
    for (let i = n - 1; i > 0; i--) {
      const from = this.mips[i];
      u.tSrc.value = from.texture;
      u.uTexel.value.set(1 / from.width, 1 / from.height);
      u.uWeight.value = WEIGHTS[i + skip] ?? 1.0;
      this._pass(this.upMat, this.mips[i - 1]);
    }
    const c = this.compMat.uniforms;
    c.tScene.value = this.main.texture;
    c.tBloom.value = this.mips[0].texture;
    c.uTime.value = time;
    this.quad.material = this.compMat;
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
  }
}
