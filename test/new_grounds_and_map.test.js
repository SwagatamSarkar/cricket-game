import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES, validateVenue, groupVenues, continentOf, CONTINENT_ORDER } from '../src/stadium/venues.js';
import { shapeFor, FEATURE_IDS } from '../src/stadium/stadiumshape.js';
import { LANDMARK_IDS } from '../src/scenery/skyline.js';
import { mapView, mapStops, project, countryBox, COUNTRIES, MAP_SECONDS } from '../src/menu/worldmap.js';
import { matchesQuery } from '../src/menu/venuecard.js';
import { aiShotPlan } from '../src/match/match.js';

test('v8.4: the sixteen new grounds exist and are complete', () => {
  for (const c of ['Johannesburg', 'Lahore', 'Perth', 'Brisbane', 'Leeds', "St John's", 'Birmingham', 'Nottingham', 'Ahmedabad', 'Karachi', 'Centurion', 'Chennai', 'Bangalore', 'Durban', 'Auckland', 'Dhaka']) assert.ok(VENUES.some((v) => v.city === c), c);
  assert.equal(VENUES.length, 80);
  for (const v of VENUES) { assert.deepEqual(validateVenue(v), [], v.id); assert.ok(FEATURE_IDS.includes(v.stadium.feature), v.id); assert.ok(v.skyline.landmarks.every((l) => LANDMARK_IDS.includes(l)), v.id); assert.ok(shapeFor(v.stadium).rows > 0); }
});
test('v8.4: pitch character of the new grounds is plausible', () => {
  const g = (id) => VENUES.find((v) => v.id === id).conditions;
  assert.ok(g('perth').bounce > 0.8 && g('centurion').pace >= 0.75);
  assert.ok(g('chennai').turn > 0.8 && g('dhaka').turn > 0.8);
  assert.ok(g('leeds').swing > 0.8);
});
test('v8.4: groups run continent, country, city, each sorted', () => {
  const gs = groupVenues();
  assert.deepEqual(gs.map((g) => g.continent), CONTINENT_ORDER.filter((c) => VENUES.some((v) => continentOf(v) === c)));
  let n = 0;
  for (const g of gs) {
    const names = g.countries.map((c) => c.country);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
    for (const c of g.countries) { const cities = c.venues.map((v) => v.city); assert.deepEqual(cities, [...cities].sort((a, b) => a.localeCompare(b))); n += c.venues.length; }
  }
  assert.equal(n, VENUES.length);
  assert.equal(gs.find((g) => g.continent === 'Asia').countries.find((c) => c.country === 'India').venues.length, 11);
});
test('v8.4: search finds a continent', () => {
  assert.ok(matchesQuery({ ...VENUES[0], continent: 'Asia' }, 'asia'));
});
test('v8.4: the map zoom starts wide, passes the country and ends on the city', () => {
  for (const v of VENUES) {
    const a = mapView(v, 0), m = mapView(v, 0.5), z = mapView(v, 1), s = mapStops(v);
    assert.equal(a.stage, 'world'); assert.equal(z.stage, 'city');
    assert.ok(a.deg > m.deg && m.deg > z.deg, v.id);
    assert.ok(Math.abs(z.lon - v.geo[1]) < 1e-9 && Math.abs(z.lat - v.geo[0]) < 1e-9);
    const [x, y] = project(z, 960, 540, v.geo[1], v.geo[0]);
    assert.ok(Math.abs(x - 480) < 1e-6 && Math.abs(y - 270) < 1e-6);
    // the ground sits on screen in the country view
    const [cx, cy] = project(s.country, 960, 540, v.geo[1], v.geo[0]);
    assert.ok(cx > 0 && cx < 960 && cy > 0 && cy < 540, `${v.id} off screen at the country view`);
  }
  assert.ok(MAP_SECONDS > 1);
});
test('v8.4: every country with an outline holds its grounds inside the outline box', () => {
  for (const v of VENUES) {
    const b = countryBox(v.country);
    if (!b) continue;
    assert.ok(v.geo[1] >= b[0] - 0.5 && v.geo[1] <= b[2] + 0.5 && v.geo[0] >= b[1] - 0.5 && v.geo[0] <= b[3] + 0.5, v.id);
  }
  assert.ok(Object.keys(COUNTRIES).length >= 11);
});
test('v8.4: a steep chase in the death overs slogs (loft far more often than a comfortable one)', () => {
  const mk = (runs) => ({ chasing: true, target: 60, runs, wickets: 3, legalBalls: 54, maxBalls: 60, maxWickets: 10 });
  const run = (sit, tune) => { let n = 0, k = 0, seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 400; i++) { const p = aiShotPlan({ batter: { bat: 60, power: 60 }, ball: { x: 0.2, y: 0.6, speed: 30, len: 4.5 }, situation: sit, difficulty: 'medium', rnd, tune }); if (p.swing) { n++; if (p.loft) k++; } } return k / n; };
  const steep = run(mk(30), { loftChance: 0.3 }), easy = run(mk(57), { loftChance: 0.3 }), off = run(mk(30), { slog: 0, loftChance: 0.3 }); // v9.4: loft chance pinned to the old global value
  assert.ok(steep > 0.6, `steep ${steep}`);
  assert.ok(steep > easy + 0.3, `${steep} vs ${easy}`);
  assert.ok(steep > off + 0.15, `${steep} vs off ${off}`);
});
