// v9.2, pure: the Xbox pad (Gamepad API, "standard" mapping) becomes key names. The game side (src/game/input/padlayer.js) polls
// `navigator.getGamepads()` each frame, asks `padKeys` which keys are down now, and dispatches real keydown/keyup events for the
// changes, so every pad press goes through the keyboard handler: it is logged as `kd`/`ku` and replays like a key. Nothing here
// touches the DOM.

/** Standard-mapping button index to the key it stands for. A = confirm, B = back, X = review, Y = field/radar. */
export const PAD_BUTTONS = Object.freeze({
  0: ' ',           // A
  1: 'Escape',      // B
  2: 'r',           // X
  3: 'f',           // Y
  4: 'q', 5: 'e',   // LB, RB: stance, or bowling pace
  6: 'z', 7: 'x',   // LT, RT: ball kind, spin amount
  8: 'h',           // View: controls
  9: 'p',           // Menu: pause
  10: 'Shift',      // left stick click: modifier (loft/dive/run, as on the keyboard)
  11: 'c',          // right stick click: camera
  12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', // D-pad
});

export const STICK_DEAD = 0.5; // a stick counts as a direction past this (digital, with a little hysteresis below)
const STICK_OFF = 0.35;

/** Keys held by a pad snapshot `{ buttons: [{pressed,value}], axes: [lx, ly] }`; `prev` is the key set from the last frame (for hysteresis). */
export function padKeys(pad, prev = new Set()) {
  const out = new Set();
  if (!pad) return out;
  const b = pad.buttons || [];
  for (const i in PAD_BUTTONS) {
    const x = b[i];
    if (x && (x.pressed || x.value > 0.5)) out.add(PAD_BUTTONS[i]);
  }
  const ax = pad.axes || [];
  const dir = (v, neg, pos) => {
    const lim = (k) => (prev.has(k) ? STICK_OFF : STICK_DEAD);
    if (v <= -lim(neg)) out.add(neg); else if (v >= lim(pos)) out.add(pos);
  };
  dir(ax[0] || 0, 'ArrowLeft', 'ArrowRight');
  dir(ax[1] || 0, 'ArrowUp', 'ArrowDown');
  return out;
}

/** What changed between two key sets: `{ down: [...], up: [...] }`. */
export function padDiff(prev, next) {
  return { down: [...next].filter((k) => !prev.has(k)), up: [...prev].filter((k) => !next.has(k)) };
}

/** Xbox button names for prompts: the key a hint names, as a pad button. Used by the third variant of `dual` (src/core/hints.js). */
export const PAD_LABEL = Object.freeze({ ' ': 'A', Escape: 'B', r: 'X', f: 'Y', q: 'LB', e: 'RB', z: 'LT', x: 'RT', h: 'View', p: 'Menu', Shift: 'L3', c: 'R3' });

const KBD_TO_PAD = { space: 'A', enter: 'A', esc: 'B', escape: 'B', r: 'X', f: 'Y', q: 'LB', e: 'RB', z: 'LT', x: 'RT', h: 'View', p: 'Menu', c: 'R3', shift: 'L3', w: '\u2191', a: '\u2190', s: '\u2193', d: '\u2192' };

/** The pad wording for the text of a `<kbd>` hint ("Space" is "A", "W" is an up arrow), or null when the pad has no such key (digits, O, K, T...). */
export function padLabel(text) {
  const t = String(text).trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(KBD_TO_PAD, t) ? KBD_TO_PAD[t] : null;
}
