import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cupField, cupLeftOut, drawGroups, roundRobin, newTournament, settle, simToEnd, userFixture, recordUser, tablesFor, table, currentStage,
  fixturesOf, userStatus, CUP_HOSTS, sideAtGround, toSaved, normalizeTournament, loadTournament, saveTournament, TOURNAMENT_KEY, homeOf, resolveFixture, cleanResult, isUserFixture,
} from '../src/modes/tournament.js';
import { TEAMS, teamsOf, teamById } from '../src/players/teams.js';
import { VENUES } from '../src/stadium/venues.js';

const cup = (user = 'IND', seed = 7, overs = 20, host = 'India') => newTournament({ kind: 'cup', host, user, seed, overs });
const ipl = (user = 'MUM', seed = 7) => newTournament({ kind: 'league', league: 'ipl', user, seed });
// the user "wins" every match
const winAll = (t) => { for (let i = 0; i < 40 && !t.done; i++) { const f = userFixture(t); if (!f) break; t = recordUser(t, f.id, { first: f.home, winner: t.user, runs: { [f.home]: 150, [f.away]: 150 }, wkts: {}, overs: { [f.home]: 20, [f.away]: 18 } }); } return t; };

test('the cup field is the sixteen best sides, and the user always gets in', () => {
  const f = cupField('IND');
  assert.equal(f.length, 16); assert.equal(new Set(f).size, 16);
  assert.ok(!f.includes('ITA') && !f.includes('KEN'));
  assert.ok(cupField('ITA').includes('ITA') && cupField('ITA').length === 16);
  assert.equal(cupLeftOut('IND').length, 4);
});

test('the draw puts one side from each pot in each group, and is the same for the same seed', () => {
  const f = cupField('IND'), g = drawGroups(f, 3);
  assert.deepEqual(Object.keys(g), ['A', 'B', 'C', 'D']);
  assert.equal(new Set(Object.values(g).flat()).size, 16);
  const ranked = [...f].sort((a, b) => teamById(b).strength - teamById(a).strength);
  for (const ids of Object.values(g)) ids.forEach((id, p) => assert.ok(ranked.slice(p * 4, p * 4 + 4).includes(id)));
  assert.deepEqual(drawGroups(f, 3), g);
  assert.notDeepEqual(drawGroups(f, 4), g);
});

test('round robin: everyone meets everyone once, one match per side per round', () => {
  for (const n of [4, 8, 10]) {
    const rounds = roundRobin(Array.from({ length: n }, (_, i) => `T${i}`));
    assert.equal(rounds.length, n - 1);
    const pairs = new Set();
    for (const r of rounds) { assert.equal(new Set(r.flat()).size, n); for (const [a, b] of r) pairs.add([a, b].sort().join()); }
    assert.equal(pairs.size, (n * (n - 1)) / 2);
  }
});

test('a new cup has 24 group fixtures, and the user waits on the first of their own', () => {
  const t = cup();
  assert.equal(t.fixtures.filter((f) => f.stage === 'groups').length, 24);
  const f = userFixture(t);
  assert.ok(f && f.round === 1 && isUserFixture(t, f));
  // other sides' round 1 matches are done, round 2 are not
  assert.ok(fixturesOf(t, 'groups').filter((x) => x.round === 1 && x !== f).every((x) => x.result));
  assert.ok(fixturesOf(t, 'groups').filter((x) => x.round === 2).every((x) => !x.result));
});

test('a whole cup: 39 matches, a champion, and a table of 4 sides per group', () => {
  const t = simToEnd(cup());
  assert.ok(t.done && t.champion && t.teams.includes(t.champion));
  assert.equal(t.fixtures.length, 24 + 12 + 2 + 1);
  assert.ok(t.fixtures.every((f) => f.result));
  assert.deepEqual(['groups', 'super', 'semis', 'final'], [...new Set(t.fixtures.map((f) => f.stage))]);
  assert.equal(tablesFor(t, 'groups').A.length, 4);
  assert.equal(fixturesOf(t, 'final')[0].result.winner, t.champion);
  for (const f of t.fixtures.filter((x) => ['semis', 'final'].includes(x.stage))) assert.ok(f.result.winner);
});

test('the user plays three group matches, three super matches, a semi-final and the final when winning all', () => {
  const t = winAll(cup());
  assert.ok(t.done);
  assert.equal(t.champion, 'IND');
  assert.equal(t.userResults.length, 8);
  assert.deepEqual(userStatus(t), { state: 'champions', stage: 'final' });
});

