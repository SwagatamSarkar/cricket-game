// v8.0.3: who reacts how after a dismissal. Pure choices only; the poses live in src/players/animation.js.
// Visual only: callers pass a visual random source (never the sim's `rand`), so replays and balance are untouched.

const pick = (items, weights, rnd) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

// ---------------------------------------------------------------- the dismissed batter
export const BATTER_MOODS = ['default', 'dejected', 'angry', 'stunned', 'sporting'];

/** How the batter takes it. Depends on the dismissal, his score and the match; never the same twice running (`last`). */
export function batterMood({ how = 'bowled', runs = 0, balls = 0, chasing = false, rr = 0, rnd = Math.random, last = null } = {}) {
  const duck = runs === 0, big = runs >= 30, set = balls >= 15;
  const w = {
    default: 2,
    dejected: 1.6 + (duck ? 1.6 : 0) + (chasing && rr > 9 ? 1 : 0),
    angry: 0.8 + (how === 'bowled' || how === 'hit wicket' ? 0.7 : 0) + (how === 'caught' && !big ? 0.7 : 0) + (set && !big ? 0.8 : 0) - (big ? 0.6 : 0),
    stunned: 0.6 + (how === 'lbw' ? 1.8 : 0) + (how === 'bowled' ? 0.8 : 0) + (how === 'stumped' ? 0.6 : 0),
    sporting: 0.5 + (big ? 2.4 : 0) + (runs >= 50 ? 1.5 : 0) - (duck ? 0.4 : 0),
  };
  const items = BATTER_MOODS;
  const weights = items.map((m) => Math.max(0.05, w[m]) * (m === last ? 0.12 : 1));
  return pick(items, weights, rnd);
}

/** The walk off: raising the bat to the crowd after a good score, a slow shuffle when stunned, otherwise head down. */
export function walkStyle(mood, runs, rnd = Math.random) {
  if (runs >= 50 && mood !== 'angry') return 'bat';
  if (mood === 'stunned') return rnd() < 0.5 ? 'slow' : 'look';
  // v8.2: a few ways to leave: head down, a glance back at the stumps, or a brisk stride
  const r = rnd();
  if (mood === 'angry') return r < 0.55 ? 'brisk' : 'down';
  return r < 0.5 ? 'down' : r < 0.8 ? 'look' : 'brisk';
}

// ---------------------------------------------------------------- the fielding side
/** The mode a fielder goes into for a wicket. `close` = within a few metres of the bat (slips, short leg, keeper). */
export function fielderWicketMode({ how = 'bowled', role = 'field', close = false, appealed = false, rnd = Math.random, last = null } = {}) {
  if (appealed) return 'appeal'; // lbw and stumping: the appeal comes first (the rig turns it into the celebration)
  const items = ['cheer', 'pump', 'clap'];
  const w = [
    role === 'keeper' ? 1.4 : 1.6,
    close ? 2.2 : 1,
    close ? 1.2 : 1.8 + (how === 'caught' ? 0.4 : 0),
  ];
  const weights = items.map((m, i) => w[i] * (m === last ? 0.4 : 1));
  return pick(items, weights, rnd);
}

/** v8.2: the celebration a fielder uses for this wicket: his own signature is only the favourite, not the only choice. */
export function cheerVariant({ own = 'arms', rnd = Math.random, last = null } = {}) {
  const items = ['arms', 'fist', 'sky', 'point', 'jump'];
  const weights = items.map((m) => (m === own ? 2 : 1) * (m === last ? 0.3 : 1));
  return pick(items, weights, rnd);
}

/** v8.2: a boundary against the fielding side: most of them do something (or nothing) different each time. null = carries on. */
export function fielderBoundaryMode({ runs = 4, close = false, role = 'field', rnd = Math.random, last = null } = {}) {
  if (rnd() < (close ? 0.3 : 0.45)) return null;
  const items = ['hips', 'shrug', 'groan', 'clap'];
  const w = [2, 1.6, runs >= 6 ? 1.2 : 0.5, runs >= 6 ? 1 : 0.4];
  if (role === 'keeper') w[0] += 0.6;
  const weights = items.map((m, i) => w[i] * (m === last ? 0.25 : 1));
  return pick(items, weights, rnd);
}

/** v8.2: how a near miss or a dropped catch shows: hands on head, a shrug or hands on hips. */
export function groanKind({ rnd = Math.random } = {}) {
  const r = rnd();
  return r < 0.5 ? 'groan' : r < 0.78 ? 'shrug' : 'hips';
}

/** v8.2: seconds before a fielder reacts, so a group does not move as one (livelier close ones are quicker). */
export const reactDelay = (close = false, rnd = Math.random) => (close ? 0.05 : 0.15) + rnd() * (close ? 0.4 : 0.8);

/** v8.2: the batter after his own boundary: mostly nothing, sometimes a raised bat. */
export function batterBoundaryReaction({ runs = 4, rnd = Math.random } = {}) {
  return rnd() < (runs >= 6 ? 0.35 : 0.12) ? 'milestone' : null;
}

/** The bowler's celebration. His own signature (`celebration`) is the favourite; the kind of wicket tilts the rest. */
export function bowlerWicketStyle({ celebration = 'arms', how = 'bowled', rnd = Math.random, last = null } = {}) {
  const items = ['fist', 'arms', 'sky', 'point', 'roar', 'clap', 'appeal'];
  const w = { fist: 1, arms: 1, sky: 1, point: 0.8, roar: 1, clap: 0.7, appeal: how === 'lbw' || how === 'caught behind' ? 1.6 : 0.15 };
  w[celebration] = (w[celebration] || 1) + 1.1;
  if (how === 'bowled' || how === 'hit wicket') w.roar += 1.6;
  if (how === 'caught') w.point += 1.2;
  if (how === 'stumped') w.clap += 0.8;
  const lastList = Array.isArray(last) ? last : [last];
  const weights = items.map((m) => w[m] * (lastList[0] === m ? 0.1 : lastList.includes(m) ? 0.4 : 1));
  return pick(items, weights, rnd);
}

/**
 * Near misses: who groans when the batter is beaten or a catch goes down. Returns indices into `dist` (distance of each fielder
 * from the batter), nearest first, at most `max`, and none at all some of the time.
 */
export function groanCrew(dist, { rnd = Math.random, chance = 0.55, max = 3, within = 12 } = {}) {
  if (rnd() > chance) return [];
  return dist.map((d, i) => [d, i]).filter(([d]) => d <= within).sort((a, b) => a[0] - b[0]).slice(0, max).map(([, i]) => i);
}
