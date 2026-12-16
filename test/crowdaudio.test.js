import test from 'node:test';
import assert from 'node:assert/strict';
import { boundaryLevel, wicketReaction, milestoneLevel, bowlerMilestoneLevel, noiseLevel, suspenseSeconds, AWAY_SCALE } from '../src/audio/crowdaudio.js';

test('boundaries are bigger for the user side', () => {
  assert.equal(boundaryLevel(6, true), 1); assert.equal(boundaryLevel(4, true), 0.65);
  assert.ok(Math.abs(boundaryLevel(6, false) - AWAY_SCALE) < 1e-9);
});
test('a wicket groans against the user and roars for him', () => {
  assert.deepEqual(wicketReaction(true), { groan: true, gasp: false, roar: 0 });
  assert.equal(wicketReaction(false).gasp, true); assert.ok(wicketReaction(false).roar > 0);
});
test('milestones scale', () => {
  assert.equal(milestoneLevel(0, true), 0);
  assert.ok(milestoneLevel(100, true) > milestoneLevel(50, true));
  assert.ok(milestoneLevel(50, false) < milestoneLevel(50, true));
  assert.equal(bowlerMilestoneLevel({ hatTrick: true }, true), 1);
  assert.equal(bowlerMilestoneLevel({ m: 0 }, true), 0);
});
test('near misses and suspense', () => {
  assert.equal(noiseLevel({}), 0); assert.ok(noiseLevel({ edge: true }) > noiseLevel({ beaten: true }));
  assert.equal(suspenseSeconds(false, 5), 0); assert.equal(suspenseSeconds(true, 0), 1.6); assert.equal(suspenseSeconds(true, 9), 3);
});
