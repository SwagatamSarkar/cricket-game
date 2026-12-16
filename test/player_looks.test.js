import test from 'node:test';
import assert from 'node:assert/strict';
import { lookFor, validateLook, SKINS, HAIRS, HAIR_STYLES, MOUTHS, HEADGEAR, stubbleColor } from '../src/players/looks.js';
import { QUALITY } from '../src/render/quality.js';
import { makeRoster, TEAMS } from '../src/players/teams.js';

test('lookFor is deterministic and keeps the v6 fields', () => {
  const a = lookFor('Ravi Chandak'), b = lookFor('Ravi Chandak');
  assert.deepEqual(a, b);
  assert.equal(a.name, 'Chandak');
  for (const k of ['skin', 'hair', 'beard', 'number']) assert.ok(k in a);
});
test('a v6 look is unchanged: skin, hair, beard and number match the old hash formula', () => {
  const h = (s) => { let x = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
  for (const n of ['Ravi Chandak', 'D. Whitlock', 'V. Zaveri']) {
    const x = h(n), l = lookFor(n);
    assert.equal(l.skin, SKINS[x % SKINS.length]);
    assert.equal(l.hair, HAIRS[(x >>> 3) % HAIRS.length]);
    assert.equal(l.beard, ((x >>> 7) % 4) === 0);
    assert.equal(l.number, ((x >>> 11) % 98) + 1);
  }
});
test('every player on every team gets a valid look', () => {
  for (const t of TEAMS) for (const p of makeRoster(t.id).players) assert.deepEqual(validateLook(lookFor(p.name)), [], p.name);
});
test('looks vary across a squad and across the league', () => {
  const names = TEAMS.flatMap((t) => makeRoster(t.id).players.map((p) => p.name));
  const looks = names.map(lookFor);
  assert.ok(new Set(looks.map((l) => l.skin)).size >= 4);
  assert.deepEqual(new Set(looks.map((l) => l.hairStyle)), new Set(HAIR_STYLES));
  assert.deepEqual(new Set(looks.map((l) => l.mouth)), new Set(MOUTHS));
  assert.ok(new Set(looks.map((l) => l.brow)).size > 10);
  assert.ok(looks.some((l) => l.beard) && looks.some((l) => l.stubble === 2) && looks.some((l) => l.stubble === 0 && !l.beard));
  assert.ok(new Set(looks.map((l) => `${l.skin}${l.hair}${l.hairStyle}${l.stubble}${l.brow}${l.eyeGap}${l.noseSize}${l.mouth}`)).size > names.length * 0.9);
});
test('different names give different faces', () => {
  assert.notDeepEqual(lookFor('A Smith'), lookFor('B Jones'));
});
test('validateLook rejects bad looks; beard and stubble never both', () => {
  const l = lookFor('X Y');
  assert.ok(validateLook({ ...l, hairStyle: 'mohawk' }).length > 0);
  assert.ok(validateLook({ ...l, beard: true, stubble: 2 }).length > 0);
  assert.ok(validateLook({ ...l, number: 0 }).length > 0);
});
test('headgear by role: batters and keeper helmets, fielders caps', () => {
  assert.equal(HEADGEAR.batter, 'helmet'); assert.equal(HEADGEAR.keeper, 'helmet');
  assert.equal(HEADGEAR.fielder, 'cap'); assert.equal(HEADGEAR.bowler, 'cap'); assert.equal(HEADGEAR.umpire, 'hat');
});
test('stubbleColor darkens skin toward hair, more at level 2, and stays a valid colour', () => {
  const lum = (c) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
  const s = 0xe0b48f, h = 0x15110e;
  assert.ok(lum(stubbleColor(s, h, 1)) < lum(s));
  assert.ok(lum(stubbleColor(s, h, 2)) < lum(stubbleColor(s, h, 1)));
  assert.ok(stubbleColor(s, h, 2) >= 0 && stubbleColor(s, h, 2) <= 0xffffff);
});
test('Low tier drops fine face detail, Standard and High keep it', () => {
  assert.equal(QUALITY.low.detail, false);
  assert.equal(QUALITY.standard.detail, true);
  assert.equal(QUALITY.high.detail, true);
});

// ------------------------------------------------------------ v7.2
import { shouldSetOff } from '../src/fielding/fielding.js';
test('v7.2 shouldSetOff: edges can be run, after a longer wait; sixes and close fielders still stop it', () => {
  assert.equal(shouldSetOff({ time: 0.6, nearest: 8 }), true);
  assert.equal(shouldSetOff({ time: 0.6, nearest: 8, edge: true }), false); // slip chance not settled yet
  assert.equal(shouldSetOff({ time: 1.0, nearest: 8, edge: true }), true);  // the old code never allowed this
  assert.equal(shouldSetOff({ time: 1.0, nearest: 3, edge: true }), false); // a fielder is right there
  assert.equal(shouldSetOff({ time: 2, nearest: 20, sixBound: true }), false);
  assert.equal(shouldSetOff({ time: 0.4, nearest: 20 }), false);
});
