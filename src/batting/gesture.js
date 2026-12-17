// v8.36, pure: the touch gesture recogniser for Casual batting. Pointer samples in, a committed gesture out. No DOM, no clock of its
// own: every call is given the time in milliseconds.
//
// Rules (design section 1): a dead zone of 24 px. A pointer that leaves it commits a swing at once, with the direction so far. A pointer
// that stays inside commits as a tap on lift, or after 70 ms of hold, whichever comes first.
//
// Loft: the design wanted "a long swipe (past 90 px) lofts", but a swipe commits the moment it leaves the dead zone, when its length is
// still about 24 px, so length cannot be known in time. v8.36 reads loft from the direction instead: a swipe whose first leg points
// upward (30 degrees or more above horizontal) lofts, like holding W. A swipe up and right is a lofted off-side shot.

export const DEAD_ZONE = 24;   // px
export const HOLD_MS = 70;     // a held touch that has not moved commits as a tap after this long
export const SIDE_MIN = 0.5;   // |dx| / distance at or above this counts as left or right (within 60 degrees of horizontal)
export const LOFT_MIN = 0.5;   // -dy / distance at or above this counts as up (30 degrees or more above horizontal)

/** Direction of a swipe's first leg: { side: -1 | 0 | 1, loft }. Screen y grows downward, so up is negative dy. */
export function swipeOf(dx, dy) {
  const d = Math.hypot(dx, dy);
  if (!(d > 0)) return { side: 0, loft: false };
  return { side: Math.abs(dx) / d >= SIDE_MIN ? Math.sign(dx) : 0, loft: -dy / d >= LOFT_MIN };
}

export class Recogniser {
  constructor({ deadZone = DEAD_ZONE, holdMs = HOLD_MS } = {}) {
    this.deadZone = deadZone; this.holdMs = holdMs;
    this.cancel();
  }
  cancel() { this.on = false; this.done = false; this.x0 = 0; this.y0 = 0; this.t0 = 0; this.id = null; }
  get active() { return this.on; }

  down(x, y, t, id = 0) {
    this.on = true; this.done = false; this.x0 = x; this.y0 = y; this.t0 = t; this.id = id;
    return null;
  }
  _make(type, x, y, t) {
    this.done = true;
    const dx = x - this.x0, dy = y - this.y0;
    const s = type === 'swipe' ? swipeOf(dx, dy) : { side: 0, loft: false };
    return { type, side: s.side, loft: s.loft, x: this.x0, y: this.y0, dx: Math.round(dx), dy: Math.round(dy), ms: Math.round(t - this.t0), downT: this.t0, t };
  }
  /** A moving pointer. Returns the swipe the moment it leaves the dead zone, else null. */
  move(x, y, t) {
    if (!this.on || this.done) return null;
    return Math.hypot(x - this.x0, y - this.y0) >= this.deadZone ? this._make('swipe', x, y, t) : null;
  }
  /** Call on a timer or each frame while the pointer is down: commits a tap after the hold time. */
  poll(t) {
    if (!this.on || this.done || t - this.t0 < this.holdMs) return null;
    return this._make('tap', this.x0, this.y0, t);
  }
  /** Lift. Returns a tap if nothing was committed yet. */
  up(x, y, t) {
    if (!this.on) return null;
    const g = this.done ? null : this._make('tap', x, y, t);
    this.on = false;
    return g;
  }
}

/** Run a recorded pointer trace through a fresh recogniser: samples are [type, x, y, t], type down | move | up. Returns the gestures. */
export function recognise(samples, opts) {
  const r = new Recogniser(opts), out = [];
  for (const [type, x, y, t] of samples) {
    const g = type === 'down' ? r.down(x, y, t) : type === 'move' ? r.move(x, y, t) : r.up(x, y, t);
    if (g) out.push(g);
  }
  return out;
}
