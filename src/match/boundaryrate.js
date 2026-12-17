// v8.34: Sego's own boundary rate. Pure.
// Counts the legal balls the user batted in a real match (not simmed, not the nets, not a challenge, not a replay) and how many went for
// four or six off the bat. The record keeps the two totals; the rate is bounds / faced. It replaces the old 15 to 20% target in the docs.

export const newTally = () => ({ faced: 0, bounds: 0 });

/** A legal ball is anything but a wide or a no-ball (byes and leg byes are legal balls and count as faced). */
export const isLegalBall = (o) => !!o && o.extra !== 'wide' && o.extra !== 'noball';
/** A boundary is four or six off the bat on a legal ball. */
export const isBoundary = (o) => isLegalBall(o) && !o.extra && (o.runs === 4 || o.runs === 6);

/** Add one finished delivery `o` ({ runs, extra }) to `tally` when it counts. `ctx` = { userBatting, simming, practice, challenge, replaying }. Returns the tally. */
export function countBall(tally, o, ctx = {}) {
  if (!ctx.userBatting || ctx.simming || ctx.practice || ctx.challenge || ctx.replaying || !isLegalBall(o)) return tally;
  tally.faced += 1;
  if (isBoundary(o)) tally.bounds += 1;
  return tally;
}

/** Boundaries per legal ball, 0 to 1, or null when no ball has been faced. */
export const boundaryRate = (rec) => (rec && rec.faced > 0 ? rec.bounds / rec.faced : null);

/** Below this many balls the rate is shown, but marked as early. */
export const SETTLED_BALLS = 120;

/** The line for the record panel, or '' when there is nothing to show yet. */
export function rateText(rec) {
  const r = boundaryRate(rec);
  if (r == null) return '';
  const pct = (r * 100).toFixed(1).replace(/\.0$/, '');
  return `${pct}% of ${rec.faced} legal ball${rec.faced === 1 ? '' : 's'}${rec.faced < SETTLED_BALLS ? ' (early: it settles after about 120)' : ''}`;
}
