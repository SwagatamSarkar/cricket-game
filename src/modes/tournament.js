// v8.33: tournaments. Pure (no DOM, no game state): a World Cup style cup and single-table franchise leagues.
//
// Only the inputs are saved: the setup, the seed and the results of the user's own matches. Everything else
// (the draw, every other side's result, the tables, the later stages) is worked out again from them, so a saved
// tournament cannot drift from its rules. Other sides' matches are resolved here from team ratings, each from its own
// seeded stream (forkRng on the tournament seed and the fixture id), never from the match's `rand`, so the result of a
// fixture does not depend on the order things were played in.
//
// A cup is held in one host country (chosen when it starts): its matches are spread over that country's grounds, the
// semi-finals and final going to the biggest. A league plays at each franchise's home ground.
// Cup (16 sides): four groups of four, the top two of each go to a Super stage of two groups of four, the top two of each
// of those play the semi-finals, then the final. League (8 or 10 sides): one table, the top four play semi-finals and a
// final. Points: 2 for a win, 1 each for a tie (a knockout tie goes to a super over). Net run rate breaks level points.
import { forkRng, toSeed } from '../core/rng.js';
import { TEAMS, teamById, teamsOf, leagueOf, homeGroundOf, currentTeamId } from '../players/teams.js';
import { VENUES, venueById } from '../stadium/venues.js';
import { homeTeamFor } from '../stadium/crowd.js';

export const TOURNAMENT_KEY = 'cricket-tournament-v1';
export const CUP_SIZE = 16;
export const POINTS = { win: 2, tie: 1 };
export const OVERS_CHOICES = [2, 5, 10, 20];

/** Invented names. The cup is international; a league names its own competition. */
export const CUP_NAME = 'Prime Time World Cup';
export const LEAGUE_COMPETITION = {
  ipl: 'Prime Time Premier League', aus: 'Prime Time Southern Cup', eng: 'Prime Time County Cup',
  car: 'Prime Time Caribbean Cup', saf: 'Prime Time Rainbow Cup', nzl: 'Prime Time Pacific Cup',
};
const STAGES = { cup: ['groups', 'super', 'semis', 'final'], league: ['league', 'semis', 'final'] };
export const STAGE_LABEL = { groups: 'Group stage', super: 'Super stage', league: 'League stage', semis: 'Semi-finals', final: 'Final' };
const KNOCKOUT = ['semis', 'final'];
const GROUP_NAMES = ['A', 'B', 'C', 'D'];

// The ten original internationals have no home ground in teams.js; a tournament gives them one (the menu does not).
const HOSTS = { IND: 'mumbai', AUS: 'melbourne', ENG: 'london', PAK: 'lahore', RSA: 'johannesburg', NZL: 'christchurch', SRI: 'colombo', BAN: 'dhaka', WIN: 'barbados', AFG: 'dubai' };
export const homeOf = (id) => homeGroundOf(id) || HOSTS[id] || null;
const LEAGUE_FINAL = { ipl: 'ahmedabad' };

// ---------------------------------------------------------------- host countries
const CARIBBEAN = ['Barbados', 'Jamaica', 'Trinidad and Tobago', 'Guyana', 'Saint Lucia', 'Antigua and Barbuda', 'Saint Kitts and Nevis', 'Saint Vincent'];
const SIZE_RANK = { huge: 0, large: 1, medium: 2, small: 3 };
/** The grounds a host name stands for ('West Indies' is the Caribbean grounds together). */
const groundsOf = (host) => VENUES.filter((v) => (host === 'West Indies' ? CARIBBEAN.includes(v.country) : v.country === host));
/** Hosts a cup can have: a country (or the West Indies) with at least three grounds, so a cup is never played on one or two. */
export const CUP_HOSTS = [...new Set(VENUES.map((v) => (CARIBBEAN.includes(v.country) ? 'West Indies' : v.country)))].filter((h) => groundsOf(h).length >= 3).sort();
export const DEFAULT_HOST = 'India';
/** The side a ground's crowd supports, if any: a country's own team, or the West Indies for the Caribbean grounds. */
export const sideAtGround = (venueId) => { const v = venueById(venueId); return v ? homeTeamFor(v.country) : null; };

