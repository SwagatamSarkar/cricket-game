// v8.36: the touch gesture recogniser (pure), driven with recorded pointer traces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Recogniser, recognise, swipeOf, DEAD_ZONE, HOLD_MS } from '../src/batting/gesture.js';

test('swipeOf: direction of the first leg', () => {
  assert.deepEqual(swipeOf(30, 0), { side: 1, loft: false });
  assert.deepEqual(swipeOf(-30, 2), { side: -1, loft: false });
  assert.deepEqual(swipeOf(0, -30), { side: 0, loft: true });
  assert.deepEqual(swipeOf(20, -20), { side: 1, loft: true });
  assert.deepEqual(swipeOf(-20, -20), { side: -1, loft: true });
  assert.deepEqual(swipeOf(0, 30), { side: 0, loft: false }); // down is nothing
  assert.deepEqual(swipeOf(0, 0), { side: 0, loft: false });
});
test('a quick touch and lift is a tap on lift', () => {
  const g = recognise([['down', 100, 100, 0], ['up', 102, 101, 40]]);
  assert.equal(g.length, 1);
  assert.equal(g[0].type, 'tap'); assert.equal(g[0].ms, 40); assert.equal(g[0].side, 0);
});
test('a held touch that has not moved commits as a tap after the hold time, and the lift adds nothing', () => {
  const r = new Recogniser();
  r.down(100, 100, 0);
  assert.equal(r.poll(HOLD_MS - 1), null);
  const g = r.poll(HOLD_MS);
  assert.equal(g.type, 'tap');
  assert.equal(r.up(100, 100, 300), null);
  assert.equal(r.poll(400), null);
});
test('leaving the dead zone commits a swipe at once, with the direction so far; later movement adds nothing', () => {
  const r = new Recogniser();
  r.down(100, 100, 0);
  assert.equal(r.move(100 + DEAD_ZONE - 1, 100, 10), null);
  const g = r.move(100 + DEAD_ZONE, 100, 16);
  assert.equal(g.type, 'swipe'); assert.equal(g.side, 1); assert.equal(g.loft, false); assert.equal(g.ms, 16);
  assert.equal(r.move(300, 100, 30), null);
  assert.equal(r.up(300, 100, 60), null);
});
test('recorded swipes: left, right, up-right lofted, a wobble inside the dead zone stays a tap', () => {
  const left = recognise([['down', 200, 200, 0], ['move', 190, 201, 8], ['move', 170, 203, 16], ['move', 120, 210, 40], ['up', 100, 210, 80]]);
  assert.equal(left.length, 1); assert.equal(left[0].side, -1); assert.equal(left[0].t, 16);
  const right = recognise([['down', 200, 200, 0], ['move', 215, 198, 8], ['move', 232, 195, 16], ['up', 300, 190, 70]]);
  assert.equal(right[0].side, 1);
  const lofted = recognise([['down', 200, 200, 0], ['move', 210, 190, 8], ['move', 222, 176, 16], ['up', 260, 120, 60]]);
  assert.equal(lofted[0].side, 1); assert.equal(lofted[0].loft, true);
  const wobble = recognise([['down', 200, 200, 0], ['move', 205, 204, 10], ['move', 196, 198, 20], ['up', 201, 201, 50]]);
  assert.equal(wobble[0].type, 'tap');
});
test('a swipe carries its touch-down time so the log can show both instants', () => {
  const g = recognise([['down', 0, 0, 1000], ['move', 30, 0, 1012]])[0];
  assert.equal(g.downT, 1000); assert.equal(g.t, 1012); assert.equal(g.ms, 12);
});
test('a pointer that was never put down, or was cancelled, gives nothing', () => {
  const r = new Recogniser();
  assert.equal(r.move(50, 50, 5), null); assert.equal(r.up(50, 50, 9), null); assert.equal(r.poll(500), null);
  r.down(0, 0, 0); r.cancel();
  assert.equal(r.up(0, 0, 10), null); assert.equal(r.active, false);
});
