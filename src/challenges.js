// v8.17: one-over challenges. Pure: the fixed list, pass/fail from the state of the over, and the saved progress.
// A challenge fixes the teams, ground, difficulty and seed, so a retry starts from the same setup (your inputs still change
// what happens next).
//
// Goals:
//   runs n        (bat)  score n off the over
//   boundaries n  (bat)  hit n fours or sixes
//   sixes n       (bat)  hit n sixes
//   defend n      (bowl) concede n or fewer
//   wickets n     (bowl) take n wickets
//   yorkers n     (bowl) land n legal yorkers
//   dots n        (bowl) bowl n dot balls

const c = (id, role, title, goal, difficulty, wickets, seed, extra) => Object.freeze({ id, role, title, goal, difficulty, wickets, seed, ...extra });

export const CHALLENGES = Object.freeze([
  c('bat-start', 'bat', 'Off the mark', { type: 'runs', n: 8 }, 'easy', 2, 8101, { user: 'IND', opp: 'NZL', venue: 'wellington', time: 'day' }),
  c('bat-rope', 'bat', 'Find the rope', { type: 'boundaries', n: 2 }, 'easy', 2, 8102, { user: 'AUS', opp: 'ENG', venue: 'sydney', time: 'day' }),
  c('bat-six', 'bat', 'Into the stands', { type: 'sixes', n: 1 }, 'medium', 2, 8103, { user: 'WIN', opp: 'PAK', venue: 'barbados', time: 'dusk' }),
  c('bat-fifteen', 'bat', 'Fifteen off the over', { type: 'runs', n: 15 }, 'medium', 2, 8104, { user: 'IND', opp: 'AUS', venue: 'mumbai', time: 'night' }),
  c('bat-heist', 'bat', 'Last-over heist', { type: 'runs', n: 18 }, 'hard', 1, 8105, { user: 'ENG', opp: 'RSA', venue: 'london', time: 'night' }),
  c('bowl-dots', 'bowl', 'Dot ball pressure', { type: 'dots', n: 2 }, 'easy', 10, 8201, { user: 'PAK', opp: 'SRI', venue: 'galle', time: 'day' }),
  c('bowl-yorkers', 'bowl', 'Two yorkers', { type: 'yorkers', n: 2 }, 'medium', 10, 8202, { user: 'SRI', opp: 'IND', venue: 'colombo', time: 'dusk' }),
  c('bowl-break', 'bowl', 'Breakthrough', { type: 'wickets', n: 1 }, 'medium', 10, 8203, { user: 'NZL', opp: 'ENG', venue: 'auckland', time: 'day' }),
  c('bowl-defend11', 'bowl', 'Defend eleven', { type: 'defend', n: 11 }, 'medium', 2, 8204, { user: 'RSA', opp: 'AUS', venue: 'capetown', time: 'dusk' }),
  c('bowl-defend7', 'bowl', 'Death over', { type: 'defend', n: 7 }, 'hard', 2, 8205, { user: 'IND', opp: 'ENG', venue: 'kolkata', time: 'night' }),
]);

export const challengeById = (id) => CHALLENGES.find((x) => x.id === id) || null;
export const nextChallenge = (id) => { const i = CHALLENGES.findIndex((x) => x.id === id); return i >= 0 && i + 1 < CHALLENGES.length ? CHALLENGES[i + 1] : null; };

/** The score the chasing side needs, or null for a goal with no target. */
export function challengeTarget(ch) {
  if (ch.goal.type === 'runs') return ch.goal.n;           // you chase
  if (ch.goal.type === 'defend') return ch.goal.n + 1;     // they chase
  return null;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function goalText(ch) {
  const { type, n } = ch.goal;
  const out = ch.wickets < 10 && ch.role === 'bat' ? ` before you lose ${plural(ch.wickets, 'wicket')}` : '';
  switch (type) {
    case 'runs': return `Score ${n} off the over${out}`;
    case 'boundaries': return `Hit ${plural(n, 'boundary').replace('boundarys', 'boundaries')} in the over${out}`;
    case 'sixes': return n === 1 ? `Hit a six in the over${out}` : `Hit ${n} sixes in the over${out}`;
    case 'defend': return `They need ${n + 1}. Concede ${n} or fewer`;
    case 'wickets': return n === 1 ? 'Take a wicket in the over' : `Take ${n} wickets in the over`;
    case 'yorkers': return `Land ${plural(n, 'yorker')} (no wides or no-balls)`;
    default: return `Bowl ${plural(n, 'dot ball')}`;
  }
}

/**
 * Where the over stands. `over` = { runs, wickets, legalBalls, fours, sixes, dots, yorkers }; wickets are those lost by the
 * batting side. Returns { status: 'live' | 'passed' | 'failed', have, text } where text is the HUD line.
 */
export function challengeState(ch, over, { balls = 6 } = {}) {
  const { type, n } = ch.goal;
  const left = Math.max(0, balls - over.legalBalls);
  const done = left === 0 || over.wickets >= ch.wickets;
  const have = type === 'runs' || type === 'defend' ? over.runs
    : type === 'boundaries' ? over.fours + over.sixes
      : type === 'sixes' ? over.sixes
        : type === 'wickets' ? over.wickets
          : type === 'yorkers' ? over.yorkers : over.dots;
  let status = 'live';
  if (type === 'defend') status = over.runs > n ? 'failed' : done ? 'passed' : 'live';
  else if (have >= n) status = 'passed';
  else if (done) status = 'failed';
  else if ((type === 'yorkers' || type === 'dots') && n - have > left) status = 'failed'; // one legal ball each: no longer possible
  const ballsText = plural(left, 'ball') + ' left';
  const text = type === 'runs' ? `Need ${Math.max(0, n - have)} from ${plural(left, 'ball')}`
    : type === 'defend' ? `They need ${Math.max(0, n + 1 - have)} from ${plural(left, 'ball')}`
      : `${ch.title} ${Math.min(have, n)}/${n} · ${ballsText}`;
  return { status, have, text };
}

// ---------------------------------------------------------------- progress
export const PROGRESS_KEY = 'cricket-challenges-v1';

/** { [id]: { tries, passed } } for known challenges only. `storage` is localStorage-like. Never throws. */
export function loadProgress(storage) {
  const out = {};
  try {
    const o = JSON.parse(storage.getItem(PROGRESS_KEY) || '{}');
    for (const ch of CHALLENGES) {
      const e = o && o[ch.id];
      if (e && Number.isFinite(e.tries)) out[ch.id] = { tries: Math.max(0, Math.floor(e.tries)), passed: !!e.passed };
    }
  } catch { /* corrupt or unavailable: start empty */ }
  return out;
}

/** A new progress object with one finished attempt added. A pass is never taken away. */
export function recordAttempt(progress, id, passed) {
  const e = progress[id] || { tries: 0, passed: false };
  return { ...progress, [id]: { tries: e.tries + 1, passed: e.passed || !!passed } };
}

export function saveProgress(storage, progress) {
  try { storage.setItem(PROGRESS_KEY, JSON.stringify(progress)); return true; } catch { return false; }
}