/** Spreads fixtures over the host's grounds: evenly for the group and Super stages, the biggest grounds for the knockouts. */
function allocateCupGrounds(t, stage, fixtures) {
  if (t.kind !== 'cup') return fixtures;
  const rng = forkRng(t.seed, `grounds:${stage}`);
  const pool = groundsOf(t.host);
  const bySize = [...pool].sort((a, b) => SIZE_RANK[a.stadium.capacity] - SIZE_RANK[b.stadium.capacity] || a.id.localeCompare(b.id));
  if (KNOCKOUT.includes(stage)) {
    // semi-finals on the two biggest grounds, the final on the biggest
    const picks = stage === 'final' ? [bySize[0]] : bySize.slice(0, 2);
    fixtures.forEach((f, i) => { f.venue = picks[i % picks.length].id; });
    return fixtures;
  }
  let order = [];
  fixtures.forEach((f) => {
    if (!order.length) order = shuffled(pool.map((v) => v.id), rng);
    f.venue = order.pop();
  });
  return fixtures;
}

const str = (v) => (typeof v === 'string' ? v : null);
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------- the field and the draw
/** The sixteen sides of the cup: the sixteen highest rated, with the user's side taking the last place if it is not one of them. */
export function cupField(user) {
  const ranked = [...TEAMS].map((t, i) => ({ t, i })).sort((a, b) => b.t.strength - a.t.strength || a.i - b.i).map((x) => x.t.id);
  const field = ranked.slice(0, CUP_SIZE);
  const u = currentTeamId(user);
  if (u && ranked.includes(u) && !field.includes(u)) field[CUP_SIZE - 1] = u;
  return field;
}
/** The sides left out of a cup the user's side is in: they are the field of a later qualifier. */
export const cupLeftOut = (user) => TEAMS.map((t) => t.id).filter((id) => !cupField(user).includes(id));

function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Four pots by rating (best four first), one side from each pot per group. */
export function drawGroups(field, seed) {
  const rng = forkRng(seed, 'draw');
  const rank = (id) => teamById(id).strength;
  const sorted = [...field].sort((a, b) => rank(b) - rank(a) || field.indexOf(a) - field.indexOf(b));
  const pots = [0, 1, 2, 3].map((p) => shuffled(sorted.slice(p * 4, p * 4 + 4), rng));
  return Object.fromEntries(GROUP_NAMES.map((g, i) => [g, pots.map((pot) => pot[i])]));
}

// ---------------------------------------------------------------- fixtures
/** Circle method: every side meets every other once. Returns rounds of [home, away] pairs (the sides must be an even number). */
export function roundRobin(ids) {
  const n = ids.length, rest = ids.slice(1), rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const row = [ids[0], ...rest];
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = row[i], b = row[n - 1 - i];
      pairs.push((i === 0 ? r % 2 === 0 : i % 2 === 0) ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    rest.unshift(rest.pop());
  }
  return rounds;
}

function groundFor(t, stage, home, away) {
  if (t.kind === 'cup') return null; // filled in by allocateCupGrounds
  if (stage === 'final' && LEAGUE_FINAL[t.league]) return LEAGUE_FINAL[t.league];
  return homeOf(home) || homeOf(away);
}
function fixture(t, stage, group, round, n, home, away) {
  const id = `${stage}${group ? '-' + group : ''}-${round}-${n}`;
  return { id, stage, group, round, home, away, venue: groundFor(t, stage, home, away), result: null };
}
function stageFixtures(t, stage, groups) {
  const out = [];
  for (const [group, ids] of Object.entries(groups)) {
    roundRobin(ids).forEach((pairs, r) => pairs.forEach(([h, a], n) => out.push(fixture(t, stage, group === '_' ? null : group, r + 1, n + 1, h, a))));
  }
  out.sort((x, y) => x.round - y.round || (x.group || '').localeCompare(y.group || '') || x.id.localeCompare(y.id));
  return t.kind === 'cup' ? allocateCupGrounds(t, stage, out) : out;
}

// ---------------------------------------------------------------- results and tables
/** What the glue passes for the user's match, and what the resolver makes: { first, winner, runs: {id}, wkts: {id}, overs: {id}, superOver? }. */
export function cleanResult(r, f) {
  if (!r || typeof r !== 'object' || !f) return null;
  const ids = [f.home, f.away];
  const winner = r.winner === null || r.winner === undefined ? null : ids.includes(r.winner) ? r.winner : undefined;
  if (winner === undefined) return null;
  const pick = (m, d) => Object.fromEntries(ids.map((id) => [id, m && typeof m === 'object' ? num(m[id], d) : d]));
  const runs = pick(r.runs, 0), wkts = pick(r.wkts, 0), overs = pick(r.overs, 0);
  for (const id of ids) { runs[id] = Math.max(0, Math.floor(runs[id])); wkts[id] = clamp(Math.floor(wkts[id]), 0, 10); overs[id] = Math.max(0, Math.round(overs[id] * 100) / 100); }
  const first = ids.includes(r.first) ? r.first : f.home;
  return { first, winner, runs, wkts, overs, superOver: !!r.superOver };
}

