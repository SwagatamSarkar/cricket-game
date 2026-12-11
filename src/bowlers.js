// v6, pure: choosing who bowls each over, with per-bowler over limits.
//
// Real-style limit: no bowler may bowl more than ceil(overs / 5) overs, and nobody bowls two overs in a
// row. Every squad has a five-man attack, so the limits always add up to enough overs. If a sequence of
// choices ever leaves nobody eligible (e.g. the last over with only the previous bowler left), the
// consecutive-over rule is relaxed first, then the over limit, so the match can never get stuck.

export const maxOversPer = (matchOvers) => Math.max(1, Math.ceil((matchOvers || 1) / 5));

// attack: [{ bowl, type, ... }] best first. oversBowled: overs already started per bowler (same order).
// last: index of the bowler who bowled the previous over, or -1.
// Returns [{ idx, overs, max, available, reason }].
export function bowlerOptions({ attack, oversBowled, last = -1, matchOvers }) {
  const max = maxOversPer(matchOvers);
  const rows = attack.map((_, idx) => {
    const overs = oversBowled[idx] || 0;
    const spent = overs >= max;
    const resting = idx === last;
    return { idx, overs, max, available: !spent && !resting, reason: spent ? 'quota used' : resting ? 'bowled last over' : null };
  });
  if (rows.some((r) => r.available)) return rows;
  // relax: allow the previous bowler again if he has overs left
  for (const r of rows) if (r.overs < max) { r.available = true; r.reason = null; }
  if (rows.some((r) => r.available)) return rows;
  for (const r of rows) { r.available = true; r.reason = null; } // last resort: ignore the limit
  return rows;
}

// The AI's choice: the best-rated available bowler, ties broken by fewer overs, then by order.
export function aiPickBowler({ attack, options }) {
  const avail = options.filter((o) => o.available);
  avail.sort((a, b) => (attack[b.idx].bowl ?? 0) - (attack[a.idx].bowl ?? 0) || a.overs - b.overs || a.idx - b.idx);
  return avail.length ? avail[0].idx : 0;
}

// First available bowler (what the picker highlights, and what a skipped choice falls back to).
export function defaultPick({ attack, options }) {
  return aiPickBowler({ attack, options });
}

// True when `idx` may be chosen now.
export const canPick = (options, idx) => !!options[idx] && options[idx].available;
