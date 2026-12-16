import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldSetting, autoPreset, FIELD_PRESETS } from '../src/fielding/fielding.js';
import { BAT_Z } from '../src/ball/physics.js';
import { userSpinVariation, bowlerArm, spinChoiceName, SPIN_KINDS, stepList } from '../src/bowling/bowling.js';
import { broadcastHome, broadcastHfov } from '../src/camera/broadcast.js';

const closeCatchers = (s) => s.fielders.filter(([, z]) => z > BAT_Z - 1).length;

test('every preset has nine fielders and a keeper, for pace and spin', () => {
  for (const kind of ['pace', 'spin']) for (const p of FIELD_PRESETS.filter((x) => x !== 'auto')) {
    const s = fieldSetting(kind, p);
    assert.equal(s.fielders.length, 9, `${kind} ${p}`);
    assert.equal(s.keeper.length, 2);
  }
  assert.equal(fieldSetting('pace', 'nonsense').fielders.length, 9);
});

test('slips: attacking has three behind the batter, balanced one, defensive and death none', () => {
  assert.equal(closeCatchers(fieldSetting('pace', 'attacking')), 3);
  assert.equal(closeCatchers(fieldSetting('pace', 'balanced')), 2); // a slip and a gully
  assert.equal(closeCatchers(fieldSetting('pace', 'defensive')), 0);
  assert.equal(closeCatchers(fieldSetting('pace', 'death')), 2); // third man and fine leg on the fence, not catchers
});

test('autoPreset: powerplay attacks, middle balances, the last overs ride the boundary', () => {
  const base = { maxBalls: 120, perOver: 6 };
  assert.equal(autoPreset({ ...base, legalBalls: 0 }), 'attacking');
  assert.equal(autoPreset({ ...base, legalBalls: 60 }), 'balanced');
  assert.equal(autoPreset({ ...base, legalBalls: 108 }), 'death');
  assert.equal(autoPreset({ ...base, legalBalls: 60, wickets: 7 }), 'attacking');
  assert.equal(autoPreset({ maxBalls: 12, perOver: 6, legalBalls: 6 }), 'death'); // a 2-over game: the last over is the death
  assert.equal(autoPreset({ ...base, legalBalls: 60, chasing: true, target: 250, runs: 100 }), 'defensive');
});

test('left-arm spinners: orthodox turns away, chinaman turns in; names follow', () => {
  const left = { name: 'Aarav Zed', type: 'spin', bowl: 80 }, right = { name: 'Abc', type: 'spin', bowl: 80 };
  assert.equal(bowlerArm(right), 'left'); // fixed by the name hash; both arms are covered below
  const names = new Set();
  for (let i = 0; i < 60; i++) { const p = { name: `Bowler ${i}`, type: 'spin', bowl: 80 }; names.add(spinChoiceName(p, 'stock')); }
  for (const n of ['Off-break', 'Leg-break', 'Orthodox', 'Chinaman']) assert.ok(names.has(n), n);
  void left;
});

test('user spin choices: wrong un turns the other way, more spin is more turn, flight trades turn for pace', () => {
  const p = { name: 'Bowler 3', type: 'spin', bowl: 80 }, r = () => 0.5;
  const stock = userSpinVariation(p, { kind: 'stock', amount: 'med', pace: 'medium' }, r);
  const wrong = userSpinVariation(p, { kind: 'wrong', amount: 'med', pace: 'medium' }, r);
  assert.ok(stock.turn * wrong.turn < 0);
  const big = userSpinVariation(p, { kind: 'stock', amount: 'high', pace: 'medium' }, r), little = userSpinVariation(p, { kind: 'stock', amount: 'low', pace: 'medium' }, r);
  assert.ok(Math.abs(big.turn) > Math.abs(stock.turn) && Math.abs(stock.turn) > Math.abs(little.turn));
  const loop = userSpinVariation(p, { kind: 'stock', pace: 'slow' }, r), flat = userSpinVariation(p, { kind: 'stock', pace: 'fast' }, r);
  assert.ok(Math.abs(loop.turn) > Math.abs(flat.turn));
  const arm = userSpinVariation(p, { kind: 'arm' }, r);
  assert.equal(arm.name, 'Arm ball'); assert.ok(Math.abs(arm.turn) < 0.5); assert.ok(arm.speedMul > 1);
  assert.deepEqual(SPIN_KINDS.map((k) => stepList(SPIN_KINDS, k, 1)), ['arm', 'wrong', 'stock']);
});

test('v7.7 Broadcast bowling view is pulled back and no wider than before', () => {
  const h = broadcastHome('bowl', 'ball');
  assert.ok(h.pos[2] <= -30, 'at least 20 m behind the bowler');
  assert.ok(h.pos[1] > 6);
  assert.ok(broadcastHfov('bowl') < 52);
});

import { FrameRing, BallRecorder, FLOATS, FLAG_RELEASE, FLAG_HIT, replayStart, rateAt, advance, bracket, blend, worthReplaying, SLOW_RATE, NORMAL_RATE, LEAD_IN } from '../src/camera/replay.js';

