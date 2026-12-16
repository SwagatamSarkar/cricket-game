import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PACES, PACE, paceOf, stepPace, METER, SWEET, meterPos, releaseGrade, noBallChance, aiNoBallChance,
  resolveRelease, meterLayout,
} from '../src/bowling/bowlmeter.js';
import { maxOversPer, bowlerOptions, aiPickBowler, canPick } from '../src/match/bowlers.js';
import { isFreeHit, settleDelivery, byeOutcome, legByeOutcome, extraText } from '../src/match/extras.js';
import { Innings } from '../src/match/rules.js';
import { MatchStats } from '../src/match/stats.js';
import { Match, resultText, userDelivery, SUPER_OVERS, SUPER_WICKETS } from '../src/match/match.js';

const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// ---------------------------------------------------------------- release meter
test('meterPos is a sawtooth over the period and survives bad input', () => {
  assert.equal(meterPos(0, 2), 0);
  assert.ok(Math.abs(meterPos(1, 2) - 0.5) < 1e-9);
  assert.ok(Math.abs(meterPos(2.5, 2) - 0.25) < 1e-9); // wraps
  assert.ok(meterPos(-0.5, 2) >= 0 && meterPos(-0.5, 2) < 1);
  for (const bad of [NaN, undefined, Infinity]) assert.equal(meterPos(bad, 2), 0);
  assert.equal(meterPos(1, 0), 0);
  assert.equal(meterPos(1, NaN), 0);
});

test('release grade is best at the sweet spot and falls off either side', () => {
  const g = (p, d = 'medium') => releaseGrade(p, d);
  assert.equal(g(SWEET).grade, 'perfect');
  assert.equal(g(SWEET).late, false);
  const order = ['perfect', 'good', 'ok', 'poor'];
  let prev = -1;
  for (let off = 0; off <= 0.7; off += 0.01) { // moving away to the early side: grade never improves
    const k = order.indexOf(g(SWEET - off).grade);
    assert.ok(k >= prev); prev = k;
  }
  assert.equal(g(0.0).grade, 'poor');
  assert.equal(g(SWEET + 0.2).late, true);
  assert.ok(g(SWEET).errMul < g(SWEET + 0.08).errMul);
  assert.ok(g(0.1).errMul > g(0.6).errMul);
});

test('harder difficulties have narrower zones and quicker sweeps', () => {
  assert.ok(METER.hard.perfect < METER.easy.perfect);
  assert.ok(METER.hard.period < METER.easy.period);
  const e = meterLayout('easy'), h = meterLayout('hard');
  assert.ok(e.goodTo - e.goodFrom > h.goodTo - h.goodFrom);
  assert.equal(releaseGrade(SWEET + 0.11, 'easy').grade, 'good');
  assert.equal(releaseGrade(SWEET + 0.11, 'hard').grade, 'ok'); // the same press is worse on Hard
});

test('pace changes speed and error; stepPace stays inside the list', () => {
  assert.ok(PACE.fast.speed > PACE.medium.speed && PACE.medium.speed > PACE.slow.speed);
  assert.ok(PACE.fast.err > PACE.slow.err);
  assert.equal(paceOf('bogus'), PACE.medium);
  assert.equal(stepPace('slow', -1), 'slow');
  assert.equal(stepPace('fast', 1), 'fast');
  assert.equal(stepPace('slow', 1), 'medium');
  assert.deepEqual(PACES, ['slow', 'medium', 'fast']);
});

test('only late releases can be no-balls, and worse timing and more pace raise the risk', () => {
  assert.equal(noBallChance({ pace: 'fast', grade: 'poor', late: false }), 0);
  assert.equal(noBallChance({ pace: 'fast', grade: 'perfect', late: true }), 0);
  const base = (pace, grade) => noBallChance({ pace, grade, late: true });
  assert.ok(base('fast', 'poor') > base('fast', 'ok'));
  assert.ok(base('fast', 'ok') > base('fast', 'good'));
  assert.ok(base('fast', 'poor') > base('slow', 'poor'));
  assert.ok(base('fast', 'poor') <= 0.4);
});

