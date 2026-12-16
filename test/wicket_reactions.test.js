import test from 'node:test';
import assert from 'node:assert/strict';
import { batterMood, walkStyle, fielderWicketMode, bowlerWicketStyle, groanCrew, BATTER_MOODS } from '../src/players/reactions.js';
import { outroCamera, outroShowFor, OUTRO_KINDS } from '../src/camera/cutscene.js';
import { mulberry32 } from '../src/core/rng.js';

const tally = (n, f) => { const m = {}; for (let i = 0; i < n; i++) { const k = f(i); m[k] = (m[k] || 0) + 1; } return m; };

test('v8.0.3: every batter mood turns up, and never twice running', () => {
  const rnd = mulberry32(5);
  let last = null, repeats = 0;
  const seen = tally(2000, () => { const m = batterMood({ how: 'bowled', runs: 12, balls: 14, rnd, last }); if (m === last) repeats++; last = m; return m; });
  for (const m of BATTER_MOODS) assert.ok(seen[m] > 40, `${m} ${seen[m]}`);
  assert.ok(repeats < 2000 * 0.08, `repeats ${repeats}`); // a repeat only happens by weight, rarely
});

test('v8.0.3: the mood follows the situation', () => {
  const r = (o) => tally(3000, (i) => batterMood({ ...o, rnd: mulberry32(1000 + i) }));
  const duck = r({ how: 'caught', runs: 0, balls: 3 }), fifty = r({ how: 'caught', runs: 62, balls: 40 });
  assert.ok(duck.dejected > fifty.dejected * 1.5, 'a duck is more dejected');
  assert.ok(fifty.sporting > duck.sporting * 2, 'a big score is more sporting');
  const lbw = r({ how: 'lbw', runs: 10, balls: 8 }), bowled = r({ how: 'run out', runs: 10, balls: 8 });
  assert.ok(lbw.stunned > bowled.stunned * 1.5, 'lbw stuns');
});

test('v8.0.3: walk off: bat raised after fifty, slow when stunned, head down otherwise', () => {
  assert.equal(walkStyle('sporting', 71), 'bat');
  // v8.2: the rest is a mix (a glance back, a brisk stride), so pin the random source
  assert.equal(walkStyle('angry', 71, () => 0.9), 'down');
  assert.equal(walkStyle('stunned', 10, () => 0.2), 'slow');
  assert.equal(walkStyle('default', 3, () => 0.1), 'down');
});

test('v8.0.3: fielders mix their wicket reactions; lbw and stumping start with the appeal', () => {
  const rnd = mulberry32(9);
  const m = tally(1500, () => fielderWicketMode({ how: 'bowled', close: true, rnd }));
  assert.ok(Object.keys(m).length >= 3);
  assert.equal(fielderWicketMode({ how: 'lbw', appealed: true }), 'appeal');
  const far = tally(1500, () => fielderWicketMode({ how: 'caught', close: false, rnd }));
  assert.ok(far.clap > m.clap * 0.8, 'outfielders clap more than the close catchers pump');
});

test('v8.0.3: the bowler favours his own celebration but varies; an lbw invites the appeal', () => {
  const rnd = mulberry32(3);
  const a = tally(3000, () => bowlerWicketStyle({ celebration: 'sky', how: 'bowled', rnd }));
  assert.ok(a.sky > a.fist && a.sky > a.arms);
  assert.ok(Object.keys(a).length >= 6);
  const l = tally(3000, () => bowlerWicketStyle({ celebration: 'fist', how: 'lbw', rnd }));
  assert.ok(l.appeal > a.appeal * 3);
});

test('v8.0.3: near-miss groans come from the nearest few within range, and not every time', () => {
  const dist = [4, 30, 2, 7, 15, 99];
  assert.deepEqual(groanCrew(dist, { rnd: () => 0.1 }), [2, 0, 3]);
  assert.deepEqual(groanCrew(dist, { rnd: () => 0.99 }), []);
  assert.deepEqual(groanCrew([40, 50], { rnd: () => 0 }), []);
});

test('v8.0.3: each cutscene has its own camera, finite, and the match ending runs longer than the break', () => {
  const at = (k, t) => JSON.stringify(outroCamera(t, k));
  for (const k of OUTRO_KINDS) for (const t of [0, 1, 3, 6, 12]) {
    const c = outroCamera(t, k);
    assert.ok([...c.pos, ...c.look].every(Number.isFinite), `${k} ${t}`);
    assert.ok(c.pos[1] > 0.5, `${k} stays above the ground`);
  }
  for (const a of OUTRO_KINDS) for (const b of OUTRO_KINDS) if (a < b) assert.notEqual(at(a, 4), at(b, 4), `${a} vs ${b}`);
  assert.ok(outroShowFor('won') > outroShowFor('break'));
  assert.deepEqual(outroCamera(2), outroCamera(2, 'celebrate')); // the old call still works
});
