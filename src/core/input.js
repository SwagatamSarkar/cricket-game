// v8.24: the input action map (roadmap item 18). Pure: a key name becomes an action name, so the key handler in main.js
// asks "what was asked for" and never "which key was it". A later release can rebind keys, add a gamepad or touch buttons by
// giving `actionOf` another table. What an action means in the current state (the same W is "shorter length" while you aim,
// "loft" while you bat and "previous bowler" on the pick screen) stays with the handler.

/** Physical key (lower case `KeyboardEvent.key`) to action. Arrow keys and the letters are the same action. */
export const DEFAULT_KEYS = Object.freeze({
  w: 'up', arrowup: 'up',
  s: 'down', arrowdown: 'down',
  a: 'left', arrowleft: 'left',
  d: 'right', arrowright: 'right',
  ' ': 'confirm', spacebar: 'confirm', enter: 'confirm',
  escape: 'back',
  r: 'review',
  o: 'simOver', i: 'simInnings', j: 'simFive', k: 'simTen',
  p: 'pause',
  h: 'help', '?': 'help', f1: 'help',
  m: 'mute', t: 'timeOfDay', c: 'camera', g: 'charts', l: 'perf',
  f: 'field',          // the batter's radar, or the field setting while you bowl
  q: 'stepDown', e: 'stepUp', // stance while you bat, bowling pace while you aim
  z: 'ballKind', x: 'spinAmount',
  n: 'nextChallenge',
  shift: 'modifier',
  1: 'slot1', 2: 'slot2', 3: 'slot3', 4: 'slot4', 5: 'slot5',
});

/** The action a key stands for, or null. `key` is `KeyboardEvent.key` in any case. */
export function actionOf(key, table = DEFAULT_KEYS) {
  if (typeof key !== 'string') return null;
  const a = table[key.toLowerCase()];
  return a === undefined ? null : a;
}

/** 1 to 5 for the slot actions (toss choices, picking a bowler), else 0. */
export function slotOf(action) {
  return typeof action === 'string' && /^slot[1-5]$/.test(action) ? Number(action.slice(4)) : 0;
}

const HELD = { up: 'w', down: 's', left: 'a', right: 'd', modifier: 'shift' };
const SWAP = { left: 'right', right: 'left' };

/**
 * The name in the held-key table (`keys.w`, `keys.a`, `keys.d`, `keys.s`, `keys.shift`) an action presses, or null.
 * `mirrored` is true for the Broadcast camera, which looks down the pitch from the other end: left and right swap there.
 */
export function heldKeyOf(action, mirrored = false) {
  if (mirrored && SWAP[action]) action = SWAP[action];
  return HELD[action] || null;
}

/** Aim-panel line step for a left or right action: -1 (off side) or +1, flipped when mirrored; 0 for other actions. */
export function lineStep(action, mirrored = false) {
  if (action !== 'left' && action !== 'right') return 0;
  const s = action === 'left' ? -1 : 1;
  return mirrored ? -s : s;
}
