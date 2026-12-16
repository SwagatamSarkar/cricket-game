import test from 'node:test';
import assert from 'node:assert/strict';
import { lastOverEntries, overSummary, overBreakDue, breakLeft } from '../src/hud/overbreak.js';

const e = (label, runs, o = {}) => ({ label, runs, legal: o.legal !== false, wicket: !!o.wicket, extra: o.extra || null });
test('lastOverEntries collects six legal balls and any wides inside them', () => {
  const h = [e('1', 1), e('0', 0), e('Wd', 1, { legal: false, extra: 'wide' }), e('4', 4), e('0', 0), e('W', 0, { wicket: true }), e('2', 2)];
  const o = lastOverEntries(h, 6);
  assert.equal(o.length, 7);
  assert.deepEqual(overSummary(o), { labels: ['1', '0', 'Wd', '4', '0', 'W', '2'], runs: 8, wickets: 1, maiden: false });
});
test('only the latest over is taken', () => {
  const h = Array.from({ length: 12 }, (_, i) => e(String(i % 3), i % 3));
  assert.equal(lastOverEntries(h, 6).length, 6);
});
test('maiden needs no runs and no wide or no-ball', () => {
  assert.equal(overSummary([e('0', 0), e('0', 0)]).maiden, true);
  assert.equal(overSummary([e('0', 0), e('Wd', 1, { legal: false, extra: 'wide' })]).maiden, false);
});
test('overBreakDue only once per over, never in nets or when the innings ends', () => {
  const base = { legalBalls: 12, perOver: 6, inningsOver: false, practice: false, shownFor: -1 };
  assert.equal(overBreakDue(base), true);
  assert.equal(overBreakDue({ ...base, shownFor: 12 }), false);
  assert.equal(overBreakDue({ ...base, legalBalls: 13 }), false);
  assert.equal(overBreakDue({ ...base, legalBalls: 0 }), false);
  assert.equal(overBreakDue({ ...base, practice: true }), false);
  assert.equal(overBreakDue({ ...base, inningsOver: true }), false);
});
test('breakLeft runs 1 to 0', () => {
  assert.equal(breakLeft(0), 1);
  assert.equal(breakLeft(2), 0.5);
  assert.equal(breakLeft(9), 0);
});

import { traitsFor, setBoldTraits, STANCES, CELEBRATIONS, HABITS, NEUTRAL_TRAITS } from '../src/players/traits.js';
test('v8.29 stances all appear, and can be switched off', () => {
  const many = Array.from({ length: 300 }, (_, i) => 'Player ' + i);
  assert.deepEqual(new Set(many.map((n) => traitsFor(n).stance)), new Set(STANCES));
  setBoldTraits(false);
  assert.ok(many.every((n) => { const t = traitsFor(n); return t.stance === 'classic' && t.gait === 1 && t.pump === 1 && t.finish === 1; }));
  setBoldTraits(true);
});
test('traits come from the name and are stable', () => {
  assert.deepEqual(traitsFor('I. Chandak'), traitsFor('I. Chandak'));
  assert.notDeepEqual(traitsFor('I. Chandak'), traitsFor('V. Zaveri'));
});
test('traits stay in range for many names', () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = traitsFor('Player ' + i);
    seen.add(t.celebration);
    assert.ok(t.crouch >= -0.04 && t.crouch <= 0.06);
    assert.ok(t.runRate >= 0.9 && t.runRate <= 1.12);
    assert.ok(t.tapRate >= 5 && t.tapRate <= 9);
    assert.ok(CELEBRATIONS.includes(t.celebration) && HABITS.includes(t.habit));
    assert.ok(t.energy >= 0.85 && t.energy <= 1.2);
  }
  assert.equal(seen.size, CELEBRATIONS.length);
});
test('neutral traits have every key a real set has', () => {
  assert.deepEqual(Object.keys(NEUTRAL_TRAITS).sort(), Object.keys(traitsFor('a')).sort());
});

import { normalizeCamera, nextCamera, mirrorsKeys, windowFor, broadcastHome, broadcastShot, wideShot, CUT_DELAY } from '../src/camera/broadcast.js';
import { BAT_Z, BOWL_Z } from '../src/ball/physics.js';
test('camera setting normalises and toggles', () => {
  assert.equal(normalizeCamera('zzz'), 'classic');
  assert.equal(nextCamera('classic'), 'broadcast');
  assert.equal(nextCamera('broadcast'), 'classic');
  assert.equal(mirrorsKeys('broadcast'), true);
  assert.equal(mirrorsKeys('classic'), false);
  assert.equal(windowFor('classic'), 1);
  assert.ok(windowFor('broadcast') > 1);
});
test('broadcast home is behind the bowler looking at the batter', () => {
  for (const role of ['bat', 'bowl']) {
    const h = broadcastHome(role, 'ball');
    assert.ok(h.pos[2] < BOWL_Z, role);
    assert.ok(h.look[2] > 0);
  }
  assert.equal(broadcastHome('bat').pos[1], broadcastHome('bowl').pos[1]); // v8.7.2: the same height both ways
});
test('shot cuts to wide only after the delay', () => {
  assert.equal(broadcastShot({ hit: false, since: 9 }), 'home');
  assert.equal(broadcastShot({ hit: true, since: CUT_DELAY - 0.01 }), 'home');
  assert.equal(broadcastShot({ hit: true, since: CUT_DELAY }), 'wide');
});
test('wide shot is on the far side of the ball and inside the stadium', () => {
  for (const [bx, bz] of [[0, -40], [30, -10], [-30, 5], [10, 30], [0, 0]]) {
    const w = wideShot({ ballX: bx, ballZ: bz });
    assert.ok(Math.hypot(w.pos[0], w.pos[2]) < 62);
    assert.ok(w.pos[1] >= 13);
    assert.deepEqual(w.look.slice(0, 1).concat(w.look[2]), [bx, bz]);
    assert.ok(Number.isFinite(w.pos[0] + w.pos[2]));
  }
  const s = wideShot({ ballX: 0, ballZ: -40 }); // straight hit: seen from behind the batter
  assert.ok(s.pos[2] > BAT_Z);
});

import { phaseFor, broadcastHfov } from '../src/camera/broadcast.js';
test('broadcast frames the run-up wide, then the batter tight', () => {
  assert.equal(phaseFor('runup'), 'run');
  assert.equal(phaseFor('bowling'), 'ball');
  assert.ok(broadcastHome('bat', 'run').look[2] < 0);
  assert.ok(broadcastHome('bat', 'ball').look[2] > 0);
  assert.ok(broadcastHfov('bat', 'run') > broadcastHfov('bat', 'ball'));
});
