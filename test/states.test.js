import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STATES, TRANSITIONS, canChange } from '../src/core/states.js';

test('every target in the table is a known state', () => {
  for (const [from, tos] of Object.entries(TRANSITIONS)) for (const to of tos) assert.ok(STATES.includes(to), `${from} -> ${to}`);
});

test('every state can be entered, and every state can get back to the menu', () => {
  for (const s of STATES.filter((x) => x !== 'menu')) {
    assert.ok(STATES.some((from) => TRANSITIONS[from].includes(s)), `nothing leads to ${s}`);
    assert.ok(canChange(s, 'menu'), `${s} -> menu`);
  }
});

test('unlisted and unknown changes are refused', () => {
  assert.equal(canChange('menu', 'bowling'), false);
  assert.equal(canChange('result', 'hit'), false);
  assert.equal(canChange('outro', 'runup'), false);
  assert.equal(canChange('runup', 'nope'), false);
  assert.equal(canChange('nope', 'menu'), false);
});

test('when you bowl, a run-up starts only from your aim (the bowl-first freeze)', () => {
  assert.equal(canChange('intro', 'runup', { userBatting: false }), false);
  assert.equal(canChange('aim', 'runup', { userBatting: false }), true);
  assert.equal(canChange('intro', 'aim', { userBatting: false }), true);
  assert.equal(canChange('intro', 'runup', { userBatting: true }), true);
});

test('when you bat there is no picking or aiming', () => {
  assert.equal(canChange('result', 'aim', { userBatting: true }), false);
  assert.equal(canChange('intro', 'pick', { userBatting: true }), false);
});

test('main.js and every file under src/game changes state only through setState', () => {
  const dir = new URL('../src/game/', import.meta.url);
  const files = [new URL('../src/main.js', import.meta.url), ...readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => new URL(f, dir))];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const direct = src.split('\n').filter((l) => /((^|[^\w.'])state|\bS\.state) = [^=]/.test(l) && !/^S\.state = 'menu';|^S\.state = to;|state=' \+/.test(l.trim()));
    assert.deepEqual(direct, [], String(f));
  }
});
