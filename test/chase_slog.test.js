import test from 'node:test';
import assert from 'node:assert/strict';
import { aiShotPlan, aiIntent, chaseNeed } from '../src/match/match.js';
import { mulberry32 } from '../src/core/rng.js';

const ball = { x: 0.1, y: 0.7, speed: 30, len: 4.5 };
const batter = { bat: 70, power: 70 };
const sit = (target) => ({ chasing: true, target, runs: 40, wickets: 2, legalBalls: 60, maxBalls: 120, maxWickets: 10 });

function rates(situation, n = 3000) {
  const rnd = mulberry32(7);
  let loft = 0, defend = 0;
  for (let i = 0; i < n; i++) {
    const p = aiShotPlan({ batter, ball, situation, difficulty: 'medium', rnd });
    if (p.loft) loft++;
    if (p.defend) defend++;
  }
  return { loft: loft / n, defend: defend / n };
}

test('v8.0.2: chaseNeed is zero for a comfortable chase and 1 when far behind', () => {
  assert.equal(chaseNeed(6), 0);
  assert.equal(chaseNeed(8), 0);
  assert.equal(chaseNeed(14), 1);
  assert.equal(chaseNeed(Infinity), 1);
});

test('v8.0.2: a steep chase makes the AI slog (more lofts, fewer defends, more intent)', () => {
  const easy = sit(100), steep = sit(170); // need 60 from 60 = 6 an over vs 130 from 60 = 13 an over
  const a = rates(easy), b = rates(steep);
  assert.ok(b.loft > a.loft * 1.6, `loft ${a.loft} -> ${b.loft}`);
  assert.ok(b.defend < a.defend * 0.6, `defend ${a.defend} -> ${b.defend}`);
  assert.ok(aiIntent({ situation: steep }) > aiIntent({ situation: easy }) + 0.2);
});

test('v8.0.2: a first innings is unaffected by the chase term', () => {
  const first = { chasing: false, target: null, runs: 40, wickets: 2, legalBalls: 60, maxBalls: 120, maxWickets: 10 };
  const r = rates(first), r2 = rates(sit(100));
  assert.ok(Math.abs(r.loft - r2.loft) < 0.08);
});
