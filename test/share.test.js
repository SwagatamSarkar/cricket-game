import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyMatch, dateKey, makeShareHash, readShare, shareNote, cleanSetup } from '../src/modes/share.js';

test('dailyMatch: same date and build repeat; a new day or build changes it', () => {
  const a = dailyMatch('2026-12-17', '9.0.0'), b = dailyMatch('2026-12-17', '9.0.0');
  assert.deepEqual(a, b);
  assert.notEqual(dailyMatch('2026-12-18', '9.0.0').seed, a.seed);
  assert.notEqual(dailyMatch('2026-12-17', '9.0.1').seed, a.seed);
});

test('dailyMatch: always a valid setup, two different international sides, over 60 days', () => {
  for (let d = 1; d <= 60; d++) {
    const m = dailyMatch(`2027-01-${String(d).padStart(2, '0')}`, '9.0.0');
    const c = cleanSetup(m.setup);
    assert.ok(c, `day ${d}`);
    assert.notEqual(c.user, c.opp);
    assert.equal(c.league, 'intl');
    assert.ok([5, 10].includes(c.overs));
  }
});

test('share link round-trips setup, seed and build', () => {
  const setup = cleanSetup({ user: 'IND', opp: 'AUS', venue: 'mumbai', overs: 10, difficulty: 'hard', time: 'night', weather: 'clear' });
  const hash = makeShareHash({ setup, seed: 123456789, build: '9.0.0' });
  const r = readShare(`https://example.com/game/${hash}`);
  assert.ok(r.ok);
  assert.deepEqual(r.setup, setup);
  assert.equal(r.seed, 123456789);
  assert.equal(r.build, '9.0.0');
  assert.deepEqual(readShare(hash), r);
});

test('readShare: bad links are refused, never throw', () => {
  for (const t of ['', null, '#', '#share=1', '#share=1&u=IND&o=IND&s=5', '#share=1&u=IND&o=MUM&s=5', '#share=1&u=IND&o=AUS&s=abc', '#x=1&u=IND&o=AUS&s=5', 'garbage%%%']) assert.equal(readShare(t).ok, false, String(t));
});

test('readShare: unknown values fall back instead of failing', () => {
  const r = readShare('#share=1&u=IND&o=AUS&g=nowhere&ov=7&d=godlike&t=noon&w=snow&s=5&b=x');
  assert.ok(r.ok);
  assert.equal(r.setup.overs, 5);
  assert.equal(r.setup.difficulty, 'medium');
  assert.equal(r.setup.time, 'day');
});

test('shareNote warns only when the build differs; dateKey is zero-padded', () => {
  assert.ok(!shareNote({ kind: 'link', seed: 5, build: '9.0.0' }, '9.0.0').includes('differently'));
  assert.ok(shareNote({ kind: 'link', seed: 5, build: '8.37.0' }, '9.0.0').includes('differently'));
  assert.match(shareNote({ kind: 'daily', date: '2026-12-17', seed: 5 }, '9.0.0'), /^Daily match 2026-12-17/);
  assert.equal(dateKey(new Date(2027, 0, 5)), '2027-01-05');
});
