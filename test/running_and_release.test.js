import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { legByeRuns, legByeDeflection, byeDeflection } from '../src/match/extras.js';
import { shouldSetOff } from '../src/fielding/fielding.js';
import { INTRO_DURATION, introCamera } from '../src/camera/cutscene.js';
import { VERSION } from '../src/core/version.js';

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('leg byes need a shot, and there are none off a no-ball', () => {
  assert.equal(legByeRuns({ swung: true }), true);
  assert.equal(legByeRuns({ swung: false }), false);
  assert.equal(legByeRuns({ swung: true, noBall: true }), false);
});

test('a bye is called sooner and closer to a fielder than a hit', () => {
  assert.equal(shouldSetOff({ time: 0.3, nearest: 4, extra: true }), true);
  assert.equal(shouldSetOff({ time: 0.3, nearest: 4 }), false);
  assert.equal(shouldSetOff({ time: 0.3, nearest: 2, extra: true }), false);
});

test('a ball off the pad goes to the leg side of either hand', () => {
  const rnd = seeded(5);
  for (let i = 0; i < 500; i++) {
    for (const hand of [1, -1]) {
      const [vx, vy, vz] = legByeDeflection({ hand, rnd });
      assert.ok(vx * hand < 0 && vy > 0, `${hand}: ${vx}`);
      const speed = Math.hypot(vx, vz);
      assert.ok(speed >= 8 && speed <= 16);
    }
  }
});

test('a ball off the glove carries on behind, the way it was going', () => {
  const rnd = seeded(9);
  for (let i = 0; i < 500; i++) {
    for (const cx of [-1, 1]) {
      const [vx, vy, vz] = byeDeflection({ vel: [0.4 * cx, -2, 28], cx, rnd });
      assert.ok(vx * cx > 0 && vy > 0 && vz >= 6 && vz < 28);
    }
  }
});

test('the intro is short and never stops moving until it has arrived', () => {
  assert.ok(INTRO_DURATION <= 10);
  for (let t = 0.2; t < INTRO_DURATION - 1.2; t += 0.2) {
    const a = introCamera(t).pos, b = introCamera(t + 0.2).pos;
    assert.ok(Math.hypot(...b.map((v, i) => v - a[i])) > 0.2, `still at ${t}`);
  }
});

test('the version on the splash screen is the package version', () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
  assert.equal(read('package.json').version, VERSION);
  assert.equal(read('package-lock.json').version, VERSION);
  assert.equal(read('package-lock.json').packages[''].version, VERSION);
});
