import test from 'node:test';
import assert from 'node:assert/strict';
import { splashPlacement, splashAlpha, SPLASH_END } from '../src/stadium/venuesplash.js';
import { INTRO_DURATION } from '../src/camera/cutscene.js';

test('the venue splash lies on the outfield, inside the boundary and clear of the pitch', () => {
  for (const aspect of [16 / 9, 9 / 19]) {
    const p = splashPlacement(aspect), r = Math.hypot(p.x, p.z);
    assert.ok(r + p.width / 2 < 60, `inside the rope: r=${r}`);
    assert.ok(r > 15, `clear of the pitch: r=${r}`);
  }
});
test('the splash fades in, holds, and is gone well before play', () => {
  assert.equal(splashAlpha(0), 0);
  assert.equal(splashAlpha(2), 1);
  assert.equal(splashAlpha(SPLASH_END), 0);
  assert.ok(SPLASH_END < INTRO_DURATION);
});
