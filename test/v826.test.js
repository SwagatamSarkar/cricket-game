import test from 'node:test';
import assert from 'node:assert/strict';
import { ShotMemory, counterBall, learnUse, shotValue, HALF_LIFE, COUNTER } from '../src/ai/learn.js';
import { SHOT_LABEL } from '../src/batting/shots.js';
import { DIFFICULTIES } from '../src/match/match.js';

test('every counter is a labelled shot with a sane length and line', () => {
  for (const [type, c] of Object.entries(COUNTER)) {
    assert.ok(SHOT_LABEL[type], type);
    assert.ok(c.len > 0.7 && c.len < 8.6 && Math.abs(c.x) < 1, type);
  }
  assert.equal(counterBall('defence'), null);
  assert.equal(counterBall('edge'), null);
});

test('dots, one-run singles and unknown shots are barely or not remembered', () => {
  assert.equal(shotValue(0), 0);
  assert.ok(shotValue(1) < shotValue(2));
  assert.ok(shotValue(4) < shotValue(6));
  const m = new ShotMemory();
  m.add('defence', 1, 1); m.add('cover', 0, 2); m.add(null, 4, 3);
  assert.equal(m.list.length, 0);
});

test('he notices a repeated shot, not a mixed bag', () => {
  const m = new ShotMemory();
  for (let b = 1; b <= 4; b++) m.add('cover', 4, b, { x: 30, z: 20 });
  const d = m.dominant(5);
  assert.equal(d.type, 'cover');
  assert.ok(d.level > 0.5);
  const mixed = new ShotMemory();
  ['cover', 'pull', 'sweep', 'cut', 'flick', 'drive'].forEach((t, i) => mixed.add(t, 4, i + 1));
  assert.equal(mixed.dominant(7), null);
});

test('memory fades: ten balls halve it, and a long gap forgets it', () => {
  const m = new ShotMemory();
  m.add('pull', 4, 1);
  assert.ok(Math.abs(m.heat(1 + HALF_LIFE).pull - 0.5 * shotValue(4)) < 1e-9);
  for (let b = 2; b <= 4; b++) m.add('pull', 4, b);
  assert.ok(m.dominant(5));
  assert.equal(m.dominant(60), null);
});

test('the field only follows recent scoring shots of two runs or more', () => {
  const m = new ShotMemory();
  m.add('cover', 4, 1, { x: 10, z: 10 }); m.add('cover', 1, 2, { x: 5, z: 5 }); m.add('pull', 6, 40, { x: -20, z: 10 });
  assert.deepEqual(m.recentShots(41), [{ x: -20, z: 10 }]);
  m.reset();
  assert.equal(m.list.length, 0);
});

test('strength scales with difficulty: none on Easy, more on Hard', () => {
  const m = new ShotMemory();
  for (let b = 1; b <= 5; b++) m.add('drive', 4, b);
  const d = m.dominant(6);
  const use = (id) => learnUse(DIFFICULTIES[id].fieldAdapt, d);
  assert.equal(use('easy'), 0);
  assert.ok(use('medium') > 0 && use('medium') < use('hard'));
  assert.ok(use('hard') <= 0.75);
  assert.equal(learnUse(0.8, null), 0);
});
