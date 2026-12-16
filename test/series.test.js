import test from 'node:test';
import assert from 'node:assert/strict';
import { newSeries, addMatch, seriesState, normalizeSeries, scoreLine, loadSeries, saveSeries, SERIES_KEY } from '../src/modes/series.js';

const start = (length = 3) => newSeries({ user: 'IND', opp: 'AUS', length, id: 'a' });
const play = (s, ...outcomes) => outcomes.reduce((acc, outcome) => addMatch(acc, { outcome, userRuns: 50, oppRuns: 40 }), s);
const names = { user: 'India', opp: 'Australia' };

test('a series needs two different sides of one league', () => {
  assert.equal(newSeries({ user: 'IND', opp: 'IND', id: 'a' }), null);
  assert.equal(newSeries({ user: 'IND', opp: 'XXX', id: 'a' }), null);
  assert.equal(newSeries({ user: 'IND', opp: 'AUS', length: 4, id: 'a' }).length, 3);
});

test('it ends once the side behind cannot draw level', () => {
  assert.equal(seriesState(play(start(), 'won')).over, false);
  assert.deepEqual(seriesState(play(start(), 'won', 'won')), { userWins: 2, oppWins: 0, ties: 0, played: 2, next: null, over: true, winner: 'user' });
  assert.equal(seriesState(play(start(5), 'lost', 'lost')).over, false);
  assert.equal(seriesState(play(start(5), 'lost', 'lost', 'lost')).winner, 'opp');
});

test('a tie counts for neither side', () => {
  assert.equal(seriesState(play(start(), 'won', 'tied')).over, false); // the last match can still level it
  assert.equal(seriesState(play(start(), 'won', 'tied', 'lost')).winner, 'draw');
  assert.equal(seriesState(play(start(), 'tied', 'won', 'tied')).winner, 'user');
});

test('nothing is added after the series is decided', () => {
  const done = play(start(), 'won', 'won');
  assert.equal(play(done, 'lost').matches.length, 2);
  assert.equal(addMatch(start(), { outcome: 'abandoned' }).matches.length, 0);
});

test('score line', () => {
  assert.equal(scoreLine(start(), names), 'Series level 0-0');
  assert.equal(scoreLine(play(start(), 'lost'), names), 'Australia lead 1-0');
  assert.equal(scoreLine(play(start(), 'won', 'won'), names), 'India win the series 2-0');
  assert.equal(scoreLine(play(start(), 'tied', 'tied', 'tied'), names), 'Series drawn 0-0 (3 tied)');
});

test('save, load and corrupt storage', () => {
  const data = new Map();
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  const s = play(start(5), 'won', 'lost');
  saveSeries(store, s);
  assert.deepEqual(loadSeries(store), s);
  data.set(SERIES_KEY, '{bad');
  assert.equal(loadSeries(store), null);
  assert.equal(normalizeSeries({ user: 'IND', opp: 'AUS', length: 7, matches: [] }), null);
  saveSeries(store, null);
  assert.equal(data.has(SERIES_KEY), false);
});