function emptyRow(team) { return { team, played: 0, won: 0, lost: 0, tied: 0, points: 0, runsFor: 0, oversFor: 0, runsAgainst: 0, oversAgainst: 0, nrr: 0 }; }
/** Rows sorted best first for one table: points, then wins, then net run rate, then the order the sides were listed in. */
export function table(fixtures, ids) {
  const rows = new Map(ids.map((id) => [id, emptyRow(id)]));
  for (const f of fixtures) {
    const r = f.result;
    if (!r || !rows.has(f.home) || !rows.has(f.away)) continue;
    for (const [me, other] of [[f.home, f.away], [f.away, f.home]]) {
      const row = rows.get(me);
      row.played++;
      row.runsFor += r.runs[me]; row.oversFor += r.overs[me];
      row.runsAgainst += r.runs[other]; row.oversAgainst += r.overs[other];
      if (r.winner === me) { row.won++; row.points += POINTS.win; }
      else if (r.winner === other) row.lost++;
      else { row.tied++; row.points += POINTS.tie; }
    }
  }
  for (const row of rows.values()) row.nrr = (row.oversFor ? row.runsFor / row.oversFor : 0) - (row.oversAgainst ? row.runsAgainst / row.oversAgainst : 0);
  return [...rows.values()].sort((a, b) => b.points - a.points || b.won - a.won || b.nrr - a.nrr || ids.indexOf(a.team) - ids.indexOf(b.team));
}

// ---------------------------------------------------------------- the instant resolver
const RUNS_PER_OVER = 7.6;
const HOME_EDGE = 0.025;
const SPREAD = 0.2;      // standard deviation of one innings, as a share of an average score
const SKILL = 0.55;      // how far a rating gap moves an average score
const bell = (rng) => (rng() + rng() + rng() + rng() - 2) / 0.5774; // about N(0, 1)

/** One innings of potential: the runs a side would make with all its overs, against a bowling side. */
function potential(rng, overs, edge) {
  const mean = overs * RUNS_PER_OVER * (1 + SKILL * edge);
  return Math.round(clamp(mean * (1 + SPREAD * bell(rng)), overs * 3, overs * 14));
}
const wicketsFor = (rng, runs, overs) => clamp(Math.round(10 - (runs / (overs * RUNS_PER_OVER)) * 3 + (rng() - 0.5) * 4), 2, 10);

/**
 * Resolve one fixture from the two ratings. Pure and deterministic for the same rng stream.
 * `strength` is a map of team id to rating; a side at its home ground gets a small edge.
 */
export function resolveFixture(f, { strength, rng, overs = 20, needWinner = false }) {
  const atHome = (id) => (homeGroundOf(id) || HOSTS[id]) === f.venue || sideAtGround(f.venue) === id;
  const edgeOf = (me, other) => strength[me] - strength[other] + (atHome(me) && !atHome(other) ? HOME_EDGE : 0) - (atHome(other) && !atHome(me) ? HOME_EDGE : 0);
  const first = rng() < 0.5 ? f.home : f.away, second = first === f.home ? f.away : f.home;
  const target = potential(rng, overs, edgeOf(first, second));
  const chase = potential(rng, overs, edgeOf(second, first));
  const runs = { [first]: target }, wkts = { [first]: wicketsFor(rng, target, overs) }, overUsed = { [first]: overs };
  let winner;
  if (chase > target) {
    // the chase is won with overs to spare: the more it overshoots, the sooner it finished
    runs[second] = target + 1;
    overUsed[second] = Math.round(clamp(overs * (target + 1) / chase, overs * 0.4, overs - 0.1) * 100) / 100;
    wkts[second] = clamp(Math.round(wicketsFor(rng, chase, overs) * 0.7), 0, 9);
    winner = second;
  } else {
    runs[second] = chase; overUsed[second] = overs; wkts[second] = chase === target ? wicketsFor(rng, chase, overs) : 10;
    winner = chase === target ? null : first;
  }
  let superOver = false;
  if (!winner && needWinner) { winner = rng() < 0.5 + (edgeOf(first, second) * 0.5) ? first : second; superOver = true; }
  return { first, winner, runs, wkts, overs: overUsed, superOver };
}

