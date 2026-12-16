import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTIES, DIFFICULTY_IDS, difficultyOf, resolveToss, flipCoin, aiTossDecision,
  chaseStatus, chaseText, Match, resultText, aiIntent, aiRunRisk, aiShotPlan,
  LINES, LENGTHS, LINE_X, LENGTH_RANGE, stepChoice, userDelivery, adaptField,
  emptyRecord, normalizeRecord, applyResult, winPercent, loadRecord, saveRecord, RECORD_KEY,
} from '../src/match/match.js';

// small seeded generator so tests are deterministic
const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// ---------------------------------------------------------------- toss
test('coin flip follows the random source and the call decides the winner', () => {
  assert.equal(flipCoin(() => 0.1), 'heads');
  assert.equal(flipCoin(() => 0.9), 'tails');
  assert.deepEqual(resolveToss({ call: 'heads', rnd: () => 0.1 }), { flip: 'heads', userWon: true });
  assert.deepEqual(resolveToss({ call: 'heads', rnd: () => 0.9 }), { flip: 'tails', userWon: false });
});

test('AI toss choice favours chasing, more at night', () => {
  const rate = (time) => { const r = seeded(7); let bowl = 0; for (let i = 0; i < 2000; i++) if (aiTossDecision({ time, rnd: r }) === 'bowl') bowl++; return bowl / 2000; };
  assert.ok(rate('day') > 0.5);
  assert.ok(rate('night') > rate('day'));
});

// ---------------------------------------------------------------- match flow
function newMatch(over = {}) {
  return new Match({ user: 'IND', opp: 'AUS', overs: 2, difficulty: 'medium', ...over });
}

test('toss decides who bats first', () => {
  const m = newMatch();
  assert.throws(() => m.firstBatting, /Toss/);
  m.setToss({ winner: 'user', decision: 'bat' });
  assert.equal(m.firstBatting, 'user');
  assert.equal(m.userBatting, true);
  const m2 = newMatch(); m2.setToss({ winner: 'user', decision: 'bowl' });
  assert.equal(m2.firstBatting, 'opp');
  assert.equal(m2.userBatting, false);
  const m3 = newMatch(); m3.setToss({ winner: 'opp', decision: 'bat' });
  assert.equal(m3.firstBatting, 'opp');
  const m4 = newMatch(); m4.setToss({ winner: 'opp', decision: 'bowl' });
  assert.equal(m4.firstBatting, 'user');
  assert.throws(() => m.setToss({ winner: 'x', decision: 'bat' }));
  assert.throws(() => m.setToss({ winner: 'user', decision: 'x' }));
});

test('sides swap for the second innings and the target is first innings + 1', () => {
  const m = newMatch(); m.setToss({ winner: 'user', decision: 'bat' });
  assert.equal(m.inningsIndex, 0);
  assert.equal(m.target, null);
  assert.equal(m.teamId(m.battingSide), 'IND');
  m.completeInnings({ runs: 48, wickets: 3, legalBalls: 12 });
  assert.equal(m.inningsIndex, 1);
  assert.equal(m.battingSide, 'opp');
  assert.equal(m.fieldingSide, 'user');
  assert.equal(m.userBatting, false);
  assert.equal(m.target, 49);
  assert.equal(m.teamId(m.battingSide), 'AUS');
});

test('innings ends on wickets, overs, or a decided chase', () => {
  const m = newMatch(); m.setToss({ winner: 'user', decision: 'bat' });
  assert.equal(m.inningsOver({ runs: 30, wickets: 4, legalBalls: 11 }), false);
  assert.equal(m.inningsOver({ runs: 30, wickets: 4, legalBalls: 12 }), true);
  assert.equal(m.inningsOver({ runs: 30, wickets: 10, legalBalls: 5 }), true);
  assert.equal(m.inningsOver({ runs: 999, wickets: 0, legalBalls: 1 }), false); // no target yet
  m.completeInnings({ runs: 40, wickets: 5, legalBalls: 12 });
  assert.equal(m.inningsOver({ runs: 40, wickets: 2, legalBalls: 8 }), false);
  assert.equal(m.inningsOver({ runs: 41, wickets: 2, legalBalls: 8 }), true);
});

test('chase status: needed, balls left, required rate', () => {
  const c = chaseStatus({ target: 50, runs: 26, wickets: 2, legalBalls: 6, maxBalls: 12 });
  assert.equal(c.needed, 24);
  assert.equal(c.ballsLeft, 6);
  assert.equal(c.reqRate, 24);
  assert.equal(c.state, 'live');
  assert.equal(c.wicketsLeft, 8);
  assert.equal(chaseText(c), 'Need 24 from 6 balls · RRR 24.00');
  assert.equal(chaseText({ ...c, ballsLeft: 1, needed: 2, reqRate: 12 }), 'Need 2 from 1 ball · RRR 12.00');
});

