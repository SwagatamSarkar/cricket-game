import test from 'node:test';
import assert from 'node:assert/strict';
import { TREE_KINDS, cityLayers, hazeBand, rimStrength, standShadow, roofTint, PLAIN_ROOF, ROOF_TINTS, underRoofShade } from '../src/render/depth.js';
import { VENUES, venueById } from '../src/stadium/venues.js';
import { planSkyline } from '../src/scenery/skyline.js';

test('every ground names a tree kind, and it reaches the skyline plan', () => {
  for (const v of VENUES) {
    assert.ok(TREE_KINDS.includes(v.skyline.trees), v.id);
    const plan = planSkyline(v.skyline, 1);
    assert.equal(plan.trees, v.skyline.trees, v.id);
    assert.equal(plan.kind, v.skyline.towers.kind, v.id);
  }
  assert.equal(venueById('dubai').skyline.trees, 'none');
  assert.equal(venueById('dharamsala').skyline.trees, 'pine');
  assert.equal(venueById('barbados').skyline.trees, 'palm');
});
test('low-rise grounds get no generic city behind them', () => {
  assert.deepEqual(cityLayers('lowrise'), { far: 0, town: 0, townScale: 0 });
  assert.equal(cityLayers('brick-mills').far, 0);
  for (const k of ['midrise', 'highrise', 'glass-towers']) assert.ok(cityLayers(k).far > 0 && cityLayers(k).town > 0, k);
});
test('haze grows with distance and stays under half', () => {
  const b = [130, 175, 215, 290].map(hazeBand);
  for (let i = 1; i < b.length; i++) assert.ok(b[i] > b[i - 1], `band ${i}`);
  assert.ok(b[0] === 0 && b[3] < 0.5);
});
test('the sunlit edge is stronger at dusk and off at night', () => {
  assert.ok(rimStrength(0.45) > rimStrength(0));
  assert.equal(rimStrength(1), 0);
  assert.ok(rimStrength(0, 0.55) < rimStrength(0));
});
test('the stand shadow is longer under a low sun, fainter under cloud, gone at night', () => {
  const day = standShadow({ sunPos: [48, 36, 6], topH: 11, night: 0 }), dusk = standShadow({ sunPos: [-55, 20, 28], topH: 11, night: 0.45 });
  assert.ok(dusk.length > day.length);
  assert.ok(day.dirX > 0 && dusk.dirX < 0);
  assert.ok(Math.abs(Math.hypot(day.dirX, day.dirZ) - 1) < 1e-9);
  assert.ok(standShadow({ sunPos: [48, 36, 6], topH: 11, night: 0, sunScale: 0.55 }).alpha < day.alpha);
  assert.equal(standShadow({ sunPos: [50, 40, 10], topH: 11, night: 1 }).alpha, 0);
  for (const s of [day, dusk]) assert.ok(s.length >= 14 && s.length <= 34);
});
test('only the shared plain roof is tinted, the same way every time', () => {
  assert.equal(roofTint('london', 0x123456), 0x123456);
  assert.equal(roofTint(null, PLAIN_ROOF), PLAIN_ROOF);
  const seen = new Set(VENUES.map((v) => roofTint(v.id, PLAIN_ROOF)));
  assert.ok(seen.size >= 5);
  for (const c of seen) assert.ok(ROOF_TINTS.includes(c));
  assert.equal(roofTint('adelaide', PLAIN_ROOF), roofTint('adelaide', PLAIN_ROOF));
});
test('seating darkens toward the back under a roof', () => {
  assert.equal(underRoofShade(0, 9), 1);
  assert.ok(underRoofShade(8, 9) < underRoofShade(7, 9) && underRoofShade(8, 9) > 0.4);
});
