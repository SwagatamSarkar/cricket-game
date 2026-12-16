import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY_STYLES, cityLayout } from '../src/scenery/cities.js';
import { VENUES } from '../src/stadium/venues.js';

test('every large or huge ground has a city style, and no other ground does', () => {
  for (const v of VENUES) {
    const big = ['large', 'huge'].includes(v.stadium.capacity);
    assert.equal(!!CITY_STYLES[v.skyline.style], big, v.id);
  }
});
test('city layouts are deterministic, different from each other and clear of the landmark', () => {
  const hero = [-1.25, 1.25], seen = new Set();
  for (const style of Object.keys(CITY_STYLES)) {
    const a = cityLayout(style, hero);
    assert.deepEqual(a, cityLayout(style, hero));
    assert.ok(a.length > 15, style);
    for (const b of a) { assert.ok(b.r > 160 && b.r < 240); for (const h of hero) assert.ok(Math.abs(Math.atan2(Math.sin(b.a - h), Math.cos(b.a - h))) >= 0.27); }
    seen.add(JSON.stringify(a));
  }
  assert.equal(seen.size, 5);
  assert.deepEqual(cityLayout('nowhere'), []);
});
