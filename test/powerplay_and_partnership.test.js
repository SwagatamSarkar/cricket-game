import test from 'node:test';
import assert from 'node:assert/strict';
import { powerplayOvers, inPowerplay, powerplayLeft, enforceCircle, CIRCLE_R, PP_OUTSIDE } from '../src/match/powerplay.js';
import { fieldSetting, autoPreset } from '../src/fielding/fielding.js';
import { BAT_Z } from '../src/ball/physics.js';

const dist = (f) => Math.hypot(f[0], f[1] - BAT_Z);

test('v8.3 powerplay: length scales with the match and is never zero for 2 or more overs', () => {
  assert.equal(powerplayOvers(1), 0);
  assert.deepEqual([2, 5, 10, 20].map(powerplayOvers), [1, 2, 3, 6]);
});
test('v8.3 powerplay: inPowerplay and powerplayLeft follow the over', () => {
  const o = (balls) => ({ legalBalls: balls, maxBalls: 30, perOver: 6 });
  assert.equal(inPowerplay(o(0)), true); assert.equal(inPowerplay(o(11)), true); assert.equal(inPowerplay(o(12)), false);
  assert.equal(powerplayLeft(o(0)), 2); assert.equal(powerplayLeft(o(7)), 1); assert.equal(powerplayLeft(o(12)), 0);
  assert.equal(inPowerplay({ legalBalls: 0, maxBalls: 6, perOver: 6 }), false); // a super over
});
test('v8.3 powerplay: at most two outside the circle on every preset, the furthest stay, input untouched', () => {
  for (const kind of ['pace', 'spin']) for (const preset of ['attacking', 'balanced', 'defensive', 'death']) {
    const base = fieldSetting(kind, preset).fielders, before = JSON.stringify(base);
    const r = enforceCircle(base);
    assert.equal(JSON.stringify(base), before);
    assert.equal(r.length, base.length);
    assert.ok(r.filter((f) => dist(f) > CIRCLE_R + 1e-6).length <= PP_OUTSIDE, `${kind} ${preset}`);
    const keptOut = base.map((f, i) => [dist(f), i]).filter(([d]) => d > CIRCLE_R).sort((a, b) => b[0] - a[0]).slice(0, PP_OUTSIDE);
    for (const [, i] of keptOut) assert.deepEqual(r[i], base[i]);
  }
  const inside = [[10, 0], [-5, 3]];
  assert.deepEqual(enforceCircle(inside), inside);
});
test('v8.3 powerplay: the auto field attacks for the powerplay overs of the match', () => {
  assert.equal(autoPreset({ legalBalls: 6, maxBalls: 30, perOver: 6 }), 'attacking');   // over 2 of 5 is still powerplay
  assert.equal(autoPreset({ legalBalls: 12, maxBalls: 30, perOver: 6 }), 'balanced');
});

import { Partnership, settleOf, settleWindow, partnershipLine } from '../src/match/partnership.js';
test('v8.3 partnership: runs and legal balls between wickets, extras count, a wicket ends the stand', () => {
  const p = new Partnership();
  p.ball({ runs: 4, pair: ['A', 'B'] }); p.ball({ runs: 1, legal: false }); p.ball({ runs: 0 });
  assert.deepEqual([p.runs, p.balls], [5, 2]);
  p.ball({ runs: 0, wicket: true });
  assert.deepEqual([p.runs, p.balls], [0, 0]);
  assert.deepEqual(p.list.map((s) => [s.runs, s.balls]), [[5, 3]]);
  p.ball({ runs: 2, pair: ['A', 'C'] });
  assert.equal(p.best.runs, 5); assert.deepEqual(p.best.pair, ['A', 'B']);
});
test('v8.3 partnership: the best stand includes one in progress; milestones fire once', () => {
  const p = new Partnership(); let notes = [];
  for (let i = 0; i < 18; i++) notes.push(p.ball({ runs: 6, pair: ['X', 'Y'] }));
  assert.deepEqual(notes.filter(Boolean), [50, 100]);
  assert.equal(p.best.runs, 108);
  p.ball({ runs: 0, wicket: true });
  p.ball({ runs: 1, pair: ['X', 'Z'] });
  assert.equal(p.best.runs, 108);
});
test('v8.3 partnership: the window effect is small, grows with the stand and is centred', () => {
  assert.ok(settleOf(0) === -1 && settleOf(6) === 0 && settleOf(24) === 1 && settleOf(60) === 1);
  for (const b of [0, 3, 6, 12, 24, 100]) { const w = settleWindow(b); assert.ok(w >= 0.96 && w <= 1.04); }
  assert.ok(settleWindow(30) > settleWindow(10) && settleWindow(10) > settleWindow(1));
  assert.equal(partnershipLine({ runs: 0, balls: 0 }), ''); assert.equal(partnershipLine({ runs: 31, balls: 22 }), 'Stand 31 (22)');
});

import { resolveRunning, runTime, turnBackChance } from '../src/fielding/fielding.js';
test('v8.3 turn back: not when the run would be nearly level, more when clearly late, scaled by awareness', () => {
  assert.equal(turnBackChance(0.1, 1), 0); assert.equal(turnBackChance(0.2, 1), 0);
  assert.ok(turnBackChance(0.9, 1) > turnBackChance(0.6, 1));
  assert.ok(turnBackChance(0.9, 0.5) < turnBackChance(0.9, 1));
  for (const m of [0, 0.5, 1, 3]) for (const a of [0, 0.7, 1]) { const c = turnBackChance(m, a); assert.ok(c >= 0 && c <= 0.7); }
});
test('v8.3 turn back: a turned-back run scores the safe runs, cannot be run out, and the stream is unchanged when it is off', () => {
  // the next run is 0.7 s late; risk 1 makes him set off, rnd 0 always turns back
  const arriveFor = (n) => runTime(n) - 0.7, ft = arriveFor(2) - 0.45 - 30 / 26;
  const t = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, accuracy: 1, rnd: () => 0, turnBack: 0.7 });
  assert.equal(t.turned, true); assert.equal(t.runOut, false); assert.equal(t.runs, t.safe); assert.equal(t.attempted, t.safe + 1);
  const seq = [0.01, 0.5], draws = []; let i = 0;
  const off = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, accuracy: 1, rnd: () => (draws.push(1), seq[i++ % 2]) });
  assert.equal(off.turned, undefined); assert.equal(draws.length, 2); // the attempt draw and the run-out draw only
});
