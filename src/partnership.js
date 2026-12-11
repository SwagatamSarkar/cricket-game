// v8.3, pure: partnership length. A stand is the runs and legal balls added between two wickets (extras count). It is shown
// under the scoreboard and on the result card, and a settled pair gets a slightly wider hitting window while a fresh pair gets a
// slightly narrower one (at most +-4%, see `settleWindow`).

export const SETTLE_FROM = 6;     // legal balls of a stand before it counts as settled
export const SETTLE_FULL = 24;    // legal balls at which the pair is fully settled
export const SETTLE_WINDOW = 0.04;
export const MILESTONES = [50, 100, 150, 200];

/** -1 (the pair has just come together) .. 0 (six balls in) .. +1 (settled for 24 balls or more). */
export function settleOf(balls) {
  if (balls < SETTLE_FROM) return -(1 - Math.max(0, balls) / SETTLE_FROM);
  return Math.min(1, (balls - SETTLE_FROM) / (SETTLE_FULL - SETTLE_FROM));
}
/** Multiplier on the hitting window for a stand of this many balls: 0.96 to 1.04. */
export const settleWindow = (balls) => 1 + SETTLE_WINDOW * settleOf(balls);

export class Partnership {
  constructor() { this.reset(); }
  reset() {
    this.runs = 0; this.balls = 0; this.pair = ['', ''];
    this.best = null;     // { runs, balls, pair } the best stand of the innings (a stand still in progress counts)
    this.list = [];       // finished stands, in order
    this._noted = 0;      // highest milestone already announced for the current stand
  }
  /**
   * After each delivery. `runs` = runs added to the total by it (extras included), `legal` = it was a legal ball, `wicket` = a
   * wicket fell, `pair` = the two batters at the crease for it. Returns a milestone (50, 100...) the stand has just passed, or 0.
   */
  ball({ runs = 0, legal = true, wicket = false, pair = null } = {}) {
    if (pair) this.pair = [...pair];
    this.runs += runs;
    if (legal) this.balls += 1;
    this._keepBest();
    let note = 0;
    for (const m of MILESTONES) if (this.runs >= m && m > this._noted) { note = m; this._noted = m; }
    if (wicket) this._end();
    return note;
  }
  _keepBest() {
    if (!this.best || this.runs > this.best.runs) this.best = { runs: this.runs, balls: this.balls, pair: [...this.pair] };
    else if (this.best.pair[0] === this.pair[0] && this.best.pair[1] === this.pair[1] && this.runs === this.best.runs) this.best.balls = this.balls;
  }
  _end() {
    this.list.push({ runs: this.runs, balls: this.balls, pair: [...this.pair] });
    this.runs = 0; this.balls = 0; this._noted = 0;
  }
  get current() { return { runs: this.runs, balls: this.balls, pair: this.pair }; }
}

/** The line shown under the scoreboard, or '' when there is nothing to say yet. */
export function partnershipLine(p) {
  if (!p || (p.runs === 0 && p.balls === 0)) return '';
  return `Stand ${p.runs} (${p.balls})`;
}
