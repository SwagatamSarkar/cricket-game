import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, SPONSORS, sponsorFor } from '../src/players/teams.js';
import { IPL_TEAMS, teamsOf, leagueOf, teamById as tById, makeRoster as mkRoster, flagSvg as fSvg, homeGroundOf, normalizeLeague } from '../src/players/teams.js';
import { lookFor, validateLook, BEARD_STYLES, HAIR_STYLES } from '../src/players/looks.js';

const names = Array.from({ length: 400 }, (_, i) => `Player${i} Surname${(i * 7) % 97}`);

test('v8.6 looks stay valid, including build, beard style and headwear', () => {
  for (const n of names) assert.deepEqual(validateLook(lookFor(n)), [], n);
});

test('v8.6 looks vary: builds, beard styles, turbans, long hair', () => {
  const looks = names.map(lookFor);
  assert.deepEqual(new Set(looks.map((l) => l.beardStyle)), new Set(BEARD_STYLES));
  assert.ok(new Set(looks.map((l) => l.hairStyle)).has('long') && HAIR_STYLES.includes('long'));
  const turbans = looks.filter((l) => l.headwear === 'turban').length;
  assert.ok(turbans > 20 && turbans < 100, `turbans ${turbans}`);
  assert.ok(Math.max(...looks.map((l) => l.height)) - Math.min(...looks.map((l) => l.height)) > 0.08);
  assert.ok(Math.max(...looks.map((l) => l.girth)) - Math.min(...looks.map((l) => l.girth)) > 0.2);
  assert.ok(looks.every((l) => !(l.beard && l.stubble > 0)));
});

test('v8.6 the same name always gives the same look', () => {
  assert.deepEqual(lookFor('Virat Kohli'), lookFor('Virat Kohli'));
});

test('v8.6 every team has its own invented sponsor name', () => {
  const all = [...TEAMS, ...IPL_TEAMS];
  const names = all.map((t) => sponsorFor(t.id));
  assert.ok(names.every((n) => /^[A-Z]{3,10}$/.test(n)), 'short upper-case names that fit the chest');
  assert.equal(new Set(names).size, all.length);
  assert.equal(sponsorFor('XXX'), '');
  assert.ok(all.every((t) => SPONSORS[t.id])); // the other franchise leagues are covered in leagues.test.js
});

// ---- IPL mode (v8.6)
import { VENUES as VS } from '../src/stadium/venues.js';
test('v8.6 IPL: ten complete invented franchises, each with a crest, sponsor, roster and a real home ground', () => {
  assert.equal(IPL_TEAMS.length, 10);
  assert.equal(new Set(IPL_TEAMS.map((t) => t.id)).size, 10);
  assert.deepEqual(teamsOf('ipl'), IPL_TEAMS);
  assert.equal(teamsOf('intl').length, 20);
  for (const t of IPL_TEAMS) {
    assert.equal(leagueOf(t.id), 'ipl'); assert.equal(tById(t.id), t);
    assert.match(fSvg(t.id), /<svg/); assert.ok(sponsorFor(t.id), t.id);
    const r = mkRoster(t.id); assert.equal(r.players.length, 11); assert.ok(r.attack.length >= 5);
    assert.equal(new Set(r.players.map((p) => p.name)).size, 11);
    assert.ok(VS.some((v) => v.id === homeGroundOf(t.id)), t.id + ' home ground');
  }
  assert.equal(leagueOf('IND'), 'intl'); assert.equal(homeGroundOf('IND'), null);
  assert.equal(normalizeLeague('x'), 'intl'); assert.equal(normalizeLeague('ipl'), 'ipl');
  assert.equal(new Set(IPL_TEAMS.map((t) => sponsorFor(t.id))).size, 10);
});

import { patternFor, KIT_PATTERNS } from '../src/players/teams.js';
test('v8.7: a side always has the same shirt pattern, and it is one of the known ones', () => {
  for (const id of ['IND', 'AUS', 'ENG', 'MUM', 'xyz', '']) { assert.ok(KIT_PATTERNS.includes(patternFor(id))); assert.equal(patternFor(id), patternFor(id)); }
});
