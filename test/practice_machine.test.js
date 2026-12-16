import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDelivery, BAT_Z } from '../src/ball/physics.js';
import { bowlerProfile } from '../src/players/teams.js';
import { userDelivery, LINES, LENGTHS, LINE_X, LENGTH_RANGE } from '../src/match/match.js';
import { PACES } from '../src/bowling/bowlmeter.js';
import { predictBounce } from '../src/ball/landing.js';
import {
  MACHINE_OPTIONS, MACHINE_LABELS, MACHINE_TYPES, DEFAULT_MACHINE, MACHINE_ERR, normalizeMachine, resolveMachine,
  machineSpeed, machineVariation, machineBowlerType, ballsLabel,
} from '../src/modes/practice.js';

const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('every machine option has a label and Random is last', () => {
  for (const k of Object.keys(DEFAULT_MACHINE)) {
    const opts = MACHINE_OPTIONS[k];
    assert.equal(opts[opts.length - 1], 'random');
    for (const o of opts) assert.ok(MACHINE_LABELS[k][o], `${k}/${o}`);
    assert.ok(opts.includes(DEFAULT_MACHINE[k]));
  }
});

test('normalizeMachine keeps valid choices and repairs junk, missing and corrupt values', () => {
  const good = { pace: 'fast', line: 'off', length: 'yorker', type: 'swing' };
  assert.deepEqual(normalizeMachine(good), good);
  assert.deepEqual(normalizeMachine({ pace: 'random', line: 'random', length: 'random', type: 'random' }), { pace: 'random', line: 'random', length: 'random', type: 'random' });
  assert.deepEqual(normalizeMachine({ pace: 'warp', line: 7, length: null, type: {} }), DEFAULT_MACHINE);
  for (const bad of [undefined, null, 'x', 5, []]) assert.deepEqual(normalizeMachine(bad), DEFAULT_MACHINE);
  assert.deepEqual(normalizeMachine({ pace: 'slow' }), { ...DEFAULT_MACHINE, pace: 'slow' });
});

test('resolveMachine leaves fixed choices alone and replaces each Random with a valid choice', () => {
  const fixed = { pace: 'fast', line: 'leg', length: 'short', type: 'seam' };
  for (let i = 0; i < 20; i++) assert.deepEqual(resolveMachine(fixed), fixed);
  const rnd = seeded(3);
  const seen = { pace: new Set(), line: new Set(), length: new Set(), type: new Set() };
  for (let i = 0; i < 400; i++) {
    const r = resolveMachine({ pace: 'random', line: 'random', length: 'random', type: 'random' }, rnd);
    assert.ok(PACES.includes(r.pace) && LINES.includes(r.line) && LENGTHS.includes(r.length) && MACHINE_TYPES.includes(r.type));
    for (const k of Object.keys(seen)) seen[k].add(r[k]);
  }
  assert.equal(seen.pace.size, PACES.length); assert.equal(seen.line.size, LINES.length);
  assert.equal(seen.length.size, LENGTHS.length); assert.equal(seen.type.size, MACHINE_TYPES.length);
  // random only where asked
  const mixed = resolveMachine({ pace: 'slow', line: 'random', length: 'good', type: 'straight' }, rnd);
  assert.equal(mixed.pace, 'slow'); assert.equal(mixed.length, 'good'); assert.equal(mixed.type, 'straight');
  // rnd at the extremes stays in range
  for (const v of [0, 0.9999999]) { const r = resolveMachine({ pace: 'random', line: 'random', length: 'random', type: 'random' }, () => v); assert.ok(PACES.includes(r.pace) && LENGTHS.includes(r.length)); }
});

test('the same random source gives the same ball sequence (ready for seeded matches in v7.0)', () => {
  const run = (seed) => { const r = seeded(seed); return Array.from({ length: 30 }, () => [resolveMachine({ pace: 'random', line: 'random', length: 'random', type: 'random' }, r), machineVariation('swing', r)]); };
  assert.deepEqual(run(9), run(9));
  assert.notDeepEqual(run(9), run(10));
});

