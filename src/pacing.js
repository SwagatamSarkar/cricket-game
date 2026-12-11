// v6.6.2, pure: pace between balls. Quick is the old v6.4 to v6.6 timing; Normal (default) and Relaxed leave more time
// to watch the field after a hit and a longer break between overs.
export const PACES = ['quick', 'normal', 'relaxed', 'broadcast'];
export const PACE_LABEL = { quick: 'Quick', normal: 'Normal', relaxed: 'Relaxed', broadcast: 'Broadcast' };
export const normalizePace = (v) => (PACES.includes(v) ? v : 'normal');
// result: seconds the result banner stays before the next ball is set up; over: extra seconds when the over has just
// ended; runup: multiplier on the bowler's run-up.
// v8.2: `ritual` is the pause before the run-up (the bowler at his mark, the batter settling); Normal was 3.3 s and felt rushed.
const TABLE = {
  quick: { result: 2.3, over: 0, runup: 1, ritual: 0 },
  normal: { result: 3.6, over: 2.2, runup: 1.15, ritual: 1.3 },
  relaxed: { result: 4.6, over: 3.4, runup: 1.3, ritual: 2.0 },
  broadcast: { result: 5.6, over: 4.4, runup: 1.4, ritual: 2.8 },
};
export const resultTime = (pace, { endOfOver = false } = {}) => { const p = TABLE[normalizePace(pace)]; return p.result + (endOfOver ? p.over : 0); };
export const runupScale = (pace) => TABLE[normalizePace(pace)].runup;
// After a long hit the camera is far from the batter; the next run-up waits (up to this long) until it is back within
// this distance of the home view, so the next ball is never delivered while the camera is still travelling.
export const CAMERA_SETTLE_MAX = 1.2;
export const CAMERA_SETTLE_DIST = 1.2;

/** v8.2: extra seconds the result holds for what just happened (Quick adds nothing; the slower paces scale it up). */
export function momentExtra(pace, { wicket = false, runs = 0, milestone = false, tense = false } = {}) {
  const p = normalizePace(pace);
  const k = p === 'quick' ? 0 : p === 'normal' ? 1 : p === 'relaxed' ? 1.3 : 1.6;
  const e = (wicket ? 1.2 : 0) + (milestone ? 1.0 : 0) + (runs >= 6 ? 0.7 : runs >= 4 ? 0.35 : 0) + (tense ? 0.3 : 0);
  return e * k;
}
/**
 * The pause before the bowler runs in. `jitter` (0..1) must be deterministic because the sim's timeline depends on it: derive
 * it with `jitterOf` from the ball number. A new over, a new batter and a tense moment get a longer settle.
 */
export function ritualTime(pace, { newOver = false, newBatter = false, tense = false, jitter = 0.5 } = {}) {
  const base = TABLE[normalizePace(pace)].ritual;
  if (base <= 0) return 0;
  const u = base / 1.3;
  return base * (0.8 + 0.4 * jitter) + (newOver ? 0.4 : 0) * u + (newBatter ? 0.5 : 0) * u + (tense ? 0.4 : 0) * u;
}
/** A deterministic 0..1 from small integers (ball count, runs, wickets). */
export const jitterOf = (...n) => { let h = 2166136261; for (const v of n) { h ^= (v | 0) + 0x9e3779b9; h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
