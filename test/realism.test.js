import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDelivery, stepBall, computeShot, BAT_Z, CREASE_Z } from '../src/ball/physics.js';
import { pickVariation, bowlerStyle } from '../src/bowling/bowling.js';
import { classifyShot } from '../src/batting/shots.js';
import { lbwDecision, stumpingDecision, hitsPad } from '../src/umpiring/umpire.js';
import { catchChance, resolveRunning, runTime, fieldSetting } from '../src/fielding/fielding.js';
import { Innings, BattingOrder } from '../src/match/rules.js';

function fly(d) {
  const [x, y, z] = d.pos, [vx, vy, vz] = d.vel;
  const b = { x, y, z, vx, vy, vz, bounces: 0, onPitch: true, ax: d.ax, turn: d.turn };
  let prev = { ...b }, pitchX = null, maxDev = 0;
  for (let i = 0; i < 3000; i++) {
    prev = { ...b };
    if (stepBall(b, 1 / 240) && pitchX === null) pitchX = b.x;
    if (b.z >= BAT_Z) {
      const f = (BAT_Z - prev.z) / (b.z - prev.z);
      return { x: prev.x + (b.x - prev.x) * f, y: prev.y + (b.y - prev.y) * f, pitchX };
    }
  }
  throw new Error('no arrival');
}

test('swing and turn bend the ball but it still arrives on the requested line', () => {
  for (const [speed, length, swing, turn] of [[26, 5, 2.2, 0], [26, 5, -2.2, 0], [26, 4, 0, 1.4], [17, 4, 0, -2.8], [17, 4, 0, 2.8]]) {
    const d = makeDelivery({ speed, length, line: 0.1, swing, turn });
    const r = fly(d);
    assert.ok(Math.abs(r.x - 0.1) < 0.12, `arrival ${r.x} for ${speed}/${length}/${swing}/${turn}`);
    assert.ok(Math.abs(r.pitchX - d.pitchX) < 0.12, `pitchX ${r.pitchX} vs ${d.pitchX}`);
  }
});

test('off-spin pitches on the off side and turns toward leg; leg-spin the reverse', () => {
  const off = fly(makeDelivery({ speed: 17, length: 4, line: 0, turn: -2.5 }));
  assert.ok(off.pitchX > 0.4);
  const leg = fly(makeDelivery({ speed: 17, length: 4, line: 0, turn: 2.5 }));
  assert.ok(leg.pitchX < -0.4);
});

test('every variation can be delivered at a sensible height', () => {
  const bowlers = [
    { name: 'A Seam', type: 'pace', bowl: 85 }, { name: 'B Swing', type: 'pace', bowl: 60 },
    { name: 'C Off', type: 'spin', bowl: 80 }, { name: 'D Leg', type: 'spin', bowl: 50 },
  ];
  let seen = new Set();
  for (const p of bowlers) {
    for (let i = 0; i < 400; i++) {
      const r = Math.random;
      const v = pickVariation(p, r);
      seen.add(v.name);
      const base = p.type === 'pace' ? 25 : 17;
      const [lo, hi] = v.length || (p.type === 'pace' ? [2.2, 8.2] : [3.0, 6.2]);
      const len = lo + (hi - lo) * r();
      const res = fly(makeDelivery({ speed: base * v.speedMul, length: len, line: (r() - 0.5) * 0.8, swing: v.swing, turn: v.turn }));
      assert.ok(res.y > 0.05 && res.y < 2.2, `${v.name} len ${len} height ${res.y}`);
    }
  }
  for (const n of ['Yorker', 'Bouncer', 'Flighted']) assert.ok(seen.has(n), n);
  assert.ok(['Off-break', 'Leg-break', 'Orthodox', 'Chinaman'].some((n) => seen.has(n)));
  assert.ok(seen.has('Outswinger') || seen.has('Seam away'));
  assert.equal(bowlerStyle({ name: 'x', type: 'spin' }) === 'off' || bowlerStyle({ name: 'x', type: 'spin' }) === 'leg', true);
});

test('shots depend on the ball: short balls are cut or pulled, full-low are driven or swept', () => {
  assert.equal(classifyShot({ thetaDeg: 0, ballY: 1.4, ballX: 0.8 }), 'cut');
  assert.equal(classifyShot({ thetaDeg: 0, ballY: 1.4, ballX: 0 }), 'pull');
  assert.equal(classifyShot({ thetaDeg: -30, ballY: 0.3, spin: true }), 'sweep');
  assert.equal(classifyShot({ thetaDeg: 0, ballY: 0.8 }), 'drive');
  assert.equal(classifyShot({ thetaDeg: 20, ballY: 0.8 }), 'cover');
  assert.equal(classifyShot({ thetaDeg: 0, loft: true }), 'lofted');
  assert.equal(classifyShot({ thetaDeg: 0, defend: true }), 'defence');
});

test('shot direction follows the shot type', () => {
  const cut = computeShot({ t: 0.1, ballY: 1.4, ballX: 0.8 });
  assert.equal(cut.type, 'cut'); assert.ok(cut.vel[0] > 0);
  const pull = computeShot({ t: 0.1, ballY: 1.4, ballX: 0 });
  assert.equal(pull.type, 'pull'); assert.ok(pull.vel[0] < 0);
  const def = computeShot({ t: 0 , defend: true });
  assert.ok(Math.hypot(...def.vel) < 8);
});

