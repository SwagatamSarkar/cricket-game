// v8.36, pure: the touch log entry and the small mappings from a touch to the keyboard's own steps. Live play and replay both go through
// these, so a replayed thumb does exactly what the live one did.
//
// Log entry (INPUT_KINDS 'tch'): value = [type, x, y, dx, dy, ms]
//   down   raw contact: x, y screen px. Analysis only; replay ignores it.
//   up     raw lift: x, y, total movement dx, dy, and duration ms. Analysis only.
//   tap    committed tap: x, y of the touch, ms since touch-down. Replay swings with the held Defend state.
//   swipe  committed swipe: x, y of touch-down, dx, dy at recognition, ms since touch-down (recognition delay). Its own tick is the
//          recognition instant; the `down` entry before it holds the touch-down tick: that pair is the back-dating question.
//   strip  pitch strip tap while bowling: x, y in 0..1000 across and down the strip (bowler at the bottom).
//   btn    a button: x is the id ('defend' | 'pace' | 'spin' | 'release'), y is 1 (down) or 0 (up), the rest 0.

export const TOUCH_TYPES = ['down', 'up', 'tap', 'swipe', 'strip', 'btn'];
export const BUTTON_IDS = ['defend', 'pace', 'spin', 'release'];
export const RAW_TYPES = ['down', 'up'];

const r = (n) => (Number.isFinite(n) ? Math.round(n) : 0);

/** Build a log value. Positions and times are whole numbers so a replayed value equals the live one. */
export function touchEntry(type, x = 0, y = 0, dx = 0, dy = 0, ms = 0) {
  return [type, typeof x === 'string' ? x : r(x), r(y), r(dx), r(dy), r(ms)];
}

/** A value that replay can use: a known type and six fields. */
export const validTouch = (v) => Array.isArray(v) && v.length >= 6 && TOUCH_TYPES.includes(v[0]);

/** True for the entries replay executes (everything except the raw contacts). */
export const isCommitted = (v) => validTouch(v) && !RAW_TYPES.includes(v[0]);

/**
 * The held-key names a swing's flags press, in the keyboard's terms (w loft, s defend, a/d aim). `mirrored` is true for the Broadcast
 * camera, where heldKeyOf swaps a and d, so a swipe to the screen's left is still the left of the screen.
 * `heldKeyOf` is passed in to keep this file free of imports.
 */
export function flagKeys(flags, mirrored, heldKeyOf) {
  const out = [];
  if (flags.aim) out.push(heldKeyOf(flags.aim > 0 ? 'right' : 'left', mirrored));
  if (flags.loft) out.push('w');
  if (flags.defend) out.push('s');
  return out.filter(Boolean);
}

export const STRIP_LINES = 3, STRIP_LENGTHS = 4;

/**
 * Where a tap on the pitch strip lands, as indexes into LINES (['leg','middle','off']) and LENGTHS (['yorker','full','good','short']).
 * The strip is drawn from the bowler's end: the batter at the top, so the yorker is the top row and short the bottom row.
 * `mirrored` (Broadcast) reverses the line, exactly as the keyboard panel does.
 */
export function stripCell(xk, yk, mirrored = false) {
  const cl = (n, hi) => Math.max(0, Math.min(hi, n));
  const col = cl(Math.floor((Number.isFinite(xk) ? xk : 500) / (1000 / STRIP_LINES)), STRIP_LINES - 1);
  const row = cl(Math.floor((Number.isFinite(yk) ? yk : 500) / (1000 / STRIP_LENGTHS)), STRIP_LENGTHS - 1);
  return { line: mirrored ? STRIP_LINES - 1 - col : col, length: row };
}

/** Steps from index `cur` to `want` as +1 / -1 repeats, so the strip drives the same aimStep calls the keys do. */
export function stepsBetween(cur, want) {
  const n = want - cur;
  return Array.from({ length: Math.abs(n) }, () => Math.sign(n));
}

/** One pace button that cycles slow, medium, fast and back: the aimStep directions (the keyboard's Q and E) that do it. */
export function paceCycle(cur, list = ['slow', 'medium', 'fast']) {
  const i = list.indexOf(cur);
  if (i < 0) return [];
  return i === list.length - 1 ? Array.from({ length: list.length - 1 }, () => -1) : [1];
}

/** For the bug report: how many touch entries and the last few committed ones. */
export function touchSummary(inputs, last = 5) {
  const t = (inputs || []).filter((e) => Array.isArray(e) && e[1] === 'tch' && validTouch(e[2]));
  const committed = t.filter((e) => isCommitted(e[2]));
  return { total: t.length, committed: committed.length, last: committed.slice(-last).map((e) => `${e[0]}:${e[2].join(',')}`) };
}
