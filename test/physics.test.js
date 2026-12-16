import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeDelivery, stepBall, computeShot, predictLanding,
  BAT_Z, BALL_R, BOUNDARY, runsForFielding,
} from '../src/ball/physics.js';

function fly(delivery) {
  const [x, y, z] = delivery.pos;
  const [vx, vy, vz] = delivery.vel;
  const b = { x, y, z, vx, vy, vz, bounces: 0, onPitch: true };
  let firstBounceZ = null;
  let prev = { ...b };
  for (let i = 0; i < 2000; i++) {
    prev = { ...b };
    if (stepBall(b, 1 / 240) && firstBounceZ === null) firstBounceZ = b.z;
    if (b.z >= BAT_Z) {
      const f = (BAT_Z - prev.z) / (b.z - prev.z);
      return { x: prev.x + (b.x - prev.x) * f, y: prev.y + (b.y - prev.y) * f, firstBounceZ };
    }
  }
  throw new Error('ball never reached batter');
}

test('deliveries pitch at the requested length and reach the requested line', () => {
  for (const speed of [15, 18, 21, 24, 28, 30]) {
    for (const length of [2.5, 3.5, 5, 6.2, 8]) {
      for (const line of [-0.8, 0, 0.6]) {
        const r = fly(makeDelivery({ speed, length, line }));
        assert.ok(Math.abs(r.firstBounceZ - (BAT_Z - length)) < 0.25,
          `bounce z off for ${speed}/${length}: ${r.firstBounceZ}`);
        assert.ok(Math.abs(r.x - line) < 0.1, `line off: ${r.x} vs ${line}`);
        assert.ok(r.y > 0.1 && r.y < 2.0, `height at stumps ${r.y}`);
      }
    }
  }
});

test('perfect timing gives a faster, flatter shot than poor timing', () => {
  const good = computeShot({ t: 0 });
  const poor = computeShot({ t: 0.7 });
  const sp = (v) => Math.hypot(...v);
  assert.ok(sp(good.vel) > sp(poor.vel));
  assert.ok(good.vel[2] < 0, 'ball goes toward the bowler end');
  assert.equal(computeShot({ t: 0.95 }).mishit, true);
});

test('early timing goes to leg side (-x), late to off side (+x)', () => {
  assert.ok(computeShot({ t: -0.6 }).vel[0] < 0);
  assert.ok(computeShot({ t: 0.6 }).vel[0] > 0);
});

test('well-timed lofted shot clears the boundary; weak one does not', () => {
  const carry = (shot) => {
    const [vx, vy, vz] = shot.vel;
    const b = { x: 0, y: 1, z: BAT_Z, vx, vy, vz, bounces: 0, onPitch: false };
    const land = predictLanding(b);
    return Math.hypot(land.x, land.z);
  };
  assert.ok(carry(computeShot({ t: 0, loft: true, ballSpeed: 26 })) > BOUNDARY);
  assert.ok(carry(computeShot({ t: 0.7, loft: true, ballSpeed: 26 })) < BOUNDARY);
});

test('landing prediction matches simulation', () => {
  const shot = computeShot({ t: 0.2, loft: true });
  const [vx, vy, vz] = shot.vel;
  const b = { x: 0, y: 1, z: BAT_Z, vx, vy, vz, bounces: 0, onPitch: false };
  const pred = predictLanding(b);
  while (b.bounces === 0) stepBall(b, 1 / 480);
  assert.ok(Math.hypot(b.x - pred.x, b.z - pred.z) < 0.5);
  assert.ok(b.y <= BALL_R + 1e-6);
});

test('runs scale with fielding time and are capped at 3', () => {
  assert.equal(runsForFielding(1, 15), 0);
  assert.equal(runsForFielding(2.5, 20), 1);
  assert.equal(runsForFielding(60, 60), 3);
});

test('v8.7.1: a defensive shot to a short ball is labelled back-foot, to a full ball forward', () => {
  const short = computeShot({ t: 0, defend: true, pitchLen: 8 });
  const full = computeShot({ t: 0, defend: true, pitchLen: 3 });
  assert.equal(short.foot, 'back');
  assert.equal(short.label, 'Back-foot defence');
  assert.equal(full.foot, 'front');
  assert.equal(full.label, 'Forward defence');
});
