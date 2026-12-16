// v8.8, pure: the match-day banner, the recent-results list and the menu camera orbit. No DOM, no randomness.

/** Lines for the home banner. `venue` may be null (a random ground); `weatherLabel` is already a display string. */
export function bannerModel({ userName, oppName, venue, time, weatherLabel, overs }) {
  const where = venue ? `${venue.name}, ${venue.city}` : 'A ground picked at random';
  const bits = [`${overs} overs`, time ? time[0].toUpperCase() + time.slice(1) : '', weatherLabel && weatherLabel !== 'Clear' ? weatherLabel : ''].filter(Boolean);
  return { title: `${userName} v ${oppName}`, where, sub: bits.join(' · ') };
}

/** Recent results as display rows, newest first; `nameOf(id)` and `cityOf(id)` turn ids into text. Max `n` rows. */
export function recentRows(recent, { nameOf = (x) => x, cityOf = () => '', n = 5 } = {}) {
  const out = [];
  for (const e of Array.isArray(recent) ? recent : []) {
    if (!e || !['won', 'lost', 'tied'].includes(e.outcome)) continue;
    const score = Number.isFinite(e.userRuns) && Number.isFinite(e.oppRuns) ? `${e.userRuns}-${e.oppRuns}` : '';
    const where = e.venue ? cityOf(e.venue) : '';
    out.push({ outcome: e.outcome, letter: e.outcome === 'won' ? 'W' : e.outcome === 'lost' ? 'L' : 'T', text: `v ${e.opp ? nameOf(e.opp) : 'unknown'}`, score, where, overs: e.overs || null });
    if (out.length >= n) break;
  }
  return out;
}

/** Camera position for the menu backdrop at time `t` seconds: a slow orbit with a gentle rise and fall.
 *  Reduced motion holds one steady angle. */
export function menuOrbit(t, { reduced = false } = {}) {
  if (reduced) return { x: 0, y: 12, z: 40 };
  const a = t * 0.07, r = 38 + Math.sin(t * 0.05) * 4;
  return { x: Math.sin(a) * r, y: 12 + Math.sin(t * 0.09) * 3, z: Math.cos(a) * r + 2 };
}