test('resolveRelease combines pace and timing, and rolls the no-ball', () => {
  const r = resolveRelease({ pace: 'fast', pos: 0.99, difficulty: 'medium', rnd: () => 0 });
  assert.equal(r.noBall, true);
  assert.equal(r.late, true);
  assert.ok(r.errMul > 1.8); // poor timing times the fast-pace penalty
  const s = resolveRelease({ pace: 'slow', pos: SWEET, difficulty: 'medium', rnd: () => 0 });
  assert.equal(s.noBall, false);
  assert.ok(s.errMul < 0.55 + 1e-9 + 0.4);
  const rate = (rnd) => { let n = 0; for (let i = 0; i < 4000; i++) if (resolveRelease({ pace: 'fast', pos: 0.97, rnd }).noBall) n++; return n / 4000; };
  const p = rate(seeded(5));
  assert.ok(p > 0.02 && p < 0.3, `no-ball rate ${p}`);
});

test('AI no-ball chance is small and capped', () => {
  assert.ok(aiNoBallChance({ wideChance: 0 }) > 0);
  assert.ok(aiNoBallChance({ wideChance: 0.5 }) <= 0.06);
  assert.ok(aiNoBallChance() > 0);
});

test('a better release shrinks the error in userDelivery', () => {
  const profile = { lineSpread: 1.4, wideChance: 0.05 };
  const spread = (errMul) => {
    const r = seeded(9); const xs = [];
    for (let i = 0; i < 3000; i++) xs.push(userDelivery({ profile, line: 'middle', length: 'good', difficulty: 'medium', errMul, rnd: r }).line);
    const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
  };
  assert.ok(spread(0.55) < spread(1) && spread(1) < spread(1.8));
  // default errMul leaves v5 behaviour unchanged
  const a = userDelivery({ profile, difficulty: 'medium', rnd: seeded(3) });
  const b = userDelivery({ profile, difficulty: 'medium', errMul: 1, rnd: seeded(3) });
  assert.deepEqual(a, b);
});

// ---------------------------------------------------------------- bowler choice and limits
const attack = [{ bowl: 90 }, { bowl: 80 }, { bowl: 75 }, { bowl: 70 }, { bowl: 60 }];

test('over limit is ceil(overs / 5)', () => {
  assert.equal(maxOversPer(2), 1);
  assert.equal(maxOversPer(5), 1);
  assert.equal(maxOversPer(10), 2);
  assert.equal(maxOversPer(0), 1);
});

test('nobody bowls consecutive overs or beyond the limit', () => {
  const o = bowlerOptions({ attack, oversBowled: [1, 0, 0, 0, 0], last: 0, matchOvers: 5 });
  assert.equal(o[0].available, false);
  assert.equal(o[0].reason, 'quota used');
  assert.ok(o.slice(1).every((x) => x.available));
  const o2 = bowlerOptions({ attack, oversBowled: [1, 0, 0, 0, 0], last: 1, matchOvers: 10 });
  assert.equal(o2[0].available, true);  // 1 of 2 overs used
  assert.equal(o2[1].available, false); // bowled last over
  assert.equal(o2[1].reason, 'bowled last over');
  assert.equal(canPick(o2, 2), true);
  assert.equal(canPick(o2, 1), false);
  assert.equal(canPick(o2, 9), false);
});

test('when nobody is eligible the rules relax instead of getting stuck', () => {
  // only bowler 4 has overs left and he bowled last over
  const o = bowlerOptions({ attack, oversBowled: [2, 2, 2, 2, 1], last: 4, matchOvers: 10 });
  assert.equal(o.filter((x) => x.available).length, 1);
  assert.equal(o[4].available, true);
  // everyone spent: last resort allows all
  const all = bowlerOptions({ attack, oversBowled: [2, 2, 2, 2, 2], last: 0, matchOvers: 10 });
  assert.ok(all.every((x) => x.available));
});

