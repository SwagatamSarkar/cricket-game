// v8.4, pure: broadcast graphics. Decides which card to show and what it says; main.js draws it in the lower-third strip.
// Nothing here touches the sim, a random number or the clock, so replays and determinism are unaffected.

export const GFX_SETTINGS = ['on', 'off'];
export const normalizeGfx = (v) => (v === 'off' ? 'off' : 'on');
export const GFX_LABEL = { on: 'On', off: 'Off' };

export const BAT_MILESTONES = [50, 100, 150, 200];
const BAT_WORD = { 50: 'FIFTY', 100: 'CENTURY', 150: '150', 200: 'DOUBLE CENTURY' };

/** The batter milestone (50, 100, ...) passed by a score going from `before` to `after`, or 0. */
export function batMilestone(before, after) {
  let hit = 0;
  for (const m of BAT_MILESTONES) if (before < m && after >= m) hit = m;
  return hit;
}

/** The bowler milestone (3 or 5 wickets) reached when a bowler's tally goes from `before` to `after`, or 0. */
export function bowlMilestone(before, after) {
  if (before < 5 && after >= 5) return 5;
  if (before < 3 && after >= 3) return 3;
  return 0;
}

/** Counts wickets in a row for each bowler across his legal balls. A wide or no ball does not break a run; a run out is not his. */
export class HatTrick {
  constructor() { this.reset(); }
  reset() { this.run = new Map(); }
  /** After each ball. Returns the bowler's current run of wickets (3 = hat-trick); 0 after a ball that broke it. */
  ball({ bowler, legal = true, credit = false }) {
    if (!legal) return this.run.get(bowler) || 0;
    const n = credit ? (this.run.get(bowler) || 0) + 1 : 0;
    this.run.set(bowler, n);
    return n;
  }
}

export const strikeRate = (runs, balls) => (balls > 0 ? Math.round((runs / balls) * 1000) / 10 : 0);
export const economy = (runs, balls) => (balls > 0 ? Math.round((runs / balls) * 60) / 10 : 0);

/** A projected total at the current run rate, or 0 when it is too early or the innings is a chase. */
export function projectedScore(runs, legalBalls, maxBalls, minBalls = 6) {
  if (legalBalls < minBalls || maxBalls <= 0) return 0;
  return Math.round((runs / legalBalls) * maxBalls);
}

// Each card: { cls, k, t, s, chips: [[label, value], ...] }. `cls` picks the colour in index.html (wicket, milestone, bat, bowl).

export function wicketCard({ score, wickets, name, runs, balls, fours = 0, sixes = 0, how = '', stand = null, overs = '' }) {
  const chips = [['SR', strikeRate(runs, balls)]];
  if (fours || sixes) chips.push(['4s / 6s', `${fours} / ${sixes}`]);
  if (stand && stand.runs > 0) chips.push(['Stand', `${stand.runs} (${stand.balls})`]);
  return { cls: 'wicket', k: `Wicket · ${score}/${wickets}${overs ? ` · ${overs} ov` : ''}`, t: `${name} ${runs} (${balls})`, s: how, chips };
}

export function batMilestoneCard({ m, name, runs, balls, fours = 0, sixes = 0, team = '' }) {
  return {
    cls: 'milestone', k: `${BAT_WORD[m] || m}${team ? ` · ${team}` : ''}`, t: `${name} ${runs} off ${balls}`, s: `${fours} fours · ${sixes} sixes`,
    chips: [['SR', strikeRate(runs, balls)]],
  };
}

export function bowlMilestoneCard({ m, name, wickets, runs, balls, overs = '' }) {
  return {
    cls: 'milestone', k: m >= 5 ? 'Five-wicket haul' : 'Three wickets', t: `${name} ${wickets}-${runs}`, s: `${overs || ''}${overs ? ' overs' : ''}`.trim(),
    chips: [['Econ', economy(runs, balls)]],
  };
}

export function hatTrickCard({ name }) {
  return { cls: 'milestone', k: 'Hat-trick!', t: name, s: 'three wickets in three balls', chips: [] };
}

export function batterIntroCard({ name, bat, power, role = '', style = '', runs = 0, balls = 0, left = false }) {
  const chips = [['BAT', bat], ['PWR', power]];
  if (balls > 0) chips.push(['So far', `${runs} (${balls})`]);
  return { cls: 'bat', k: balls > 0 ? 'Back on strike' : 'New batter', t: name, s: [left ? 'Left-hander' : '', role === 'keeper' ? 'Wicketkeeper' : '', style].filter(Boolean).join(' · '), chips };
}

export function bowlerIntroCard({ name, type = '', bowl, specialty = '', wickets = 0, runs = 0, balls = 0, overs = '' }) {
  const chips = [['BWL', bowl]];
  if (balls > 0) chips.push(['Figures', `${wickets}-${runs} (${overs})`]);
  return { cls: 'bowl', k: balls > 0 ? 'Back into the attack' : 'New bowler', t: name, s: [type, specialty].filter(Boolean).join(' · '), chips };
}
