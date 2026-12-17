import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { LANDMARK_IDS } from '../src/scenery/skyline.js';
import { makeRoster } from '../src/players/teams.js';
import { venueFlash, lineupCard, LANDMARK_NAMES } from '../src/hud/introcards.js';

test('v8.28 intro cards: every landmark id has a name for the venue card', () => {
  for (const id of LANDMARK_IDS) assert.ok(LANDMARK_NAMES[id], id);
});

test('v8.28 intro cards: every ground has a short, stable, fictional venue card', () => {
  const real = Math.random; Math.random = () => { throw new Error('Math.random used'); };
  try {
    for (const v of VENUES) {
      const a = venueFlash(v), b = venueFlash(v);
      assert.deepEqual(a, b, v.id);
      assert.equal(a.name, v.name); assert.ok(a.place.includes(v.city));
      assert.ok(a.facts.length >= 3 && a.facts.length <= 4 && a.facts.every((f) => f.length > 5 && f.length < 60), v.id);
      assert.match(a.facts[0], /^Opened (189\d|19\d\d|20[01]\d) · seats [\d,]+$/);
    }
  } finally { Math.random = real; }
  assert.equal(new Set(VENUES.map((v) => venueFlash(v).facts[0])).size > 50, true);
});

test('v8.28 intro cards: a line-up lists the eleven in batting order with tags and one star batter', () => {
  const r = makeRoster('IND'), card = lineupCard(r, { role: 'BATTING', stars: 4 });
  assert.equal(card.rows.length, 11);
  assert.deepEqual(card.rows.map((x) => x.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(card.rows.filter((x) => x.star).length >= 1, true);
  assert.equal(card.rows.filter((x) => x.tag === 'WK').length, 1);
  assert.equal(card.rows[0].name, r.players[0].name);
  assert.equal(lineupCard(null).rows.length, 0);
});

test('v8.28 intro cards: the html escapes names and renders every row', async () => {
  const { lineupHtml, venueHtml } = await import('../src/game/hud/introview.js');
  const card = { role: 'BATTING', rows: [{ n: 1, name: 'A <b>', tag: 'BAT', left: true, star: true }] };
  const h = lineupHtml(card, { name: 'X & Y' }, 'data:x', '★★★☆☆');
  assert.ok(h.includes('A &lt;b&gt;') && h.includes('X &amp; Y') && h.includes('<u>LH</u>') && h.includes('class="star"'));
  assert.equal(venueHtml(null), '');
  assert.ok(venueHtml({ name: 'N', place: 'P', facts: ['f1', 'f2'] }).includes('<li>f2</li>'));
});