test('chase status: won, lost, tied', () => {
  const base = { target: 50, maxBalls: 12 };
  assert.equal(chaseStatus({ ...base, runs: 50, wickets: 3, legalBalls: 9 }).state, 'won');
  assert.equal(chaseStatus({ ...base, runs: 53, wickets: 3, legalBalls: 9 }).needed, 0);
  assert.equal(chaseStatus({ ...base, runs: 44, wickets: 10, legalBalls: 9 }).state, 'lost');
  assert.equal(chaseStatus({ ...base, runs: 44, wickets: 4, legalBalls: 12 }).state, 'lost');
  assert.equal(chaseStatus({ ...base, runs: 49, wickets: 4, legalBalls: 12 }).state, 'tied');
  assert.equal(chaseStatus({ ...base, runs: 49, wickets: 10, legalBalls: 7 }).state, 'tied');
  assert.equal(chaseStatus({ ...base, runs: 10, wickets: 1, legalBalls: 12 }).reqRate, Infinity);
});

test('result: defending side wins by runs', () => {
  const m = newMatch(); m.setToss({ winner: 'user', decision: 'bat' });
  assert.equal(m.result(), null);
  m.completeInnings({ runs: 60, wickets: 4, legalBalls: 12 });
  m.completeInnings({ runs: 45, wickets: 10, legalBalls: 9 });
  assert.deepEqual(m.result(), { winner: 'user', marginType: 'runs', margin: 15, outcome: 'won' });
  assert.equal(resultText(m.result(), { user: 'India', opp: 'Australia' }), 'India won by 15 runs');
});

test('result: chasing side wins by wickets in hand', () => {
  const m = newMatch(); m.setToss({ winner: 'user', decision: 'bat' });
  m.completeInnings({ runs: 60, wickets: 4, legalBalls: 12 });
  m.completeInnings({ runs: 61, wickets: 7, legalBalls: 10 });
  const r = m.result();
  assert.deepEqual(r, { winner: 'opp', marginType: 'wickets', margin: 3, outcome: 'lost' });
  assert.equal(resultText(r, { user: 'India', opp: 'Australia' }), 'Australia won by 3 wickets');
});

test('result: tie, and singular wording', () => {
  const m = newMatch(); m.setToss({ winner: 'opp', decision: 'bat' });
  m.completeInnings({ runs: 40, wickets: 3, legalBalls: 12 });
  m.completeInnings({ runs: 40, wickets: 6, legalBalls: 12 });
  assert.deepEqual(m.result(), { winner: 'tie', marginType: null, margin: 0, outcome: 'tied' });
  const names = { user: 'India', opp: 'Australia' };
  assert.equal(resultText(m.result(), names), 'Match tied');
  assert.equal(resultText({ winner: 'user', marginType: 'runs', margin: 1 }, names), 'India won by 1 run');
  assert.equal(resultText({ winner: 'user', marginType: 'wickets', margin: 1 }, names), 'India won by 1 wicket');
  assert.equal(resultText({ winner: 'user', marginType: 'wickets', margin: 0 }, names), 'India won off the last wicket');
});

test('cannot complete more than two innings', () => {
  const m = newMatch(); m.setToss({ winner: 'user', decision: 'bat' });
  m.completeInnings({ runs: 1, wickets: 0, legalBalls: 12 });
  m.completeInnings({ runs: 2, wickets: 0, legalBalls: 1 });
  assert.throws(() => m.completeInnings({ runs: 3, wickets: 0, legalBalls: 1 }));
});

// ---------------------------------------------------------------- difficulty
test('difficulty levels are ordered from easy to hard', () => {
  const [e, m, h] = DIFFICULTY_IDS.map(difficultyOf);
  assert.ok(e.aiTimingSigma > m.aiTimingSigma && m.aiTimingSigma > h.aiTimingSigma);
  assert.ok(e.aiAggression < m.aiAggression && m.aiAggression < h.aiAggression);
  assert.ok(e.bowlError < m.bowlError && m.bowlError < h.bowlError);
  assert.ok(e.userWindow > m.userWindow && m.userWindow > h.userWindow);
  assert.ok(e.fieldSkill < m.fieldSkill && m.fieldSkill < h.fieldSkill);
  assert.ok(e.fieldAdapt < m.fieldAdapt && m.fieldAdapt < h.fieldAdapt);
  assert.equal(difficultyOf('nonsense'), DIFFICULTIES.medium);
});

