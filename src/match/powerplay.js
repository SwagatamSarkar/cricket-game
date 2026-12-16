// v8.3, pure: the powerplay. The first ~30% of a match's overs (never fewer than one) have a fielding restriction: at most
// two fielders outside the circle. The same length is used by the AI (batting intent, the attacking field) and the HUD.
// Super overs (one over) and the nets have none. Coordinates as in fielding.js: the batter's stumps are at (0, BAT_Z).
import { BAT_Z } from '../ball/physics.js';

export const PP_SHARE = 0.3;           // 6 of 20, 3 of 10, 2 of 5, 1 of 2
export const PP_OUTSIDE = 2;           // fielders (not the keeper) allowed outside the circle
export const CIRCLE_R = 27.4;          // 30 yards from the batter's stumps
const PULL_R = 26;                     // an extra fielder is brought in to this radius

/** Overs in the powerplay for a match of `overs` overs; 0 when there is no powerplay (a single over). */
export function powerplayOvers(overs) {
  if (!(overs >= 2)) return 0;
  return Math.max(1, Math.round(overs * PP_SHARE));
}

/** Is this ball in the powerplay? `perOver` balls per over. */
export function inPowerplay({ legalBalls = 0, maxBalls = 30, perOver = 6 } = {}) {
  const overs = Math.round(maxBalls / perOver);
  return Math.floor(legalBalls / perOver) < powerplayOvers(overs);
}

/** Overs of powerplay still to bowl, counting the current one; 0 outside the powerplay. */
export function powerplayLeft({ legalBalls = 0, maxBalls = 30, perOver = 6 } = {}) {
  const overs = Math.round(maxBalls / perOver);
  return Math.max(0, powerplayOvers(overs) - Math.floor(legalBalls / perOver));
}

const distOf = (f) => Math.hypot(f[0], f[1] - BAT_Z);

/**
 * Keep at most `max` fielders outside the circle: the ones furthest out stay, the rest are brought in along the line to the
 * batter to PULL_R. Returns a new list in the same order; the input is not changed.
 */
export function enforceCircle(fielders, max = PP_OUTSIDE) {
  const out = fielders.map((f) => [...f]);
  const outside = out.map((f, i) => ({ i, d: distOf(f) })).filter((c) => c.d > CIRCLE_R).sort((a, b) => b.d - a.d);
  for (const c of outside.slice(max)) {
    const f = out[c.i], k = PULL_R / c.d;
    out[c.i] = [f[0] * k, BAT_Z + (f[1] - BAT_Z) * k];
  }
  return out;
}
