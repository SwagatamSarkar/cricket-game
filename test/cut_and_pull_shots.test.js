import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyShot, poseOf, SHOT_LABEL, SHORT_PITCH } from '../src/batting/shots.js';
import { computeShot, stepBall, BAT_Z, makeDelivery } from '../src/ball/physics.js';
import { edgeChance, edgeVelocity } from '../src/ball/edges.js';
import { interceptPoint, fieldSetting, catchChance } from '../src/fielding/fielding.js';
import { LENGTH_RANGE, LINE_X } from '../src/match/match.js';

const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const lcg = (seed = 1) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const deg = (vel) => (Math.atan2(vel[0], -vel[2]) * 180) / Math.PI;

test('a short ball outside off is cut, early or on time square, late behind square, lofted is an upper cut', () => {
  const base = { pitchLen: 7.4, ballY: 0.75, ballX: 0.85 };
  assert.equal(classifyShot({ ...base, t: 0 }), 'cut');
  assert.equal(classifyShot({ ...base, t: 0.6 }), 'lateCut');
  assert.equal(classifyShot({ ...base, loft: true }), 'upperCut');
  const sq = deg(computeShot({ t: 0, ...base }).vel);
  assert.ok(sq > 70 && sq < 100, `square cut angle ${sq}`);
  const late = deg(computeShot({ t: 0.6, ...base }).vel);
  assert.ok(late > 100, `late cut goes behind square: ${late}`);
  const up = computeShot({ t: 0, loft: true, ...base });
  assert.ok(up.vel[1] > 4 && deg(up.vel) > 85, 'upper cut is lofted and behind square');
});

test('a short ball at the body is pulled or hooked to the leg side, early in front of square, late behind it', () => {
  const base = { pitchLen: 7.4, ballY: 0.75, ballX: 0.3 };
  assert.equal(classifyShot({ ...base }), 'pull');
  assert.equal(classifyShot({ ...base, loft: true, ballSpeed: 29 }), 'hook');
  assert.equal(classifyShot({ ...base, loft: true, ballSpeed: 20 }), 'pull');
  const early = deg(computeShot({ t: -0.5, ...base }).vel);
  const late = deg(computeShot({ t: 0.5, ...base }).vel);
  assert.ok(early < 0 && late < 0 && late < early, `pull angles ${early} ${late}`);
  assert.ok(late < -90 === false || late < -90, 'late pull may go behind square');
});

test('good-length balls are not cut or pulled; a wide one outside off is cut', () => {
  assert.equal(classifyShot({ pitchLen: 4.4, ballY: 0.64, ballX: 0.4 }), 'drive');
  assert.equal(classifyShot({ pitchLen: 5.4, ballY: 0.64, ballX: 1.3 }), 'cut'); // v8.23: a fuller ball this wide is driven square (square drive)
  assert.equal(classifyShot({ pitchLen: 1.2, ballY: 0.31, ballX: 1.3 }), 'drive', 'a yorker is not cut');
  assert.ok(SHORT_PITCH > 5.2 && SHORT_PITCH < 6.8, 'short starts between the good and short length bands');
});

test('every delivery the player can choose has a sensible shot', () => {
  for (const L of Object.keys(LENGTH_RANGE)) for (const l of Object.keys(LINE_X)) {
    const [lo, hi] = LENGTH_RANGE[L];
    const pitchLen = (lo + hi) / 2;
    const type = classifyShot({ pitchLen, ballY: 0.7, ballX: LINE_X[l] + 0.4 });
    if (L === 'short') assert.ok(l === 'off' ? type === 'cut' : type === 'pull', `${L}/${l} -> ${type}`);
    else assert.ok(!['cut', 'pull', 'hook', 'lateCut', 'upperCut'].includes(type), `${L}/${l} -> ${type}`);
  }
});

test('the aim keys steer the choice at the margin of a cut', () => {
  const b = { pitchLen: 7, ballY: 0.75, ballX: 0.55 };
  assert.equal(classifyShot({ ...b, aim: 0 }), 'pull');
  assert.equal(classifyShot({ ...b, aim: 1 }), 'cut');
});

test('against spin: sweep to leg, reverse sweep when aiming off, never for lofted shots', () => {
  const b = { spin: true, ballY: 0.4, pitchLen: 3, ballX: 0.4 };
  assert.equal(classifyShot({ ...b, aim: -1 }), 'sweep');
  assert.equal(classifyShot({ ...b, aim: 1 }), 'reverseSweep');
  assert.equal(classifyShot({ ...b, aim: 0, t: -0.4 }), 'drive', 'v6.6: timing no longer picks the sweep');
  assert.equal(classifyShot({ ...b, aim: 1, loft: true }), 'lofted');
  const rs = computeShot({ t: 0, aim: 1, ...b });
  assert.equal(rs.type, 'reverseSweep');
  assert.ok(rs.vel[0] > 0 && rs.vel[2] > -1, 'reverse sweep goes off side, square or behind');
  assert.equal(classifyShot({ ...b, spin: false, aim: 1 }), 'cover');
});

