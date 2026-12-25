// 人影 and the goat: the timing they share (figures-act.js draws the two, animals.js moves the goat).
// Seconds from the start of the fireworks show.
import { clamp } from './util.js';

export const ACT = {
  goatIn: 4.3, // the goat comes on
  goatDecel: 7.2, // slows down
  goatStop: 1.3, // for this long
  from: 5.8, // he notices it: the first frame
  pat: 10.0, // her hand is over its back; the first pat comes down
  up: 13.9, // the glyphs are about to light: she lets it go
  to: 17.2, // hand in hand again, looking up: the last frame
};
// where the goat stands (cm, z towards the camera) and which way it faces: to the left and
// away from the camera (radians from straight left); its size, cm per rig unit
export const GOAT_AT = { x: 89, z: -10, turn: (45 * Math.PI) / 180, cm: 55 };

// 0 before t0, 1 after t1, smooth in between
export const ease = (t0, t1, t) => {
  const x = clamp((t - t0) / (t1 - t0), 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

// How far her hand is raised above its back at a show time (1 as it comes out over the goat):
// two pats, and after each the hand stays on the back a good while.
const PATS = [[0, 1], [0.36, 0], [1.7, 0], [2.08, 1], [2.46, 0]]; // seconds from ACT.pat, raised
export function patAt(t) {
  const x = t - ACT.pat;
  if (x <= 0) return 1;
  for (let i = 1; i < PATS.length; i++) if (x < PATS[i][0]) return PATS[i - 1][1] + (PATS[i][1] - PATS[i - 1][1]) * ease(PATS[i - 1][0], PATS[i][0], x);
  return 0;
}
