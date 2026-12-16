import test from 'node:test';
import assert from 'node:assert/strict';
import { assignHands, handOf, isLeft, sideSign, mirrorX, shotName, sideLabel, mirrorField, LEFT_PER_TEAM } from '../src/players/hand.js';
import { makeRoster, TEAMS, IPL_TEAMS } from '../src/players/teams.js';

test('every squad has exactly 3 left-handers, never a specialist bowler', () => {
  for (const t of [...TEAMS, ...IPL_TEAMS]) {
    const { players } = makeRoster(t.id);
    const lefts = players.filter(isLeft);
    assert.equal(lefts.length, LEFT_PER_TEAM, t.id);
    assert.ok(lefts.every((p) => p.role !== 'bowler'), t.id);
  }
});

test('hands are deterministic and do not change the roster numbers', () => {
  const a = makeRoster('IND'), b = makeRoster('IND');
  assert.deepEqual(a.players.map((p) => p.hand), b.players.map((p) => p.hand));
  assert.deepEqual(a.players.map((p) => [p.name, p.bat, p.power, p.bowl]), b.players.map((p) => [p.name, p.bat, p.power, p.bowl]));
});

test('assignHands order follows the players', () => {
  const ps = [{ name: 'a', role: 'bat' }, { name: 'b', role: 'bowler' }, { name: 'c', role: 'bat' }];
  const h = assignHands('X', ps, 1);
  assert.equal(h.filter((x) => x === 'L').length, 1);
  assert.equal(h[1], 'R');
});

test('mirror helpers', () => {
  const l = { hand: 'L' }, r = { hand: 'R' };
  assert.equal(handOf({}), 'R');
  assert.equal(sideSign(l), -1); assert.equal(sideSign(r), 1);
  assert.equal(mirrorX(2, l), -2); assert.equal(mirrorX(2, r), 2);
  assert.equal(shotName('cover drive', l), 'on drive');
  assert.equal(shotName('cover drive', r), 'cover drive');
  assert.equal(sideLabel('off', l), 'leg'); assert.equal(sideLabel('off', r), 'off');
});

test('mirrorField mirrors x for a left-hander and never mutates the preset', () => {
  const f = { keeper: [0.1, 9], fielders: [[2, 8], [-14, -10]] };
  assert.equal(mirrorField(f, { hand: 'R' }), f);
  const m = mirrorField(f, { hand: 'L' });
  assert.deepEqual(m, { keeper: [-0.1, 9], fielders: [[-2, 8], [14, -10]] });
  assert.deepEqual(f.fielders[0], [2, 8]);
});

import { handOfBalls, wheelSVG, pitchSVG, chartRecord } from '../src/hud/charts.js';
import { batterIntroCard } from '../src/hud/gfx.js';
import { squadReport } from '../src/menu/menuinfo.js';

test('charts label off and leg only when the shown balls share one hand', () => {
  const balls = [chartRecord({ bat: 0, hand: 'L' }), chartRecord({ bat: 1, hand: 'R' }), chartRecord({ bat: 0, hand: 'L' })];
  assert.equal(handOfBalls(balls, 'bat', 0), 'L');
  assert.equal(handOfBalls(balls, 'bat', null), null);
  assert.equal(handOfBalls([], 'bat', null), null);
  const l = wheelSVG([], { hand: 'L' }), r = wheelSVG([], { hand: 'R' });
  assert.ok(l.indexOf('>OFF<') < l.indexOf('>LEG<'));   // left of the page is the off side for a left-hander
  assert.ok(r.indexOf('>LEG<') < r.indexOf('>OFF<'));
  assert.ok(!wheelSVG([]).includes('OFF'));
  assert.ok(pitchSVG([], { hand: 'L' }).includes('>OFF<'));
});

test('hand shows on the batter card and the squad report', () => {
  assert.match(batterIntroCard({ name: 'A', bat: 1, power: 1, left: true }).s, /Left-hander/);
  assert.doesNotMatch(batterIntroCard({ name: 'A', bat: 1, power: 1 }).s, /Left/);
  assert.equal(squadReport(makeRoster('IND')).lefties.length, 3);
});