test('AI picks the best available bowler and full matches stay within the limits', () => {
  const opts = bowlerOptions({ attack, oversBowled: [0, 0, 0, 0, 0], last: -1, matchOvers: 5 });
  assert.equal(aiPickBowler({ attack, options: opts }), 0);
  const opts2 = bowlerOptions({ attack, oversBowled: [1, 0, 0, 0, 0], last: 0, matchOvers: 5 });
  assert.equal(aiPickBowler({ attack, options: opts2 }), 1);
  for (const overs of [2, 5, 10]) {
    for (const picker of ['ai', 'random']) {
      const rnd = seeded(overs * 7);
      const bowled = [0, 0, 0, 0, 0]; let last = -1;
      for (let i = 0; i < overs; i++) {
        const options = bowlerOptions({ attack, oversBowled: bowled, last, matchOvers: overs });
        let idx;
        if (picker === 'ai') idx = aiPickBowler({ attack, options });
        else { const av = options.filter((x) => x.available); idx = av[Math.floor(rnd() * av.length)].idx; }
        assert.ok(canPick(options, idx));
        bowled[idx]++; last = idx;
      }
      assert.equal(bowled.reduce((a, b) => a + b, 0), overs);
      if (picker === 'ai') assert.ok(Math.max(...bowled) <= maxOversPer(overs), `${overs} overs: ${bowled}`);
    }
  }
});

// ---------------------------------------------------------------- extras
test('no-ball: one penalty run, not a legal ball, runs off the bat count, only a run out dismisses', () => {
  const inn = new Innings({ overs: 5, wickets: 10 });
  inn.recordBall({ extra: 'noball' });
  assert.equal(inn.runs, 1); assert.equal(inn.legalBalls, 0); assert.equal(inn.extras, 1);
  inn.recordBall({ extra: 'noball', runs: 4 });
  assert.equal(inn.runs, 6); assert.equal(inn.extras, 2); assert.equal(inn.fours, 1);
  assert.deepEqual(inn.history.map((h) => h.label), ['nb', '5nb']);
  inn.recordBall({ extra: 'noball', wicket: true, how: 'bowled' });
  assert.equal(inn.wickets, 0);
  inn.recordBall({ extra: 'noball', wicket: true, how: 'run out' });
  assert.equal(inn.wickets, 1);
  assert.equal(inn.legalBalls, 0);
});

test('byes and leg byes: a legal ball, runs are extras, no four for the batter', () => {
  const inn = new Innings({ overs: 5, wickets: 10 });
  inn.recordBall({ extra: 'bye', runs: 1 });
  inn.recordBall({ extra: 'legbye', runs: 4 });
  assert.equal(inn.runs, 5); assert.equal(inn.extras, 5); assert.equal(inn.legalBalls, 2); assert.equal(inn.fours, 0);
  assert.deepEqual(inn.history.map((h) => h.label), ['1b', '4lb']);
});

test('free hit follows a no-ball, survives wides, and ends on a legal ball', () => {
  const inn = new Innings({ overs: 5, wickets: 10 });
  assert.equal(inn.freeHit, false);
  inn.recordBall({ extra: 'noball' });
  assert.equal(inn.freeHit, true);
  assert.equal(isFreeHit(inn.history), true);
  inn.recordBall({ extra: 'wide' });
  assert.equal(inn.freeHit, true);
  inn.recordBall({ extra: 'noball' }); // another no-ball: still a free hit
  assert.equal(inn.freeHit, true);
  inn.recordBall({ runs: 1 });
  assert.equal(inn.freeHit, false);
  assert.equal(isFreeHit([]), false);
});

test('over keeps going until six legal balls even with extras', () => {
  const inn = new Innings({ overs: 1, wickets: 10 });
  for (let i = 0; i < 5; i++) inn.recordBall({ runs: 0 });
  inn.recordBall({ extra: 'noball' });
  inn.recordBall({ extra: 'wide' });
  assert.equal(inn.isComplete, false);
  inn.recordBall({ extra: 'bye', runs: 1 });
  assert.equal(inn.isComplete, true);
  assert.equal(inn.oversText, '1.0');
});

