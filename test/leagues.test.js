import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, LEAGUES, LEAGUE_LABEL, teamsOf, leagueOf, teamById, homeGroundOf, makeRoster, flagSvg, sponsorFor, SPONSORS, AUS_T20_TEAMS, ENG_T20_TEAMS } from '../src/teams.js';
import { VENUES } from '../src/venues.js';

const all = LEAGUES.flatMap((l) => teamsOf(l));

test('leagues: four of them, with unique team ids, names and sponsors', () => {
  assert.deepEqual(LEAGUES, ['intl', 'ipl', 'aus', 'eng']);
  for (const l of LEAGUES) assert.ok(LEAGUE_LABEL[l] && !/IPL/i.test(LEAGUE_LABEL[l]), l);
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  assert.equal(new Set(all.map((t) => t.name)).size, all.length);
  assert.equal(new Set(all.map((t) => sponsorFor(t.id))).size, all.length);
  assert.equal(Object.keys(SPONSORS).length, all.length);
});

test('Australian and English leagues: eight sides, each complete and with its own ground in that country', () => {
  for (const [league, list, country] of [['aus', AUS_T20_TEAMS, 'Australia'], ['eng', ENG_T20_TEAMS, 'England']]) {
    assert.equal(list.length, 8);
    assert.equal(new Set(list.map((t) => homeGroundOf(t.id))).size, 8, 'no shared grounds');
    for (const t of list) {
      assert.equal(leagueOf(t.id), league); assert.equal(teamById(t.id), t);
      assert.equal(VENUES.find((v) => v.id === homeGroundOf(t.id))?.country, country, t.id);
      assert.match(flagSvg(t.id), /<svg/); assert.match(sponsorFor(t.id), /^[A-Z]{3,10}$/);
      const r = makeRoster(t.id);
      assert.equal(r.players.length, 11); assert.ok(r.attack.length >= 5);
      assert.equal(new Set(r.players.map((p) => p.name)).size, 11);
    }
  }
  assert.equal(leagueOf(TEAMS[1].id), 'intl');
});

test('v8.12 grounds: the requested cities are in, with their countries', () => {
  for (const [city, country] of [['Rawalpindi', 'Pakistan'], ['Multan', 'Pakistan'], ['Port Elizabeth', 'South Africa'], ['Toronto', 'Canada'], ['Singapore', 'Singapore'], ['Hong Kong', 'Hong Kong']]) {
    assert.equal(VENUES.find((v) => v.city === city)?.country, country, city);
  }
});
