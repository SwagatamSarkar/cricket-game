// v7.12, pure: a bowler's action. Every number comes from the bowler's name, type and rating, so the same bowler always bowls
// the same way and replays agree. The look is animation only; the one thing the sim reads is `release` (seconds added to the
// run-up, at most +-0.05), which main.js adds to runupTime on sim time.
import { hashOf } from '../players/looks.js';

export const ACTIONS = ['fast', 'medium', 'slinger', 'offspin', 'legspin'];
export const QUIRKS = ['hop', 'pause', 'wide'];
export const MAX_RELEASE_SHIFT = 0.05;

// Release-time shift per action: quicker bowlers get to the crease a touch sooner, spinners a touch later.
const RELEASE = { fast: -0.04, medium: -0.01, slinger: -0.03, offspin: 0.03, legspin: 0.05 };
const CLASS = { fast: 'pace', medium: 'pace', slinger: 'pace', offspin: 'spin', legspin: 'spin' };

/** @param {string} name @param {'pace'|'spin'} type @param {number} bowl rating 0..100 */
export function actionFor(name, type, bowl = 50) {
  const h = hashOf('bowl:' + name);
  const pace = type !== 'spin';
  let id;
  if (pace) id = h % 11 === 0 ? 'slinger' : (bowl >= 62 || (h >>> 5) % 3 === 0 ? 'fast' : 'medium');
  else id = (h >>> 4) % 2 === 0 ? 'offspin' : 'legspin';
  const left = (h >>> 8) % 5 === 0; // about one bowler in five is left-arm
  const q = (h >>> 12) % 14;
  const quirk = q < QUIRKS.length ? QUIRKS[q] : null;
  return { id, kind: CLASS[id], left, quirk, release: RELEASE[id] };
}

/** Round the wicket for this over? About one over in five, fixed by bowler and over so replays match. */
export function roundTheWicket(name, overIdx) {
  return (hashOf(`rtw:${name}:${overIdx}`) % 5) === 0;
}

/** Reaction after the ball, from how it ended. Returns null when the bowler just walks back. */
export function reactionFor({ wicket = false, runs = 0, extra = null, swung = false, hit = false, dropped = false } = {}) {
  if (wicket) return 'wicket';
  if (dropped) return 'drop';
  if (extra) return null;
  if (runs >= 6) return 'six';
  if (runs >= 4) return 'four';
  if (swung && !hit && runs === 0) return 'miss'; // swung and missed
  return null;
}