test('machine speed rises from slow to fast, spin is slower at every setting', () => {
  for (const type of MACHINE_TYPES) assert.ok(machineSpeed({ pace: 'slow', type }) < machineSpeed({ pace: 'medium', type }) && machineSpeed({ pace: 'medium', type }) < machineSpeed({ pace: 'fast', type }));
  for (const pace of PACES) assert.ok(machineSpeed({ pace, type: 'spin' }) < machineSpeed({ pace, type: 'straight' }));
  assert.equal(machineSpeed(), machineSpeed({ pace: 'medium', type: 'straight' }));
  assert.equal(machineSpeed({ pace: 'nonsense' }), machineSpeed({ pace: 'medium' }));
});

test('machineVariation: straight has no movement, swing moves in the air, seam and spin move off the pitch, either direction', () => {
  const rnd = seeded(5);
  const dirs = { swing: new Set(), seam: new Set(), spin: new Set() };
  for (let i = 0; i < 200; i++) {
    const s = machineVariation('straight', rnd);
    assert.deepEqual([s.swing, s.turn, s.speedMul], [0, 0, 1]);
    const sw = machineVariation('swing', rnd); assert.ok(Math.abs(sw.swing) >= 1.6 && Math.abs(sw.swing) <= 2.6 && sw.turn === 0); dirs.swing.add(Math.sign(sw.swing));
    const se = machineVariation('seam', rnd); assert.ok(Math.abs(se.turn) >= 0.9 && Math.abs(se.turn) <= 1.6 && se.swing === 0); dirs.seam.add(Math.sign(se.turn));
    const sp = machineVariation('spin', rnd); assert.ok(Math.abs(sp.turn) >= 1.8 && Math.abs(sp.turn) <= 3 && sp.swing === 0); dirs.spin.add(Math.sign(sp.turn));
    for (const v of [s, sw, se, sp]) assert.ok(v.name && v.length === null);
  }
  for (const k of Object.keys(dirs)) assert.equal(dirs[k].size, 2, `${k} goes both ways`);
  assert.equal(machineVariation('???').name, 'Straight');
  assert.equal(machineBowlerType('spin'), 'spin'); assert.equal(machineBowlerType('swing'), 'pace'); assert.equal(machineBowlerType('straight'), 'pace');
});

test('a machine delivery lands where it was set, with the same physics as a match (line, length, bounce)', () => {
  const prof = { ...bowlerProfile({ bowl: 70, type: 'pace', name: 'Machine' }, () => 0.5), wideChance: 0 };
  const rnd = seeded(21);
  for (const length of LENGTHS) for (const line of LINES) {
    for (let i = 0; i < 25; i++) {
      const ud = userDelivery({ profile: prof, line, length, difficulty: 'medium', errMul: MACHINE_ERR, rnd });
      assert.equal(ud.wide, false);
      const v = machineVariation('straight', rnd);
      const d = makeDelivery({ speed: machineSpeed({ pace: 'medium', type: 'straight' }), length: ud.length, line: ud.line, swing: v.swing, turn: v.turn });
      const b = predictBounce(d);
      assert.ok(b, 'bounces');
      const [lo, hi] = LENGTH_RANGE[length];
      // pitches in the chosen length band, give or take the machine's small error
      assert.ok(b.length >= lo - 0.8 && b.length <= hi + 0.8, `${length}: pitched ${b.length.toFixed(2)} m from the stumps`);
      assert.ok(Math.abs(d.pitchX - LINE_X[line]) < 0.7, `${line}: ${d.pitchX}`);
    }
  }
});

test('the machine is more accurate than a poor release, and never bowls a wide', () => {
  const prof = { ...bowlerProfile({ bowl: 60, type: 'pace', name: 'M' }, () => 0.5), wideChance: 0 };
  const spread = (errMul, n = 400) => { const rnd = seeded(8); let max = 0; for (let i = 0; i < n; i++) { const u = userDelivery({ profile: prof, line: 'middle', length: 'good', difficulty: 'medium', errMul, rnd }); max = Math.max(max, Math.abs(u.line - LINE_X.middle)); } return max; };
  assert.ok(spread(MACHINE_ERR) < spread(1.8));
  assert.ok(MACHINE_ERR < 1);
});

test('ballsLabel', () => {
  assert.equal(ballsLabel(0, 'bat'), '0 balls faced');
  assert.equal(ballsLabel(1, 'bat'), '1 ball faced');
  assert.equal(ballsLabel(12, 'bowl'), '12 balls bowled');
});