// ---------------------------------------------------------------- AI batting
const sit = (o = {}) => ({ chasing: false, target: null, runs: 0, wickets: 0, legalBalls: 0, maxBalls: 30, maxWickets: 10, ...o });

test('AI intent rises with required rate and late overs, falls with wickets', () => {
  const calm = aiIntent({ situation: sit({ chasing: true, target: 31, runs: 0, legalBalls: 0 }) }); // 6 an over
  const chasing = aiIntent({ situation: sit({ chasing: true, target: 81, runs: 20, legalBalls: 12 }) });
  assert.ok(chasing > calm);
  const early = aiIntent({ situation: sit({ legalBalls: 6 }) });
  const death = aiIntent({ situation: sit({ legalBalls: 28 }) });
  assert.ok(death > early);
  const fresh = aiIntent({ situation: sit({ wickets: 0 }) });
  const tail = aiIntent({ situation: sit({ wickets: 8 }) });
  assert.ok(tail < fresh);
  for (const v of [calm, chasing, early, death, fresh, tail]) assert.ok(v >= 0.05 && v <= 0.95);
  assert.ok(aiIntent({ difficulty: 'hard', situation: sit() }) > aiIntent({ difficulty: 'easy', situation: sit() }));
  assert.ok(aiRunRisk(0.9) > aiRunRisk(0.1));
});

test('AI leaves balls it cannot reach and plays balls on the stumps', () => {
  const batter = { bat: 70, power: 60 };
  const rnd = seeded(3);
  for (let i = 0; i < 50; i++) {
    assert.equal(aiShotPlan({ batter, ball: { x: 1.8, y: 0.8, speed: 25 }, situation: sit(), rnd }).swing, false); // too wide
    assert.equal(aiShotPlan({ batter, ball: { x: 0, y: 2.6, speed: 25 }, situation: sit(), rnd }).swing, false); // over the head
    assert.equal(aiShotPlan({ batter, ball: { x: 0.05, y: 0.4, speed: 25 }, situation: sit(), rnd }).swing, true); // on the stumps
  }
});

test('AI timing is tighter for better batters and harder difficulty', () => {
  const spread = (bat, difficulty) => {
    const rnd = seeded(11); const ts = [];
    for (let i = 0; i < 600; i++) {
      const p = aiShotPlan({ batter: { bat, power: 60 }, ball: { x: 0, y: 0.5, speed: 25 }, situation: sit(), difficulty, rnd });
      if (p.swing) ts.push(p.t);
    }
    const m = mean(ts);
    return Math.sqrt(mean(ts.map((t) => (t - m) ** 2)));
  };
  assert.ok(spread(90, 'medium') < spread(30, 'medium'));
  assert.ok(spread(60, 'hard') < spread(60, 'medium'));
  assert.ok(spread(60, 'medium') < spread(60, 'easy'));
});

test('AI chasing a big target attacks more than when well ahead', () => {
  const loftRate = (situation) => {
    const rnd = seeded(5); let n = 0, l = 0;
    for (let i = 0; i < 800; i++) {
      const p = aiShotPlan({ batter: { bat: 70, power: 70 }, ball: { x: 0.3, y: 0.7, speed: 25 }, situation, rnd });
      if (p.swing && !p.defend) { n++; if (p.loft) l++; }
    }
    return l / n;
  };
  const behind = loftRate(sit({ chasing: true, target: 120, runs: 20, legalBalls: 15 }));
  const ahead = loftRate(sit({ chasing: true, target: 40, runs: 25, legalBalls: 10 }));
  assert.ok(behind > ahead);
});

test('AI plan fields are well formed', () => {
  const rnd = seeded(21);
  for (let i = 0; i < 300; i++) {
    const p = aiShotPlan({ batter: { bat: 55, power: 55 }, ball: { x: (rnd() - 0.5) * 2.4, y: 0.1 + rnd() * 2, speed: 22, spin: rnd() < 0.5, move: rnd() }, situation: sit(), rnd });
    assert.ok([-1, 0, 1].includes(p.aim));
    assert.ok(p.t >= -1.6 && p.t <= 1.6);
    if (p.defend) { assert.equal(p.loft, false); assert.equal(p.advance, false); }
    if (!p.swing) assert.equal(p.t, 0);
  }
});

