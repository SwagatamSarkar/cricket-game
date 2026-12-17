import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, profileFor, derivedProfile, bowlLayout, standSpans, inGap, roofedSpans, STAND_BAND, DERIVED_RANGES, MIN_ROWS, mixHex } from '../src/stadium/groundprofile.js';
import { shapeFor } from '../src/stadium/stadiumshape.js';
import { VENUES, venueById } from '../src/stadium/venues.js';

const derived = VENUES.filter((v) => !PROFILES[v.id] && profileFor(v.id));
test('roofed medium, large and huge grounds with room for two tiers have a profile; the others do not', () => {
  for (const v of VENUES) {
    const roofed = v.stadium.roof !== 'none' && ['medium', 'large', 'huge'].includes(v.stadium.capacity) && shapeFor(v.stadium).rows >= MIN_ROWS;
    assert.equal(!!profileFor(v.id), roofed || !!PROFILES[v.id], v.id);
  }
  assert.equal(derived.length, 43);
  assert.equal(profileFor('nowhere'), null);
  for (const id of ['barbados', 'bristol', 'harare']) assert.equal(profileFor(id), null, `${id}: a low bowl keeps the single ring`);
});
test('derived grounds: a two-tier bowl with whole stands; a signature building only where the venue names one', () => {
  const sigs = [];
  for (const v of derived) {
    const p = profileFor(v.id), sh = shapeFor(v.stadium), L = bowlLayout(sh, p, 69.5), { spans, gaps, cut } = standSpans(p);
    if (p.sig) { sigs.push(v.id); assert.ok(cut && cut.w > 0, v.id); } else { assert.equal(cut, null, v.id); assert.equal(spans.length, p.stands); }
    assert.equal(gaps.length, p.stands);
    assert.ok(!inGap(gaps, -Math.PI / 2), `${v.id}: a stand faces the main camera`);
    assert.ok(!inGap(gaps, p.sig ? cut.a : 0, 0) || !p.sig, `${v.id}: the signature building stands on a stand, not a stairway`);
    assert.equal(L.rows.length, sh.rows, v.id);
    for (let i = 1; i < L.rows.length; i++) assert.ok(L.rows[i].h > L.rows[i - 1].h, `${v.id}: rows only climb`);
    assert.ok(L.rLip < L.rLast && L.rLip > 69.5 - 1, `${v.id}: the upper deck overhangs without reaching the boards`);
    for (const s of spans) assert.ok(s.a1 > s.a0, `${v.id}: no stand is narrower than its gap`);
    if (p.sig) for (const s of spans) assert.ok(s.a1 <= cut.a - cut.w / 2 + 1e-9 || s.a0 >= cut.a + cut.w / 2 - 1e-9, `${v.id}: no seating where the building stands`);
    if (p.sig) assert.ok(Math.abs(Math.atan2(Math.sin(cut.a + Math.PI / 2), Math.cos(cut.a + Math.PI / 2))) > 0.5, `${v.id}: the building is clear of the sightscreen line`);
  }
  assert.deepEqual(sigs.sort(), ['birmingham', 'cardiff', 'centurion', 'glasgow', 'manchester', 'nottingham', 'portofspain']);
  assert.equal(profileFor('manchester').sig, 'pavilion'); assert.equal(profileFor('birmingham').sig, 'clock-tower');
});
test('derived profiles are deterministic, inside their ranges and unlike each other', () => {
  const seen = new Set();
  for (const v of derived) {
    const p = profileFor(v.id), again = derivedProfile(v);
    assert.deepEqual(p, again, `${v.id}: same id, same profile`);
    const band = STAND_BAND[v.stadium.capacity];
    assert.ok(p.stands >= band[0] && p.stands <= band[1], `${v.id}: stands ${p.stands}`);
    for (const k of Object.keys(DERIVED_RANGES)) assert.ok(p[k] >= DERIVED_RANGES[k][0] && p[k] <= DERIVED_RANGES[k][1], `${v.id}: ${k} ${p[k]}`);
    assert.ok(p.trim !== p.wall && p.wall !== p.step, `${v.id}: the greys differ`);
    seen.add(JSON.stringify([p.stands, p.gapDeg, p.lowerShare, p.overhang, p.concourseH, p.roofRibs, p.trim, p.wall, p.step, p.sightFrame]));
  }
  assert.equal(seen.size, derived.length, 'no two derived grounds share the same numbers and colours');
  assert.ok(new Set(derived.map((v) => profileFor(v.id).trim)).size >= 20, 'trim colours are not one grey');
  assert.ok(new Set(derived.map((v) => profileFor(v.id).stands)).size >= 5, 'stand counts vary');
});
test('the pilots are unchanged', () => {
  assert.equal(PROFILES.london.stands, 9); assert.equal(PROFILES.london.gapDeg, 4.2); assert.equal(PROFILES.kolkata.stands, 12); assert.equal(PROFILES.kolkata.trim, 0xd9d0bc);
  assert.equal(profileFor('london'), PROFILES.london);
});
test('mixHex blends channels', () => {
  assert.equal(mixHex(0x000000, 0xffffff, 0.5), 0x808080); assert.equal(mixHex(0x102030, 0x102030, 0.7), 0x102030); assert.equal(mixHex(0xff0000, 0x0000ff, 0), 0xff0000);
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
