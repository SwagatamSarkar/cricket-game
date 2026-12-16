import test from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER, WEATHER_IDS, weatherLook, lerpHex, rainField, rainCount, rainStep, RAIN, FOG_FLOOR } from '../src/weather/weather.js';
import { FxClock, SLOW_RAMP, connectProfile } from '../src/render/connect.js';

const T = {
  day: { skyTop: 0x4a90d9, skyHorizon: 0xcfe8f8, fog: 0xcfe8f8, fogNear: 90, fogFar: 260, hemi: 0.85, sun: 1.4, stars: 0, clouds: 0.95, night: 0 },
  night: { skyTop: 0x030814, skyHorizon: 0x16264a, fog: 0x0a1428, fogNear: 60, fogFar: 230, hemi: 0.42, sun: 0.45, stars: 1, clouds: 0, night: 1 },
};
const lum = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

test('v8.1.2: clear weather leaves the time of day exactly as it was', () => {
  for (const t of Object.values(T)) {
    const L = weatherLook(t, 'clear');
    assert.deepEqual([L.skyTop, L.skyHorizon, L.fog, L.fogNear, L.fogFar, L.sun, L.hemi, L.stars, L.rain], [t.skyTop, t.skyHorizon, t.fog, t.fogNear, t.fogFar, t.sun, t.hemi, t.stars, 0]);
  }
  assert.deepEqual(weatherLook(T.day, 'hail'), weatherLook(T.day, 'clear'));
});

test('v8.1.2: overcast, rain and fog dim the sun, grey the sky and pull the fog in, but never past the floor', () => {
  for (const id of ['overcast', 'light-rain', 'fog']) for (const t of Object.values(T)) {
    const L = weatherLook(t, id);
    assert.ok(L.sun < t.sun + 1e-9 && L.fogFar <= t.fogFar && L.fogFar >= FOG_FLOOR.far && L.fogNear >= FOG_FLOOR.near, id);
    assert.ok(L.cloudVisible || t.night >= 0.95);
  }
  const o = weatherLook(T.day, 'overcast');
  assert.ok(o.sun < 0.6 * T.day.sun && o.skyTop !== T.day.skyTop && lum(o.skyTop) > lum(T.day.skyTop) * 0.6);
  assert.ok(weatherLook(T.day, 'fog').fogFar < weatherLook(T.day, 'overcast').fogFar);
  // a grey tint must not turn a night sky bright
  assert.ok(lum(weatherLook(T.night, 'overcast').skyTop) < 80);
  assert.ok(weatherLook(T.night, 'overcast').stars < T.night.stars);
});

test('v8.1.2: only light rain makes rain, and the streaks stay in their box and wrap at the ground', () => {
  assert.deepEqual(WEATHER_IDS.filter((id) => weatherLook(T.day, id).rain > 0), ['light-rain']);
  assert.equal(rainCount(0), 0); assert.equal(rainCount(0.35), RAIN.count); assert.equal(rainCount(9), RAIN.count);
  let k = 7; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const f = rainField(rnd, 300);
  for (let i = 0; i < 300; i++) assert.ok(Math.abs(f[i * 3]) <= RAIN.halfW && f[i * 3 + 1] >= 0 && f[i * 3 + 1] <= RAIN.height && Math.abs(f[i * 3 + 2]) <= RAIN.halfW);
  let y = 0.2; for (let i = 0; i < 40; i++) { y = rainStep(y, 0.05); assert.ok(y >= 0 && y <= RAIN.height + 1e-9); }
  assert.ok(Math.abs(rainStep(5, 0.1) - (5 - RAIN.speed * 0.1)) < 1e-9);
});

test('v8.1.2: lerpHex blends channels and clamps', () => {
  assert.equal(lerpHex(0x000000, 0xffffff, 0.5), 0x808080);
  assert.equal(lerpHex(0x102030, 0x405060, 0), 0x102030);
  assert.equal(lerpHex(0x102030, 0x405060, 2), 0x405060);
});

test('v8.1.2: hit-stop at contact is short and slow-mo eases in', () => {
  for (const tier of ['good', 'great', 'perfect']) {
    const p = connectProfile(tier, { type: 'drive', vel: [0, 5, -25] });
    assert.ok(p.hitStop <= 0.05, `${tier} ${p.hitStop}`);
  }
  const fx = new FxClock(); fx.trigger({ hitStop: 0, slowScale: 0.5, slowDur: 0.24, shake: 0, shakeDur: 0, punch: 0, flash: 0 });
  const steps = []; for (let i = 0; i < 20; i++) steps.push(fx.step(1 / 60).dt * 60);
  assert.ok(steps[0] > 0.8, `first frame ${steps[0]}`);                 // no lurch: the first frame is nearly full speed
  assert.ok(Math.min(...steps) < 0.65 && Math.min(...steps) >= 0.5 - 1e-9);
  assert.ok(steps.slice(-1)[0] > 0.99);                                  // and it is back to full speed
  for (let i = 1; i < 3; i++) assert.ok(steps[i] <= steps[i - 1] + 1e-9); // easing in
  assert.ok(SLOW_RAMP > 0 && SLOW_RAMP <= 0.08);
});
