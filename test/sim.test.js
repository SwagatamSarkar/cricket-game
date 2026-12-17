import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overEnd, newSim, simReached, canSim, simOversUseful } from '../src/match/sim.js';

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

test('v8.33: sim 5 or 10 overs stops that many overs on, counting the over being bowled', () => {
  assert.equal(newSim('five', 8, 6).until, 12 + 24);       // mid over 2: the end of it, then four more
  assert.equal(newSim('ten', 0, 6).until, 60);
  assert.equal(newSim('five', 12, 6).until, 18 + 24);      // between overs: the over about to start counts
  assert.ok(!simReached(newSim('five', 8, 6), 35) && simReached(newSim('five', 8, 6), 36));
  assert.equal(newSim('nonsense', 0, 6), null);
});
test('v8.33: the 5 and 10 over buttons show only when more overs than that are left', () => {
  assert.equal(simOversUseful('five', 0, 6, 5), false);    // a 5-over innings: the innings sim is the same thing
  assert.equal(simOversUseful('five', 0, 6, 10), true);
  assert.equal(simOversUseful('ten', 24, 6, 20), true);
  assert.equal(simOversUseful('ten', 66, 6, 20), false);   // 9 overs left
});