test('super stage groups never pair two sides from the same group', () => {
  const t = simToEnd(cup());
  const groupOf = {}; for (const [g, ids] of Object.entries(t.groups)) ids.forEach((id) => { groupOf[id] = g; });
  const s1 = new Set(fixturesOf(t, 'super').filter((f) => f.group === 'S1').flatMap((f) => [f.home, f.away]));
  assert.equal(s1.size, 4);
  assert.equal(new Set([...s1].map((id) => groupOf[id])).size, 4);
});

test('an eliminated user lets the rest play out, and is reported out', () => {
  let t = cup('ITA', 5);
  for (let i = 0; i < 12 && !t.done; i++) {
    const f = userFixture(t); if (!f) break;
    t = recordUser(t, f.id, { first: f.home, winner: f.home === t.user ? f.away : f.home, runs: { [f.home]: 100, [f.away]: 150 }, wkts: {}, overs: { [f.home]: 20, [f.away]: 12 } });
  }
  assert.ok(t.done); assert.equal(userStatus(t).state, 'out');
  assert.equal(userStatus(t).stage, 'groups');
});

test('a league: 45 fixtures, then semi-finals 1v4 and 2v3, then a final', () => {
  const t = simToEnd(ipl());
  assert.equal(fixturesOf(t, 'league').length, 45);
  const rows = table(fixturesOf(t, 'league'), t.teams);
  const semis = fixturesOf(t, 'semis');
  assert.deepEqual(semis.map((f) => [f.home, f.away]), [[rows[0].team, rows[3].team], [rows[1].team, rows[2].team]]);
  assert.equal(fixturesOf(t, 'final').length, 1);
  assert.equal(fixturesOf(t, 'final')[0].venue, 'ahmedabad');
  assert.ok(t.done);
  const t8 = simToEnd(newTournament({ kind: 'league', league: 'aus', user: 'SYT', seed: 2 }));
  assert.equal(fixturesOf(t8, 'league').length, 28);
  assert.ok(t8.done);
});

test('a side must belong to the league, and the cup field', () => {
  assert.equal(newTournament({ kind: 'league', league: 'ipl', user: 'IND', seed: 1 }), null);
  assert.equal(newTournament({ kind: 'league', league: 'intl', user: 'IND', seed: 1 }), null);
  assert.equal(newTournament({ kind: 'cup', user: 'MUM', seed: 1 }), null);
  assert.equal(newTournament({ kind: 'cup', user: 'XXX', seed: 1 }), null);
});

test('table: 2 points a win, 1 for a tie, net run rate on overs faced', () => {
  const f = (home, away, winner, rh, ra, oh, oa) => ({ home, away, result: { winner, runs: { [home]: rh, [away]: ra }, overs: { [home]: oh, [away]: oa } } });
  const rows = table([f('A', 'B', 'A', 160, 150, 20, 20), f('A', 'C', null, 140, 140, 20, 20), f('B', 'C', 'C', 100, 101, 20, 10)], ['A', 'B', 'C']);
  const byTeam = Object.fromEntries(rows.map((r) => [r.team, r]));
  assert.equal(byTeam.A.points, 3); assert.equal(byTeam.C.points, 3); assert.equal(byTeam.B.points, 0);
  assert.equal(rows[0].team, 'C'); // level on points and wins at 1, C has the better net run rate
  assert.ok(byTeam.C.nrr > byTeam.A.nrr);
});

test('every fixture has a real ground, and a side with a home ground plays there at home', () => {
  const ids = new Set(VENUES.map((v) => v.id));
  for (const t of TEAMS) assert.ok(ids.has(homeOf(t.id)), t.id);
  const t = simToEnd(cup());
  for (const f of t.fixtures) assert.ok(ids.has(f.venue), f.id);
  const l = simToEnd(ipl());
  for (const f of fixturesOf(l, 'league')) assert.equal(f.venue, homeOf(f.home));
});

