import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, profileFor, bowlLayout, standSpans, inGap, roofedSpans } from '../src/groundprofile.js';
import { shapeFor } from '../src/stadiumshape.js';
import { VENUES, venueById } from '../src/venues.js';

const derived = VENUES.filter((v) => !PROFILES[v.id] && profileFor(v.id));
test('large and huge roofed grounds have a profile; the others do not', () => {
  for (const v of VENUES) {
    const roofed = v.stadium.roof !== 'none' && ['large', 'huge'].includes(v.stadium.capacity);
    assert.equal(!!profileFor(v.id), roofed || !!PROFILES[v.id], v.id);
  }
  assert.equal(derived.length, 30);
  assert.equal(profileFor('nowhere'), null);
});
test('derived grounds: a two-tier bowl with whole stands and no signature structure', () => {
  for (const v of derived) {
    const p = profileFor(v.id), sh = shapeFor(v.stadium), L = bowlLayout(sh, p, 69.5), { spans, gaps, cut } = standSpans(p);
    assert.equal(cut, null, v.id); assert.equal(spans.length, p.stands); assert.equal(gaps.length, p.stands);
    assert.ok(!inGap(gaps, -Math.PI / 2), `${v.id}: a stand faces the main camera`);
    assert.equal(L.rows.length, sh.rows, v.id);
    for (let i = 1; i < L.rows.length; i++) assert.ok(L.rows[i].h > L.rows[i - 1].h, `${v.id}: rows only climb`);
    assert.ok(L.rLip < L.rLast && L.rLip > 69.5 - 1, `${v.id}: the upper deck overhangs without reaching the boards`);
  }
});
test('a partial roof covers only the stands behind the batter', () => {
  const { spans } = standSpans(profileFor('mumbai')), arc = profileFor('mumbai').roofArc;
  const covered = roofedSpans(spans, arc), total = covered.reduce((n, s) => n + s.a1 - s.a0, 0);
  assert.ok(total < arc && total > arc * 0.85, 'the arc less its gaps');
  for (const s of covered) assert.ok(Math.abs(Math.atan2(Math.sin(s.mid - Math.PI / 2), Math.cos(s.mid - Math.PI / 2))) <= arc / 2);
  const ten = profileFor('adelaide'); // ten stands: the arc ends part way along a stand (with twelve it ends in a stairway)
  assert.ok(roofedSpans(standSpans(ten).spans, ten.roofArc).some((s) => s.cut0 || s.cut1));
  assert.equal(roofedSpans(spans).length, spans.length);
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
