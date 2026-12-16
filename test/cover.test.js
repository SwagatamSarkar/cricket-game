import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overrunSpot, chooseBackUp, OVER_DIST, chooseCover, coverSpot, coverSpeed, COVER_BACK, COVER_MAX_SPEED, COVER_MIN_SPEED } from '../src/fielding/cover.js';
import { BAT_Z, BOWL_Z } from '../src/ball/physics.js';

const people = [{ x: 30, z: 0 }, { x: 2, z: BAT_Z + 8 }, { x: 0, z: BAT_Z + 9, keeper: true }];

test('cover: the far end belongs to the bowler', () => {
  assert.deepEqual(chooseCover({ far: true, stumpsZ: BOWL_Z, thrower: 0, people }), { bowler: true });
});

test('cover: the keeper takes it at the batter\'s end, even when another fielder is nearer', () => {
  assert.deepEqual(chooseCover({ far: false, stumpsZ: BAT_Z, thrower: 0, people }), { index: 2 });
});

test('cover: when the keeper throws, the nearest other fielder takes it', () => {
  assert.deepEqual(chooseCover({ far: false, stumpsZ: BAT_Z, thrower: 2, people }), { index: 1 });
  assert.equal(chooseCover({ far: false, stumpsZ: BAT_Z, thrower: 0, people: [people[0]] }), null);
});

test('cover: the spot is just past the stumps on the line of the throw', () => {
  const s = coverSpot({ fromX: 0, fromZ: BAT_Z - 20, stumpsZ: BAT_Z });
  assert.ok(Math.abs(s.x) < 1e-9 && Math.abs(s.z - (BAT_Z + COVER_BACK)) < 1e-9);
  const t = coverSpot({ fromX: 0, fromZ: BAT_Z, stumpsZ: BAT_Z });
  assert.ok(Number.isFinite(t.x) && Number.isFinite(t.z));
});

test('cover: speed stays between a jog and a sprint', () => {
  assert.equal(coverSpeed(20, 0.1), COVER_MAX_SPEED);
  assert.equal(coverSpeed(1, 5), COVER_MIN_SPEED);
  assert.equal(coverSpeed(10, 2), 5);
});

test('cover: an overthrow runs on along the line of the throw, and the nearest free fielder backs it up', () => {
  const spot = overrunSpot({ fromX: 0, fromZ: BAT_Z - 20, stumpsZ: BAT_Z });
  assert.ok(Math.abs(spot.x) < 1e-9 && Math.abs(spot.z - (BAT_Z + OVER_DIST)) < 1e-9);
  assert.equal(chooseBackUp({ spot, people, exclude: [2] }), 1);
  assert.equal(chooseBackUp({ spot, people, exclude: [1, 2] }), 0);
  assert.equal(chooseBackUp({ spot, people, exclude: [0, 1, 2] }), -1);
});