test('a cup is held in its host country: every match on one of its grounds, spread evenly, the biggest for the knockouts', () => {
  assert.deepEqual(CUP_HOSTS, ['Australia', 'Bangladesh', 'England', 'India', 'New Zealand', 'Pakistan', 'South Africa', 'USA', 'West Indies']);
  for (const host of CUP_HOSTS) {
    const t = simToEnd(newTournament({ kind: 'cup', host, user: 'IND', seed: 4 }));
    const inHost = (id) => { const c = VENUES.find((v) => v.id === id).country; return host === 'West Indies' ? !['India'].includes(c) && VENUES.find((v) => v.id === id).geo[1] < -55 : c === host; };
    for (const f of t.fixtures) assert.ok(inHost(f.venue), `${host} ${f.id} ${f.venue}`);
    const count = {}; for (const f of fixturesOf(t, 'groups')) count[f.venue] = (count[f.venue] || 0) + 1;
    const n = Object.keys(count).length, vals = Object.values(count);
    assert.ok(n >= 3, host); assert.ok(Math.max(...vals) - Math.min(...vals) <= Math.ceil(24 / n), `${host} spread ${vals}`);
  }
  const t = simToEnd(newTournament({ kind: 'cup', host: 'India', user: 'IND', seed: 4 }));
  const size = (id) => VENUES.find((v) => v.id === id).stadium.capacity;
  const rank = { huge: 0, large: 1, medium: 2, small: 3 };
  const best = Math.min(...VENUES.filter((v) => v.country === 'India').map((v) => rank[v.stadium.capacity]));
  assert.equal(rank[size(fixturesOf(t, 'final')[0].venue)], best);
  assert.equal(new Set(fixturesOf(t, 'groups').map((f) => f.venue)).size > 3, true);
  assert.equal(newTournament({ kind: 'cup', host: 'Zimbabwe', user: 'IND', seed: 1 }), null);
  assert.equal(newTournament({ kind: 'cup', host: 'Nowhere', user: 'IND', seed: 1 }), null);
});

test('the host side gets a small edge at home, and the crowd side at a ground is the host country team', () => {
  assert.equal(sideAtGround('mumbai'), 'IND'); assert.equal(sideAtGround('barbados'), 'WIN'); assert.equal(sideAtGround('nowhere'), null);
  const f = { home: 'IND', away: 'PAK', venue: 'mumbai' };
  const strength = { IND: 0.7, PAK: 0.7 };
  let ind = 0; for (let i = 1; i <= 600; i++) { const r = resolveFixture(f, { strength, rng: (() => { let s = i * 7727; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); })() }); if (r.winner === 'IND') ind++; }
  assert.ok(ind > 300, `home side won ${ind}/600`);
});

test('the resolver is deterministic, gives a winner in a knockout, and favours the stronger side', () => {
  const f = { home: 'AUS', away: 'ITA', venue: 'sydney' };
  const strength = { AUS: teamById('AUS').strength, ITA: teamById('ITA').strength };
  const run = (seed, extra = {}) => resolveFixture(f, { strength, rng: (() => { let s = seed; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); })(), overs: 20, ...extra });
  assert.deepEqual(run(5), run(5));
  let aus = 0; for (let i = 1; i <= 300; i++) { const r = run(i * 7919, { needWinner: true }); assert.ok(r.winner); if (r.winner === 'AUS') aus++; assert.ok(cleanResult(r, f)); }
  assert.ok(aus > 200, `AUS won ${aus} of 300`);
  const even = { AUS: 0.7, ITA: 0.7 };
  let first = 0; for (let i = 1; i <= 300; i++) { const r = resolveFixture({ ...f, venue: 'x' }, { strength: even, rng: (() => { let s = i * 104729; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); })() }); if (r.winner === 'AUS') first++; }
  assert.ok(first > 100 && first < 200, `level sides split ${first}/300`);
});

test('scores are plausible: runs in range, wickets 0 to 10, a chase that wins has overs to spare', () => {
  const t = simToEnd(cup());
  for (const f of t.fixtures) {
    const r = f.result;
    for (const id of [f.home, f.away]) { assert.ok(r.runs[id] >= 20 && r.runs[id] <= 280, `${f.id} ${r.runs[id]}`); assert.ok(r.wkts[id] >= 0 && r.wkts[id] <= 10); assert.ok(r.overs[id] > 0 && r.overs[id] <= 20); }
    const second = r.first === f.home ? f.away : f.home;
    if (r.winner === second) assert.ok(r.runs[second] > r.runs[r.first] && r.overs[second] < 20);
  }
});

test('the same seed always plays out the same; another seed does not', () => {
  assert.deepEqual(simToEnd(cup('IND', 9)), simToEnd(cup('IND', 9)));
  assert.notEqual(simToEnd(cup('IND', 9)).champion + simToEnd(cup('IND', 10)).champion + simToEnd(cup('IND', 11)).champion, 'x');
  const champs = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => simToEnd(cup('IND', s)).champion));
  assert.ok(champs.size > 1);
});

test('what the user plays does not change what the other sides did (each fixture has its own stream)', () => {
  const a = cup('IND', 21), b = cup('IND', 21);
  const f = userFixture(a);
  const other = (t) => fixturesOf(t, 'groups').filter((x) => !isUserFixture(t, x) && x.result).map((x) => x.result);
  const afterWin = recordUser(a, f.id, { first: f.home, winner: 'IND', runs: { [f.home]: 1, [f.away]: 0 }, wkts: {}, overs: {} });
  const afterLoss = recordUser(b, f.id, { first: f.home, winner: f.home === 'IND' ? f.away : f.home, runs: {}, wkts: {}, overs: {} });
  const common = (t) => Object.fromEntries(fixturesOf(t, 'groups').filter((x) => !isUserFixture(t, x) && x.result && x.round <= 2).map((x) => [x.id, x.result]));
  assert.deepEqual(common(afterWin), common(afterLoss));
  assert.ok(other(afterWin).length >= other(a).length);
});

