// The game's state machine as a table. Pure. main.js changes `state` only through setState, which asks here first.
// A change that is not listed still happens (a gap in this table must never freeze a match): it is reported, and the
// smoke and determinism runs fail on it.

/** From each state, the states it may move to. Any state may also return to the menu. */
export const TRANSITIONS = {
  menu: ['toss', 'runup', 'pick', 'aim'],          // a match starts at the toss; the nets go straight to a ball
  toss: ['runup', 'pick', 'aim'],
  intro: ['runup', 'pick', 'aim'],                 // hands back to whatever the first ball needed
  pick: ['aim', 'intro'],
  aim: ['runup', 'intro'],
  runup: ['bowling', 'intro'],
  bowling: ['pass', 'hit', 'result', 'review'],
  pass: ['hit', 'result', 'review'],                // hit: the keeper misses it and the byes are run
  hit: ['run', 'result', 'review'],
  run: ['result'],
  review: ['bowling', 'result'],                   // bowling: for an instant, until the decision is applied
  result: ['runup', 'pick', 'aim', 'outro'],
  outro: ['finished'],
  finished: ['toss', 'runup', 'pick', 'aim'],      // rematch, or the next innings
};

export const STATES = Object.keys(TRANSITIONS);

// Who bowls decides how a ball may be prepared. When you bat the run-up starts by itself; when you bowl it may only
// start from your aim (a run-up reached any other way has no ball to bowl: the v7.7.4 freeze).
function roleAllows(from, to, userBatting) {
  if (userBatting) return to !== 'pick' && to !== 'aim';
  return to !== 'runup' || from === 'aim';
}

/** @param {{userBatting?: boolean}} [ctx] leave out to check the table alone */
export function canChange(from, to, { userBatting } = {}) {
  if (!STATES.includes(from) || !STATES.includes(to)) return false;
  if (from === to || to === 'menu') return true;
  if (!TRANSITIONS[from].includes(to)) return false;
  return userBatting === undefined || roleAllows(from, to, userBatting);
}
