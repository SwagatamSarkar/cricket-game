import test from 'node:test';
import assert from 'node:assert/strict';
import { padKeys, padDiff, PAD_BUTTONS } from '../src/core/pad.js';
import { actionOf } from '../src/core/input.js';

const pad = (pressed = [], axes = [0, 0]) => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })), axes });

test('every pad key is a known action', () => { for (const k of Object.values(PAD_BUTTONS)) assert.notEqual(actionOf(k), null, k); });
test('A confirms, B goes back, D-pad moves', () => {
  assert.equal(actionOf([...padKeys(pad([0]))][0]), 'confirm');
  assert.equal(actionOf([...padKeys(pad([1]))][0]), 'back');
  assert.equal(actionOf([...padKeys(pad([12]))][0]), 'up');
});
test('the stick is digital with hysteresis', () => {
  assert.equal(padKeys(pad([], [0.4, 0])).size, 0);
  const on = padKeys(pad([], [0.6, 0]));
  assert.ok(on.has('ArrowRight'));
  assert.ok(padKeys(pad([], [0.4, 0]), on).has('ArrowRight'));
  assert.equal(padKeys(pad([], [0.3, 0]), on).size, 0);
});
test('diff gives presses and releases; a missing pad is empty', () => {
  assert.deepEqual(padDiff(padKeys(pad([0])), padKeys(pad([1]))), { down: ['Escape'], up: [' '] });
  assert.equal(padKeys(null).size, 0);
});

import { pickNext, startIndex } from '../src/core/padnav.js';
const box = (x, y) => ({ x, y, w: 100, h: 40 });
test('focus moves to the nearest control in the pressed direction', () => {
  const grid = [box(0, 0), box(200, 0), box(0, 100), box(200, 100)];
  assert.equal(pickNext(grid, 0, 'right'), 1);
  assert.equal(pickNext(grid, 0, 'down'), 2);
  assert.equal(pickNext(grid, 3, 'left'), 2);
  assert.equal(pickNext(grid, 3, 'up'), 1);
  assert.equal(pickNext(grid, 0, 'left'), 0, 'stays at the edge');
  assert.equal(pickNext(grid, -1, 'down'), 0);
  assert.equal(pickNext([], -1, 'down'), -1);
});
test('a press keeps to its own row when it can', () => {
  const rows = [box(0, 0), box(150, 10), box(150, 200)];
  assert.equal(pickNext(rows, 0, 'right'), 1);
});
test('the focus starts on the switched-on control', () => {
  assert.equal(startIndex([false, true, false]), 1);
  assert.equal(startIndex([false, false]), 0);
});

import { padLabel } from '../src/core/pad.js';
test('kbd hints become pad buttons; keys with no button give null', () => {
  assert.equal(padLabel('Space'), 'A'); assert.equal(padLabel('Esc'), 'B'); assert.equal(padLabel(' H '), 'View'); assert.equal(padLabel('W'), '\u2191');
  assert.equal(padLabel('O'), null); assert.equal(padLabel('1'), null); assert.equal(padLabel('toString'), null);
});
