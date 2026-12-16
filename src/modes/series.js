// v8.19: series mode. Pure: a best of 3 or 5 against one opponent, its score, and the saved series.
// The teams are fixed when the series starts; ground, overs and difficulty are chosen again before each match.
// Only a finished match is added, so a match left part way is played again from the toss.
// A tied match counts for neither side. The series ends as soon as the side behind cannot draw level.
import { teamById, leagueOf, currentTeamId } from '../players/teams.js';

export const SERIES_KEY = 'cricket-series-v1';
export const SERIES_LENGTHS = [3, 5];

const OUTCOMES = ['won', 'lost', 'tied'];
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const str = (v) => (typeof v === 'string' ? v : null);

export function newSeries({ user, opp, length = 3, id }) {
  const u = currentTeamId(user), o = currentTeamId(opp);
  if (!teamById(u) || !teamById(o) || u === o || leagueOf(u) !== leagueOf(o)) return null;
  return { id: String(id), user: u, opp: o, length: SERIES_LENGTHS.includes(length) ? length : 3, matches: [] };
}

/** { userWins, oppWins, ties, played, next, over, winner: 'user' | 'opp' | 'draw' | null } */
export function seriesState(s) {
  let userWins = 0, oppWins = 0, ties = 0;
  for (const m of s.matches) {
    if (m.outcome === 'won') userWins++;
    else if (m.outcome === 'lost') oppWins++;
    else ties++;
  }
  const played = s.matches.length, left = Math.max(0, s.length - played);
  const over = Math.abs(userWins - oppWins) > left || left === 0;
  const winner = !over ? null : userWins > oppWins ? 'user' : oppWins > userWins ? 'opp' : 'draw';
  return { userWins, oppWins, ties, played, next: over ? null : played + 1, over, winner };
}

function cleanMatch(m) {
  if (!m || !OUTCOMES.includes(m.outcome)) return null;
  return {
    outcome: m.outcome,
    userRuns: count(m.userRuns), userWickets: count(m.userWickets), oppRuns: count(m.oppRuns), oppWickets: count(m.oppWickets),
    overs: count(m.overs), difficulty: str(m.difficulty), venue: str(m.venue),
  };
}

/** The series with one finished match added; unchanged if it is already over or the result is unreadable. */
export function addMatch(s, result) {
  const m = cleanMatch(result);
  if (!m || seriesState(s).over) return s;
  return { ...s, matches: [...s.matches, m] };
}

/** A clean series, or null if `raw` is not one. Matches past the deciding one are dropped. */
export function normalizeSeries(raw) {
  if (!raw || typeof raw !== 'object' || !SERIES_LENGTHS.includes(raw.length) || !Array.isArray(raw.matches)) return null;
  const base = newSeries({ user: raw.user, opp: raw.opp, length: raw.length, id: str(raw.id) || 'series' });
  return base && raw.matches.reduce(addMatch, base);
}

/** One line for the score, e.g. "India lead 2-1", "Series level 1-1", "India win the series 3-1". */
export function scoreLine(s, names) {
  const st = seriesState(s);
  const hi = Math.max(st.userWins, st.oppWins), lo = Math.min(st.userWins, st.oppWins);
  const ties = st.ties ? ` (${st.ties} tied)` : '';
  if (st.userWins === st.oppWins) return `Series ${st.over ? 'drawn' : 'level'} ${hi}-${lo}${ties}`;
  const who = st.userWins > st.oppWins ? names.user : names.opp;
  return `${who} ${st.over ? 'win the series' : 'lead'} ${hi}-${lo}${ties}`;
}

export function loadSeries(storage) {
  try { return normalizeSeries(JSON.parse(storage.getItem(SERIES_KEY) || 'null')); } catch { return null; }
}
/** Saves the series, or removes it when `s` is null. */
export function saveSeries(storage, s) {
  try {
    if (s) storage.setItem(SERIES_KEY, JSON.stringify(s)); else storage.removeItem(SERIES_KEY);
    return true;
  } catch { return false; }
}