test('poor timing can edge the ball behind the batter; good timing never does', () => {
  const edge = computeShot({ t: 0.7, rnd: () => 0 });
  assert.equal(edge.edge, true); assert.ok(edge.vel[2] > 0);
  assert.equal(computeShot({ t: 0.05, rnd: () => 0 }).edge, false);
  assert.equal(computeShot({ t: 0.7 }).edge, false);
});

test('stepping out adds power', () => {
  const a = Math.hypot(...computeShot({ t: 0, advance: 0 }).vel);
  const b = Math.hypot(...computeShot({ t: 0, advance: 1 }).vel);
  assert.ok(b > a);
});

test('LBW: pad in line is out, outside leg or missing is not', () => {
  assert.equal(hitsPad(-0.3, 0.4), true);
  assert.equal(hitsPad(0.3, 0.4), false);
  assert.equal(hitsPad(-0.3, 1.0), false);
  assert.equal(lbwDecision({ pitchX: 0, projX: -0.2, projY: 0.4 }).out, true);
  assert.equal(lbwDecision({ pitchX: -0.6, projX: -0.2, projY: 0.4 }).out, false);
  assert.equal(lbwDecision({ pitchX: 0, projX: -0.6, projY: 0.4 }).out, false);
  assert.equal(lbwDecision({ pitchX: 0, projX: -0.2, projY: 1.2 }).out, false);
});

test('stumping needs the batter out of the crease', () => {
  assert.equal(stumpingDecision({ batterZ: CREASE_Z + 0.9, rnd: () => 0 }).out, false);
  assert.equal(stumpingDecision({ batterZ: CREASE_Z - 0.8, rnd: () => 0 }).out, true);
  assert.equal(stumpingDecision({ batterZ: CREASE_Z - 0.8, rnd: () => 0.999 }).out, false);
});

test('catch chance falls with speed, stretch and awkward height', () => {
  const easy = catchChance({ dist: 0.2, speed: 8, height: 1.4 });
  const hard = catchChance({ dist: 1.2, speed: 30, height: 0.3, dive: true });
  assert.ok(easy > 0.8); assert.ok(hard < 0.35); assert.ok(hard >= 0.03);
});

test('running: quick fielding gives no runs, slow gives up to 3, risky singles can be run out', () => {
  const quick = resolveRunning({ fieldTime: 1, throwDist: 15, rnd: () => 0.999 });
  assert.equal(quick.runs, 0); assert.equal(quick.runOut, false);
  const slow = resolveRunning({ fieldTime: 20, throwDist: 40, rnd: () => 0.999 });
  assert.equal(slow.runs, 3); assert.equal(slow.runOut, false);
  // a close call (just short of the run time) with a brave batter and an accurate throw
  const arriveFor = (ft) => ft + 0.45 + 30 / 26;
  const ft = runTime(1) - 0.2 - 0.45 - 30 / 26; // arrives 0.2s before the run completes
  assert.ok(Math.abs(arriveFor(ft) - (runTime(1) - 0.2)) < 1e-9);
  const out = resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, rnd: () => 0 });
  assert.equal(out.attempted, 1); assert.equal(out.runOut, true); assert.equal(out.runs, 0);
  assert.equal(resolveRunning({ fieldTime: ft, throwDist: 30, risk: 1, rnd: () => 0.9 }).runOut, false);
});

test('field settings have a keeper and nine fielders', () => {
  for (const k of ['pace', 'spin']) {
    const f = fieldSetting(k);
    assert.equal(f.fielders.length, 9); assert.ok(f.keeper[1] > BAT_Z);
  }
});

test('batting order: strike rotates on odd runs and end of over; wickets bring in the next batter', () => {
  const bo = new BattingOrder(11);
  assert.deepEqual([bo.striker, bo.nonStriker], [0, 1]);
  bo.runs(1); assert.equal(bo.striker, 1);
  bo.runs(2); assert.equal(bo.striker, 1);
  bo.endOver(); assert.equal(bo.striker, 0);
  bo.wicket('striker'); assert.deepEqual([bo.striker, bo.nonStriker], [2, 1]);
  bo.wicket('nonStriker'); assert.equal(bo.nonStriker, 3);
  assert.deepEqual(bo.dismissed, [0, 1]);
  for (let i = 0; i < 8; i++) bo.wicket('striker');
  assert.equal(bo.striker, null);
});

test('stumpings and run-outs count off a wide, other dismissals do not', () => {
  const inn = new Innings();
  inn.recordBall({ extra: 'wide', wicket: true, how: 'caught' });
  assert.equal(inn.wickets, 0);
  inn.recordBall({ extra: 'wide', wicket: true, how: 'stumped' });
  assert.equal(inn.wickets, 1); assert.equal(inn.history[1].how, 'stumped');
  inn.recordBall({ runs: 1, wicket: true, how: 'run out' });
  assert.equal(inn.wickets, 2); assert.equal(inn.runs, 3);
});