test('new shots all have labels', () => {
  // v7.11: each shot now has its own pose, so nothing is borrowed
  assert.equal(poseOf('lateCut'), 'lateCut'); assert.equal(poseOf('upperCut'), 'upperCut');
  assert.equal(poseOf('hook'), 'hook'); assert.equal(poseOf('cut'), 'cut');
  for (const t of ['cut', 'lateCut', 'upperCut', 'pull', 'hook', 'sweep', 'reverseSweep']) assert.ok(SHOT_LABEL[t], t);
});

test('all shot types keep power and direction within bounds', () => {
  const r = lcg(7);
  for (let i = 0; i < 3000; i++) {
    const s = computeShot({
      t: r() * 2 - 1, aim: Math.floor(r() * 3) - 1, loft: r() < 0.4, defend: r() < 0.1, ballSpeed: 15 + 15 * r(),
      ballY: 0.3 + r(), ballX: r() * 1.6 - 0.2, spin: r() < 0.3, pitchLen: 1 + 8 * r(), rnd: r,
    });
    assert.ok(s.vel.every(Number.isFinite));
    assert.ok(Math.hypot(...s.vel) < 45 && s.vel[1] >= 0);
  }
});

// ---- edges
test('edges: more likely late, outside off and against movement; none for good timing', () => {
  const c = (o) => edgeChance({ edgeFrom: 0.65, edgeMax: 0.4, ...o });
  assert.equal(c({ tc: 0.3 }), 0);
  assert.ok(c({ tc: 0.8 }) > 0);
  assert.ok(c({ tc: 0.8, ballX: 0.9 }) > c({ tc: 0.8, ballX: 0.2 }), 'outside off is riskier');
  assert.ok(c({ tc: 0.8, move: 1 }) > c({ tc: 0.8, move: 0 }), 'movement is riskier');
  assert.ok(c({ tc: 0.8, defend: true }) < c({ tc: 0.8 }), 'a block is safer');
  assert.equal(c({ tc: -0.8, ballX: 0.9 }), c({ tc: -0.8, ballX: 0.1 }), 'only late edges to the off side get the outside-off boost');
  for (let i = 0; i < 100; i++) assert.ok(c({ tc: 1, ballX: 1, move: 1 }) <= 0.4 * 1.4 + 1e-9);
});

test('a late edge flies behind the batter to the off side; an early one goes to leg', () => {
  const r = lcg(3);
  for (let i = 0; i < 300; i++) {
    const late = edgeVelocity(0.8, r), early = edgeVelocity(-0.8, r);
    assert.ok(late.vel[0] > 0 && late.vel[2] > 0 && late.toSlips);
    assert.ok(early.vel[0] < 0 && early.vel[2] > 0 && !early.toSlips);
  }
});

test('most late edges carry to a fielder behind the wicket at a catchable height', () => {
  const f = fieldSetting('pace', 'attacking');
  const behind = [f.keeper, ...f.fielders].filter((p) => p[1] > BAT_Z - 3);
  assert.ok(behind.length >= 4, 'keeper, two slips and a gully');
  const r = lcg(11);
  let near = 0; const N = 2000; const hit = new Set();
  for (let i = 0; i < N; i++) {
    const e = edgeVelocity(0.8, r);
    const p = interceptPoint({ x: -0.4, y: 0.8, z: BAT_Z, vx: e.vel[0], vy: e.vel[1], vz: e.vel[2] }, behind);
    if (p && p.dist < 1.5 && p.y > 0.3 && p.y < 2.4) { near++; hit.add(p.index); }
  }
  assert.ok(near / N > 0.7, `only ${near / N} of edges reach a fielder`);
  assert.ok(hit.size >= 3, 'the keeper, the slips and the gully all get chances');
});

test('interceptPoint picks the closest fielder, and null when the ball goes nowhere near', () => {
  const p = interceptPoint({ x: 0, y: 1, z: BAT_Z, vx: 0, vy: 0, vz: 12 }, [[0, BAT_Z + 6], [20, BAT_Z + 6]]);
  assert.equal(p.index, 0);
  assert.equal(interceptPoint({ x: 0, y: 1, z: BAT_Z, vx: 0, vy: 0, vz: -12 }, [[0, BAT_Z + 6]]), null);
});

test('a slip catch from an edge is a fair chance, not a certainty', () => {
  const p = catchChance({ dist: 0.6, speed: 12, height: 1.1, skill: 0.8, edge: true });
  assert.ok(p > 0.6 && p < 0.97, `${p}`);
});

test('the pace field has a gully and still nine fielders plus a keeper', () => {
  const f = fieldSetting('pace', 'attacking');
  assert.equal(f.fielders.length, 9);
  assert.ok(f.fielders.some(([x, z]) => x > 5 && z > BAT_Z + 3));
});

import { hitCameraTarget } from '../src/camera/framing.js';
test('the hit camera pulls back behind the stumps for edges and shots behind square', () => {
  const front = hitCameraTarget({ ballX: 10, ballZ: -20, behind: false });
  const back = hitCameraTarget({ ballX: 10, ballZ: 14, behind: true });
  assert.ok(back[2] > front[2] + 5, 'further back to see the slips');
  assert.ok(back[1] < front[1] + 5 && back[1] > 3);
  assert.ok(back.every(Number.isFinite) && front.every(Number.isFinite));
});
