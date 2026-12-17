import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { shapeFor } from '../src/stadium/stadiumshape.js';
import { profileFor, PROFILES } from '../src/stadium/groundprofile.js';
import { picnicSeats, clearAt, bankHeight, BANK_DEPTH } from '../src/scenery/rural.js';

test('the country grounds are small, open and have no upgraded bowl', () => {
  const rural = VENUES.filter((v) => shapeFor(v.stadium).rural);
  assert.deepEqual(rural.map((v) => v.id).sort(), ['amsterdam', 'belfast', 'bloemfontein', 'bulawayo', 'christchurch', 'edinburgh', 'gwadar', 'hamilton', 'malahide', 'maunganui', 'paarl', 'queenstown', 'rome', 'windhoek']);
  for (const v of rural) { assert.equal(v.stadium.capacity, 'small', v.id); assert.equal(v.stadium.roof, 'none', v.id); assert.equal(profileFor(v.id), null, v.id); }
});
test('picnickers sit on the bank, clear of the pavilion and the sightscreens', () => {
  let s = 1;
  const { seats } = picnicSeats(69.5, () => (s = (s * 16807) % 2147483647) / 2147483647);
  assert.ok(seats.length > 200 && seats.length < 900, `${seats.length}`);
  for (const p of seats) { const r = Math.hypot(p.x, p.z); assert.ok(r > 69 && r < 69.5 + BANK_DEPTH); }
  assert.ok(clearAt(Math.PI / 2) && clearAt(-Math.PI / 2));
  assert.equal(bankHeight(0), 0);
  assert.equal(bankHeight(BANK_DEPTH), 0);
});
test('the London ground has its media centre', () => assert.equal(PROFILES.london.mediaCentre, 90));
