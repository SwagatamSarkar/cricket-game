import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_KEYS, actionOf, slotOf, heldKeyOf, lineStep } from '../src/core/input.js';

test('letters and arrows are the same action; case does not matter', () => {
  for (const [a, b, act] of [['w', 'ArrowUp', 'up'], ['s', 'ArrowDown', 'down'], ['a', 'ArrowLeft', 'left'], ['d', 'ArrowRight', 'right']]) {
    assert.equal(actionOf(a), act); assert.equal(actionOf(b), act); assert.equal(actionOf(a.toUpperCase()), act);
  }
});

test('confirm, back, help and the sim keys', () => {
  assert.equal(actionOf(' '), 'confirm'); assert.equal(actionOf('Enter'), 'confirm'); assert.equal(actionOf('Escape'), 'back');
  assert.equal(actionOf('H'), 'help'); assert.equal(actionOf('?'), 'help'); assert.equal(actionOf('F1'), 'help');
  assert.equal(actionOf('j'), 'simFive'); assert.equal(actionOf('K'), 'simTen'); assert.equal(actionOf('o'), 'simOver'); assert.equal(actionOf('I'), 'simInnings'); assert.equal(actionOf('R'), 'review');
});

test('unknown keys and odd input have no action', () => {
  for (const k of ['b', 'Tab', 'F5', '6', '0', '', 'ArrowUpp', undefined, null, 5]) assert.equal(actionOf(k), null, String(k));
});

test('slots 1 to 5 and only those', () => {
  for (let n = 1; n <= 5; n++) assert.equal(slotOf(actionOf(String(n))), n);
  assert.equal(slotOf('up'), 0); assert.equal(slotOf(null), 0); assert.equal(slotOf('slot6'), 0);
});

test('held keys: the Broadcast camera swaps left and right only', () => {
  assert.equal(heldKeyOf('up'), 'w'); assert.equal(heldKeyOf('down'), 's'); assert.equal(heldKeyOf('modifier'), 'shift');
  assert.equal(heldKeyOf('left'), 'a'); assert.equal(heldKeyOf('right'), 'd');
  assert.equal(heldKeyOf('left', true), 'd'); assert.equal(heldKeyOf('right', true), 'a');
  assert.equal(heldKeyOf('up', true), 'w'); assert.equal(heldKeyOf('confirm'), null);
});

test('aim line steps: A is -1 and D is +1 in Classic, flipped in Broadcast', () => {
  assert.equal(lineStep('left'), -1); assert.equal(lineStep('right'), 1);
  assert.equal(lineStep('left', true), 1); assert.equal(lineStep('right', true), -1);
  assert.equal(lineStep('up'), 0);
});

test('the table is frozen and every action name is a word', () => {
  assert.ok(Object.isFrozen(DEFAULT_KEYS));
  for (const v of Object.values(DEFAULT_KEYS)) assert.match(v, /^[a-zA-Z0-9]+$/);
});

test('the key handlers (src/game/input/keys.js) read keys only through the map (no raw key letters)', () => {
  const src = readFileSync(new URL('../src/game/input/keys.js', import.meta.url), 'utf8');
  const i = src.indexOf("window.addEventListener('keydown'");
  assert.ok(i > 0 && src.indexOf("window.addEventListener('keyup'") > i, 'key handlers not found');
  const raw = src.slice(i).split('\n').filter((l) => /\bk === '|\bk >= '|\bk <= '/.test(l));
  // drsKey and the menu, tutorial and help screens keep their own key tables; nothing in the two handlers may compare raw letters
  assert.deepEqual(raw, []);
  assert.ok(/actionOf\(e\.key\)/.test(src));
});
