import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, profileFor, bowlLayout, standSpans, inGap } from '../src/groundprofile.js';
import { shapeFor } from '../src/stadiumshape.js';
import { venueById } from '../src/venues.js';

test('only the pilot grounds have a profile', () => {
  assert.ok(profileFor('london') && profileFor('kolkata')); assert.equal(profileFor('sydney'), null);
});
for (const id of Object.keys(PROFILES)) {
  test(`${id}: the layout is a sane two-tier bowl`, () => {
    const sh = shapeFor(venueById(id).stadium), L = bowlLayout(sh, PROFILES[id], 69.5);
    assert.equal(L.rows.length, sh.rows);
    assert.ok(L.rows.some((r) => r.tier === 0) && L.rows.some((r) => r.tier === 1));
    for (let i = 1; i < L.rows.length; i++) assert.ok(L.rows[i].h > L.rows[i - 1].h, 'rows only climb');
    assert.ok(L.rows.filter((r) => r.shade < 1).length >= 3, 'the rows under the overhang are shaded');
    assert.ok(L.rLip < L.rLast, 'the upper deck overhangs the lower tier');
    assert.ok(L.outerR > L.rLast && L.topH > L.hLast);
  });
  test(`${id}: stands tile the circle with gaps between`, () => {
    const { spans, gaps } = standSpans(PROFILES[id]);
    assert.equal(gaps.length, PROFILES[id].stands); assert.ok(spans.length >= PROFILES[id].stands - 1, 'the signature stand is split or replaced');
    for (const s of spans) assert.ok(s.a1 > s.a0);
    const { cut } = standSpans(PROFILES[id]); assert.ok(cut && cut.w > 0, 'a stretch is kept for the signature building');
    for (const s of spans) assert.ok(s.a1 <= cut.a - cut.w / 2 + 1e-9 || s.a0 >= cut.a + cut.w / 2 - 1e-9, 'no seating where the signature stands');
    assert.ok(!inGap(gaps, -Math.PI / 2), 'a stand faces the main camera');
    assert.ok(inGap(gaps, gaps[0].a));
  });
}
