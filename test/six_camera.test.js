import test from 'node:test';
import assert from 'node:assert/strict';
import { sixShot, wideShot, SIX_HFOV, WIDE_HFOV } from '../src/camera/broadcast.js';

test('sixShot is higher than the plain wide shot and looks ahead of the ball', () => {
  const a = { ballX: 20, ballY: 15, ballZ: -30, landX: 50, landZ: -50 };
  const s = sixShot(a), w = wideShot({ ballX: 50, ballZ: -50 });
  assert.ok(s.pos[1] > w.pos[1]);
  assert.ok(s.look[0] > 20 && s.look[0] < 50 && s.look[2] < -30 && s.look[2] > -50);
  assert.ok(s.look[1] >= 1.5 && s.look[1] <= 5);
  assert.ok(SIX_HFOV > WIDE_HFOV);
});

test('sixShot survives missing input', () => {
  const s = sixShot();
  for (const v of [...s.pos, ...s.look]) assert.ok(Number.isFinite(v));
});