// ---------------------------------------------------------------- the tournament
/** A new tournament, or null if the user's side cannot play in it. kind: 'cup' | 'league'. */
export function newTournament({ kind = 'cup', league = 'intl', host = DEFAULT_HOST, user, overs = 20, seed, id }) {
  const u = currentTeamId(user);
  if (!teamById(u)) return null;
  let teams, groups = null, name;
  if (kind === 'cup') {
    teams = cupField(u); name = CUP_NAME;
    if (!CUP_HOSTS.includes(host)) return null;
    if (!teams.includes(u)) return null;
  } else {
    if (!LEAGUE_COMPETITION[league] || leagueOf(u) !== league) return null;
    teams = teamsOf(league).map((t) => t.id); name = LEAGUE_COMPETITION[league];
    if (teams.length % 2) return null;
  }
  const t = { v: 1, id: String(id ?? seed), kind, league: kind === 'cup' ? 'intl' : league, host: kind === 'cup' ? host : null, name, user: u, overs: OVERS_CHOICES.includes(overs) ? overs : 20, seed: toSeed(seed), teams, groups, fixtures: [], userResults: [], done: false, champion: null };
  if (kind === 'cup') { t.groups = drawGroups(teams, t.seed); t.fixtures = stageFixtures(t, 'groups', t.groups); }
  else t.fixtures = stageFixtures(t, 'league', { _: teams });
  return settle(t);
}

export const stageOrder = (t) => STAGES[t.kind];
/** The stage being played: the latest one with fixtures. */
export const currentStage = (t) => t.fixtures.length ? t.fixtures[t.fixtures.length - 1].stage : stageOrder(t)[0];
export const fixturesOf = (t, stage) => t.fixtures.filter((f) => f.stage === stage);
/** The ids that a stage's table covers, per group ('_' when there is one table). */
function tablesOf(t, stage) {
  const fx = fixturesOf(t, stage), out = {};
  for (const f of fx) { const g = f.group || '_'; (out[g] ||= new Set()).add(f.home).add(f.away); }
  return Object.fromEntries(Object.entries(out).map(([g, set]) => [g, table(fx.filter((f) => (f.group || '_') === g), t.teams.filter((id) => set.has(id)))]));
}
/** { A: rows, B: rows, ... } for a stage, or { _: rows } for a league. */
export const tablesFor = (t, stage = currentStage(t)) => tablesOf(t, stage);

const unresolved = (t, stage) => fixturesOf(t, stage).filter((f) => !f.result);
export const isUserFixture = (t, f) => f.home === t.user || f.away === t.user;
/** The user's next fixture: the earliest unplayed one of the current stage, or null (out, or waiting for nothing). */
export function userFixture(t) {
  if (t.done) return null;
  return unresolved(t, currentStage(t)).filter((f) => isUserFixture(t, f)).sort((a, b) => a.round - b.round)[0] || null;
}

function winnerOf(f) { return f.result && f.result.winner; }
function openNextStage(t) {
  const order = stageOrder(t), cur = currentStage(t), tabs = tablesOf(t, cur);
  const top = (g, n) => tabs[g].slice(0, n).map((r) => r.team);
  let next = null;
  if (cur === 'groups') {
    const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((g) => top(g, 2));
    next = ['super', stageFixtures(t, 'super', { S1: [a[0], b[1], c[0], d[1]], S2: [b[0], a[1], d[0], c[1]] })];
  } else if (cur === 'super') {
    const [s1, s2] = [top('S1', 2), top('S2', 2)];
    next = ['semis', allocateCupGrounds(t, 'semis', [[s1[0], s2[1]], [s2[0], s1[1]]].map(([h, a], i) => fixture(t, 'semis', null, 1, i + 1, h, a)))];
  } else if (cur === 'league') {
    const q = top('_', 4);
    next = ['semis', [[q[0], q[3]], [q[1], q[2]]].map(([h, a], i) => fixture(t, 'semis', null, 1, i + 1, h, a))];
  } else if (cur === 'semis') {
    const [x, y] = fixturesOf(t, 'semis').map(winnerOf);
    next = ['final', allocateCupGrounds(t, 'final', [fixture(t, 'final', null, 1, 1, x, y)])];
  }
  if (!next || !order.includes(next[0])) return false;
  t.fixtures.push(...next[1]);
  return true;
}

function sim(t, f) {
  const strength = Object.fromEntries([f.home, f.away].map((id) => [id, teamById(id).strength]));
  f.result = cleanResult(resolveFixture(f, { strength, rng: forkRng(t.seed, `fx:${f.id}`), overs: t.overs, needWinner: KNOCKOUT.includes(f.stage) }), f);
}

