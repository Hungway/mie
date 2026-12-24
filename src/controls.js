// Minimal orbit camera: drag to turn, wheel / pinch to zoom, slow auto-rotation, inertia.
//
// Dragging up and down moves one pitch control. Above PITCH_KNEE it is the camera's elevation,
// as before. Below it the camera eases down to its lowest point while the gaze lifts, smoothly
// (the two always add up to the drag), so you can look up at the stars overhead. After about
// 8 s without touching, a lifted gaze drifts back to the default view; resetLook() snaps back.
//
// One rule for up and down everywhere, as when grabbing the sky: the finger (or mouse) moving
// down lifts the view (more sky), moving up lowers it (more ground, down to looking from above).
//
// Most drags mean "turn the tree", so looking up takes a clear intent. Each drag first travels
// LOCK_PX and is then locked: mostly sideways (anything flatter than about 56°) only turns the
// tree; only an upright drag moves the pitch. The pitch stops at the knee (the lowest camera),
// and an upright drag must keep pulling down past it for LOOK_PULL of the screen height, against
// a slight give, before the gaze starts to lift; let go earlier and it springs back. Inertia and
// pinching never lift the gaze.
//
// Once looking up, a new drag grabs the sky: the stars follow the finger both ways at once (finger
// down lifts the gaze further, finger up brings it back down to the tree, sideways turns the sky
// with the finger). Back at the knee the drag stops at the default view and look mode ends. The
// drag that switched look mode on grabs the sky from there on, so it keeps lifting the same way.
//
// Looking up with no tree in the picture (the page sets skyZoomable, see experience.js), a pinch
// or the wheel zooms the sky itself: skyZoom scales tan(fov / 2) within skyZoomRange. With the
// tree in view, or not looking up, they zoom the tree as always. The sky's zoom eases back as the
// gaze comes down to the horizon, with the 8 s return and at resetLook().
//
// Taps are judged per finger: a finger that comes up within TAP_MS and never strayed TAP_PX from
// where it went down is a tap at its own place, however many other fingers are down (so several
// fingers tapping together give several taps). A moving finger (turning, pinching) never taps.
import { clamp } from './util.js';

