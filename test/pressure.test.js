import test from 'node:test';
import assert from 'node:assert/strict';
import { ballQuality, PressureTracker, winProbability, momentumText, pressureOf } from '../src/match/pressure.js';
import { aiShotPlan, aiIntent, DIFFICULTIES } from '../src/match/match.js';

const seq = (arr) => { let i = 0; return () => arr[i++ % arr.length]; };
const sit = { chasing: false, runs: 20, wickets: 1, legalBalls: 12, maxBalls: 30, maxWickets: 10 };

test('ballQuality: good length off-stump beats short and wide', () => {
  const good = ballQuality({ x: 0.2, y: 0.6, pitchLen: 4.5, speed: 30 });
  const short = ballQuality({ x: 0.2, y: 1.2, pitchLen: 7.5, speed: 30 });
  const wide = ballQuality({ x: 1.0, y: 0.6, pitchLen: 4.5, speed: 30 });
  assert.ok(good > short && good > wide);
  for (const q of [good, short, wide]) assert.ok(q >= 0 && q <= 1);
});

test('pressure rises with dot balls and falls after a boundary', () => {
  const t = new PressureTracker({});
  for (let i = 0; i < 4; i++) t.record({ runs: 1 });          // settle in
  const base = t.value(sit);
  let prev = base;
  for (let i = 0; i < 4; i++) { t.record({ runs: 0, quality: 0.8 }); const v = t.value(sit); assert.ok(v > prev); prev = v; }
  t.record({ runs: 4 });
  assert.ok(t.value(sit) < prev);
});

test('wickets and a high required rate add pressure', () => {
  const a = new PressureTracker({}), b = new PressureTracker({});
  for (let i = 0; i < 10; i++) { a.record({ runs: 1 }); b.record({ runs: 1 }); }
  b.record({ runs: 0, wicket: true });
  assert.ok(b.value(sit) > a.value(sit) - 1e-9);
  const chase = { chasing: true, target: 160, runs: 40, wickets: 2, legalBalls: 60, maxBalls: 120, maxWickets: 10 };
  const easy = { ...chase, target: 70 };
  assert.ok(a.value(chase) > a.value(easy));
});

test('winProbability is monotonic and bounded', () => {
  const base = { target: 100, runs: 40, wickets: 3, legalBalls: 60, maxBalls: 120 };
  assert.ok(winProbability({ ...base, runs: 60 }) > winProbability(base));
  assert.ok(winProbability({ ...base, wickets: 6 }) < winProbability(base));
  assert.ok(winProbability({ ...base, legalBalls: 90 }) < winProbability(base));
  assert.equal(winProbability({ ...base, runs: 100 }), 1);
  assert.equal(winProbability({ ...base, wickets: 10 }), 0);
  const p = winProbability(base); assert.ok(p > 0 && p < 1);
});

test('momentumText names odds and notes building pressure', () => {
  assert.match(momentumText({ chasingName: 'AUS', prob: 0.38 }).odds, /AUS 38%/);
  assert.equal(momentumText({ chasingName: 'AUS', prob: 0.5, pressure: 0.7 }).note, 'Building pressure');
});

const plan = (o) => aiShotPlan({ batter: { bat: 60, power: 60 }, ball: { x: 0.1, y: 0.6, speed: 30 }, situation: sit, difficulty: 'medium', rnd: seq([0.4, 0.9, 0.3, 0.6, 0.5, 0.7]), ...o });

test('a good ball and pressure both reduce shot power and widen timing error', () => {
  const loose = plan({ quality: 0.1, pressure: 0 });
  const tight = plan({ quality: 0.9, pressure: 0.6 });
  assert.ok(tight.power < loose.power);
  assert.ok(Math.abs(tight.t) >= Math.abs(loose.t) - 1e-9);
});

test('without a quality input the plan keeps the old behaviour apart from power', () => {
  const p = plan({});
  assert.equal(p.q, 0);
  assert.ok(p.power > 0.8);
});

test('Hard punishes loose balls more, Easy cracks sooner under pressure', () => {
  assert.ok(pressureOf('hard').punish > pressureOf('easy').punish);
  assert.ok(pressureOf('easy').crack > pressureOf('hard').crack);
  assert.ok(aiIntent({ difficulty: 'easy', situation: sit, pressure: 0.6 }) - aiIntent({ difficulty: 'easy', situation: sit }) >
            aiIntent({ difficulty: 'hard', situation: sit, pressure: 0.6 }) - aiIntent({ difficulty: 'hard', situation: sit }));
  for (const d of Object.values(DIFFICULTIES)) assert.ok(d.aiPower > 0.8 && d.aiPower <= 1.1);
});
