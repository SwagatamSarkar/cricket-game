import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, challengeById, nextChallenge, challengeTarget, challengeState, goalText, loadProgress, recordAttempt, saveProgress, PROGRESS_KEY } from '../src/modes/challenges.js';
import { teamById, makeRoster } from '../src/players/teams.js';
import { venueById } from '../src/stadium/venues.js';
import { DIFFICULTY_IDS } from '../src/match/match.js';
import { nextScreen, menuKeyAction } from '../src/menu/screens.js';

const over = (o = {}) => ({ runs: 0, wickets: 0, legalBalls: 0, fours: 0, sixes: 0, dots: 0, yorkers: 0, ...o });
const stub = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('the list is well formed: unique ids and seeds, real teams and grounds, both roles', () => {
  assert.equal(new Set(CHALLENGES.map((c) => c.id)).size, CHALLENGES.length);
  assert.equal(new Set(CHALLENGES.map((c) => c.seed)).size, CHALLENGES.length);
  assert.equal(CHALLENGES.filter((c) => c.role === 'bat').length, 5);
  assert.equal(CHALLENGES.filter((c) => c.role === 'bowl').length, 5);
  for (const c of CHALLENGES) {
    assert.ok(teamById(c.user) && teamById(c.opp) && c.user !== c.opp, c.id);
    assert.ok(makeRoster(c.user).players.length === 11);
    assert.ok(venueById(c.venue), `${c.id}: ${c.venue}`);
    assert.ok(DIFFICULTY_IDS.includes(c.difficulty), c.id);
    assert.ok(goalText(c).length > 0);
  }
  assert.equal(challengeById('nope'), null);
  assert.equal(nextChallenge(CHALLENGES[0].id), CHALLENGES[1]);
  assert.equal(nextChallenge(CHALLENGES.at(-1).id), null);
});

test('chasing runs: passes on the target, fails when the balls or wickets run out', () => {
  const c = challengeById('bat-fifteen');
  assert.equal(challengeTarget(c), 15);
  assert.equal(challengeState(c, over({ runs: 14, legalBalls: 5 })).status, 'live');
  assert.equal(challengeState(c, over({ runs: 15, legalBalls: 6 })).status, 'passed');
  assert.equal(challengeState(c, over({ runs: 14, legalBalls: 6 })).status, 'failed');
  assert.equal(challengeState(c, over({ runs: 6, wickets: 2, legalBalls: 3 })).status, 'failed');
  assert.equal(challengeState(c, over({ runs: 7, legalBalls: 4 })).text, 'Need 8 from 2 balls');
});

test('defending: they chase one more than you may concede', () => {
  const c = challengeById('bowl-defend11');
  assert.equal(challengeTarget(c), 12);
  assert.equal(challengeState(c, over({ runs: 11, legalBalls: 5 })).status, 'live');
  assert.equal(challengeState(c, over({ runs: 11, legalBalls: 6 })).status, 'passed');
  assert.equal(challengeState(c, over({ runs: 12, legalBalls: 2 })).status, 'failed');
  assert.equal(challengeState(c, over({ runs: 3, wickets: 2, legalBalls: 3 })).status, 'passed');
});

test('count goals end as soon as they are decided', () => {
  const y = challengeById('bowl-yorkers');
  assert.equal(challengeState(y, over({ yorkers: 2, legalBalls: 3 })).status, 'passed');
  assert.equal(challengeState(y, over({ yorkers: 0, legalBalls: 4 })).status, 'live');
  assert.equal(challengeState(y, over({ yorkers: 0, legalBalls: 5 })).status, 'failed'); // one ball cannot give two
  const rope = challengeById('bat-rope');
  assert.equal(challengeState(rope, over({ fours: 1, sixes: 1, legalBalls: 2 })).status, 'passed');
  assert.equal(challengeState(rope, over({ fours: 1, legalBalls: 6 })).status, 'failed');
  assert.equal(challengeState(challengeById('bat-six'), over({ fours: 3, legalBalls: 6 })).status, 'failed');
  assert.equal(challengeState(challengeById('bowl-break'), over({ wickets: 1, legalBalls: 1 })).status, 'passed');
  assert.equal(challengeState(challengeById('bowl-dots'), over({ dots: 2, legalBalls: 2 })).status, 'passed');
});

test('progress: attempts add up, a pass stays, bad storage is ignored', () => {
  const s = stub();
  assert.deepEqual(loadProgress(s), {});
  let p = recordAttempt({}, 'bat-start', false);
  p = recordAttempt(p, 'bat-start', true);
  p = recordAttempt(p, 'bat-start', false);
  assert.deepEqual(p['bat-start'], { tries: 3, passed: true });
  assert.equal(saveProgress(s, p), true);
  assert.deepEqual(loadProgress(s), p);
  s.setItem(PROGRESS_KEY, '{broken');
  assert.deepEqual(loadProgress(s), {});
  assert.equal(saveProgress({ setItem() { throw new Error('full'); } }, p), false);
});

test('the challenges screen is reached from home and left with Escape', () => {
  assert.equal(nextScreen('home', 'challenges'), 'challenges');
  assert.equal(nextScreen('challenges', 'back'), 'home');
  assert.equal(menuKeyAction('challenges', 'Escape'), 'back');
  assert.equal(menuKeyAction('challenges', ' '), null);
});
