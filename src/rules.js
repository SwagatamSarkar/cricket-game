// Pure scoring logic for a limited-overs innings. No rendering, no randomness.

export class Innings {
  constructor({ overs = 5, wickets = 5, ballsPerOver = 6 } = {}) {
    this.maxOvers = overs;
    this.maxWickets = wickets;
    this.ballsPerOver = ballsPerOver;
    this.reset();
  }

  reset() {
    this.runs = 0;
    this.wickets = 0;
    this.legalBalls = 0;
    this.extras = 0;
    this.fours = 0;
    this.sixes = 0;
    this.history = []; // one entry per delivery, including wides
  }

  get isComplete() {
    return (
      this.wickets >= this.maxWickets ||
      this.legalBalls >= this.maxOvers * this.ballsPerOver
    );
  }

  get oversText() {
    const o = Math.floor(this.legalBalls / this.ballsPerOver);
    const b = this.legalBalls % this.ballsPerOver;
    return `${o}.${b}`;
  }

  get runRate() {
    if (this.legalBalls === 0) return 0;
    return (this.runs / this.legalBalls) * this.ballsPerOver;
  }

  // True when the next ball is a free hit (it follows a no-ball; wides in between do not use it up).
  get freeHit() {
    for (let i = this.history.length - 1; i >= 0; i--) {
      const e = this.history[i].extra;
      if (e === 'noball') return true;
      if (e === 'wide') continue;
      return false;
    }
    return false;
  }

  // Labels for every delivery in the over currently in progress (wides included).
  get thisOver() {
    const out = [];
    let legal = 0;
    const target = this.legalBalls % this.ballsPerOver;
    // Walk back until we have collected `target` legal balls (plus any wides after them).
    for (let i = this.history.length - 1; i >= 0 && legal < target; i--) {
      const h = this.history[i];
      out.unshift(h.label);
      if (h.legal) legal++;
    }
    return out;
  }

  // runs: runs scored off the bat (or run on a wide; byes and leg byes for those extras).
  // extra: 'wide' | 'noball' | 'bye' | 'legbye' | null.
  //   wide: one penalty run, not a legal ball. noball: one penalty run plus any runs off the bat, not a legal
  //   ball, only a run out can dismiss. bye / legbye: legal ball, the runs are extras, not the batter's.
  recordBall({ runs = 0, wicket = false, extra = null, how = null } = {}) {
    if (this.isComplete) throw new Error('Innings is already complete');
    if (runs < 0) throw new Error('runs must be >= 0');

    let legal = true;
    let total = runs;
    let label;

    if (extra === 'wide') {
      legal = false;
      total = runs + 1;
      this.extras += total;
      label = wicket ? 'W' : runs > 0 ? `${total}wd` : 'wd';
      if (how !== 'stumped' && how !== 'run out') wicket = false; // only stumpings/run-outs off a wide
    } else if (extra === 'noball') {
      legal = false;
      total = runs + 1;
      this.extras += 1;
      label = wicket ? 'W' : runs > 0 ? `${total}nb` : 'nb';
      if (how !== 'run out') wicket = false;
    } else if (extra === 'bye' || extra === 'legbye') {
      this.extras += runs;
      const tag = extra === 'bye' ? 'b' : 'lb';
      label = wicket ? 'W' : `${runs}${tag}`;
    } else {
      label = wicket ? 'W' : runs === 0 ? '•' : String(runs);
    }

    this.runs += total;
    if (legal) this.legalBalls++;
    if (wicket) this.wickets++;
    if ((!extra || extra === 'noball') && runs === 4) this.fours++;
    if ((!extra || extra === 'noball') && runs === 6) this.sixes++;

    const entry = { runs: total, wicket, extra, legal, label, how: wicket ? how : null };
    this.history.push(entry);
    return entry;
  }

  summary() {
    return `${this.runs}/${this.wickets} (${this.oversText} ov)`;
  }
}

// Who is at the crease. Players are indices into the batting order.
export class BattingOrder {
  constructor(size = 11) { this.size = size; this.reset(); }
  reset() { this.striker = 0; this.nonStriker = 1; this.next = 2; this.dismissed = []; }
  swap() { [this.striker, this.nonStriker] = [this.nonStriker, this.striker]; }
  runs(n) { if (n % 2 === 1) this.swap(); }
  endOver() { this.swap(); }
  // `who` = 'striker' | 'nonStriker'. A new batter takes the place if one is left.
  wicket(who = 'striker') {
    this.dismissed.push(this[who]);
    this[who] = this.next < this.size ? this.next++ : null;
  }
}
