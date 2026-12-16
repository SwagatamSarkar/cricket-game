import test from 'node:test';
import assert from 'node:assert/strict';
import { swayAt, applySway, SWAY_POS, SWAY_ROT } from '../src/game/view/sway.js';

test('v8.28 sway: zero when off, tiny when on, a pure function of time', () => {
  assert.deepEqual(swayAt(12.3, false), { x: 0, y: 0, z: 0, roll: 0 });
  for (let t = 0; t < 120; t += 0.37) {
    const s = swayAt(t, true);
    assert.ok(Math.abs(s.x) <= SWAY_POS && Math.abs(s.y) <= SWAY_POS && Math.abs(s.roll) <= SWAY_ROT && s.z === 0);
    assert.deepEqual(s, swayAt(t, true));
  }
});

test('v8.28 sway: applying it and undoing it leaves the camera exactly as it was', () => {
  const cam = { position: { x: 1, y: 2, z: 3, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, rotation: { z: 0.25 } };
  const undo = applySway(cam, 5.5, true);
  assert.ok(cam.position.x !== 1 || cam.position.y !== 2);
  undo();
  assert.deepEqual([cam.position.x, cam.position.y, cam.position.z, cam.rotation.z], [1, 2, 3, 0.25]);
  const noop = applySway(cam, 5.5, false); noop();
  assert.equal(cam.position.x, 1);
});
