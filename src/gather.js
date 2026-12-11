// v8.2: how a fielder gets to the ball and what it costs him: dive and stop, scoop on the move, or two hands set; and whether
// a catch is taken settled under the ball or on the run. Pure: no randomness (the caller rolls with the sim's `rand`).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const MISFIELD_DELAY = 0.7; // seconds lost chasing a ball that squirted past his hands

/** 'dive', 'scoop' (one hand, arriving at pace) or 'set' (two hands, stopped over it). */
export function gatherStyle({ dived = false, arrivalSpeed = 0 } = {}) {
  if (dived) return 'dive';
  return arrivalSpeed > 3.5 ? 'scoop' : 'set';
}

/** How far a diving fielder's stop reaches: 1.4 m for skill 0.8 (what it was for everyone), less for a poor fielder. */
export const stopRadius = (skill = 0.8, dived = false) => (dived ? clamp(1.0 + 0.5 * skill, 1.05, 1.5) : 0.9);

/** Chance the ball gets through his hands. Fast balls, one hand and a dive raise it; a sharp fielder lowers it. */
export function misfieldChance({ speed = 12, skill = 0.8, style = 'scoop' } = {}) {
  const base = 0.015 + 0.007 * Math.max(0, speed - 9) + 0.25 * (0.8 - skill);
  const k = style === 'set' ? 0.6 : style === 'dive' ? 1.3 : 1;
  return clamp(base * k, 0.005, 0.4);
}

/** Extra seconds before the throw is away: two hands take a moment more than a scoop; a sharp fielder is quicker. */
export function gatherTime(style, skill = 0.8) {
  return (style === 'set' ? 0.05 : 0) - 0.2 * (skill - 0.8);
}

/** Catching: settled under the ball is a little safer than running on to it. */
export function catchMoveAdj(vNow = 0) {
  return vNow < 1 ? 0.01 : vNow > 5 ? -0.04 : 0;
}
