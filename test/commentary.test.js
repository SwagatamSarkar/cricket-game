import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCommentary, ballLine, overLine } from '../src/audio/commentary.js';

test('commentary setting defaults to on', () => {
  assert.equal(normalizeCommentary(undefined), 'on');
  assert.equal(normalizeCommentary('off'), 'off');
  assert.equal(normalizeCommentary('junk'), 'on');
});
test('dots, singles and wides stay quiet', () => {
  for (const runs of [0, 1, 2, 3]) assert.equal(ballLine({ runs, batter: 'A', bowler: 'B' }), '');
  assert.equal(ballLine({ runs: 0, extra: 'wide' }), '');
});
test('fours and sixes name the batter, and the wording is stable for a seed', () => {
  const a = ballLine({ runs: 4, batter: 'Kohli', seed: 3 });
  assert.match(a, /Kohli/); assert.equal(a, ballLine({ runs: 4, batter: 'Kohli', seed: 3 }));
  assert.match(ballLine({ runs: 6, batter: 'Kohli', seed: 0 }), /Kohli/);
});
test('a wicket names both, the score and a bowler milestone', () => {
  const t = ballLine({ wicket: true, how: 'bowled', batter: 'A', bowler: 'B', score: { runs: 40, wickets: 2 }, bowlMilestone: 3, seed: 0 });
  assert.match(t, /A/); assert.match(t, /B/); assert.match(t, /40\/2/); assert.match(t, /three/);
  assert.ok(ballLine({ wicket: true, how: 'weird', batter: 'A', bowler: 'B' }).length > 0);
});
test('milestones, hat-tricks and free hits', () => {
  assert.match(ballLine({ runs: 1, milestone: 50, batter: 'A' }), /fifty/);
  assert.match(ballLine({ wicket: true, hatTrick: true, bowler: 'B' }), /HAT-TRICK/);
  assert.match(ballLine({ saved: true, batter: 'A' }), /free hit/);
});
test('over lines', () => {
  assert.match(overLine({ over: 3, runs: 0, wickets: 0, maiden: true }), /Maiden/);
  assert.equal(overLine({ over: 2, runs: 9, wickets: 1, score: { runs: 30, wickets: 2 }, need: 20, balls: 18 }), 'Over 2: 9 runs, 1 wicket. 30/2. Need 20 from 18.');
});
