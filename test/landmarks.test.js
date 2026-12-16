import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { planSkyline, LANDMARK_IDS, LANDMARK_SCALE, PAIRED, hashSeed } from '../src/scenery/skyline.js';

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

test('v8.28 landmarks: every ground has a recognisable landmark, not only generic filler', () => {
  const generic = new Set(['palms', 'sea-strip', 'lake-strip', 'tree-line', 'rolling-hills', 'pine-hills', 'harbour-masts', 'harbour-cranes']);
  const bare = VENUES.filter((v) => !v.skyline.landmarks.some((id) => !generic.has(id))).map((v) => v.id);
  assert.deepEqual(bare, []);
});

test('v8.28 landmarks: the new builders are registered with a scale and used by their grounds', () => {
  const want = { gopuram: 'chennai', windmill: 'barbados', 'hill-court': 'chittagong', beehive: 'wellington', lighthouse: 'galle' };
  for (const [id, ground] of Object.entries(want)) {
    assert.ok(LANDMARK_IDS.includes(id), id);
    assert.equal(VENUES.find((v) => v.id === ground).skyline.landmarks[0], id, ground);
  }
  assert.ok(VENUES.find((v) => v.id === 'antigua').skyline.landmarks.includes('twin-mills'));
});

test('v8.28 landmarks: every id a ground names has a builder in backdrop.js', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/scenery/backdrop.js', import.meta.url), 'utf8');
  const table = src.slice(src.indexOf('const BUILD = {'), src.indexOf('for (let l of plan.landmarks)'));
  const more = fs.readFileSync(new URL('../src/scenery/landmarks.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/scenery/terrain.js', import.meta.url), 'utf8');
  for (const id of LANDMARK_IDS) assert.ok(table.includes(id) || more.includes(`'${id}': (`) || more.includes(`  ${id}: (`), `no builder for ${id}`);
});

test('v8.30 landmarks: every ground has its own first landmark', () => {
  const first = VENUES.map((v) => v.skyline.landmarks[0]);
  const shared = [...new Set(first.filter((id, i) => first.indexOf(id) !== i))];
  assert.deepEqual(shared, []);
});