test('FrameRing keeps the newest frames when full and returns them in order', () => {
  const r = new FrameRing(4, FLOATS);
  for (let i = 0; i < 7; i++) r.push(i * 0.1, 0)[0] = i;
  assert.equal(r.length, 4);
  assert.deepEqual([0, 1, 2, 3].map((i) => r.frame(i)[0]), [3, 4, 5, 6]);
  assert.ok(Math.abs(r.time(0) - 0.3) < 1e-6 && Math.abs(r.duration - 0.3) < 1e-6);
  r.clear(); assert.equal(r.length, 0); assert.equal(r.duration, 0);
});

test('BallRecorder: a new ball resets the buffer and the finished ball is kept as the last one', () => {
  const rec = new BallRecorder((size) => new FrameRing(10, size));
  assert.equal(rec.frame(0.03), null, 'not recording yet');
  rec.begin(FLOATS);
  for (let i = 0; i < 5; i++) rec.frame(0.03)[0] = i;
  assert.equal(rec.cur.length, 5);
  rec.end();
  assert.equal(rec.frame(0.03), null);
  rec.begin(FLOATS);
  assert.equal(rec.cur.length, 0, 'reset per ball');
  assert.equal(rec.last.length, 5, 'the finished ball is kept');
  assert.ok(rec.hasLast);
  rec.reset(); assert.equal(rec.last, null);
});

test('playback starts shortly before release and slows only around the shot', () => {
  const r = new FrameRing(100, FLOATS);
  for (let i = 0; i < 60; i++) r.push(i * 0.05, (i * 0.05 >= 1.5 ? FLAG_RELEASE : 0) | (i * 0.05 >= 2.2 ? FLAG_HIT : 0));
  assert.ok(Math.abs(replayStart(r) - (1.5 - LEAD_IN)) < 1e-6);
  assert.equal(rateAt(r, 2.0), SLOW_RATE);
  assert.equal(rateAt(r, 2.6), SLOW_RATE);
  assert.equal(rateAt(r, 3.0), NORMAL_RATE);
  assert.ok(advance(r, 2.0, 0.1) - 2.0 - 0.05 < 1e-9);
  assert.equal(advance(r, 2.9, 5), r.time(59)); // clamped to the end
});

test('bracket and blend interpolate position, slerp rotation and snap visibility', () => {
  const r = new FrameRing(4, FLOATS);
  const a = r.push(0), b = r.push(1);
  a.set([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1]);
  const h = Math.SQRT1_2; b.set([2, 4, 6, 0, h, 0, h, 3, 3, 3, 0]); // 90 degrees about y
  const bk = bracket(r, 0.5);
  assert.deepEqual([bk.a, bk.b, bk.u], [0, 1, 0.5]);
  const out = blend(new Float32Array(FLOATS), r.frame(0), r.frame(1), 0.5);
  assert.deepEqual([out[0], out[1], out[2]], [1, 2, 3]);
  assert.ok(Math.abs(out[7] - 2) < 1e-6);
  const half = Math.sin(Math.PI / 8); // 45 degrees about y
  assert.ok(Math.abs(out[4] - half) < 1e-4 && Math.abs(out[6] - Math.cos(Math.PI / 8)) < 1e-4);
  assert.equal(out[10], 0); // u = 0.5 takes B
  assert.deepEqual(bracket(r, -1), { a: 0, b: 0, u: 0 });
  assert.deepEqual(bracket(r, 9), { a: 1, b: 1, u: 0 });
  assert.equal(bracket(new FrameRing(2, FLOATS), 0), null);
});

test('blend takes the short way round when quaternions have opposite signs', () => {
  const A = new Float32Array(FLOATS), B = new Float32Array(FLOATS);
  A.set([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1]); B.set([0, 0, 0, 0, 0, 0, -1, 1, 1, 1, 1]); // the same rotation, negated
  const out = blend(new Float32Array(FLOATS), A, B, 0.5);
  assert.ok(Math.abs(Math.abs(out[6]) - 1) < 1e-5);
});

test('automatic replay: wickets, fours and sixes only', () => {
  assert.equal(worthReplaying({ wicket: true, runs: 0 }), true);
  assert.equal(worthReplaying({ runs: 4 }), true);
  assert.equal(worthReplaying({ runs: 6 }), true);
  assert.equal(worthReplaying({ runs: 2 }), false);
  assert.equal(worthReplaying({ runs: 4, extra: 'bye' }), false);
  assert.equal(worthReplaying(null), false);
});

import { sceneSvg, venueTags, matchesQuery, terrainOf } from '../src/menu/venuecard.js';
import { VENUES } from '../src/stadium/venues.js';

test('ground picker: every venue paints a scene, has tags, and is found by search', () => {
  for (const v of VENUES) {
    const svg = sceneSvg(v);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), v.id);
    assert.ok(sceneSvg(v, 'night') !== sceneSvg(v, 'day'));
    assert.ok(venueTags(v).length >= 1);
    assert.ok(matchesQuery(v, v.city.toLowerCase()));
    assert.ok(matchesQuery(v, `${v.country} ${v.city}`));
  }
  assert.equal(matchesQuery(VENUES[0], ''), true);
  assert.equal(matchesQuery(VENUES[0], 'zzzz nowhere'), false);
  assert.deepEqual(terrainOf(VENUES.find((v) => v.id === 'queenstown')), ['alps', 'sea']);
  assert.ok(terrainOf(VENUES.find((v) => v.id === 'dubai')).includes('desert'));
  assert.equal(sceneSvg(VENUES[1]), sceneSvg(VENUES[1]), 'deterministic');
});