test('a slower ball draws an early shot', () => {
  const avgT = (slower) => {
    const rnd = seeded(9); const ts = [];
    for (let i = 0; i < 800; i++) {
      const p = aiShotPlan({ batter: { bat: 60, power: 60 }, ball: { x: 0, y: 0.5, speed: 20, slower }, situation: sit(), rnd });
      if (p.swing) ts.push(p.t);
    }
    return mean(ts);
  };
  assert.ok(avgT(true) < avgT(false) - 0.1);
});

// ---------------------------------------------------------------- user bowling
test('line and length selectors step and clamp', () => {
  assert.equal(stepChoice(LINES, 'middle', 1), 'off');
  assert.equal(stepChoice(LINES, 'off', 1), 'off');
  assert.equal(stepChoice(LINES, 'leg', -1), 'leg');
  assert.equal(stepChoice(LENGTHS, 'good', 1), 'short');
  assert.equal(stepChoice(LENGTHS, 'good', -1), 'full');
  assert.equal(stepChoice(LENGTHS, 'yorker', -1), 'yorker');
});

test('with no randomness the chosen line and length are bowled exactly', () => {
  const profile = { lineSpread: 1.0, wideChance: 0.05 };
  const mid = () => 0.5;
  for (const line of LINES) {
    const d = userDelivery({ profile, line, length: 'good', rnd: mid });
    assert.ok(Math.abs(d.line - LINE_X[line]) < 1e-9);
    const [lo, hi] = LENGTH_RANGE.good;
    assert.ok(Math.abs(d.length - (lo + hi) / 2) < 1e-9);
    assert.equal(d.wide, false);
  }
});

test('bowling error scales with difficulty and bowler quality', () => {
  const sd = (profile, difficulty) => {
    const rnd = seeded(4); const xs = [];
    for (let i = 0; i < 800; i++) { const d = userDelivery({ profile, line: 'middle', length: 'good', difficulty, rnd }); if (!d.wide) xs.push(d.line); }
    const m = mean(xs);
    return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
  };
  const avg = { lineSpread: 1.0, wideChance: 0.1 };
  const elite = { lineSpread: 0.7, wideChance: 0.03 };
  assert.ok(sd(avg, 'easy') < sd(avg, 'medium'));
  assert.ok(sd(avg, 'medium') < sd(avg, 'hard'));
  assert.ok(sd(elite, 'medium') < sd(avg, 'medium'));
});

test('delivery stays on the pitch and wides land outside the wide line', () => {
  const rnd = seeded(8); let wides = 0;
  for (let i = 0; i < 1500; i++) {
    const length = LENGTHS[i % 4];
    const d = userDelivery({ profile: { lineSpread: 1.6, wideChance: 0.2 }, line: LINES[i % 3], length, difficulty: 'hard', rnd });
    assert.ok(d.length >= 0.7 && d.length <= 8.6);
    if (d.wide) { wides++; assert.ok(Math.abs(d.line) >= 1.25); }
  }
  assert.ok(wides > 0);
});

test('lengths are ordered from yorker to short', () => {
  const mids = LENGTHS.map((l) => mean(LENGTH_RANGE[l]));
  for (let i = 1; i < mids.length; i++) assert.ok(mids[i] > mids[i - 1]);
});

// ---------------------------------------------------------------- adaptive field
const baseField = () => ({
  keeper: [0.1, 19],
  fielders: [[2, 18.4], [3.6, 17.6], [16, -8], [-14, -10], [-36, -28], [38, -26], [-54, -4], [54, -2], [0, -56]],
});

test('field is unchanged with no adaptation, too few shots, or scoring all round', () => {
  const base = baseField();
  assert.deepEqual(adaptField(base, [{ x: 40, z: -20 }, { x: 40, z: -20 }, { x: 40, z: -20 }], 0), base);
  assert.deepEqual(adaptField(base, [{ x: 40, z: -20 }], 1), base);
  const round = [{ x: 50, z: 0 }, { x: -50, z: 0 }, { x: 0, z: -50 }, { x: 0, z: 50 }];
  assert.deepEqual(adaptField(base, round, 1), base);
});

test('field shifts toward where the user scores and does not mutate the input', () => {
  const base = baseField();
  const snapshot = JSON.stringify(base);
  const shots = Array.from({ length: 6 }, () => ({ x: 45, z: -20 })); // always through the off side
  const out = adaptField(base, shots, 1);
  assert.equal(JSON.stringify(base), snapshot);
  const hot = [45 / Math.hypot(45, 20), -20 / Math.hypot(45, 20)];
  const align = (f) => (f[0] * hot[0] + f[1] * hot[1]) / Math.hypot(f[0], f[1]);
  const before = mean(base.fielders.map(align));
  const after = mean(out.fielders.map(align));
  assert.ok(after > before);
  assert.equal(out.fielders.length, base.fielders.length);
  assert.deepEqual(out.keeper, base.keeper);
  assert.deepEqual(out.fielders.slice(0, 2), base.fielders.slice(0, 2)); // slips stay put
  let moved = 0;
  out.fielders.forEach((f, i) => { if (f[0] !== base.fielders[i][0] || f[1] !== base.fielders[i][1]) moved++; });
  assert.equal(moved, 3);
});