test('settleDelivery voids dismissals on a no-ball or free hit, but not run outs', () => {
  const bowled = { runs: 0, wicket: true, how: 'bowled', text: 'BOWLED!', color: '#f00', extra: null };
  const a = settleDelivery(bowled, { noBall: true });
  assert.equal(a.wicket, false); assert.equal(a.saved, true); assert.equal(a.extra, 'noball');
  assert.equal(a.text, 'NO BALL · NOT OUT');
  const b = settleDelivery(bowled, { freeHit: true });
  assert.equal(b.wicket, false); assert.equal(b.saved, true); assert.equal(b.extra, null);
  assert.equal(b.text, 'FREE HIT · NOT OUT');
  const ro = { runs: 1, wicket: true, how: 'run out', runOutWho: 'nonStriker', text: 'RUN OUT', extra: null };
  const c = settleDelivery(ro, { noBall: true, freeHit: true });
  assert.equal(c.wicket, true); assert.equal(c.how, 'run out'); assert.equal(c.runOutWho, 'nonStriker'); assert.equal(c.extra, 'noball');
  const d = settleDelivery({ runs: 4, wicket: false, text: 'FOUR!', color: '#5f5', extra: null }, { noBall: true });
  assert.equal(d.extra, 'noball'); assert.equal(d.text, 'NO BALL + 4'); assert.equal(d.color, '#5f5');
  const e = settleDelivery({ runs: 0, wicket: false, text: 'DOT BALL', color: '#ccc', extra: 'wide' }, { noBall: true });
  assert.equal(e.extra, 'noball');
  const plain = settleDelivery(bowled, {});
  assert.equal(plain.wicket, true); assert.equal(plain.saved, false);
  assert.equal(bowled.wicket, true); // input untouched
});

test('byes happen more on wider balls and never on no-balls', () => {
  const rate = (cx, noBall = false) => { const r = seeded(11); let n = 0; for (let i = 0; i < 6000; i++) if (byeOutcome({ cx, speed: 28, keeperSkill: 0.8, noBall, rnd: r }).runs > 0) n++; return n / 6000; };
  assert.ok(rate(0.9) > rate(0) * 2, `${rate(0.9)} vs ${rate(0)}`);
  assert.ok(rate(0) > 0 && rate(0) < 0.1);
  assert.equal(rate(0.9, true), 0);
  const r = seeded(2); const runs = new Set();
  for (let i = 0; i < 4000; i++) runs.add(byeOutcome({ cx: 1.0, speed: 28, keeperSkill: 0.8, rnd: r }).runs);
  for (const v of runs) assert.ok([0, 1, 2, 4].includes(v));
  assert.ok(runs.has(4) && runs.has(1));
  // a better keeper concedes fewer
  const kr = (k) => { const q = seeded(4); let n = 0; for (let i = 0; i < 6000; i++) if (byeOutcome({ cx: 0.7, keeperSkill: k, rnd: q }).runs > 0) n++; return n; };
  assert.ok(kr(0.95) < kr(0.5));
});

test('leg byes are likelier when the batter did not play at it', () => {
  const rate = (swung) => { const r = seeded(21); let n = 0; for (let i = 0; i < 6000; i++) if (legByeOutcome({ swung, rnd: r }).runs > 0) n++; return n / 6000; };
  assert.ok(rate(false) > rate(true));
  assert.equal(legByeOutcome({ noBall: true, rnd: () => 0 }).runs, 0);
  assert.deepEqual([1, 2, 4].map((v) => legByeOutcome({ rnd: (() => { const q = [0, v === 1 ? 0.1 : v === 2 ? 0.8 : 0.99]; let i = 0; return () => q[i++]; })() }).runs), [1, 2, 4]);
});

test('extraText names each extra', () => {
  assert.equal(extraText('bye', 1), 'BYE');
  assert.equal(extraText('bye', 4), '4 BYES');
  assert.equal(extraText('legbye', 1), 'LEG BYE');
  assert.equal(extraText('noball', 0), 'NO BALL');
  assert.equal(extraText('noball', 6), 'NO BALL + 6');
  assert.equal(extraText('wide', 0), 'WIDE');
  assert.equal(extraText(null, 0), '');
});

test('MatchStats: no-balls and byes are credited to the right people', () => {
  const s = new MatchStats();
  s.record({ batter: 0, bowler: 0, runs: 4, extra: 'noball' }); // 4 off the bat on a no-ball
  assert.deepEqual(s.batter(0), { runs: 4, balls: 1, fours: 1, sixes: 0, out: null });
  assert.deepEqual(s.bowler(0), { balls: 0, runs: 5, wickets: 0 });
  s.record({ batter: 0, bowler: 0, runs: 2, extra: 'bye' });
  assert.equal(s.batter(0).runs, 4); assert.equal(s.batter(0).balls, 2);
  assert.deepEqual(s.bowler(0), { balls: 1, runs: 5, wickets: 0 });
  s.record({ batter: 0, bowler: 0, runs: 1, extra: 'legbye' });
  assert.deepEqual(s.bowler(0), { balls: 2, runs: 5, wickets: 0 });
});

