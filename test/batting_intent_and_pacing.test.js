// v6.6.2: Easy balance, catching, pacing, batting intent, field radar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSIST, assistOf, contactTiming, SWING_CONTACT } from '../src/batting/timing.js';
import { catchChance, MIN_CATCH_CHANCE, chooseInterceptor, interceptTimes } from '../src/fielding/fielding.js';
import { PACES, resultTime, runupScale, normalizePace } from '../src/match/pacing.js';
import { INTENTS, applyIntent, stepIntent, normalizeIntent } from '../src/batting/intent.js';
import { gapReport, bearing, radarPoint, AIM_DEG } from '../src/fielding/fieldmap.js';

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

test('a timing error is graded the same as in v6.4 however wide the connect window is', () => {
  const half = 1.3;
  for (const id of ['easy', 'medium', 'hard']) {
    const a = ASSIST[id];
    const wide = contactTiming({ dz: 1.0, half, accept: a.accept, forgive: a.forgive, grade: a.grade });
    const old = contactTiming({ dz: 1.0, half, accept: a.grade, forgive: a.forgive }); // v6.4: window and grading were the same width
    assert.ok(Math.abs(wide.t - old.t) < 1e-9, `${id}: ${wide.t} vs ${old.t}`);
  }
  // an error past the grading width still connects (the window is wider) but grades as the worst timing
  const far = contactTiming({ dz: 2.8, half, accept: ASSIST.easy.accept, forgive: ASSIST.easy.forgive, grade: ASSIST.easy.grade });
  assert.equal(far.hit, true); assert.equal(far.t, 1);
});

test('Easy shots are a little less powerful than Medium so Easy scores like v6.4', () => {
  assert.ok(assistOf('easy').power < assistOf('medium').power);
  assert.equal(assistOf('hard').power, 1);
});

test('a fair catch chance is held about 80% of the time; a hopeless dive is not a chance at all', () => {
  const rnd = lcg(11); let sum = 0, n = 20000;
  for (let i = 0; i < n; i++) sum += catchChance({ dist: rnd() * 0.6, speed: 12 + rnd() * 12, height: 0.9 + rnd() * 1.1, skill: 0.7 + rnd() * 0.24 });
  const mean = sum / n;
  assert.ok(mean > 0.75 && mean < 0.85, `mean fair chance ${mean}`);
  assert.ok(catchChance({ dist: 2.2, speed: 34, height: 0.6, skill: 0.8, dive: true }) < MIN_CATCH_CHANCE);
  assert.ok(catchChance({ dist: 0.2, speed: 15, height: 1.3, skill: 0.8 }) > 0.8);
});

test('a fielder who can take a high ball in the air beats one who can only collect it on the ground', () => {
  // ball hit high and straight: lands ~35 m out. Fielder A waits under it; fielder B is nearer the batter and quick to the ground path.
  const ball = { x: 0, y: 1, z: 9.3, vx: 0, vy: 14, vz: -20, bounces: 0 };
  const r = chooseInterceptor(ball, [[0, -28], [0, -14]]);
  assert.ok(r && r.air, 'someone takes it in the air');
  const all = interceptTimes(ball, [[0, -28]]);
  assert.ok(all[0].air);
});

test('pace between balls: Normal is longer than Quick, over breaks are longer, Quick is the old timing', () => {
  assert.equal(resultTime('quick'), 2.3);
  assert.ok(resultTime('normal') > resultTime('quick') && resultTime('relaxed') > resultTime('normal'));
  assert.ok(resultTime('normal', { endOfOver: true }) > resultTime('normal') + 1.5);
  assert.equal(resultTime('quick', { endOfOver: true }), 2.3);
  assert.equal(normalizePace('junk'), 'normal');
  assert.ok(runupScale('relaxed') > runupScale('quick'));
  assert.deepEqual(PACES, ['quick', 'normal', 'relaxed', 'broadcast']);
});

test('batting intent: Attack hits harder but reaches less and edges more; Defend is the reverse', () => {
  const base = assistOf('medium');
  const atk = applyIntent(base, 'attack'), def = applyIntent(base, 'defend'), bal = applyIntent(base, 'balanced');
  assert.ok(atk.power > bal.power && bal.power > def.power);
  assert.ok(atk.accept < bal.accept && bal.accept < def.accept);
  assert.ok(atk.edgeMax > bal.edgeMax && bal.edgeMax > def.edgeMax);
  assert.ok(atk.edgeFrom < bal.edgeFrom && bal.edgeFrom < def.edgeFrom);
  assert.deepEqual({ ...bal, grade: 0 }, { ...base, grade: 0 });
  assert.equal(stepIntent('balanced', 1), 'attack'); assert.equal(stepIntent('attack', 1), 'attack');
  assert.equal(stepIntent('balanced', -1), 'defend'); assert.equal(normalizeIntent('x'), 'balanced');
  assert.deepEqual(INTENTS, ['defend', 'balanced', 'attack']);
  assert.ok(SWING_CONTACT > 0);
});

test('field radar: a line with a fielder on it is covered, one between fielders is a gap', () => {
  const f = [[0, -40], [30, -30]]; // straight, and off side (about 45 degrees)
  assert.ok(Math.abs(bearing(0, -40)) < 1e-9);
  assert.equal(gapReport({ aim: 0, fielders: f }).covered, true);
  assert.equal(gapReport({ aim: -1, fielders: f }).open, true, 'nobody on the leg side');
  assert.equal(gapReport({ aim: 1, fielders: [[0, -40], [20, -40]] }).by, 1); // 25 degrees off: the second fielder
  // behind the batter does not cover a front-foot line
  assert.equal(gapReport({ aim: 0, fielders: [[0, 20]] }).open, true);
  const p = radarPoint(0, 0, 160, 70);
  assert.equal(p.px, 80); assert.equal(p.py, 80);
  assert.equal(AIM_DEG, 25);
});
