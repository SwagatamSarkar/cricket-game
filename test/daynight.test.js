import test from 'node:test';
import assert from 'node:assert/strict';
import { fadeAt, blendTimes, mixHex, canFade, normalizeFade } from '../src/weather/daynight.js';
import { TIMES } from '../src/stadium/stadium.js';

test('only 20 overs that do not start at night can fade', () => {
  assert.equal(canFade(20, 'day'), true); assert.equal(canFade(20, 'dusk'), true);
  assert.equal(canFade(20, 'night'), false); assert.equal(canFade(10, 'day'), false);
  assert.equal(normalizeFade('on'), 'on'); assert.equal(normalizeFade('x'), 'off');
});
test('a day start holds day, passes dusk near the break and ends at night', () => {
  assert.deepEqual(fadeAt('day', 0), { a: 'day', b: 'day', t: 0 });
  const mid = fadeAt('day', 0.55); assert.equal(mid.b, 'dusk'); assert.ok(mid.t > 0.99);
  const end = fadeAt('day', 1); assert.equal(end.a, 'night'); assert.equal(end.t, 0);
  const between = fadeAt('day', 0.4); assert.equal(between.a, 'day'); assert.equal(between.b, 'dusk'); assert.ok(between.t > 0 && between.t < 1);
});
test('a dusk start goes to night; night never changes', () => {
  assert.equal(fadeAt('dusk', 0).a, 'dusk'); assert.equal(fadeAt('dusk', 1).a, 'night');
  assert.deepEqual(fadeAt('night', 0.5), { a: 'night', b: 'night', t: 0 });
  assert.equal(fadeAt('day', NaN).a, 'day');
});
test('progress never moves the light backwards', () => {
  const rank = { day: 0, dusk: 1, night: 2 };
  let prev = -1;
  for (let p = 0; p <= 1.0001; p += 0.02) { const f = fadeAt('day', p); const v = rank[f.a] + (rank[f.b] - rank[f.a]) * f.t; assert.ok(v >= prev - 1e-9); prev = v; }
});
test('blending mixes colours per channel and numbers by easing', () => {
  assert.equal(mixHex(0x000000, 0xff00ff, 0.5), 0x800080);
  const m = blendTimes(TIMES.day, TIMES.night, 0.5);
  assert.ok(Math.abs(m.night - 0.5) < 1e-9); assert.ok(m.sun > TIMES.night.sun && m.sun < TIMES.day.sun);
  assert.equal(m.skyTop, mixHex(TIMES.day.skyTop, TIMES.night.skyTop, 0.5));
  assert.equal(m.sunPos.length, 3);
  assert.deepEqual(blendTimes(TIMES.day, TIMES.night, 0), { ...TIMES.day });
  assert.ok(m.floodK > 0);
});