// ---------------------------------------------------------------- super over
const mk = (superOver = true) => {
  const m = new Match({ user: 'IND', opp: 'AUS', overs: 5, superOver });
  m.setToss({ winner: 'user', decision: 'bat' }); // user bats first
  return m;
};
const inn = (m, runs, wickets = 3, legalBalls = 30) => m.completeInnings({ runs, wickets, legalBalls });

test('without superOver a tie stays a tie (v5 behaviour)', () => {
  const m = mk(false);
  inn(m, 50); inn(m, 50);
  assert.equal(m.isOver, true);
  assert.equal(m.result().winner, 'tie');
  assert.equal(m.inSuper, false);
});

test('a tied match goes to a super over: one over, two wickets, the chasing side bats first', () => {
  const m = mk();
  inn(m, 50);
  assert.equal(m.breakKind, 'chase');
  inn(m, 50);
  assert.equal(m.isOver, false);
  assert.equal(m.inSuper, true);
  assert.equal(m.breakKind, 'super');
  assert.equal(m.maxBalls, SUPER_OVERS * 6);
  assert.equal(m.maxWickets, SUPER_WICKETS);
  assert.equal(m.maxOvers, 1);
  assert.equal(m.battingSide, 'opp');   // opp chased in the match, so bats first
  assert.equal(m.userBatting, false);
  assert.equal(m.isChase, false);
  assert.equal(m.target, null);
  inn(m, 12, 1, 6);
  assert.equal(m.breakKind, 'superChase');
  assert.equal(m.battingSide, 'user');
  assert.equal(m.isChase, true);
  assert.equal(m.target, 13);
  assert.equal(m.inningsOver({ runs: 12, wickets: 1, legalBalls: 5 }), false);
  assert.equal(m.inningsOver({ runs: 13, wickets: 1, legalBalls: 3 }), true);  // target reached
  assert.equal(m.inningsOver({ runs: 5, wickets: 2, legalBalls: 3 }), true);   // two wickets
  assert.equal(m.inningsOver({ runs: 5, wickets: 1, legalBalls: 6 }), true);   // over bowled
  inn(m, 15, 0, 5);
  assert.equal(m.isOver, true);
  const res = m.result();
  assert.deepEqual(res, { winner: 'user', marginType: 'superover', margin: 3, outcome: 'won', superOvers: 1 });
  assert.equal(resultText(res, { user: 'India', opp: 'Australia' }), 'India won the super over');
  assert.equal(m.maxBalls, 30); // back to the match length once decided
});

test('a tied super over repeats with the batting order reversed until someone leads', () => {
  const m = mk();
  inn(m, 40); inn(m, 40);
  inn(m, 10, 1, 6); inn(m, 10, 2, 4);      // round 1 tied
  assert.equal(m.isOver, false);
  assert.equal(m.inSuper, true);
  assert.equal(m.breakKind, 'superAgain');
  assert.equal(m.superRound, 1);
  assert.equal(m.battingSide, 'user');      // reversed: user bats first now
  assert.equal(m.target, null);
  inn(m, 8, 2, 4);
  assert.equal(m.battingSide, 'opp');
  assert.equal(m.target, 9);
  inn(m, 6, 1, 6);                          // user wins round 2 by 2? 8 vs 6 -> user
  assert.equal(m.isOver, true);
  const res = m.result();
  assert.equal(res.winner, 'user');
  assert.equal(res.superOvers, 2);
  assert.match(resultText(res, { user: 'India', opp: 'Australia' }), /after 2 super overs/);
  assert.throws(() => inn(m, 1));
});

test('opposition can win the super over, and the result reads as a loss for the user', () => {
  const m = mk();
  inn(m, 33); inn(m, 33);
  inn(m, 14, 0, 6); inn(m, 9, 2, 5);
  assert.equal(m.result().winner, 'opp');
  assert.equal(m.result().outcome, 'lost');
});

test('main-match results are unchanged when superOver is on but the match is decided', () => {
  const m = mk();
  inn(m, 60); inn(m, 61, 4, 25);
  assert.equal(m.isOver, true);
  assert.equal(m.inSuper, false);
  assert.equal(m.result().marginType, 'wickets');
  assert.equal(m.breakKind, null);
});
