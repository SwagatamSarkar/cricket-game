// v7.3, pure: the break between overs. What the summary card shows and when it is due.
export const OVER_BREAK_SECONDS = 4;

/** The deliveries of the over that has just finished: walk back through the history until `perOver` legal balls are collected. */
export function lastOverEntries(history, perOver = 6) {
  const out = [];
  let legal = 0;
  for (let i = history.length - 1; i >= 0 && legal < perOver; i--) {
    out.unshift(history[i]);
    if (history[i].legal) legal++;
  }
  return out;
}

export function overSummary(entries) {
  let runs = 0, wickets = 0;
  for (const e of entries) { runs += e.runs || 0; if (e.wicket) wickets++; }
  const maiden = entries.length > 0 && runs === 0 && entries.every((e) => !e.extra || e.extra === 'bye' || e.extra === 'legbye') ;
  return { labels: entries.map((e) => e.label), runs, wickets, maiden: maiden && wickets === 0 };
}

/** Due when an over has just been completed, the innings goes on, it is not the nets, and this over has not had its break yet. */
export function overBreakDue({ legalBalls, perOver, inningsOver, practice, shownFor }) {
  return !practice && !inningsOver && legalBalls > 0 && legalBalls % perOver === 0 && shownFor !== legalBalls;
}

/** Fraction of the break left (1 to 0), for the countdown bar. */
export const breakLeft = (t, total = OVER_BREAK_SECONDS) => Math.max(0, Math.min(1, 1 - t / total));
