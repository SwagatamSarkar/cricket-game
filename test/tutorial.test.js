import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL, parseSeen, tutorialDue, stepAfter, normalizeRole } from '../src/modes/tutorial.js';

test('tutorial: both roles have a handful of complete steps', () => {
  for (const r of ['bat', 'bowl']) {
    assert.ok(TUTORIAL[r].length >= 3 && TUTORIAL[r].length <= 6);
    for (const s of TUTORIAL[r]) { assert.ok(s.title.length > 3); assert.ok(s.body.length > 20); }
  }
  assert.equal(normalizeRole('bowl'), 'bowl'); assert.equal(normalizeRole('x'), 'bat');
});
test('tutorial: stored state is read safely', () => {
  assert.deepEqual(parseSeen(null), { bat: false, bowl: false });
  assert.deepEqual(parseSeen('not json'), { bat: false, bowl: false });
  assert.deepEqual(parseSeen('{"bat":true}'), { bat: true, bowl: false });
  assert.deepEqual(parseSeen('{"bat":"yes"}'), { bat: false, bowl: false });
});
test('tutorial: opens once per role, at the start of a ball, never in the nets, a replay or a headless run', () => {
  const base = { practice: false, replaying: false, headless: false, off: false, userBatting: true, state: 'runup', seen: { bat: false, bowl: false } };
  assert.equal(tutorialDue(base), 'bat');
  assert.equal(tutorialDue({ ...base, userBatting: false, state: 'pick' }), 'bowl');
  assert.equal(tutorialDue({ ...base, userBatting: false, state: 'aim' }), 'bowl');
  assert.equal(tutorialDue({ ...base, state: 'bowling' }), null, 'not mid-ball');
  assert.equal(tutorialDue({ ...base, userBatting: false, state: 'runup' }), null, 'a bowler is not waiting in runup');
  assert.equal(tutorialDue({ ...base, seen: { bat: true, bowl: false } }), null);
  assert.equal(tutorialDue({ ...base, userBatting: false, state: 'pick', seen: { bat: true, bowl: false } }), 'bowl');
  for (const k of ['practice', 'replaying', 'headless', 'off']) assert.equal(tutorialDue({ ...base, [k]: true }), null, k);
});
test('tutorial: keys step on, back and out', () => {
  assert.equal(stepAfter(' ', 0, 5), 1); assert.equal(stepAfter('Enter', 1, 5), 2); assert.equal(stepAfter('ArrowRight', 2, 5), 3);
  assert.equal(stepAfter(' ', 4, 5), -1, 'the last step closes');
  assert.equal(stepAfter('ArrowLeft', 2, 5), 1); assert.equal(stepAfter('ArrowLeft', 0, 5), 0);
  assert.equal(stepAfter('Escape', 2, 5), -1);
  assert.equal(stepAfter('q', 2, 5), 2, 'other keys do nothing');
});
