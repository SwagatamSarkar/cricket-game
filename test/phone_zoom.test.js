// v8.36: the phone-only tighter picture (pure constant and URL override).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHONE_ZOOM, phoneZoom, fovForAspect } from '../src/camera/framing.js';

test('the phone zoom is a tighter lens, and the URL can retune it within limits', () => {
  assert.ok(PHONE_ZOOM < 1 && PHONE_ZOOM >= 0.5);
  assert.equal(phoneZoom(''), PHONE_ZOOM);
  assert.equal(phoneZoom('?quality=low&pzoom=0.7'), 0.7);
  assert.equal(phoneZoom('?pzoom=0.1'), 0.5);
  assert.equal(phoneZoom('?pzoom=3'), 1);
  assert.equal(phoneZoom('?pzoom=abc'), PHONE_ZOOM);
});
test('at 844x390 it makes a player about a third taller on screen and the lens stays in the draw limits', () => {
  const v = fovForAspect(844 / 390), t = v * PHONE_ZOOM;
  assert.ok(Math.abs(Math.tan(v * Math.PI / 360) / Math.tan(t * Math.PI / 360) - 1.33) < 0.06);
  assert.ok(t > 10 && t < v);
});
