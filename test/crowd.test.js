import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CROWD_DETAILS, DETAIL, normalizeDetail, homeTeamFor, splitFor, sideOf, pressureOf, noiseBase, idleAmount, CrowdMood } from '../src/stadium/crowd.js';
import { VENUES } from '../src/stadium/venues.js';
import { TEAMS } from '../src/players/teams.js';

test('detail settings normalise and cover every level', () => {
  assert.equal(normalizeDetail('bogus'), 'normal');
  for (const d of CROWD_DETAILS) assert.ok(DETAIL[d]);
  assert.equal(DETAIL.low.flags, 0);
  assert.ok(DETAIL.full.flags > DETAIL.normal.flags);
});

test('every venue country maps to a real team or none', () => {
  const ids = new Set(TEAMS.map((t) => t.id));
  for (const v of VENUES) { const h = homeTeamFor(v.country); assert.ok(h === null || ids.has(h), v.id); }
  assert.equal(homeTeamFor('Barbados'), 'WIN');
  assert.equal(homeTeamFor('Atlantis'), null);
});

test('home bias favours the home side, shares sum to one', () => {
  const a = splitFor({ homeId: 'IND', batId: 'IND', fieldId: 'AUS' });
  const b = splitFor({ homeId: 'IND', batId: 'AUS', fieldId: 'IND' });
  const n = splitFor({ homeId: 'ENG', batId: 'IND', fieldId: 'AUS' });
  assert.ok(a.a > a.b && b.b > b.a && Math.abs(n.a - n.b) < 0.3);
  for (const s of [a, b, n]) assert.ok(Math.abs(s.a + s.b + s.neutral - 1) < 1e-9);
  const counts = [0, 0, 0];
  for (let i = 0; i < 1000; i++) counts[sideOf(i / 1000, a)]++;
  assert.ok(counts[1] > 550 && counts[1] < 650);
});

test('pressure rises with a hard chase and late wickets, stays in range', () => {
  const base = { chasing: true, target: 60, maxBalls: 30, maxWickets: 10 };
  const easy = pressureOf({ ...base, runs: 40, wickets: 1, legalBalls: 12 });
  const hard = pressureOf({ ...base, runs: 20, wickets: 6, legalBalls: 24 });
  assert.ok(hard > easy);
  assert.equal(pressureOf({ ...base, runs: 30, wickets: 2, legalBalls: 30 }), 1);
  assert.ok(pressureOf({ ...base, runs: 60, legalBalls: 20 }) <= 0.2);
  const first = pressureOf({ chasing: false, runs: 30, wickets: 3, legalBalls: 15, maxBalls: 30, maxWickets: 10 });
  assert.ok(first >= 0 && first <= 0.8);
  assert.ok(noiseBase(1) > noiseBase(0) && idleAmount(1) > idleAmount(0));
});

test('boundary lifts batting fans, wicket sinks them and lifts the fielding side', () => {
  const m = new CrowdMood(() => 0.5);
  m.hit('six'); for (let i = 0; i < 90; i++) m.step(1 / 60);
  assert.ok(m.v.bat > 0.7 && m.v.field < 0 && m.v.neutral > 0.4);
  const w = new CrowdMood(() => 0.5);
  w.hit('wicket'); for (let i = 0; i < 90; i++) w.step(1 / 60);
  assert.ok(w.v.bat < -0.5 && w.v.field > 0.7);
});

test('reactions fade back to calm', () => {
  const m = new CrowdMood(() => 0.5);
  m.hit('wicket'); for (let i = 0; i < 60 * 20; i++) m.step(1 / 60);
  assert.ok(Math.abs(m.v.bat) < 0.05 && Math.abs(m.v.field) < 0.05);
});

test('a weaker hit never cuts a bigger one short', () => {
  const m = new CrowdMood(() => 0.5);
  m.hit('six'); m.hit('runs');
  assert.equal(m.t.bat, 1);
});

test('automatic wave fires only when calm, allowed and relaxed', () => {
  const run = (opts, secs = 80) => { const m = new CrowdMood(() => 0); let w = 0; for (let i = 0; i < secs * 60; i++) w += m.step(1 / 60, opts); return w; };
  assert.ok(run({ allowWave: true, pressure: 0.2 }) > 0);
  assert.equal(run({ allowWave: false, pressure: 0.2 }), 0);
  assert.equal(run({ allowWave: true, pressure: 0.9 }), 0);
  const busy = new CrowdMood(() => 0); let w = 0;
  for (let i = 0; i < 80 * 60; i++) { if (i % 600 === 0) busy.hit('four'); w += busy.step(1 / 60); }
  assert.equal(w, 0);
});

test('the model never touches the sim random stream', () => {
  const orig = Math.random; let calls = 0; Math.random = () => { calls++; return 0.5; };
  try { const m = new CrowdMood(); m.hit('six'); m.step(0.1); } finally { Math.random = orig; }
  assert.ok(calls <= 2); // only the constructor's own seeding fallback, never the sim's
});
