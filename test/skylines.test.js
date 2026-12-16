import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES, validateVenue } from '../src/stadium/venues.js';
import { shapeFor, FEATURE_IDS } from '../src/stadium/stadiumshape.js';
import { planSkyline, hashSeed, LANDMARK_IDS, PALETTES, WIDE, TOWER_KINDS, HEIGHT_SCALE, TOWER_R } from '../src/scenery/skyline.js';

test('every landmark, palette and tower kind a venue names is known', () => {
  for (const v of VENUES) {
    for (const id of v.skyline.landmarks) assert.ok(LANDMARK_IDS.includes(id), `${v.id}: ${id}`);
    assert.ok(PALETTES[v.skyline.palette], `${v.id}: palette ${v.skyline.palette}`);
    assert.ok(TOWER_KINDS[v.skyline.towers.kind], `${v.id}: kind ${v.skyline.towers.kind}`);
    assert.ok(FEATURE_IDS.includes(v.stadium.feature), v.id);
    assert.deepEqual(validateVenue(v), [], v.id);
  }
});

test('the six signature grounds are there with their features', () => {
  const by = (id) => VENUES.find((v) => v.id === id);
  assert.ok(by('dharamsala').skyline.landmarks.includes('snow-range'));
  assert.ok(by('durham').skyline.landmarks.includes('castle'));
  assert.ok(by('galle').skyline.landmarks.includes('fort-wall'));
  assert.ok(by('maunganui').skyline.landmarks.includes('volcano-cone'));
  assert.ok(by('adelaide').skyline.landmarks.includes('triple-spire'));
  assert.ok(by('hobart').skyline.landmarks.includes('broad-mountain'));
});

test('plan is deterministic and matches the venue data', () => {
  for (const v of VENUES) {
    const a = planSkyline(v.skyline, hashSeed(v.id)), b = planSkyline(v.skyline, hashSeed(v.id));
    assert.deepEqual(a, b, v.id);
    assert.equal(a.towers.length, v.skyline.towers.count);
    const [w0, w1] = TOWER_KINDS[v.skyline.towers.kind];
    for (const t of a.towers) {
      assert.ok(t.h >= v.skyline.towers.h[0] * HEIGHT_SCALE - 1e-9 && t.h <= v.skyline.towers.h[1] * HEIGHT_SCALE + 1e-9, `${v.id} tower height`);
      assert.ok(t.w >= w0 && t.w <= w1);
      assert.ok(t.r >= TOWER_R[0] && t.r <= TOWER_R[1]);
    }
  }
});

test('the hero landmark appears at both ends so Classic and Broadcast both see it', () => {
  for (const v of VENUES) {
    const p = planSkyline(v.skyline, 1), hero = v.skyline.landmarks[0];
    const heroes = p.landmarks.filter((l) => l.id === hero);
    assert.ok(heroes.some((l) => Math.sin(l.a) < -0.8) && heroes.some((l) => Math.sin(l.a) > 0.8), `${v.id} hero at both ends`);
  }
});

test('landmarks stay inside the sky sphere and wide scenery is far away', () => {
  for (const v of VENUES) for (const l of planSkyline(v.skyline, 2).landmarks) {
    assert.ok(l.r > 150 && l.r < 320, `${v.id} ${l.id} r=${l.r}`);
    if (WIDE.has(l.id) && !['sea-strip', 'fort-wall', 'lake-strip'].includes(l.id)) assert.ok(l.r >= 240, `${l.id} should be far`);
  }
});

test('different venues get different skylines; unknown input is safe', () => {
  const keys = new Set(VENUES.map((v) => JSON.stringify(planSkyline(v.skyline, hashSeed(v.id)))));
  assert.equal(keys.size, VENUES.length);
  const p = planSkyline(null, 1);
  assert.deepEqual([p.towers.length, p.landmarks.length], [0, 0]);
  assert.ok(planSkyline({ towers: { kind: 'x', count: 2, h: [10, 20] }, landmarks: ['nope'], palette: 'zz' }, 1).landmarks.length === 0);
});

test('every ground still has its own shape', () => {
  const keys = new Set(VENUES.map((v) => JSON.stringify(shapeFor(v.stadium))));
  assert.ok(keys.size >= 12);
});

test('v7.7: the eight new grounds exist with their signature landmarks', () => {
  const by = (id) => VENUES.find((v) => v.id === id);
  const want = { gwadar: 'hammerhead', sylhet: 'tea-terraces', malahide: 'patchwork-fields', queenstown: 'jagged-alps', bulawayo: 'city-hall-clock', stlucia: 'twin-pitons', stvincent: 'soufriere', dubai: 'needle-tower' };
  for (const [id, lm] of Object.entries(want)) assert.ok(by(id).skyline.landmarks.includes(lm), id);
  assert.equal(by('stlucia').country, 'Saint Lucia');
});