test('recording is refused for the wrong fixture or an unreadable result', () => {
  const t = cup(), f = userFixture(t);
  assert.equal(recordUser(t, 'groups-A-3-1', { winner: 'IND' }), t);
  assert.equal(recordUser(t, f.id, null), t);
  assert.equal(recordUser(t, f.id, { winner: 'XXX' }), t);
  const done = simToEnd(t);
  assert.equal(recordUser(done, f.id, { winner: 'IND' }), done);
});

test('a tied knockout match is given a winner, the same one each time', () => {
  let t = cup('IND', 3);
  while (!['semis'].includes(currentStage(t)) && !t.done) { const f = userFixture(t); if (!f) break; t = recordUser(t, f.id, { first: f.home, winner: t.user, runs: {}, wkts: {}, overs: {} }); }
  const f = userFixture(t);
  assert.ok(f && f.stage === 'semis');
  const a = recordUser(t, f.id, { first: f.home, winner: null, runs: { [f.home]: 150, [f.away]: 150 }, wkts: {}, overs: {} });
  const b = recordUser(t, f.id, { first: f.home, winner: null, runs: { [f.home]: 150, [f.away]: 150 }, wkts: {}, overs: {} });
  const r = a.fixtures.find((x) => x.id === f.id).result;
  assert.ok(r.winner && r.superOver);
  assert.deepEqual(a, b);
});

test('saving keeps only the setup and the user results; loading rebuilds the same tournament', () => {
  let t = cup('AUS', 12, 10);
  for (let i = 0; i < 4; i++) { const f = userFixture(t); t = recordUser(t, f.id, { first: f.home, winner: i % 2 ? f.away : f.home, runs: { [f.home]: 120, [f.away]: 100 }, wkts: {}, overs: { [f.home]: 10, [f.away]: 10 } }); }
  const saved = toSaved(t);
  assert.deepEqual(Object.keys(saved).sort(), ['host', 'id', 'kind', 'league', 'overs', 'seed', 'user', 'userResults', 'v']);
  assert.ok(JSON.stringify(saved).length < 4000);
  assert.deepEqual(normalizeTournament(JSON.parse(JSON.stringify(saved))), t);
  const store = new Map(); const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  assert.equal(saveTournament(storage, t), true);
  assert.deepEqual(loadTournament(storage), t);
  assert.ok(store.has(TOURNAMENT_KEY));
  saveTournament(storage, null); assert.equal(loadTournament(storage), null);
});

test('normalize never throws, and drops results that do not fit', () => {
  for (const bad of [null, undefined, 5, 'x', [], {}, { kind: 'cup' }, { kind: 'cup', seed: 1, user: 'MUM' }, { kind: 'league', league: 'zzz', seed: 1, user: 'IND' }]) assert.equal(normalizeTournament(bad), null);
  const base = toSaved(cup());
  const t = normalizeTournament({ ...base, userResults: [{ id: 'nope', result: {} }, null] });
  assert.equal(t.userResults.length, 0);
  assert.ok(normalizeTournament({ ...base, userResults: 'junk', overs: 99 }).overs === 20);
  const store = { getItem: () => '{bad json', setItem() {}, removeItem() {} };
  assert.equal(loadTournament(store), null);
});

test('every franchise league plays out: one table, top four to the semi-finals, a champion', () => {
  for (const league of ['ipl', 'aus', 'eng', 'car', 'saf', 'nzl']) {
    const sides = teamsOf(league), n = sides.length;
    const t = simToEnd(newTournament({ kind: 'league', league, user: sides[2].id, seed: 6 }));
    assert.ok(t.done && t.teams.includes(t.champion), league);
    assert.equal(fixturesOf(t, 'league').length, (n * (n - 1)) / 2, league);
    assert.equal(fixturesOf(t, 'semis').length, 2); assert.equal(fixturesOf(t, 'final').length, 1);
    for (const f of fixturesOf(t, 'league')) assert.equal(f.venue, homeOf(f.home), `${league} ${f.id}`);
    assert.match(t.name, /^Prime Time /);
  }
  assert.equal(new Set(['ipl', 'aus', 'eng', 'car', 'saf', 'nzl'].map((l) => newTournament({ kind: 'league', league: l, user: teamsOf(l)[0].id, seed: 1 }).name)).size, 6);
});
