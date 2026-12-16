import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { filterVenues, normalizePitch, normalizeTime } from '../src/menu/venuefilter.js';
import { bannerModel, recentRows, menuOrbit } from '../src/menu/matchday.js';
import { applyResult, emptyRecord } from '../src/match/match.js';

test('v8.8: filters narrow the grounds and combine', () => {
  assert.equal(filterVenues(VENUES).length, VENUES.length);
  const spin = filterVenues(VENUES, { pitch: 'spin' });
  assert.ok(spin.length > 0 && spin.length < VENUES.length);
  assert.ok(spin.some((v) => v.id === 'chennai'));
  const night = filterVenues(VENUES, { time: 'night' });
  assert.ok(night.every((v) => v.defaultTime === 'night'));
  const both = filterVenues(VENUES, { pitch: 'spin', time: 'night', q: 'a' });
  assert.ok(both.length <= Math.min(spin.length, night.length));
  assert.equal(filterVenues(VENUES, { q: 'zzzzqq' }).length, 0);
  assert.equal(normalizePitch('x'), 'any'); assert.equal(normalizeTime('night'), 'night');
});
test('v8.8: banner and recent rows', () => {
  const b = bannerModel({ userName: 'India', oppName: 'Australia', venue: { name: 'Eden', city: 'Kolkata' }, time: 'night', weatherLabel: 'Clear', overs: 5 });
  assert.equal(b.title, 'India v Australia'); assert.equal(b.where, 'Eden, Kolkata'); assert.equal(b.sub, '5 overs · Night');
  assert.match(bannerModel({ userName: 'a', oppName: 'b', venue: null, time: 'day', weatherLabel: 'Rain', overs: 2 }).sub, /Rain/);
  let r = emptyRecord();
  for (let i = 0; i < 7; i++) r = applyResult(r, { outcome: i % 2 ? 'lost' : 'won', overs: 5, userRuns: 50 + i, oppRuns: 40, opp: 'AUS', venue: 'london' });
  const rows = recentRows(r.recent, { nameOf: () => 'Australia', cityOf: () => 'London' });
  assert.equal(rows.length, 5); assert.equal(rows[0].letter, 'W'); assert.equal(rows[0].where, 'London'); assert.equal(rows[0].score, '56-40');
  assert.deepEqual(recentRows(null), []);
});
test('v8.8: menu orbit is smooth and reduced motion holds still', () => {
  assert.deepEqual(menuOrbit(0, { reduced: true }), menuOrbit(99, { reduced: true }));
  const a = menuOrbit(10), b = menuOrbit(10.1);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.5);
});
