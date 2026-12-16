// v7.9.1 movement edges: swing, seam and turn beating the bat, without needing poor timing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moveEdgeChance, edgeRoll, edgeVelocity, MOVE_EDGE, AI_MOVE_EDGE } from '../src/ball/edges.js';
import { computeShot } from '../src/ball/physics.js';
import { ASSIST } from '../src/batting/timing.js';
import { applyIntent } from '../src/batting/intent.js';
import { mulberry32 } from '../src/core/rng.js';

test('moveEdgeChance: needs movement and a strength, grows with movement, is capped', () => {
  assert.equal(moveEdgeChance({ move: 0, ballX: 0.8, k: 0.2 }), 0);
  assert.equal(moveEdgeChance({ move: 0.8, ballX: 0.8, k: 0 }), 0);
  const lo = moveEdgeChance({ move: 0.3, ballX: 0.8, tc: 0.4, k: 0.17 }), hi = moveEdgeChance({ move: 0.9, ballX: 0.8, tc: 0.4, k: 0.17 });
  assert.ok(hi > lo && lo > 0);
  assert.ok(moveEdgeChance({ move: 1, ballX: 0.8, tc: 1, k: 5 }) <= 0.35);
});

test('moveEdgeChance: the off-stump corridor is the danger zone; good timing helps but never makes it safe', () => {
  const at = (ballX, tc = 0.3) => moveEdgeChance({ move: 0.8, ballX, tc, k: 0.17 });
  assert.ok(at(0.8) > at(0.05) && at(0.8) > at(1.7));
  assert.ok(at(0.8, 0) < at(0.8, 0.7));
  assert.ok(at(0.8, 0) > 0);
});

test('spin and defence reduce it slightly', () => {
  const base = { move: 0.8, ballX: 0.8, tc: 0.3, k: 0.17 };
  assert.ok(moveEdgeChance({ ...base, spin: true }) < moveEdgeChance(base));
  assert.ok(moveEdgeChance({ ...base, defend: true }) < moveEdgeChance(base));
  assert.ok(moveEdgeChance({ ...base, defend: true }) > 0);
});

test('difficulty tables: harder is more edges for the human, fewer for the AI; assist carries it', () => {
  assert.ok(MOVE_EDGE.easy < MOVE_EDGE.medium && MOVE_EDGE.medium < MOVE_EDGE.hard);
  assert.ok(AI_MOVE_EDGE.easy > AI_MOVE_EDGE.medium && AI_MOVE_EDGE.medium > AI_MOVE_EDGE.hard);
  for (const d of ['easy', 'medium', 'hard']) assert.equal(ASSIST[d].moveEdge, MOVE_EDGE[d]);
  const m = ASSIST.medium;
  assert.ok(applyIntent(m, 'attack').moveEdge > applyIntent(m, 'balanced').moveEdge);
  assert.ok(applyIntent(m, 'defend').moveEdge < applyIntent(m, 'balanced').moveEdge);
  assert.equal(applyIntent(m, 'balanced').moveEdge, m.moveEdge);
});

test('edgeRoll names which edge fired and never fires above the combined chance', () => {
  assert.equal(edgeRoll(0.99, 0.1, 0.1).edge, false);
  assert.equal(edgeRoll(0.0, 0.1, 0.1).edge, true);
  assert.equal(edgeRoll(0.0, 0, 0.1).kind, 'movement');
  assert.equal(edgeRoll(0.0, 0.1, 0).kind, 'timing');
  assert.ok(Math.abs(edgeRoll(0.5, 0.1, 0.1).total - 0.19) < 1e-9);
});

const shot = (o) => computeShot({ t: 0.1, ballX: 0.8, ballY: 0.7, ballSpeed: 30, move: 0.9, moveEdge: 0.17, rnd: () => 0, ...o });

test('a well-timed shot at a swinging ball in the corridor can edge; the same ball not moving cannot', () => {
  const s = shot({});
  assert.equal(s.edge, true); assert.equal(s.edgeKind, 'movement');
  assert.equal(shot({ move: 0 }).edge, false);
  assert.equal(computeShot({ t: 0.1, ballX: 0.8, move: 0.9, rnd: () => 0 }).edge, false); // default strength 0: v7.9 behaviour
});

test('the edge follows the movement: away goes to the slips side behind, in is an inside edge', () => {
  const away = shot({ moveDir: 1 }), inward = shot({ moveDir: -1 });
  assert.ok(away.vel[0] > 0 && away.vel[2] > 0 && away.toSlips);
  assert.ok(inward.vel[0] < 0 && inward.vel[2] > 0 && !inward.toSlips);
});

test('a defensive nick is softer than a driven edge, and a spinning ball is slower still', () => {
  const sp = (s) => Math.hypot(...s.vel);
  const drive = shot({ moveDir: 1 }), defend = shot({ moveDir: 1, defend: true }), spin = shot({ moveDir: 1, spin: true });
  assert.equal(defend.edge, true);
  assert.ok(sp(defend) < sp(drive) && sp(spin) < sp(drive));
  assert.ok(edgeVelocity(0.7, () => 0.5).vel[2] > 0); // the old signature still works
});

function edgeRate(opts, n = 4000) {
  const rnd = mulberry32(17); let e = 0;
  for (let i = 0; i < n; i++) if (computeShot({ t: (rnd() - 0.5) * 0.6, ballX: 0.7 + rnd() * 0.5, ballY: 0.7, ballSpeed: 30, rnd, ...opts }).edge) e++;
  return e / n;
}

test('rates: a swinging ball gives a visible number of edges on Medium, more on Hard, almost none without movement', () => {
  const med = edgeRate({ move: 0.8, moveEdge: MOVE_EDGE.medium, edgeFrom: ASSIST.medium.edgeFrom, edgeMax: ASSIST.medium.edgeMax });
  const hard = edgeRate({ move: 0.8, moveEdge: MOVE_EDGE.hard, edgeFrom: ASSIST.hard.edgeFrom, edgeMax: ASSIST.hard.edgeMax });
  const easy = edgeRate({ move: 0.8, moveEdge: MOVE_EDGE.easy, edgeFrom: ASSIST.easy.edgeFrom, edgeMax: ASSIST.easy.edgeMax });
  const still = edgeRate({ move: 0, moveEdge: MOVE_EDGE.medium, edgeFrom: ASSIST.medium.edgeFrom, edgeMax: ASSIST.medium.edgeMax });
  assert.ok(med > 0.05 && med < 0.2, String(med));
  assert.ok(hard > med && med > easy, `${easy} ${med} ${hard}`);
  assert.ok(still < 0.01, String(still));
});
