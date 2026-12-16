import test from 'node:test';
import assert from 'node:assert/strict';
import { fovForAspect, homePosition, projectedHeightPx, OLD_VFOV, FOV_MIN, FOV_MAX, HFOV } from '../src/camera/framing.js';
import { BAT_Z } from '../src/ball/physics.js';
import { HOME_POS } from '../src/camera/cutscene.js';

const RAD = Math.PI / 180;

test('fovForAspect keeps the horizontal view constant across common aspects', () => {
  for (const aspect of [1.6, 16 / 9, 2.0, 2.2]) {
    const v = fovForAspect(aspect);
    const h = 2 * Math.atan(Math.tan((v * RAD) / 2) * aspect) / RAD;
    assert.ok(Math.abs(h - HFOV) < 0.5, `aspect ${aspect}: hfov ${h}`);
  }
});

test('fovForAspect is clamped and survives bad input', () => {
  assert.equal(fovForAspect(0.3), FOV_MAX);   // tall window
  assert.equal(fovForAspect(6), FOV_MIN);     // ultra-wide
  for (const bad of [NaN, 0, -1, undefined, Infinity]) {
    const v = fovForAspect(bad);
    assert.ok(Number.isFinite(v) && v >= FOV_MIN && v <= FOV_MAX, String(bad));
  }
});

test('fielders at the boundary are noticeably taller on screen than in v5.1', () => {
  const cam = homePosition();
  const oldCam = [0, 3.4, BAT_Z + 6.5];
  const dist = (c, z) => Math.hypot(c[1] - 0.9, c[2] - z);
  // a deep fielder 55 m from the pitch centre and a mid-field one 25 m out
  for (const [z, minGain] of [[-45, 1.2], [-15, 1.2]]) {
    const before = projectedHeightPx(1.8, dist(oldCam, z), OLD_VFOV, 720);
    const after = projectedHeightPx(1.8, dist(cam, z), fovForAspect(16 / 9), 720);
    assert.ok(after / before >= minGain, `z=${z}: gain ${after / before}`);
  }
});

test('the batter does not grow much in frame', () => {
  const cam = homePosition();
  const before = projectedHeightPx(1.8, Math.hypot(3.4 - 0.9, 16.5 - 10.6), OLD_VFOV, 720);
  const after = projectedHeightPx(1.8, Math.hypot(cam[1] - 0.9, cam[2] - 10.6), fovForAspect(16 / 9), 720);
  assert.ok(after / before < 1.2, `batter gain ${after / before}`);
});

test('the intro flyover ends where the play camera starts', () => {
  const cam = homePosition();
  assert.deepEqual(HOME_POS, cam);
});
