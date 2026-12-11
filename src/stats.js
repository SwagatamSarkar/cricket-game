// Pure per-player match statistics, used by the HUD cards and the end-of-innings scorecard.
// Batters and bowlers are identified by their index in the roster (batting order / attack).

export class MatchStats {
  constructor() { this.reset(); }
  reset() { this.bat = new Map(); this.bowl = new Map(); }

  batter(i) {
    if (!this.bat.has(i)) this.bat.set(i, { runs: 0, balls: 0, fours: 0, sixes: 0, out: null });
    return this.bat.get(i);
  }
  bowler(i) {
    if (!this.bowl.has(i)) this.bowl.set(i, { balls: 0, runs: 0, wickets: 0 });
    return this.bowl.get(i);
  }

  // One delivery. `runs` are runs scored off the bat (or run, for a wide: extra runs on top of the penalty).
  // `dismissed` = roster index of whoever is out (defaults to the striker).
  record({ batter, bowler, runs = 0, extra = null, wicket = false, how = null, dismissed = batter }) {
    const b = this.batter(batter);
    const w = this.bowler(bowler);
    if (extra === 'wide') {
      w.runs += 1 + runs;
    } else if (extra === 'noball') { // the batter faces it and keeps his runs; the bowler pays them plus the penalty, no legal ball
      b.balls += 1;
      b.runs += runs;
      if (runs === 4) b.fours += 1;
      if (runs === 6) b.sixes += 1;
      w.runs += runs + 1;
    } else if (extra === 'bye' || extra === 'legbye') { // a legal ball; the runs are neither the batter's nor the bowler's
      b.balls += 1;
      w.balls += 1;
    } else {
      b.balls += 1;
      b.runs += runs;
      if (runs === 4) b.fours += 1;
      if (runs === 6) b.sixes += 1;
      w.balls += 1;
      w.runs += runs;
    }
    if (wicket) {
      this.batter(dismissed).out = { how, bowler };
      if (how !== 'run out') w.wickets += 1;
    }
  }

  topScorer() {
    let best = null;
    for (const [i, s] of this.bat) {
      if (s.balls === 0 && s.runs === 0) continue;
      if (!best || s.runs > best.runs || (s.runs === best.runs && s.balls < best.balls)) best = { idx: i, ...s };
    }
    return best;
  }
  bestBowler() {
    let best = null;
    for (const [i, s] of this.bowl) {
      if (s.balls === 0) continue;
      if (!best || s.wickets > best.wickets || (s.wickets === best.wickets && s.runs < best.runs)) best = { idx: i, ...s };
    }
    return best;
  }
}

export const oversFromBalls = (balls) => `${Math.floor(balls / 6)}.${balls % 6}`;

// "caught b Whitlock", "lbw b Whitlock", "run out", ...
export function dismissalText(out, bowlerName = '') {
  if (!out) return 'not out';
  const b = bowlerName ? ` b ${bowlerName}` : '';
  switch (out.how) {
    case 'bowled': return `b ${bowlerName}`.trim();
    case 'lbw': return `lbw${b}`;
    case 'caught': return `c${b}`;
    case 'caught behind': return `c †wk${b}`;
    case 'stumped': return `st †wk${b}`;
    case 'run out': return 'run out';
    default: return 'out';
  }
}
