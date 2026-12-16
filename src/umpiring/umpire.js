// Pure umpiring decisions. x: + = off side, - = leg side. The batter stands on a middle-stump
// guard at x = -0.4, so the pads cover the leg-stump side of the line.
import { STUMP_HALF_WIDTH, STUMP_HEIGHT, CREASE_Z } from '../ball/physics.js';
import { rand } from '../core/rng.js';

export const PAD_MIN_X = -0.7;
export const PAD_MAX_X = -0.1;
export const PAD_MAX_Y = 0.7;

// Would an unhit ball crossing the batter's line at (x, y) strike the pads?
export const hitsPad = (x, y) => x >= PAD_MIN_X && x <= PAD_MAX_X && y < PAD_MAX_Y;

// pitchX: where the ball pitched. projX/projY: where it would have reached the stumps.
export function lbwDecision({ pitchX, projX, projY }) {
  if (pitchX < -STUMP_HALF_WIDTH - 0.1) return { out: false, reason: 'Pitched outside leg' };
  const hitting = Math.abs(projX) <= STUMP_HALF_WIDTH + 0.16 && projY <= STUMP_HEIGHT + 0.1;
  if (!hitting) return { out: false, reason: projX < 0 ? 'Missing leg' : 'Missing off' };
  return { out: true, reason: 'Hitting the stumps' };
}

// The keeper whips off the bails. batterZ is the batter's position along the pitch.
export function stumpingDecision({ batterZ, keeperSkill = 0.8, rnd = rand, factor = 1 }) {
  const outside = batterZ < CREASE_Z - 0.05;
  if (!outside) return { out: false, reason: 'In the crease' };
  return rnd() < (0.5 + 0.45 * keeperSkill) * factor
    ? { out: true, reason: 'Stumped' }
    : { out: false, reason: 'Keeper fumbled' };
}
