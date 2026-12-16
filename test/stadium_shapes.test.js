import test from 'node:test';
import assert from 'node:assert/strict';
import { shapeFor, FEATURE_IDS } from '../src/stadium/stadiumshape.js';
import { VENUES } from '../src/stadium/venues.js';

test('every venue produces a valid stadium shape', () => {
  for (const v of VENUES) {
    const s = shapeFor(v.stadium);
    assert.ok(s.rows >= 5 && s.rows <= 11, v.id);
    assert.equal(s.towerAngles.length, v.stadium.towers, v.id);
    assert.ok(s.fill > 0.5 && s.fill <= 1);
    assert.ok(Number.isInteger(s.bowlColor) && Number.isInteger(s.roofColor));
  }
});
test('every feature used by a venue has a look', () => {
  for (const v of VENUES) assert.ok(FEATURE_IDS.includes(v.stadium.feature), v.stadium.feature);
});
test('the grounds are not all the same shape', () => {
  const keys = new Set(VENUES.map((v) => JSON.stringify(shapeFor(v.stadium))));
  assert.ok(keys.size >= 8);
});
test('unknown input falls back to a classic ground', () => {
  const s = shapeFor(null);
  assert.equal(s.roof, 'canopy');
  assert.equal(s.towers, 4);
});
