import test from 'node:test';
import assert from 'node:assert/strict';
import { Innings } from '../src/match/rules.js';
import { overTotals, wormPoints, overRunsTotal, overChartSummary, manhattanSVG, wormSVG, wormLegend } from '../src/hud/overchart.js';

const play = (inn, balls) => balls.forEach((b) => inn.recordBall(b));

test('overTotals: per-over runs add up to the innings total, wides and no-balls included', () => {
  const inn = new Innings({ overs: 5 });
  play(inn, [{ runs: 1 }, { runs: 0, extra: 'wide' }, { runs: 4 }, { runs: 0 }, { runs: 0, extra: 'noball' }, { runs: 6 }, { runs: 2 }, { runs: 0, wicket: true, how: 'bowled' }, { runs: 1, extra: 'legbye' }, { runs: 3 }, { runs: 0 }, { runs: 0 },
    { runs: 4 }, { runs: 1 }, { runs: 0 }]);
  const t = overTotals(inn.history, 6);
  assert.equal(overRunsTotal(t), inn.runs);
  assert.equal(t.reduce((a, o) => a + o.wickets, 0), inn.wickets);
  assert.equal(t.length, 3);
  assert.equal(t[0].runs, 1 + 1 + 4 + 0 + 1 + 6 + 2 + 0); // wide and no-ball penalties land in the over they were bowled in
  assert.equal(t[0].wickets, 1);
  assert.equal(t[1].wickets, 0);
});

test('overTotals: an over ends on its sixth legal ball, so the next wide opens the next over; empty history gives none', () => {
  const inn = new Innings({ overs: 3 });
  play(inn, [{ runs: 1 }, { runs: 1 }, { runs: 1 }, { runs: 1 }, { runs: 1 }, { runs: 1 }, { runs: 0, extra: 'wide' }]);
  const t = overTotals(inn.history, 6);
  assert.deepEqual(t.map((o) => o.runs), [6, 1]);
  assert.deepEqual(overTotals([], 6), []);
  assert.deepEqual(overTotals(null), []);
});

test('wormPoints: starts at zero and runs cumulative; wicket counts carry', () => {
  const p = wormPoints([{ runs: 8, wickets: 0, balls: 6 }, { runs: 3, wickets: 2, balls: 6 }]);
  assert.deepEqual(p.map((q) => q.runs), [0, 8, 11]);
  assert.deepEqual(p.map((q) => q.wkts), [0, 0, 2]);
  assert.equal(wormPoints(null).length, 1);
});

test('summary and SVGs: never throw on empty or odd input, one bar per over, wickets drawn', () => {
  assert.equal(overChartSummary([]), 'No overs yet.');
  const t = [{ runs: 12, wickets: 1, balls: 6 }, { runs: 4, wickets: 0, balls: 6 }, { runs: 7, wickets: 0, balls: 3 }];
  assert.match(overChartSummary(t), /Best over: over 1 \(12\)/);
  const m = manhattanSVG(t, { maxOvers: 5 });
  assert.equal((m.match(/<rect/g) || []).length, 3);
  assert.equal((m.match(/<circle/g) || []).length, 1);
  const w = wormSVG([{ label: 'A', totals: t }, { label: 'B', totals: [] }], { maxOvers: 20 });
  assert.match(w, /<polyline/);
  assert.ok(!w.includes('NaN'));
  assert.ok(!manhattanSVG([]).includes('NaN') && !wormSVG([]).includes('NaN'));
  assert.match(wormLegend([{ label: '<b>x</b>' }]), /&lt;b&gt;/);
});
