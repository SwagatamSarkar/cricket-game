import test from 'node:test';
import assert from 'node:assert/strict';
import { Innings } from '../src/match/rules.js';

test('runs, overs and wickets accumulate', () => {
  const inn = new Innings({ overs: 2, wickets: 2 });
  inn.recordBall({ runs: 4 });
  inn.recordBall({ runs: 0 });
  inn.recordBall({ runs: 6 });
  assert.equal(inn.runs, 10);
  assert.equal(inn.legalBalls, 3);
  assert.equal(inn.oversText, '0.3');
  assert.equal(inn.fours, 1);
  assert.equal(inn.sixes, 1);
});

test('wide adds a run and does not use a legal ball', () => {
  const inn = new Innings();
  inn.recordBall({ extra: 'wide' });
  assert.equal(inn.runs, 1);
  assert.equal(inn.legalBalls, 0);
  assert.equal(inn.extras, 1);
  assert.equal(inn.history[0].label, 'wd');
});

test('over ends after six legal balls, wides excluded', () => {
  const inn = new Innings({ overs: 1 });
  for (let i = 0; i < 5; i++) inn.recordBall({ runs: 1 });
  inn.recordBall({ extra: 'wide' });
  assert.equal(inn.isComplete, false);
  inn.recordBall({ runs: 0 });
  assert.equal(inn.isComplete, true);
  assert.equal(inn.oversText, '1.0');
  assert.equal(inn.runs, 6);
});

test('innings ends when all wickets fall', () => {
  const inn = new Innings({ overs: 5, wickets: 2 });
  inn.recordBall({ wicket: true });
  assert.equal(inn.isComplete, false);
  inn.recordBall({ wicket: true });
  assert.equal(inn.isComplete, true);
  assert.throws(() => inn.recordBall({ runs: 1 }));
});

test('run rate and thisOver labels', () => {
  const inn = new Innings();
  inn.recordBall({ runs: 4 });
  inn.recordBall({ extra: 'wide' });
  inn.recordBall({ wicket: true });
  assert.deepEqual(inn.thisOver, ['4', 'wd', 'W']);
  assert.equal(inn.runRate, (5 / 2) * 6);
  for (let i = 0; i < 4; i++) inn.recordBall({ runs: 0 });
  assert.deepEqual(inn.thisOver, []); // new over
});

test('wicket on a wide is ignored', () => {
  const inn = new Innings();
  inn.recordBall({ extra: 'wide', wicket: true });
  assert.equal(inn.wickets, 0);
});
