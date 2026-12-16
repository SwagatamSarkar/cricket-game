import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOT_LABEL, poseOf } from '../src/batting/shots.js';
import { SHOT_POSES, BATTER_MODES, OUT_HOLD, WALK_SPEED } from '../src/players/animation.js';

const KEYS = ['gx', 'gy', 'gz', 'phi', 'psi', 'yaw', 'lean', 'stride', 'hipsY', 'pitch', 'hx'];
const same = (a, b) => KEYS.every((k) => a[k] === b[k]);

test('v7.11: every labelled shot has its own batting pose with all keys finite', () => {
  for (const t of Object.keys(SHOT_LABEL)) {
    const p = SHOT_POSES[poseOf(t)];
    assert.ok(p, `pose for ${t}`);
    for (const part of ['back', 'follow']) for (const k of KEYS) assert.ok(Number.isFinite(p[part][k]), `${t}.${part}.${k}`);
    assert.ok(p.Ti > 0 && p.Tf > 0, t);
  }
});

test('v7.11: shots that used to share a pose now look different', () => {
  for (const [a, b] of [['lateCut', 'cut'], ['upperCut', 'cut'], ['hook', 'pull'], ['onDrive', 'drive']]) {
    assert.notEqual(poseOf(a), poseOf(b));
    assert.ok(!same(SHOT_POSES[a].follow, SHOT_POSES[b].follow), `${a} vs ${b}`);
  }
});

test('v7.11: batter modes include the new dismissal and celebration modes', () => {
  for (const m of ['stance', 'run', 'rest', 'salute', 'out', 'milestone']) assert.ok(BATTER_MODES.includes(m), m);
});

test('v7.11: the walk off starts after a short reaction and is slower than a jog', () => {
  assert.ok(OUT_HOLD > 0.5 && OUT_HOLD < 2);
  assert.ok(WALK_SPEED > 0.8 && WALK_SPEED < 2.5);
});
