// v6.6: direction keys pick the shot; straight drive reachable; flick spreads; nets shot picker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyShot, SHOT_LABEL } from '../src/batting/shots.js';
import { computeShot } from '../src/ball/physics.js';
import { FORCE_SHOTS, normalizeForce } from '../src/modes/practice.js';

const deg = (v) => (Math.atan2(v[0], -v[2]) * 180) / Math.PI;
const full = { pitchLen: 3.5, ballY: 0.7, ballX: 0.4 };
const spinLow = { spin: true, ballY: 0.4, pitchLen: 3, ballX: 0.4 };

test('no direction key at a full ball is a straight drive at any timing', () => {
  for (const t of [-0.7, -0.3, 0, 0.3, 0.7]) {
    const s = computeShot({ t, aim: 0, ...full });
    assert.equal(s.type, 'drive', `t=${t}`);
    assert.ok(Math.abs(deg(s.vel)) < 26, `straight angle ${deg(s.vel)} at t=${t}`);
  }
});

test('D at a full ball is a cover drive; A is an on drive or a flick', () => {
  assert.equal(classifyShot({ ...full, aim: 1 }), 'cover');
  assert.equal(classifyShot({ ...full, aim: -1 }), 'onDrive');
  assert.equal(classifyShot({ ...full, ballX: 0.1, aim: -1 }), 'flick');
  assert.equal(classifyShot({ ...full, aim: -1, loft: true }), 'slog');
  assert.equal(classifyShot({ ...full, aim: 0, loft: true }), 'lofted');
});

test('off-side cuts are never labelled reverse sweep', () => {
  // short ball outside off against spin, D held
  assert.equal(classifyShot({ ...spinLow, pitchLen: 7, ballY: 0.6, ballX: 0.9, aim: 1 }), 'cut');
  // low ball well outside off against spin, D held
  assert.notEqual(classifyShot({ ...spinLow, ballX: 1.0, aim: 1 }), 'reverseSweep');
  // the reverse sweep still exists for a ball in line
  assert.equal(classifyShot({ ...spinLow, aim: 1 }), 'reverseSweep');
});

test('timing no longer picks the shot family', () => {
  for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) assert.equal(classifyShot({ ...full, aim: 0, t }), 'drive');
});

test('flicks spread across the leg side with timing (not one fielder)', () => {
  const angles = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((t) => deg(computeShot({ t, aim: -1, pitchLen: 3.5, ballY: 0.45, ballX: 0.1 }).vel));
  assert.ok(angles.every((a) => a < 0), `all leg side: ${angles}`);
  assert.ok(Math.max(...angles) - Math.min(...angles) > 40, `spread ${angles}`);
  assert.ok(angles[0] > angles[6], 'early is in front of square, late is finer');
});

test('every shot type can be forced and goes the way its name says', () => {
  for (const f of FORCE_SHOTS.filter((x) => x !== 'auto')) {
    const s = computeShot({ t: 0.1, force: f, aim: 0, ballSpeed: 26, ...full });
    assert.equal(s.type, f);
    assert.ok(SHOT_LABEL[f]);
  }
  assert.ok(deg(computeShot({ t: 0, force: 'cover', ...full }).vel) > 10);
  assert.ok(deg(computeShot({ t: 0, force: 'onDrive', ...full }).vel) < -10);
  assert.ok(deg(computeShot({ t: 0, force: 'pull', ...full }).vel) < -40);
  assert.equal(normalizeForce('junk'), 'auto');
  assert.equal(normalizeForce('cut'), 'cut');
});

import { chooseInterceptor, fieldSetting } from '../src/fielding/fielding.js';
import { BAT_Z } from '../src/ball/physics.js';

test('the fielder who can reach the ball first chases it, and flicks reach more than one fielder', () => {
  const f = fieldSetting('pace').fielders.filter(([, z]) => z < BAT_Z - 3);
  const hit = (t) => { const s = computeShot({ t, aim: -1, ballSpeed: 26, ballY: 0.45, ballX: 0.2, pitchLen: 3.5 }); return { x: 0, y: 0.8, z: 9.3, vx: s.vel[0], vy: s.vel[1], vz: s.vel[2], bounces: 0 }; };
  const seen = new Set();
  for (let t = -0.8; t <= 0.8; t += 0.1) { const r = chooseInterceptor(hit(t), f); if (r) seen.add(r.index); }
  assert.ok(seen.size >= 2, `flicks went to ${seen.size} fielder(s)`);
  // a ball hit straight at a fielder is his
  const r = chooseInterceptor({ x: 0, y: 1, z: 9.3, vx: 0, vy: 0, vz: -16, bounces: 0 }, [[0.3, -20], [30, -20]]);
  assert.equal(r.index, 0);
  // nobody can reach a ball hit far from everyone, quickly
  assert.equal(chooseInterceptor({ x: 0, y: 0.3, z: 0, vx: 60, vy: 0, vz: 0, bounces: 1 }, [[0, 50]], { maxT: 1.5 }), null);
});
