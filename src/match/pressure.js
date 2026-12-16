// v7.8: pressure, ball quality and win probability. Pure logic, no rendering and no randomness.
//
// ballQuality(): how hard a delivery is to score off, 0 (a gift) to 1 (a very good ball), from where it arrives at
//   the bat, its length, pace and movement. Good bowling counts because a high number makes the AI batter's timing
//   error larger and its shots weaker, through the same physics as every other shot (no flat penalty).
// PressureTracker: one per innings. Dot-ball streaks, a drought of boundaries, recent wickets, a new batter and a
//   climbing required rate raise the batter's pressure, 0..1. A boundary or a run-a-ball spell relieves it.
// winProbability(): a small, readable estimate of the side batting second winning, for the broadcast-style text.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How a difficulty's AI batters respond. `punish` is how well they exploit loose balls (Hard punishes mistakes,
// Easy forgives them); `crack` is how much pressure shakes them (Easy cracks easily, Hard holds its nerve).
export const PRESSURE_BY_DIFF = {
  easy:   { punish: 0.9, crack: 1.1 },
  medium: { punish: 1.0, crack: 1.0 },
  hard:   { punish: 1.3, crack: 0.7 },
};
export const pressureOf = (id) => PRESSURE_BY_DIFF[id] || PRESSURE_BY_DIFF.medium;

// ball: { x (m across, 0 = middle, +off), y (height at the bat), pitchLen (m from the stumps, bounce point),
//         speed (m/s), move (0..1 swing/turn), slower (bool), spin (bool) }
export function ballQuality({ x = 0, y = 0.8, pitchLen = null, speed = 28, move = 0, slower = false, spin = false } = {}) {
  // line: the corridor just outside off stump is the hardest to score from; leg stump and wides are easy
  const line = clamp(1 - Math.abs(x - 0.18) / 0.9, 0, 1);
  // length: yorkers and good length are hardest, a half-volley or a short one is a scoring ball
  let length = 0.6;
  if (pitchLen != null) {
    if (pitchLen < 1.6) length = 0.85;            // yorker
    else if (pitchLen < 3.4) length = 0.5;         // full
    else if (pitchLen < 5.6) length = 0.95;        // good length
    else if (pitchLen < 6.4) length = 0.45;        // back of a length / short of good
    else length = 0.25;                            // short
  }
  // height at the bat: a ball arriving around the hip is the best to attack, awkward at the stumps and the head
  const height = clamp(1 - Math.abs(y - 0.55) / 1.1, 0.2, 1);
  const pace = clamp((speed - 20) / 14, 0, 1);
  let q = 0.4 * line + 0.4 * length + 0.1 * height + 0.1 * pace;
  q += 0.12 * clamp(move, 0, 1) + (slower ? 0.06 : 0) + (spin ? 0.02 : 0);
  return clamp(q, 0, 1);
}

export class PressureTracker {
  constructor({ maxBalls = 30, ballsPerOver = 6 } = {}) {
    this.maxBalls = maxBalls; this.ballsPerOver = ballsPerOver;
    this.dotStreak = 0;         // consecutive balls without a run
    this.sinceBoundary = 0;     // balls since a four or six
    this.wicketBalls = [];      // legal-ball index of recent wickets
    this.balls = 0;             // legal balls bowled
    this.faced = 0;             // balls faced by the batter now in (reset on a wicket)
    this.good = 0;              // running count of good balls in a row (quality >= 0.6)
    this.recent = [];           // v7.9: runs off the last six legal balls (the AI captain reads boundaries from it)
    this.last = 0;              // most recent pressure value, for the momentum text
    this.prev = 0;
  }

  // o: { runs, wicket, extra, quality } for one delivery
  record(o) {
    const wide = o.extra === 'wide', noball = o.extra === 'noball';
    if (!wide && !noball) this.balls++;
    if (wide || noball) { this.dotStreak = 0; this.sinceBoundary++; return; }
    const scored = (o.runs || 0) > 0;
    this.dotStreak = scored ? 0 : this.dotStreak + 1;
    this.sinceBoundary = (o.runs || 0) >= 4 ? 0 : this.sinceBoundary + 1;
    this.good = (o.quality ?? 0.5) >= 0.6 ? this.good + 1 : 0;
    this.recent.push(o.runs || 0); if (this.recent.length > 6) this.recent.shift();
    if (o.wicket) { this.wicketBalls.push(this.balls); this.faced = 0; } else this.faced++;
  }

  // boundaries among the last six legal balls
  recentBoundaries() { return this.recent.filter((r) => r >= 4).length; }

  // situation: { chasing, target, runs, wickets, legalBalls, maxBalls, maxWickets }
  value(situation = null) {
    const recentW = this.wicketBalls.filter((b) => this.balls - b <= 2 * this.ballsPerOver).length;
    let p = 0.1 * Math.min(this.dotStreak, 5)                        // up to 0.5
      + 0.035 * clamp(this.sinceBoundary - 5, 0, 7)                  // a boundary drought, up to 0.245
      + 0.1 * Math.min(recentW, 3)                                   // up to 0.3
      + 0.15 * clamp(1 - this.faced / 8, 0, 1)                       // a new batter feels it
      + 0.03 * Math.min(this.good, 4);                               // a spell of good balls
    const s = situation;
    if (s && s.chasing && s.target != null) {
      const needed = Math.max(0, s.target - s.runs);
      const left = Math.max(0, s.maxBalls - s.legalBalls);
      if (left > 0 && needed > 0) {
        const rr = (needed / left) * 6;
        p += 0.3 * clamp((rr - 8) / 8, 0, 1);                        // required rate past a T20 par
      }
    }
    if (this._at !== this.balls) { this.prev = this.last; this._at = this.balls; } // prev = value one ball ago
    this.last = clamp(p, 0, 1);
    return this.last;
  }
}

// Probability (0..1) that the chasing side wins. A deliberately simple resources model: balls left and wickets in hand
// give an expected scoring capacity; the gap to the target, against the spread of a T20-like finish, gives the odds.
export function winProbability({ target, runs, wickets, legalBalls, maxBalls, maxWickets = 10, parRate = 8.2 }) {
  const needed = Math.max(0, target - runs);
  if (needed === 0) return 1;
  const left = Math.max(0, maxBalls - legalBalls);
  if (left === 0 || wickets >= maxWickets) return 0;
  const wLeft = (maxWickets - wickets) / maxWickets;
  const resource = Math.pow(0.25 + 0.75 * wLeft, 1.25);
  const expected = (left / 6) * parRate * resource * (0.9 + 0.1 * Math.min(1, left / 12));
  const sd = 5 + 1.3 * Math.sqrt(left);
  return clamp(1 / (1 + Math.exp(-(expected - needed) / (sd * 0.6))), 0.01, 0.99);
}

// Short text for the broadcast line: the chasing side's odds, and a momentum note when something is building.
export function momentumText({ chasingName, prob, pressure = 0, prevPressure = 0, bowling = true }) {
  const pct = `${Math.round(prob * 100)}%`;
  let note = '';
  if (pressure >= 0.55) note = bowling ? 'Building pressure' : 'Under pressure';
  else if (pressure <= 0.12 && prevPressure > 0.12) note = bowling ? 'Batters on top' : 'In control';
  return { odds: `${chasingName} ${pct}`, note };
}
