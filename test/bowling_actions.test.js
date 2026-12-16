import test from 'node:test';
import assert from 'node:assert/strict';
import { actionFor, roundTheWicket, reactionFor, ACTIONS, MAX_RELEASE_SHIFT } from '../src/bowling/bowlstyle.js';
import { BOWL_ACTIONS } from '../src/players/animation.js';

const names = Array.from({ length: 400 }, (_, i) => `Bowler ${i}`);

test('v7.12: actions are deterministic and match the bowler type', () => {
  for (const n of names) {
    const p = actionFor(n, 'pace', 70), s = actionFor(n, 'spin', 70);
    assert.deepEqual(p, actionFor(n, 'pace', 70));
    assert.equal(p.kind, 'pace'); assert.equal(s.kind, 'spin');
    assert.ok(['fast', 'medium', 'slinger'].includes(p.id)); assert.ok(['offspin', 'legspin'].includes(s.id));
  }
});

test('v7.12: every action has animation parameters and the release shift stays within 0.05 s', () => {
  for (const id of ACTIONS) assert.ok(BOWL_ACTIONS[id], id);
  for (const n of names) for (const t of ['pace', 'spin']) assert.ok(Math.abs(actionFor(n, t, 50).release) <= MAX_RELEASE_SHIFT + 1e-9);
});

test('v7.12: the mix of actions is varied', () => {
  const ids = new Set(), lefts = names.filter((n) => actionFor(n, 'pace', 50).left).length;
  for (const n of names) { ids.add(actionFor(n, 'pace', 50).id); ids.add(actionFor(n, 'spin', 50).id); }
  assert.equal(ids.size, ACTIONS.length);
  assert.ok(lefts > 40 && lefts < 140, `left-arm share ${lefts}/400`);
  assert.ok(names.some((n) => actionFor(n, 'pace', 50).quirk));
  const rtw = names.filter((n) => roundTheWicket(n, 3)).length;
  assert.ok(rtw > 40 && rtw < 140);
  assert.equal(roundTheWicket('A', 2), roundTheWicket('A', 2));
});

test('v7.12: reactions follow how the ball ended', () => {
  assert.equal(reactionFor({ wicket: true }), 'wicket');
  assert.equal(reactionFor({ runs: 6 }), 'six');
  assert.equal(reactionFor({ runs: 4 }), 'four');
  assert.equal(reactionFor({ runs: 0, swung: true, hit: false }), 'miss');
  assert.equal(reactionFor({ runs: 0, swung: true, hit: true }), null);
  assert.equal(reactionFor({ runs: 1, extra: 'wide' }), null);
  assert.equal(reactionFor({ dropped: true }), 'drop');
});
