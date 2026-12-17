import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, makeRoster, flagSvg, flagDataURL, bowlerProfile, kitFor } from '../src/players/teams.js';
import { computeShot } from '../src/ball/physics.js';

test('twenty international teams with distinct ids and names', () => {
  assert.equal(TEAMS.length, 20);
  assert.equal(new Set(TEAMS.map((t) => t.id)).size, 20);
  assert.equal(new Set(TEAMS.map((t) => t.name)).size, 20);
  for (const id of ['IND', 'AUS', 'ENG', 'PAK', 'RSA', 'NZL', 'SRI', 'BAN', 'WIN', 'AFG', 'IRE', 'ZIM', 'NED', 'SCO', 'NAM', 'USA', 'CAN', 'UAE', 'KEN', 'ITA']) {
    assert.ok(TEAMS.find((t) => t.id === id), id);
  }
});

test('every team has a well-formed flag', () => {
  for (const t of TEAMS) {
    const s = flagSvg(t.id);
    assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'), t.id);
    assert.ok(!s.includes('NaN'), `${t.id} flag contains NaN`);
    assert.ok(flagDataURL(t.id).startsWith('data:image/svg+xml'));
  }
});

test('rosters: 11 unique players, valid ratings, sorted batting order, 5 bowlers', () => {
  for (const t of TEAMS) {
    const { players, attack } = makeRoster(t.id);
    assert.equal(players.length, 11);
    assert.equal(new Set(players.map((p) => p.name)).size, 11, `${t.id} duplicate names`);
    assert.equal(new Set(players.map((p) => p.name.split(' ')[1])).size, 11, `${t.id} duplicate surnames`);
    for (const p of players) {
      for (const k of ['bat', 'power', 'bowl']) assert.ok(p[k] >= 5 && p[k] <= 96, `${p.name} ${k}`);
    }
    for (let i = 1; i < players.length; i++) assert.ok(players[i - 1].bat >= players[i].bat);
    assert.equal(attack.length, 5);
    for (let i = 1; i < attack.length; i++) assert.ok(attack[i - 1].bowl >= attack[i].bowl);
    assert.ok(attack.some((p) => p.type === 'pace') && attack.some((p) => p.type === 'spin'));
  }
});

test('rosters are deterministic and team strength shows through', () => {
  assert.deepEqual(makeRoster('IND').players, makeRoster('IND').players);
  const avg = (id) => makeRoster(id).players.reduce((s, p) => s + p.bat, 0) / 11;
  assert.ok(avg('AUS') > avg('BAN'));
});

test('bowler profile: better bowlers are faster/more accurate; spinners are slower', () => {
  const rnd = () => 0.5;
  const good = bowlerProfile({ bowl: 90, type: 'pace' }, rnd);
  const poor = bowlerProfile({ bowl: 40, type: 'pace' }, rnd);
  const spin = bowlerProfile({ bowl: 90, type: 'spin' }, rnd);
  assert.ok(good.speed > poor.speed);
  assert.ok(good.lineSpread < poor.lineSpread);
  assert.ok(good.wideChance < poor.wideChance);
  assert.ok(spin.speed < good.speed);
});

test('kitFor avoids clashing colours', () => {
  const nzl = TEAMS.find((t) => t.id === 'NZL');
  const kit = kitFor(nzl, nzl);
  assert.equal(kit.shirt, nzl.secondary);
});

test('batting power rating scales shot speed', () => {
  const a = computeShot({ t: 0, power: 1.15 });
  const b = computeShot({ t: 0, power: 0.85 });
  assert.ok(Math.hypot(...a.vel) > Math.hypot(...b.vel));
});

test('v8.33: each associate side has a home ground in its own country, and the crowd favours it', async () => {
  const { homeGroundOf } = await import('../src/players/teams.js');
  const { VENUES } = await import('../src/stadium/venues.js');
  const { homeTeamFor } = await import('../src/stadium/crowd.js');
  for (const id of ['IRE', 'ZIM', 'NED', 'SCO', 'NAM', 'USA', 'CAN', 'UAE', 'KEN', 'ITA']) {
    const v = VENUES.find((x) => x.id === homeGroundOf(id));
    assert.ok(v, id);
    assert.equal(homeTeamFor(v.country), id, id);
  }
});
