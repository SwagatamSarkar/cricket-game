import test from 'node:test';
import assert from 'node:assert/strict';
import { classOf, chartRecord, wheelPoints, pitchPoints, sectorOf, wheelSummary, pitchSummary, lengthName, wheelSVG, pitchSVG, chartTiles, CHART_BAT_Z } from '../src/hud/charts.js';

const rec = (o) => chartRecord({ bat: 0, bowl: 0, hit: true, x: 0, z: 0, px: 0, pz: 4, ...o });

test('classOf: wicket beats runs, then six, four, runs, dot', () => {
  assert.equal(classOf({ runs: 0, wicket: true }), 'wicket');
  assert.equal(classOf({ runs: 6 }), 'six');
  assert.equal(classOf({ runs: 4 }), 'four');
  assert.equal(classOf({ runs: 2 }), 'run');
  assert.equal(classOf({ runs: 0 }), 'dot');
});

test('chartRecord never throws and fills numbers', () => {
  const r = chartRecord({});
  assert.equal(r.runs, 0); assert.equal(r.px, null); assert.equal(r.z, CHART_BAT_Z);
  assert.equal(chartRecord(null).hit, false);
});

test('wheelPoints: only shots, filtered by batter, boundaries reach the rope', () => {
  const balls = [rec({ runs: 4, x: 20, z: -10 }), rec({ bat: 1, runs: 1, x: -5, z: 0 }), rec({ hit: false, runs: 0 }), rec({ extra: 'wide', runs: 1, hit: true })];
  assert.equal(wheelPoints(balls).length, 2);
  assert.equal(wheelPoints(balls, 1).length, 1);
  assert.equal(wheelPoints(balls, 0)[0].r, 1);
  assert.ok(wheelPoints(balls, 1)[0].r < 0.2);
});

test('wheelPoints: straight is angle 0, right of the page is positive', () => {
  const straight = wheelPoints([rec({ runs: 1, x: 0, z: -20 })])[0];
  const right = wheelPoints([rec({ runs: 1, x: 20, z: CHART_BAT_Z })])[0];
  assert.ok(Math.abs(straight.angle) < 1e-9);
  assert.ok(Math.abs(right.angle - Math.PI / 2) < 1e-9);
});

test('sectorOf', () => {
  assert.equal(sectorOf(0), 'straight');
  assert.equal(sectorOf(Math.PI / 4), 'in front of square');
  assert.equal(sectorOf(-Math.PI / 2), 'square');
  assert.equal(sectorOf(Math.PI), 'behind');
});

test('pitchPoints skip balls that never pitched and filter by bowler', () => {
  const balls = [rec({ pz: 4, px: 0.2 }), rec({ px: null, pz: null }), rec({ bowl: 2, pz: 6, px: -0.3 })];
  assert.equal(pitchPoints(balls).length, 2);
  const only = pitchPoints(balls, 2);
  assert.equal(only.length, 1);
  assert.equal(only[0].len, CHART_BAT_Z - 6);
});

test('summaries say something sensible and never throw on empty input', () => {
  assert.match(wheelSummary([]), /No shots/);
  assert.match(pitchSummary([]), /No pitched/);
  const balls = [rec({ runs: 4, x: 0, z: -30 }), rec({ runs: 1, x: 3, z: -4 })];
  assert.match(wheelSummary(balls), /straight down the ground/);
  assert.match(pitchSummary([rec({ pz: 4 }), rec({ pz: 4.5 })]), /good length|yorker|full/i);
});

test('lengthName bands', () => {
  assert.equal(lengthName(1), 'Yorker / full toss');
  assert.equal(lengthName(5), 'Good length');
  assert.equal(lengthName(10), 'Short');
});

test('SVGs are well formed strings with one mark per point', () => {
  const w = wheelSVG(wheelPoints([rec({ runs: 2, x: 4, z: 0 }), rec({ runs: 6, x: 30, z: -40 })]), { latest: true });
  assert.ok(w.startsWith('<svg') && w.endsWith('</svg>'));
  assert.equal((w.match(/<line /g) || []).length, 2);
  const p = pitchSVG(pitchPoints([rec({ pz: 4 }), rec({ pz: 7, runs: 0, wicket: true })]), { latest: true });
  assert.ok(p.startsWith('<svg') && p.endsWith('</svg>'));
  assert.equal((p.match(/<circle /g) || []).length, 2 + 1);
});

test('chartTiles names the top scorer and the tightest bowler', () => {
  const balls = [];
  for (let i = 0; i < 8; i++) balls.push(rec({ bat: 3, bowl: 1, runs: i % 2 ? 0 : 2, x: 5, z: -2, pz: 4 }));
  const t = chartTiles(balls, { batName: (i) => `B${i}`, bowlName: (i) => `W${i}` });
  assert.equal(t.length, 2);
  assert.match(t[0][0], /B3/);
  assert.match(t[1][0], /W1/);
});
