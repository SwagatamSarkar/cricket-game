import test from 'node:test';
import assert from 'node:assert/strict';
import { stripePlan, bandAt, STRIPE_KINDS } from '../src/stadium/stripes.js';
import { VENUES } from '../src/stadium/venues.js';

test('a ground always gets the same plan', () => { assert.deepEqual(stripePlan('london'), stripePlan('london')); });
test('plans are valid and grounds differ', () => {
  const kinds = new Set(), keys = new Set();
  for (const v of VENUES) {
    const p = stripePlan(v.id); kinds.add(p.kind); keys.add(JSON.stringify(p));
    assert.ok(STRIPE_KINDS.includes(p.kind)); assert.ok(p.width >= 3 && p.width <= 8); assert.ok(p.contrast >= 0.6 && p.contrast <= 1);
  }
  assert.ok(kinds.size >= 4, 'at least four kinds appear across the grounds');
  assert.ok(keys.size > VENUES.length * 0.9, 'almost every ground has its own plan');
});
test('bands alternate across one width', () => {
  const p = { kind: 'along', width: 4, angle: 0, phase: 0, contrast: 1 };
  assert.notEqual(bandAt(p, 1, 0), bandAt(p, 5, 0)); assert.equal(bandAt(p, 1, 0), bandAt(p, 1, 30));
  const c = { ...p, kind: 'checker' }; assert.notEqual(bandAt(c, 1, 1), bandAt(c, 5, 1)); assert.equal(bandAt(c, 1, 1), bandAt(c, 5, 5));
});
