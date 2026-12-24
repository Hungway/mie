// Minimal orbit camera: drag to turn, wheel / pinch to zoom, slow auto-rotation, inertia.
//
// Dragging up and down moves one pitch control. Above PITCH_KNEE it is the camera's elevation,
// as before. Below it the camera eases down to its lowest point while the gaze lifts, smoothly
// (the two always add up to the drag), so you can look up at the stars overhead. After about
// 8 s without touching, a lifted gaze drifts back to the default view; resetLook() snaps back.
import { clamp } from './util.js';

const PITCH_MAX = 0.75;
const PITCH_KNEE = 0.1;
const EL_DROP = 0.15; // how much lower than the knee the camera itself can go
const PITCH_MIN = PITCH_KNEE - 1.3; // gaze lifted by about 1.15 rad (66°) at the bottom
const PITCH_HOME = 0.15;
const LOOK_RETURN_AFTER = 8;

export class Orbit {
  // toView maps screen coordinates to the page's own frame (the page may be drawn turned a quarter).
  constructor(dom, { onTap, toView } = {}) {
    this.dom = dom;
    this.onTap = onTap;
    this.toView = toView || ((x, y) => [x, y]);
    this.azimuth = 0.35;
    this.pitch = PITCH_HOME;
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
      const [x, y] = this.toView(e.clientX, e.clientY);
      this.pointers.set(e.pointerId, { x, y });
      if (this.pointers.size === 1) {
        this.down = { x, y, t: performance.now(), moved: 0 };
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
      const [x, y] = this.toView(e.clientX, e.clientY);
      const dx = x - prev.x;
      const dy = y - prev.y;
      prev.x = x;
      prev.y = y;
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
      this.pitch = clamp(this.pitch + this.vEl, PITCH_MIN, PITCH_MAX);
      this.idle = 0;
    });
    const up = (e) => {
      if (this.down && this.pointers.size === 1 && this.down.moved < 8 && performance.now() - this.down.t < 450) {
        this.onTap?.(...this.toView(e.clientX, e.clientY));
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
      this.pitch = clamp(this.pitch + this.vEl, PITCH_MIN, PITCH_MAX);
      const damp = Math.exp(-dt * 3.5);
      this.vAz *= damp;
      this.vEl *= damp;
      if (this.autoRotate && this.idle > 1.5) {
        const ramp = clamp((this.idle - 1.5) / 2, 0, 1);
        this.azimuth += this.autoSpeed * dt * ramp;
      }
      if (this.idle > LOOK_RETURN_AFTER && this.pitch < PITCH_HOME) {
        this.pitch += (PITCH_HOME - this.pitch) * (1 - Math.exp(-dt * 0.35));
      }
    }
    const target = this.baseDistance * this.zoom;
    this.distance += (target - this.distance) * (1 - Math.exp(-dt * 6));
  }

  // Camera elevation and the gaze's lift (radians), from the pitch.
  get elevation() {
    const t = PITCH_KNEE - this.pitch;
    return t <= 0 ? this.pitch : PITCH_KNEE - EL_DROP * (1 - Math.exp(-t / EL_DROP));
  }
  set elevation(v) {
    this.pitch = clamp(v, PITCH_MIN, PITCH_MAX);
  }
  get look() {
    const t = PITCH_KNEE - this.pitch;
    return t <= 0 ? 0 : t - EL_DROP * (1 - Math.exp(-t / EL_DROP));
  }

  // Back to the default view at once if the gaze is lifted (the fireworks show).
  resetLook() {
    if (this.pitch < PITCH_HOME) {
      this.pitch = PITCH_HOME;
      this.vEl = 0;
    }
  }

  apply(camera, target) {
    const ce = Math.cos(this.elevation);
    camera.position.set(
      target.x + this.distance * ce * Math.sin(this.azimuth),
      target.y + this.distance * Math.sin(this.elevation),
      target.z + this.distance * ce * Math.cos(this.azimuth)
    );
    camera.lookAt(target);
    const look = this.look;
    if (look > 0) camera.rotateX(look);
  }
}