const PITCH_MAX = 0.75;
const PITCH_KNEE = 0.1;
const EL_DROP = 0.15; // how much lower than the knee the camera itself can go
const PITCH_MIN = PITCH_KNEE - 1.3; // gaze lifted by about 1.15 rad (66°) at the bottom
const PITCH_HOME = 0.15;
const LOOK_RETURN_AFTER = 8;
const LOCK_PX = 12; // travel before a drag is judged sideways or upright
const LOCK_SURE_PX = 48; // until then a drag judged upright may still turn out sideways
const UPRIGHT = 1.5; // |dy| > UPRIGHT * |dx| locks a drag as upright (about 56° or steeper)
const LOOK_PULL = 0.28; // push past the knee, as a share of the screen height, to start looking up
const GIVE = 0.05; // how far (radians) the pitch yields past the knee while pushing
const GRAB = 1.0; // grabbing the sky: radians of gaze per screen height of drag (about 1.4x the view)
const SKY_KEEP = [0.06, 0.36]; // gaze lift (radians) below which the sky's zoom is let go, fully at the low end
const WHEEL_GAP = 300; // ms between wheel events that still count as one gesture (same target)
const TAP_MS = 250;
const TAP_PX = 10;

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
    this.taps = new Map(); // pointer id -> { x, y, t, far } for the tap test
    this.lookMode = false; // the gaze may go below the knee (looking up at the sky)
    this.drag = null; // the current one-finger drag: { sx, sy, lock: 'h' | 'v' | null, pull, mayLook, grab }
    this.skyZoom = 1; // tan(fov / 2) against the normal view's (looking up only)
    this.skyZoomRange = [0.3, 1.9];
    this.skyZoomable = false; // set by the page: looking up and no tree in the picture
    this.pinchSky = false; // the current pinch zooms the sky
    this.skyZoomStart = 1;
    this._wheel = { t: -Infinity, sky: false };
    this._bind();
  }

  _bind() {
    const el = this.dom;
    el.addEventListener('pointerdown', (e) => {
      try {
        el.setPointerCapture?.(e.pointerId);
      } catch {
        // a pointer the browser no longer knows (synthetic test events): nothing to capture
      }
      const [x, y] = this.toView(e.clientX, e.clientY);
      this.pointers.set(e.pointerId, { x, y });
      this.taps.set(e.pointerId, { x, y, t: performance.now(), far: false });
      if (this.pointers.size === 1) {
        this.drag = { sx: x, sy: y, lock: null, pull: 0, mayLook: true, grab: this.lookMode };
        this.vAz = 0;
        this.vEl = 0;
      } else {
        // two fingers or more: the first two pinch, the rest are only watched for taps
        this._startPinch();
        this._endDrag();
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
      const tap = this.taps.get(e.pointerId);
      if (tap && !tap.far && Math.hypot(x - tap.x, y - tap.y) > TAP_PX) tap.far = true;
      if (this.pointers.size >= 2) {
        const d = this._pinchDist();
        if (this.pinchStart > 0) {
          if (this.pinchSky) this.skyZoom = clamp(this.skyZoomStart * (this.pinchStart / d), ...this.skyZoomRange);
          else this.zoom = clamp(this.zoomStart * (this.pinchStart / d), 0.55, 1.8);
        }
        return;
      }
      // the finger left over from a pinch starts a fresh drag that may not lift the gaze
      const g = (this.drag ||= { sx: x - dx, sy: y - dy, lock: null, pull: 0, mayLook: false, grab: this.lookMode });
      this.idle = 0;
      let mx = dx;
      let my = dy;
      const tx = x - g.sx;
      const ty = y - g.sy;
      const travel = Math.hypot(tx, ty);
      if (g.grab) {
        if (!g.lock) {
          if (travel < LOCK_PX) return;
          mx = tx;
          my = ty;
          g.lock = 'grab';
        }
        this._grabSky(mx, my);
        return;
      }
      if (!g.lock) {
        if (travel < LOCK_PX) return;
        // the travel that decided the lock is applied now, so the drag does not lag
        mx = tx;
        my = ty;
        g.lock = Math.abs(ty) > UPRIGHT * Math.abs(tx) ? 'v' : 'h';
      } else if (g.lock === 'v' && g.pull === 0 && travel < LOCK_SURE_PX && Math.abs(ty) < Math.abs(tx)) {
        // a shaky start misjudged as upright: still early, so turn it into a sideways drag
        g.lock = 'h';
        mx = tx;
      }
      const k = 1 / Math.max(320, Math.min(window.innerWidth, window.innerHeight));
      if (g.lock === 'h') {
        this.vAz = -mx * k * 3.2;
        this.vEl = 0;
        this.azimuth += this.vAz;
        return;
      }
      this.vAz = 0;
      // finger down lifts the view (the pitch goes down), as when grabbing the sky
      this.vEl = -my * k * 1.6;
      this._dragPitch(g, my, this.vEl);
    });
    const up = (e) => {
      if (!this.pointers.has(e.pointerId)) return; // a press the page kept for itself (main.js)
      const tap = this.taps.get(e.pointerId);
      this.taps.delete(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (e.type === 'pointerup' && tap && !tap.far && performance.now() - tap.t < TAP_MS) this.onTap?.(tap.x, tap.y);
      if (this.pointers.size >= 2) this._startPinch();
      else this.pinchStart = 0;
      if (this.pointers.size === 0) this._endDrag();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // one wheel gesture keeps its target, so the tree coming into view while the sky widens
        // does not switch it halfway
        const now = performance.now();
        const w = this._wheel;
        if (now - w.t > WHEEL_GAP) w.sky = this.lookMode && this.skyZoomable;
        w.t = now;
        const f = Math.exp(e.deltaY * 0.0012);
        if (w.sky && this.lookMode) this.skyZoom = clamp(this.skyZoom * f, ...this.skyZoomRange);
        else this.zoom = clamp(this.zoom * f, 0.55, 1.8);
        this.idle = 0;
      },
      { passive: false }
    );
    // Safari: a drag on the scene must never scroll or pull-to-refresh the page (touch-action:
    // none on the canvas covers the rest). Pointer events still arrive.
    el.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });
  }

  // An upright drag moves the pitch by d. Outside look mode the pitch stops at the knee; pulling
  // on past it (finger moving down) builds `pull`, shown as a slight give, until it is long enough
  // to switch look mode on.
  _dragPitch(g, dyPx, d) {
    if (this.lookMode) {
      this.pitch = clamp(this.pitch + d, PITCH_MIN, PITCH_MAX);
      if (this.pitch >= PITCH_KNEE) this.lookMode = false;
      return;
    }
    if (g.pull === 0) {
      if (d >= 0 || this.pitch + d >= PITCH_KNEE) {
        this.pitch = clamp(this.pitch + d, PITCH_KNEE, PITCH_MAX);
        return;
      }
      // reaching the knee: only the rest of this move pushes past it
      dyPx *= 1 - Math.max(0, this.pitch - PITCH_KNEE) / -d;
    }
    g.pull = Math.max(0, g.pull + dyPx);
    this.vEl = 0;
    const need = LOOK_PULL * Math.max(1, this._viewH());
    if (g.mayLook && g.pull >= need) {
      // the pitch already sits at the end of the give; the gaze lifts from here on
      this.lookMode = true;
      g.pull = 0;
      g.grab = true;
      g.lock = 'grab';
      return;
    }
    this.pitch = PITCH_KNEE - GIVE * (1 - Math.exp(-g.pull / (need * 0.5)));
  }

  // A drag that grabs the sky (look mode): the stars under the finger move with it. Sideways, the
  // turn is widened by the gaze's altitude, so stars high up keep up with the finger too. Down to
  // the knee ends look mode; the drag then rests at the default view.
  _grabSky(mx, my) {
    // (zoomed in, the sky turns less per pixel of drag, so the stars stay under the finger)
    const r = (GRAB * this.skyZoom) / Math.max(1, this._viewH());
    const alt = this.look + this.elevation;
    this.vAz = (mx * r) / Math.max(0.4, Math.cos(alt));
    this.azimuth += this.vAz;
    this.vEl = -my * r;
    const next = clamp(this.pitch + this.vEl, PITCH_MIN, Math.max(this.pitch, PITCH_HOME));
    this.vEl = next - this.pitch;
    this.pitch = next;
    this.lookMode = this.pitch < PITCH_KNEE;
    if (!this.lookMode) this.vEl = 0;
  }

  _startPinch() {
    this.pinchStart = this._pinchDist();
    this.zoomStart = this.zoom;
    this.skyZoomStart = this.skyZoom;
    // decided when the pinch starts and kept to its end, so it never switches halfway
    this.pinchSky = this.lookMode && this.skyZoomable;
  }

  // Height of the page's own frame in pixels (toView may turn the page a quarter).
  _viewH() {
    const [, y0] = this.toView(0, 0);
    const [, y1] = this.toView(0, window.innerHeight);
    const [, y2] = this.toView(window.innerWidth, 0);
    return Math.max(Math.abs(y1 - y0), Math.abs(y2 - y0)) || window.innerHeight;
  }

  _endDrag() {
    this.drag = null;
  }

  _pinchDist() {
    const pts = [...this.pointers.values()];
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
  }

  update(dt) {
    this.idle += dt;
    if (this.pointers.size === 0) {
      this.azimuth += this.vAz;
      // inertia never carries the pitch past the knee unless already looking up
      const lo = this.lookMode ? PITCH_MIN : Math.min(PITCH_KNEE, this.pitch);
      this.pitch = clamp(this.pitch + this.vEl, lo, PITCH_MAX);
      if (this.pitch <= lo && this.vEl < 0) this.vEl = 0;
      if (this.lookMode && this.pitch >= PITCH_KNEE) {
        // flung back down to the tree: stop there
        this.lookMode = false;
        this.vEl = 0;
      }
      // a push that fell short of looking up springs back to the knee
      if (!this.lookMode && this.pitch < PITCH_KNEE) this.pitch += (PITCH_KNEE - this.pitch) * (1 - Math.exp(-dt * 9));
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
      // the sky's zoom comes back with the 8 s return (a little ahead of the gaze)
      if (this.idle > LOOK_RETURN_AFTER) this.skyZoom = Math.exp(Math.log(this.skyZoom) * Math.exp(-dt * 0.7));
    }
    this._settleSkyZoom(dt);
    const target = this.baseDistance * this.zoom;
    this.distance += (target - this.distance) * (1 - Math.exp(-dt * 6));
  }

  // The sky's zoom only lives while looking up: as the gaze comes down to the horizon it is held
  // within a range that closes to nothing, so the view widens back together with the drag (and
  // does not jump back in when the gaze lifts again); out of look mode it eases home.
  _settleSkyZoom(dt) {
    if (this.skyZoom === 1) return;
    let z = Math.log(this.skyZoom);
    const t = clamp((this.look - SKY_KEEP[0]) / (SKY_KEEP[1] - SKY_KEEP[0]), 0, 1);
    const room = t * t * (3 - 2 * t);
    const [lo, hi] = this.skyZoomRange;
    z = clamp(z, Math.log(lo) * room, Math.log(hi) * room);
    if (!this.lookMode) z *= Math.exp(-dt * 5);
    this.skyZoom = Math.abs(z) < 1e-4 ? 1 : Math.exp(z);
  }

  // Camera elevation and the gaze's lift (radians), from the pitch.
  get elevation() {
    const t = PITCH_KNEE - this.pitch;
    return t <= 0 ? this.pitch : PITCH_KNEE - EL_DROP * (1 - Math.exp(-t / EL_DROP));
  }
  set elevation(v) {
    this.pitch = clamp(v, PITCH_MIN, PITCH_MAX);
    this.lookMode = this.pitch < PITCH_KNEE;
  }
  get look() {
    const t = PITCH_KNEE - this.pitch;
    return t <= 0 ? 0 : t - EL_DROP * (1 - Math.exp(-t / EL_DROP));
  }

  // Back to the default view at once if the gaze is lifted (the fireworks show).
  resetLook() {
    this.skyZoom = 1;
    this.pinchSky = false;
    if (this.pitch < PITCH_HOME) {
      this.pitch = PITCH_HOME;
      this.vEl = 0;
    }
    this.lookMode = false;
    if (this.drag) this.drag.pull = 0;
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
