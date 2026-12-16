// v8.20: simulating the rest of an over or an innings. Pure. The match is played ball by ball by the same sim as always,
// with the AI batting and bowling for both sides; this only says when it may start and when it stops.

export const SIM_MODES = ['over', 'innings'];

/** The legal-ball count at which an over sim stops (the end of the over being bowled, or of the next one if between overs). */
export const overEnd = (legalBalls, ballsPerOver) => (Math.floor(legalBalls / ballsPerOver) + 1) * ballsPerOver;

export const newSim = (mode, legalBalls, ballsPerOver) => (SIM_MODES.includes(mode) ? { mode, until: mode === 'over' ? overEnd(legalBalls, ballsPerOver) : Infinity } : null);

/** An innings sim runs until the innings ends, which the match decides. */
export const simReached = (sim, legalBalls) => !!sim && legalBalls >= sim.until;

/**
 * Only between balls of a real match: waiting for you to choose or release, on the result of a ball, or during the run-up
 * before the ball has left the hand. `swung` is true once you have played a shot at the coming ball.
 */
export function canSim({ inMatch, state, swung = false, inningsOver = false }) {
  if (!inMatch || inningsOver) return false;
  if (state === 'runup') return !swung;
  return state === 'aim' || state === 'pick' || state === 'result';
}
