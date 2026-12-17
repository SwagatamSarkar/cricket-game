// v8.36: the `tch` log kind, the touch mappings, and that a replayed touch input does what the live one did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventLog, parseLog, Replayer, INPUT_KINDS, MAX_INPUTS } from '../src/core/eventlog.js';
import { touchEntry, validTouch, isCommitted, flagKeys, stripCell, stepsBetween, paceCycle, touchSummary, TOUCH_TYPES } from '../src/core/touch.js';
import { heldKeyOf } from '../src/core/input.js';
import { Recogniser, swipeOf } from '../src/batting/gesture.js';
import { touchFlags } from '../src/batting/touchshot.js';

test('tch is a log kind and keyboard-only logs are unchanged by it', () => {
  assert.ok(INPUT_KINDS.includes('tch'));
  assert.deepEqual(INPUT_KINDS.slice(0, 5), ['kd', 'ku', 'pd', 'ck', 'cam']);
  assert.ok(MAX_INPUTS >= 20000);
});
test('a touch entry round-trips through the log and parseLog', () => {
  const log = new EventLog({ seed: 5, cfg: {} });
  assert.ok(log.input(10, 'tch', touchEntry('down', 300.4, 200.6)));
  assert.ok(log.input(14, 'tch', touchEntry('swipe', 300, 201, 26.2, -3.7, 14)));
  assert.ok(log.input(30, 'tch', touchEntry('btn', 'defend', 1)));
  const p = parseLog(log.serialize());
  assert.equal(p.ok, true);
  assert.deepEqual(p.log.inputs[0], [10, 'tch', ['down', 300, 201, 0, 0, 0]]);
  assert.deepEqual(p.log.inputs[1][2], ['swipe', 300, 201, 26, -4, 14]);
  assert.deepEqual(p.log.inputs[2][2], ['btn', 'defend', 1, 0, 0, 0]);
});
test('validTouch and isCommitted: raw contacts are not replayed', () => {
  assert.ok(TOUCH_TYPES.every((t) => validTouch(touchEntry(t))));
  assert.equal(validTouch(['nope', 0, 0, 0, 0, 0]), false);
  assert.equal(validTouch(null), false);
  assert.equal(isCommitted(touchEntry('down')), false);
  assert.equal(isCommitted(touchEntry('up')), false);
  for (const t of ['tap', 'swipe', 'strip', 'btn']) assert.equal(isCommitted(touchEntry(t)), true);
});
test('the Broadcast mirror applies to a swipe through the same heldKeyOf as the keyboard', () => {
  const right = touchFlags({ gesture: { kind: 'swipe', side: 1, loft: false } });
  const left = touchFlags({ gesture: { kind: 'swipe', side: -1, loft: false } });
  assert.deepEqual(flagKeys(right, false, heldKeyOf), ['d']);
  assert.deepEqual(flagKeys(left, false, heldKeyOf), ['a']);
  assert.deepEqual(flagKeys(right, true, heldKeyOf), ['a']);
  assert.deepEqual(flagKeys(left, true, heldKeyOf), ['d']);
  assert.deepEqual(flagKeys({ aim: 0, loft: false, defend: false }, false, heldKeyOf), []);
  assert.deepEqual(flagKeys({ aim: 1, loft: true, defend: false }, false, heldKeyOf), ['d', 'w']);
  assert.deepEqual(flagKeys({ aim: 0, loft: false, defend: true }, true, heldKeyOf), ['s']);
});
test('a live swipe and its replayed log entry give identical flags', () => {
  const r = new Recogniser();
  r.down(400, 200, 0); r.move(412, 195, 7); const g = r.move(428, 188, 14);
  const entry = touchEntry('swipe', g.x, g.y, g.dx, g.dy, g.ms);
  const live = touchFlags({ gesture: { kind: 'swipe', side: g.side, loft: g.loft } });
  const s = swipeOf(entry[3], entry[4]);
  const replayed = touchFlags({ gesture: { kind: 'swipe', side: s.side, loft: s.loft } });
  assert.deepEqual(replayed, live);
});
test('stripCell: batter at the top, yorker row first; Broadcast reverses the line only', () => {
  assert.deepEqual(stripCell(0, 0), { line: 0, length: 0 });
  assert.deepEqual(stripCell(999, 999), { line: 2, length: 3 });
  assert.deepEqual(stripCell(500, 500), { line: 1, length: 2 });
  assert.deepEqual(stripCell(0, 0, true), { line: 2, length: 0 });
  assert.deepEqual(stripCell(NaN, NaN), { line: 1, length: 2 });
  assert.deepEqual(stripCell(5000, -5), { line: 2, length: 0 });
});
test('stepsBetween and paceCycle give the keyboard steps', () => {
  assert.deepEqual(stepsBetween(0, 2), [1, 1]);
  assert.deepEqual(stepsBetween(3, 1), [-1, -1]);
  assert.deepEqual(stepsBetween(2, 2), []);
  assert.deepEqual(paceCycle('slow'), [1]);
  assert.deepEqual(paceCycle('medium'), [1]);
  assert.deepEqual(paceCycle('fast'), [-1, -1]);
  assert.deepEqual(paceCycle('???'), []);
});
test('touchSummary counts touch entries and lists the last committed ones', () => {
  const log = new EventLog({ seed: 1, cfg: {} });
  log.input(1, 'kd', 'a');
  log.input(2, 'tch', touchEntry('down', 1, 2));
  log.input(3, 'tch', touchEntry('tap', 1, 2, 0, 0, 40));
  log.input(4, 'tch', touchEntry('up', 1, 2, 0, 0, 90));
  const s = touchSummary(log.inputs);
  assert.equal(s.total, 3); assert.equal(s.committed, 1); assert.equal(s.last.length, 1);
  assert.deepEqual(touchSummary(null), { total: 0, committed: 0, last: [] });
});
test('a Replayer hands touch entries back at their tick, in order', () => {
  const log = new EventLog({ seed: 1, cfg: {} });
  log.input(5, 'tch', touchEntry('btn', 'defend', 1)); log.input(9, 'tch', touchEntry('tap', 10, 10, 0, 0, 30));
  const rp = new Replayer(log);
  assert.equal(rp.due(4).length, 0);
  assert.deepEqual(rp.due(9).map((e) => e[2][0]), ['btn', 'tap']);
  assert.ok(rp.done);
});