test('adaptation strength sets how many fielders move', () => {
  const shots = Array.from({ length: 6 }, () => ({ x: -40, z: -30 }));
  const count = (s) => {
    const base = baseField(); const out = adaptField(base, shots, s);
    return out.fielders.filter((f, i) => f[0] !== base.fielders[i][0] || f[1] !== base.fielders[i][1]).length;
  };
  assert.ok(count(0.35) < count(0.8));
});

// ---------------------------------------------------------------- record
test('empty and corrupt records normalise to a valid record', () => {
  assert.deepEqual(normalizeRecord(null), emptyRecord());
  assert.deepEqual(normalizeRecord('junk'), emptyRecord());
  const r = normalizeRecord({ played: -4, won: 'x', lost: 2.7, best: { 5: 'a', 10: 88 }, recent: [1, { a: 1 }] });
  assert.equal(r.played, 0); assert.equal(r.won, 0); assert.equal(r.lost, 2);
  assert.deepEqual(r.best, { 10: 88 });
  assert.equal(r.recent.length, 1);
});

test('applying results updates totals, streaks and best scores', () => {
  let r = emptyRecord();
  r = applyResult(r, { outcome: 'won', overs: 5, userBest: 70, difficulty: 'hard' });
  r = applyResult(r, { outcome: 'won', overs: 5, userBest: 60, difficulty: 'hard' });
  assert.equal(r.played, 2); assert.equal(r.won, 2); assert.equal(r.streak, 2); assert.equal(r.bestStreak, 2);
  assert.equal(r.best['5'], 70);
  assert.equal(r.newBest, false);
  assert.deepEqual(r.byDifficulty.hard, { played: 2, won: 2, lost: 0, tied: 0 });
  r = applyResult(r, { outcome: 'lost', overs: 5, userBest: 90, difficulty: 'easy' });
  assert.equal(r.streak, -1); assert.equal(r.bestStreak, 2);
  assert.equal(r.best['5'], 90); assert.equal(r.newBest, true);
  r = applyResult(r, { outcome: 'lost', overs: 2, userBest: 20 });
  assert.equal(r.streak, -2);
  assert.equal(r.best['2'], 20);
  r = applyResult(r, { outcome: 'tied', overs: 2, userBest: 10 });
  assert.equal(r.streak, 0); assert.equal(r.tied, 1);
  assert.equal(r.played, 5);
  assert.equal(r.won + r.lost + r.tied, r.played);
  assert.equal(winPercent(r), 40);
  assert.equal(winPercent(emptyRecord()), 0);
});

test('applyResult does not mutate its input and keeps only 10 recent matches', () => {
  const start = emptyRecord();
  const frozen = JSON.stringify(start);
  let r = applyResult(start, { outcome: 'won', overs: 5, userBest: 1 });
  assert.equal(JSON.stringify(start), frozen);
  for (let i = 0; i < 14; i++) r = applyResult(r, { outcome: 'lost', overs: 5, userBest: 1, opp: `T${i}` });
  assert.equal(r.recent.length, 10);
  assert.equal(r.recent[0].opp, 'T13');
  assert.throws(() => applyResult(r, { outcome: 'draw', overs: 5 }));
});

test('record persists through storage and survives bad storage', () => {
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const r = applyResult(emptyRecord(), { outcome: 'won', overs: 5, userBest: 55 });
  assert.equal(saveRecord(store, r), true);
  assert.ok(!mem.get(RECORD_KEY).includes('newBest'));
  const back = loadRecord(store);
  assert.equal(back.won, 1); assert.equal(back.best['5'], 55);
  mem.set(RECORD_KEY, '{not json');
  assert.deepEqual(loadRecord(store), emptyRecord());
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(loadRecord(throwing), emptyRecord());
  assert.equal(saveRecord(throwing, r), false);
});

test('pre-v5 best scores seed a fresh record only', () => {
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(loadRecord(store, { 5: 77, 10: 0 }).best, { 5: 77 });
  saveRecord(store, applyResult(emptyRecord(), { outcome: 'lost', overs: 2, userBest: 9 }));
  assert.deepEqual(loadRecord(store, { 5: 77 }).best, { 2: 9 });
});
