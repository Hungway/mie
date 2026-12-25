// 人影 and the goat: the timing they share (figures-act.js draws the two, animals.js moves the goat).
// Seconds from the start of the fireworks show.
import { clamp } from './util.js';

export const ACT = {
  goatIn: 4.3, // the goat comes on
  goatDecel: 9.0, // slows down
  goatStop: 1.3, // for this long
  from: 5.8, // he notices it: the first frame
  // the goat stands at 10.1; 1.8 s later the pats (0.8 s), then her hand rests there 1.2 s
  pat: 11.9, // her hand is over its back; three quick pats, then it rests there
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
// three quick pats, then the hand stays on the back until she gets up.
const PATS = [[0, 1], [0.17, 0], [0.2, 0], [0.34, 0.9], [0.47, 0], [0.5, 0], [0.64, 0.9], [0.77, 0]]; // seconds from ACT.pat, raised
export function patAt(t) {
  const x = t - ACT.pat;
  if (x <= 0) return 1;
  for (let i = 1; i < PATS.length; i++) if (x < PATS[i][0]) return PATS[i - 1][1] + (PATS[i][1] - PATS[i - 1][1]) * ease(PATS[i - 1][0], PATS[i][0], x);
  return 0;
}
