// v9.0: share links and the daily match. Pure: no DOM, no globals except what is imported.
// A share link holds the match setup and the seed, nothing else (no results, no settings such as pace or DRS), and the build it was made on.
// It opens the setup screen pre-filled; the player still presses Play. A seed only repeats within one build, so a link made on another build says so.
import { mulberry32, toSeed } from '../core/rng.js';
import { TEAMS, currentTeamId, leagueOf, teamById } from '../players/teams.js';
import { DEFAULT_VENUE, VENUES, venueById } from '../stadium/venues.js';
import { TIMES, normalizeWeather } from '../weather/weather.js';
import { DIFFICULTIES } from '../match/match.js';

export const SHARE_KEY = 'share';
const OVERS = [2, 5, 10, 20];
const DAILY_OVERS = [5, 10];

/** Local calendar date as YYYY-MM-DD. */
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The daily match: the same date and build always give the same sides, ground, overs, time and seed. International sides only. */
export function dailyMatch(date, build) {
  const seed = toSeed(`daily:${date}:${build}`);
  const r = mulberry32(seed);
  const a = Math.floor(r() * TEAMS.length);
  let b = Math.floor(r() * (TEAMS.length - 1));
  if (b >= a) b += 1;
  const venue = VENUES[Math.floor(r() * VENUES.length)];
  const overs = DAILY_OVERS[Math.floor(r() * DAILY_OVERS.length)];
  return { date, seed, setup: { user: TEAMS[a].id, opp: TEAMS[b].id, venue: venue.id, overs, difficulty: 'medium', time: venue.defaultTime, weather: 'clear' } };
}

/** Keep only known values; anything else falls back so a hand-edited link cannot break the menu. Returns null when the sides are unusable. */
export function cleanSetup(s) {
  if (!s) return null;
  const user = currentTeamId(s.user), opp = currentTeamId(s.opp);
  if (!teamById(user) || !teamById(opp) || user === opp || leagueOf(user) !== leagueOf(opp)) return null;
  const v = venueById(s.venue);
  return {
    user, opp, league: leagueOf(user),
    venue: v ? v.id : s.venue === 'random' ? 'random' : DEFAULT_VENUE,
    overs: OVERS.includes(Number(s.overs)) ? Number(s.overs) : 5,
    difficulty: DIFFICULTIES[s.difficulty] ? s.difficulty : 'medium',
    time: TIMES.includes(s.time) ? s.time : v ? v.defaultTime : 'day',
    weather: normalizeWeather(s.weather, v ? v.weather : undefined),
  };
}

/** The part of a link after the address: "#share=1&u=IND&o=AUS&g=mumbai&ov=5&d=medium&t=day&w=clear&s=123&b=9.0.0". */
export function makeShareHash({ setup, seed, build }) {
  const p = new URLSearchParams({ [SHARE_KEY]: '1', u: setup.user, o: setup.opp, g: setup.venue, ov: String(setup.overs), d: setup.difficulty, t: setup.time, w: setup.weather, s: String(toSeed(seed)), b: build });
  return `#${p.toString()}`;
}

/** { ok: true, setup, seed, build } or { ok: false }. Takes a full URL, a hash, or just the part after "#". Never throws. */
export function readShare(text) {
  try {
    const raw = String(text || '').trim();
    const i = raw.indexOf('#');
    const p = new URLSearchParams(i >= 0 ? raw.slice(i + 1) : raw.replace(/^[?#]/, ''));
    if (p.get(SHARE_KEY) !== '1') return { ok: false };
    const setup = cleanSetup({ user: p.get('u'), opp: p.get('o'), venue: p.get('g'), overs: p.get('ov'), difficulty: p.get('d'), time: p.get('t'), weather: p.get('w') });
    const s = p.get('s');
    if (!setup || s == null || !/^\d{1,10}$/.test(s)) return { ok: false };
    return { ok: true, setup, seed: Number(s) >>> 0, build: String(p.get('b') || '').slice(0, 24) };
  } catch { return { ok: false }; }
}

/** A line for the setup screen when a link or the daily match is loaded; warns when the build differs. */
export function shareNote({ kind, date, seed, build }, currentBuild) {
  const head = kind === 'daily' ? `Daily match ${date}` : 'Shared match';
  const warn = build && build !== currentBuild ? ` · made on ${build}, you have ${currentBuild}: the same seed may play differently` : '';
  return `${head} · seed ${seed}${warn}`;
}

