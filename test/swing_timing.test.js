// v6.5 feel fixes: grounded rolling balls, and symmetric swing-contact timing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stepBall, CONTACT_Z, CONTACT_HALF } from '../src/ball/physics.js';
import { contactTiming, assistOf, SWING_CONTACT } from '../src/batting/timing.js';

function lcg(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

test('a ball that rolls without bouncing counts as grounded', () => {
  const b = { x: 0, y: 0.8, z: 9.3, vx: 0, vy: -0.5, vz: -20, bounces: 0, onPitch: false, ax: 0, turn: 0 };
  for (let i = 0; i < 240 && b.bounces === 0; i++) stepBall(b, 1 / 240);
  assert.equal(b.bounces, 1);
});

// Human swing with timing jitter: the swing is judged at SWING_CONTACT after the press.
function sim(diff, speed, sigma, n = 20000, seed = 3) {
  const rnd = lcg(seed); const as = assistOf(diff);
  const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  let hit = 0, sumX = 0;
  for (let i = 0; i < n; i++) {
    const press = -SWING_CONTACT + g() * sigma; // ball reaches the contact point at t = 0
    const dz = speed * (press + SWING_CONTACT);
    const ct = contactTiming({ dz, half: CONTACT_HALF, accept: as.accept, forgive: as.forgive });
    if (ct.hit) { hit++; sumX += ct.x; }
  }
  return { rate: hit / n, meanX: sumX / Math.max(1, hit) };
}

test('swing timing has no early bias (mean error near zero)', () => {
  for (const d of ['easy', 'medium', 'hard']) assert.ok(Math.abs(sim(d, 28, 0.06).meanX) < 0.05, d);
});

test('a human with ~60 ms jitter still connects often at 28 m/s', () => {
  assert.ok(sim('easy', 28, 0.06).rate > 0.93);
  assert.ok(sim('medium', 28, 0.06).rate > 0.85);
  assert.ok(sim('hard', 28, 0.06).rate > 0.72);
});

test('a perfectly timed swing is graded perfect', () => {
  const ct = contactTiming({ dz: 0, half: CONTACT_HALF, accept: assistOf('medium').accept });
  assert.equal(ct.hit, true); assert.equal(ct.t, 0);
  assert.ok(CONTACT_Z > 0);
});
