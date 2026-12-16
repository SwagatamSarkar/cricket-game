import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, LEAGUES, LEAGUE_LABEL, teamsOf, leagueOf, teamById, homeGroundOf, makeRoster, flagSvg, sponsorFor, SPONSORS, currentTeamId, AUS_T20_TEAMS, ENG_T20_TEAMS, CAR_T20_TEAMS, SAF_T20_TEAMS, NZL_T20_TEAMS } from '../src/players/teams.js';
import { VENUES } from '../src/stadium/venues.js';

const all = LEAGUES.flatMap((l) => teamsOf(l));

test('leagues: seven of them, with unique team ids, names and sponsors', () => {
  assert.deepEqual(LEAGUES, ['intl', 'ipl', 'aus', 'eng', 'car', 'saf', 'nzl']);
  for (const l of LEAGUES) assert.ok(LEAGUE_LABEL[l] && !/IPL/i.test(LEAGUE_LABEL[l]), l);
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  assert.equal(new Set(all.map((t) => t.name)).size, all.length);
  assert.equal(new Set(all.map((t) => sponsorFor(t.id))).size, all.length);
  assert.equal(Object.keys(SPONSORS).length, all.length);
});

const CARIBBEAN = ['Barbados', 'Trinidad and Tobago', 'Jamaica', 'Guyana', 'Saint Lucia', 'Antigua and Barbuda', 'Saint Kitts and Nevis', 'Saint Vincent'];

test('franchise leagues: eight sides each, complete and with its own ground in that country', () => {
  for (const [league, list, countries] of [['aus', AUS_T20_TEAMS, ['Australia']], ['eng', ENG_T20_TEAMS, ['England']], ['car', CAR_T20_TEAMS, CARIBBEAN],
    ['saf', SAF_T20_TEAMS, ['South Africa']], ['nzl', NZL_T20_TEAMS, ['New Zealand']]]) {
    assert.equal(list.length, 8, league);
    assert.equal(new Set(list.map((t) => homeGroundOf(t.id))).size, 8, 'no shared grounds');
    for (const t of list) {
      assert.equal(leagueOf(t.id), league); assert.equal(teamById(t.id), t);
      assert.ok(countries.includes(VENUES.find((v) => v.id === homeGroundOf(t.id))?.country), t.id);
      assert.match(flagSvg(t.id), /<svg/); assert.match(sponsorFor(t.id), /^[A-Z]{3,10}$/);
      const r = makeRoster(t.id);
      assert.equal(r.players.length, 11); assert.ok(r.attack.length >= 5);
      assert.equal(new Set(r.players.map((p) => p.name)).size, 11);
    }
  }
  assert.equal(leagueOf(TEAMS[1].id), 'intl');
});

test('English sides carry county names, and the old city codes still resolve', () => {
  for (const county of ['Middlesex', 'Lancashire', 'Yorkshire', 'Warwickshire', 'Nottinghamshire', 'Durham', 'Hampshire', 'Gloucestershire']) {
    assert.ok(ENG_T20_TEAMS.some((t) => t.name.startsWith(county + ' ')), county);
  }
  assert.equal(teamById('LNL').name, 'Middlesex Lamplighters');
  assert.equal(currentTeamId('BRC'), 'GLO');
  assert.equal(currentTeamId('IND'), 'IND');
  assert.equal(currentTeamId('toString'), 'toString');
});

test('v8.12 grounds: the requested cities are in, with their countries', () => {
  for (const [city, country] of [['Rawalpindi', 'Pakistan'], ['Multan', 'Pakistan'], ['Port Elizabeth', 'South Africa'], ['Toronto', 'Canada'], ['Singapore', 'Singapore'], ['Hong Kong', 'Hong Kong']]) {
    assert.equal(VENUES.find((v) => v.city === city)?.country, country, city);
  }
});
