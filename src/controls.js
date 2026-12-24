// Minimal orbit camera: drag to turn, wheel / pinch to zoom, slow auto-rotation, inertia.
import { clamp } from './util.js';

export class Orbit {
  constructor(dom, { onTap } = {}) {
    this.dom = dom;
    this.onTap = onTap;
    this.azimuth = 0.35;
    this.elevation = 0.15;
    this.distance = 20;
    this.baseDistance = 20;
    this.zoom = 1;
    this.vAz = 0;
    this.vEl = 0;
    this.autoRotate = true;
    this.autoSpeed = 0.06;
    this.idle = 0;
    this.pointers = new Map();
    this.pinchStart = 0;
    this.zoomStart = 1;
    this.down = null;
    this._bind();
  }

  _bind() {
    const el = this.dom;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
      } else if (this.pointers.size === 2) {
        this.pinchStart = this._pinchDist();
        this.zoomStart = this.zoom;
        this.down = null;
      }
      this.idle = 0;
    });
    el.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;
      if (this.pointers.size === 2) {
        const d = this._pinchDist();
        if (this.pinchStart > 0) this.zoom = clamp(this.zoomStart * (this.pinchStart / d), 0.55, 1.8);
        return;
      }
      if (this.down) this.down.moved += Math.abs(dx) + Math.abs(dy);
      const k = 1 / Math.max(320, Math.min(window.innerWidth, window.innerHeight));
      this.vAz = -dx * k * 3.2;
      this.vEl = dy * k * 1.6;
      this.azimuth += this.vAz;
      this.elevation = clamp(this.elevation + this.vEl, -0.05, 0.75);
      this.idle = 0;
    });
    const up = (e) => {
      if (this.down && this.pointers.size === 1 && this.down.moved < 8 && performance.now() - this.down.t < 450) {
        this.onTap?.(e.clientX, e.clientY);
      }
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchStart = 0;
      if (this.pointers.size === 0) this.down = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0012), 0.55, 1.8);
        this.idle = 0;
      },
      { passive: false }
    );
  }

  _pinchDist() {
    const pts = [...this.pointers.values()];
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
  }

  update(dt) {
    this.idle += dt;
    if (this.pointers.size === 0) {
      this.azimuth += this.vAz;
      this.elevation = clamp(this.elevation + this.vEl, -0.05, 0.75);
      const damp = Math.exp(-dt * 3.5);
      this.vAz *= damp;
      this.vEl *= damp;
      if (this.autoRotate && this.idle > 1.5) {
        const ramp = clamp((this.idle - 1.5) / 2, 0, 1);
        this.azimuth += this.autoSpeed * dt * ramp;
      }
    }
    const target = this.baseDistance * this.zoom;
    this.distance += (target - this.distance) * (1 - Math.exp(-dt * 6));
  }

  apply(camera, target) {
    const ce = Math.cos(this.elevation);
    camera.position.set(
      target.x + this.distance * ce * Math.sin(this.azimuth),
      target.y + this.distance * Math.sin(this.elevation),
      target.z + this.distance * ce * Math.cos(this.azimuth)
    );
    camera.lookAt(target);
  }
}
