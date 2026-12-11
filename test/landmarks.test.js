import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/venues.js';
import { planSkyline, LANDMARK_IDS, LANDMARK_SCALE, PAIRED, hashSeed } from '../src/skyline.js';

const kolkata = VENUES.find((v) => v.id === 'kolkata');

test('v8.11 landmarks: Kolkata uses the cantilever bridge and the marble memorial, both registered with a scale', () => {
  assert.deepEqual(kolkata.skyline.landmarks, ['marble-memorial', 'cantilever-bridge']);
  for (const id of kolkata.skyline.landmarks) {
    assert.ok(LANDMARK_IDS.includes(id), id);
    assert.ok(LANDMARK_SCALE[id] > 0, id);
  }
});

test('v8.11 landmarks: paired landmarks appear at both ends at their offset; the memorial is dead centre', () => {
  const plan = planSkyline(kolkata.skyline, hashSeed(kolkata.id));
  for (const id of kolkata.skyline.landmarks) assert.equal(plan.landmarks.filter((l) => l.id === id).length, 2, id);
  const memo = plan.landmarks.filter((l) => l.id === 'marble-memorial').map((l) => l.a).sort((a, b) => a - b);
  assert.equal(PAIRED['marble-memorial'], 0);
  assert.ok(Math.abs(memo[0] - -Math.PI / 2) < 1e-9 && Math.abs(memo[1] - Math.PI / 2) < 1e-9);
});

test('v8.11 landmarks: other grounds keep the old bridge and hall, so only the pilot changed', () => {
  assert.ok(!VENUES.filter((v) => v.id !== 'kolkata').some((v) => v.skyline.landmarks.some((id) => id in PAIRED)));
});
