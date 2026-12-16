import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overEnd, newSim, simReached, canSim } from '../src/match/sim.js';

test('sim: an over ends at the next multiple of the over length', () => {
  assert.equal(overEnd(0, 6), 6);
  assert.equal(overEnd(4, 6), 6);
  assert.equal(overEnd(6, 6), 12);
});

test('sim: an over sim stops when the over is complete, an innings sim never by itself', () => {
  const o = newSim('over', 8, 6);
  assert.ok(!simReached(o, 11));
  assert.ok(simReached(o, 12));
  assert.ok(!simReached(newSim('innings', 8, 6), 120));
  assert.equal(newSim('match', 0, 6), null);
  assert.ok(!simReached(null, 99));
});

test('sim: only between balls of a match', () => {
  const at = (state, o = {}) => canSim({ inMatch: true, state, ...o });
  for (const s of ['aim', 'pick', 'result', 'runup']) assert.ok(at(s), s);
  for (const s of ['menu', 'toss', 'intro', 'bowling', 'pass', 'hit', 'run', 'review', 'outro', 'finished']) assert.ok(!at(s), s);
  assert.ok(!at('runup', { swung: true }));
  assert.ok(!at('result', { inningsOver: true }));
  assert.ok(!canSim({ inMatch: false, state: 'aim' }));
});
