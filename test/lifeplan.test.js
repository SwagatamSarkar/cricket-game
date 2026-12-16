import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { planSkyline, hashSeed } from '../src/scenery/skyline.js';
import { planLife } from '../src/scenery/lifeplan.js';

const plans = VENUES.map((v) => { const plan = planSkyline(v.skyline, hashSeed(v.id)); return { v, plan, life: planLife(plan, v.id) }; });

test('v8.28 life: the plan is deterministic and ignores Math.random', () => {
  const real = Math.random; Math.random = () => { throw new Error('Math.random used'); };
  try { for (const { v, plan, life } of plans) assert.deepEqual(planLife(plan, v.id), life, v.id); } finally { Math.random = real; }
});

test('v8.28 life: every ground has 2 to 3 flocks, a sane number of birds, and bounded totals', () => {
  for (const { v, life } of plans) {
    assert.ok(life.birds.length >= 2 && life.birds.length <= 3, v.id);
    const n = life.birds.reduce((a, f) => a + f.n, 0);
    assert.ok(n >= 10 && n <= 27, `${v.id}: ${n} birds`);
    for (const f of life.birds) assert.ok(f.r >= 120 && f.r <= 240 && f.y >= 34 && f.y <= 78 && Math.abs(f.dir) === 1, v.id);
    assert.ok(life.cars >= 5 && life.cars <= 12 && life.beacons.length <= 8 && life.boats.length <= 10, v.id);
  }
});

test('v8.28 life: boats appear only where a sea or lake strip is drawn, and sit on it', () => {
  for (const { v, plan, life } of plans) {
    const strips = plan.landmarks.filter((l) => l.id === 'sea-strip' || l.id === 'lake-strip');
    if (!strips.length) assert.equal(life.boats.length, 0, v.id);
    else assert.ok(life.boats.length >= 3, v.id);
    for (const b of life.boats) { assert.ok(b.strip < strips.length && Math.abs(b.x) <= 150 && b.z >= -22 && b.z <= 38 && b.speed !== 0, v.id); }
  }
  assert.ok(plans.find((p) => p.v.id === 'darwin').life.boats.length > 0);
});

test('v8.28 life: the sky is varied, not the same on every ground', () => {
  const air = new Set(plans.map((p) => p.life.air));
  assert.ok(air.has('aircraft') && air.has('blimp') && air.has(null));
  assert.ok(new Set(plans.map((p) => JSON.stringify(p.life.birds))).size > 60);
});

test('v8.28 life: beacons sit on the tallest towers and tall landmarks only', () => {
  const hk = plans.find((p) => p.v.id === 'hongkong'); // tall-needle plus 30 towers
  assert.ok(hk.life.beacons.length >= 4);
  for (const { life } of plans) for (const b of life.beacons) assert.ok(b.y > 16 && b.phase >= 0 && b.phase < 1);
});