/**
 * Plays every other side's match that can be played before the user's next one, opens each new stage as the last
 * one finishes, and stops with the user's next fixture waiting (or at the end if the user is out). Returns a new tournament.
 * With `all` it plays the user's matches too (a "sim to the end").
 */
export function settle(src, { all = false } = {}) {
  const t = clone(src);
  for (let guard = 0; guard < 500 && !t.done; guard++) {
    const stage = currentStage(t), open = unresolved(t, stage);
    if (!open.length) {
      if (stage === 'final') { t.done = true; t.champion = winnerOf(fixturesOf(t, 'final')[0]) || null; break; }
      if (!openNextStage(t)) break;
      continue;
    }
    const mine = all ? null : open.filter((f) => isUserFixture(t, f)).sort((a, b) => a.round - b.round)[0] || null;
    const limit = mine ? mine.round : Infinity;
    for (const f of open) if (f !== mine && (all || !isUserFixture(t, f)) && f.round <= limit) sim(t, f);
    if (mine) break;
  }
  return t;
}
export const simToEnd = (t) => settle(t, { all: true });

/** A knockout the user's match left tied: the same winner every time for the same tournament. */
export function tiebreakWinner(t, f) {
  const rng = forkRng(t.seed, `tie:${f.id}`);
  return rng() < 0.5 ? f.home : f.away;
}

/** Adds the user's result for one fixture and plays on. Unchanged if the fixture is not the user's next one or the result is unreadable. */
export function recordUser(src, fixtureId, result) {
  const next = userFixture(src);
  if (!next || next.id !== fixtureId) return src;
  let r = cleanResult(result, next);
  if (!r) return src;
  if (!r.winner && KNOCKOUT.includes(next.stage)) r = { ...r, winner: tiebreakWinner(src, next), superOver: true };
  const t = clone(src);
  t.fixtures.find((f) => f.id === fixtureId).result = r;
  t.userResults.push({ id: fixtureId, result: r });
  return settle(t);
}

/** Plays the user's next match instantly from the ratings, as any other side's match is played, and goes on. */
export function simUser(src) {
  const next = userFixture(src);
  if (!next) return src;
  const t = clone(src), f = t.fixtures.find((x) => x.id === next.id);
  sim(t, f);
  t.userResults.push({ id: f.id, result: f.result });
  return settle(t);
}

/** How far the user got: 'playing', or what they finished as. */
export function userStatus(t) {
  const mine = t.fixtures.filter((f) => isUserFixture(t, f));
  const final = fixturesOf(t, 'final')[0];
  if (t.done) {
    if (t.champion === t.user) return { state: 'champions', stage: 'final' };
    if (final && isUserFixture(t, final)) return { state: 'runners-up', stage: 'final' };
  }
  const stage = mine.length ? mine[mine.length - 1].stage : stageOrder(t)[0];
  if (userFixture(t)) return { state: 'playing', stage };
  // no fixture left: out unless the stage they are in is still waiting on other results
  return { state: 'out', stage };
}

// ---------------------------------------------------------------- saving
/** The save form: setup, seed and the user's results only. */
export function toSaved(t) {
  return { v: 1, id: t.id, kind: t.kind, league: t.league, host: t.host, user: t.user, overs: t.overs, seed: t.seed, userResults: t.userResults.map((u) => ({ id: u.id, result: u.result })) };
}
/** A clean tournament rebuilt from saved form, or null if `raw` is not one. Results that no longer fit are dropped from the first bad one on. */
export function normalizeTournament(raw) {
  if (!raw || typeof raw !== 'object' || !['cup', 'league'].includes(raw.kind) || !Number.isFinite(raw.seed)) return null;
  let t = newTournament({ kind: raw.kind, league: str(raw.league) || 'intl', host: str(raw.host) || DEFAULT_HOST, user: raw.user, overs: raw.overs, seed: raw.seed, id: str(raw.id) || String(raw.seed) });
  if (!t) return null;
  for (const u of Array.isArray(raw.userResults) ? raw.userResults : []) {
    if (!u || typeof u.id !== 'string') break;
    const after = recordUser(t, u.id, u.result);
    if (after === t) break;
    t = after;
  }
  return t;
}

export function loadTournament(storage) {
  try { return normalizeTournament(JSON.parse(storage.getItem(TOURNAMENT_KEY) || 'null')); } catch { return null; }
}
/** Saves the tournament, or removes it when `t` is null. */
export function saveTournament(storage, t) {
  try {
    if (t) storage.setItem(TOURNAMENT_KEY, JSON.stringify(toSaved(t))); else storage.removeItem(TOURNAMENT_KEY);
    return true;
  } catch { return false; }
}
