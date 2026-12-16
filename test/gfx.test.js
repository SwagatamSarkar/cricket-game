import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGfx, batMilestone, bowlMilestone, HatTrick, strikeRate, economy, projectedScore, wicketCard, batMilestoneCard, bowlMilestoneCard, hatTrickCard, batterIntroCard, bowlerIntroCard } from '../src/hud/gfx.js';

test('normalizeGfx defaults to on', () => {
  assert.equal(normalizeGfx(undefined), 'on'); assert.equal(normalizeGfx('off'), 'off'); assert.equal(normalizeGfx('x'), 'on');
});
test('batMilestone fires once as the score crosses', () => {
  assert.equal(batMilestone(46, 50), 50); assert.equal(batMilestone(50, 52), 0); assert.equal(batMilestone(94, 100), 100);
  assert.equal(batMilestone(48, 106), 100); assert.equal(batMilestone(0, 4), 0);
});
test('bowlMilestone: 3 and 5 wickets only on the crossing', () => {
  assert.equal(bowlMilestone(2, 3), 3); assert.equal(bowlMilestone(3, 4), 0); assert.equal(bowlMilestone(4, 5), 5); assert.equal(bowlMilestone(0, 1), 0);
});
test('HatTrick: wides do not break a run, a legal dot does, run outs are not credited', () => {
  const h = new HatTrick();
  assert.equal(h.ball({ bowler: 1, credit: true }), 1);
  assert.equal(h.ball({ bowler: 1, legal: false }), 1);
  assert.equal(h.ball({ bowler: 1, credit: true }), 2);
  assert.equal(h.ball({ bowler: 1, credit: true }), 3);
  assert.equal(h.ball({ bowler: 1, credit: false }), 0);
  assert.equal(h.ball({ bowler: 2, credit: true }), 1);
  h.reset(); assert.equal(h.ball({ bowler: 2, credit: true }), 1);
});
test('strike rate, economy and projection', () => {
  assert.equal(strikeRate(50, 25), 200); assert.equal(strikeRate(5, 0), 0); assert.equal(economy(12, 12), 6);
  assert.equal(projectedScore(30, 12, 60), 150); assert.equal(projectedScore(3, 2, 60), 0); assert.equal(projectedScore(10, 12, 0), 0);
});
test('cards carry a class, a kicker, a title and chips', () => {
  const w = wicketCard({ score: 45, wickets: 3, name: 'A. Khan', runs: 22, balls: 18, fours: 2, sixes: 1, how: 'c X b Y', stand: { runs: 31, balls: 24 }, overs: '6.2' });
  assert.equal(w.cls, 'wicket'); assert.match(w.k, /3 ?\/|45\/3/); assert.match(w.t, /22 \(18\)/); assert.ok(w.chips.some(([k]) => k === 'Stand'));
  assert.equal(batMilestoneCard({ m: 100, name: 'B', runs: 101, balls: 60 }).k, 'CENTURY');
  assert.match(bowlMilestoneCard({ m: 5, name: 'C', wickets: 5, runs: 20, balls: 24, overs: '4.0' }).k, /Five/);
  assert.match(hatTrickCard({ name: 'D' }).k, /Hat-trick/);
  assert.equal(batterIntroCard({ name: 'E', bat: 80, power: 70 }).k, 'New batter');
  assert.equal(bowlerIntroCard({ name: 'F', bowl: 75, type: 'pace', specialty: 'Yorker specialist' }).s, 'pace · Yorker specialist');
});
