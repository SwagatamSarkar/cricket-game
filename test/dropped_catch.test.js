// v7.10.1: a dropped catch spills instead of flying on to the rope.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spillBall, SPILL_KEEP } from '../src/fielding/fielding.js';
import { stepBall, BOUNDARY } from '../src/ball/physics.js';

const lofted = () => ({ x: 0, y: 1.4, z: -58, vx: 0, vy: -4, vz: -20, bounces: 0, onPitch: false, ax: 0, turn: 0 });
const reachesRope = (b) => {
  for (let i = 0; i < 900; i++) { stepBall(b, 1 / 60); if (Math.hypot(b.x, b.z) >= BOUNDARY) return true; }
  return false;
};

test('without a spill the dropped ball runs on to the rope', () => {
  assert.equal(reachesRope(lofted()), true);
});
test('a spilled ball loses its pace and stays in the field', () => {
  const b = spillBall(lofted());
  assert.ok(Math.abs(Math.abs(b.vz) - 20 * SPILL_KEEP) < 1e-9);
  assert.ok(b.vy <= 0);
  assert.equal(reachesRope(b), false);
});
test('a spill never sends the ball upward', () => {
  assert.equal(spillBall({ vx: 5, vy: 3, vz: 5 }).vy, 0);
});
