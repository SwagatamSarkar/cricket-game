import test from 'node:test';
import assert from 'node:assert/strict';
import { lengthBand, footOf, baseFit, battingFit, strengthsFor, timingEffect, mishitShape, explainShot, bestFoot, STRENGTHS } from '../src/batting/batting.js';
import { computeShot } from '../src/ball/physics.js';
import { aiShotPlan } from '../src/match/match.js';

const rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

test('v8.0: length bands match the bowler lengths', () => {
  assert.equal(lengthBand(1.2), 'yorker'); assert.equal(lengthBand(2.6), 'full'); assert.equal(lengthBand(4.4), 'good');
  assert.equal(lengthBand(5.7), 'length'); assert.equal(lengthBand(7.5), 'short'); assert.equal(lengthBand(null), null);
});

test('v8.0: the right footwork for each length', () => {
  assert.equal(bestFoot({ pitchLen: 2.6 }), 'front');
  assert.equal(bestFoot({ pitchLen: 7.5 }), 'back');
  assert.equal(footOf({ type: 'pull', band: 'short' }), 'back');
  assert.equal(footOf({ type: 'cover', band: 'good', advance: true }), 'out');
  assert.equal(footOf({ type: 'defence', band: 'short' }), 'back');
  assert.ok(baseFit({ foot: 'out', band: 'short' }) < -0.5, 'stepping out to a short ball is punished');
  assert.ok(baseFit({ foot: 'out', band: 'full', spin: true }) > baseFit({ foot: 'out', band: 'full', spin: false }) - 1e-9);
  assert.ok(baseFit({ foot: 'out', band: 'good', spin: true }) > baseFit({ foot: 'out', band: 'good', spin: false }), 'stepping out suits spin more than pace');
  assert.ok(baseFit({ foot: 'back', band: 'full' }) < 0);
});

test('v8.0: strengths are deterministic, bounded, and follow the ratings', () => {
  const a = strengthsFor({ name: 'A. Khan', bat: 80, power: 70 }), b = strengthsFor({ name: 'A. Khan', bat: 80, power: 70 });
  assert.deepEqual(a, b);
  for (const k of STRENGTHS) assert.ok(a[k] >= -1 && a[k] <= 1, k);
  let hi = 0, lo = 0;
  for (let i = 0; i < 200; i++) {
    hi += strengthsFor({ name: `P${i}`, bat: 90, power: 90 }).consistency;
    lo += strengthsFor({ name: `P${i}`, bat: 25, power: 25 }).consistency;
  }
  assert.ok(hi / 200 > lo / 200 + 0.8);
  // players differ in where they lean
  const fronts = new Set(Array.from({ length: 60 }, (_, i) => Math.sign(strengthsFor({ name: `Q${i}`, bat: 60 }).front - strengthsFor({ name: `Q${i}`, bat: 60 }).back)));
  assert.ok(fronts.has(1) && fronts.has(-1));
});

test('v8.0: a better fit means fewer edges, a worse fit more; strengths move the fit', () => {
  const full = battingFit({ type: 'drive', pitchLen: 2.6 }), short = battingFit({ type: 'drive', pitchLen: 7.5 });
  assert.ok(full.fit > 0.8 && short.fit < -0.7);
  assert.ok(short.edgeMul > full.edgeMul && short.mishitAt < full.mishitAt);
  assert.ok(short.elevAdd > 0, 'a hurried shot balloons');
  const strong = strengthsFor({ name: 'S', bat: 95, power: 80 }), weak = strengthsFor({ name: 'S', bat: 20, power: 40 });
  const g = (st) => battingFit({ type: 'drive', pitchLen: 4.4, strengths: st }).fit;
  assert.ok(g(strong) > g(weak));
  assert.deepEqual(battingFit({ type: 'drive', pitchLen: null }).fit, 0);
});

test('v8.0: timing consequences', () => {
  const p = timingEffect({ tc: 0 }), e = timingEffect({ tc: -0.7 }), l = timingEffect({ tc: 0.7 });
  assert.ok(p.speedMul > 1.02 && p.elevMul < 1, 'perfect: more power, stays down');
  assert.ok(e.kind === 'early' && e.elevAdd > 3 && e.speedMul < 1);
  assert.ok(l.kind === 'late' && l.speedMul < 1);
  const eL = timingEffect({ tc: -0.7, loft: true }), lL = timingEffect({ tc: 0.7, loft: true });
  assert.ok(eL.elevAdd > 0 && lL.elevAdd < 0, 'lofted: early is skied, late goes flat');
  const ang = (s) => Math.atan2(Math.hypot(s.vel[0], s.vel[2]), 1) && Math.atan2(s.vel[1], Math.hypot(s.vel[0], s.vel[2])) * 180 / Math.PI;
  const mid = computeShot({ t: 0, aim: 0, pitchLen: 2.6, ballY: 0.5 }), early = computeShot({ t: -0.7, aim: 0, pitchLen: 2.6, ballY: 0.5 });
  assert.ok(Math.hypot(...mid.vel) > Math.hypot(...early.vel), 'perfect is harder than early');
  assert.ok(ang(early) > ang(mid), 'early comes up in the air');
});

test('v8.0: mishits are believable kinds with the right height and pace', () => {
  const r = rng(7), kinds = new Set();
  for (let i = 0; i < 300; i++) {
    const tc = i % 2 ? 0.95 : -0.95;
    const m = mishitShape(tc, r, tc > 0 ? 30 : -10);
    kinds.add(m.kind);
    assert.ok(m.speedMul <= 0.5);
    if (m.kind === 'top edge' || m.kind === 'leading edge') assert.ok(m.elevDeg >= 38);
    if (m.kind === 'toe end' || m.kind === 'inside edge') assert.ok(m.elevDeg <= 20);
  }
  assert.deepEqual([...kinds].sort(), ['inside edge', 'leading edge', 'toe end', 'top edge']);
  const s = computeShot({ t: 0.95, aim: 1, pitchLen: 7.5, ballY: 1.0, rnd: rng(3), edgeFrom: 2, edgeMax: 0 });
  assert.ok(s.mishit && s.mishitKind);
  assert.ok(Math.hypot(...s.vel) < 16);
});

test('v8.0: computeShot is deterministic for a fixed random source and reports why', () => {
  const a = computeShot({ t: 0.3, aim: 1, pitchLen: 3, ballY: 0.5, rnd: rng(9), strengths: strengthsFor({ name: 'Z', bat: 70, power: 60 }) });
  const b = computeShot({ t: 0.3, aim: 1, pitchLen: 3, ballY: 0.5, rnd: rng(9), strengths: strengthsFor({ name: 'Z', bat: 70, power: 60 }) });
  assert.deepEqual(a, b);
  assert.equal(a.band, 'full'); assert.equal(a.foot, 'front'); assert.ok(a.fit > 0.5);
  const adv = computeShot({ t: 0, aim: 0, advance: 1, pitchLen: 7.5, ballY: 1.0 });
  assert.equal(adv.foot, 'out'); assert.ok(adv.fit < -0.5);
});

test('v8.0: stepping out to a short ball gets more mishits and edges than playing it off the back foot', () => {
  const run = (advance) => {
    const r = rng(11); let bad = 0; const n = 2000;
    for (let i = 0; i < n; i++) {
      const t = (r() - 0.5) * 1.8;
      const s = computeShot({ t, aim: 0, advance, pitchLen: 7.2, ballY: 1.0, rnd: r, edgeFrom: 0.6, edgeMax: 0.4 });
      if (s.mishit || s.edge) bad++;
    }
    return bad / n;
  };
  assert.ok(run(1) > run(0) + 0.05, `${run(1)} vs ${run(0)}`);
});

test('v8.0: explanations say what happened', () => {
  const e = (o) => explainShot({ band: 'short', foot: 'out', fit: -1, skill: 0, ...o });
  assert.match(e({}).text, /stepped out to a short ball/);
  assert.equal(e({}).tone, 'bad');
  assert.match(explainShot({ band: 'full', foot: 'front', fit: 1, skill: 0 }).text, /right length/);
  assert.match(e({ mishitKind: 'top edge' }).text, /top edge/);
  assert.match(explainShot({ band: 'good', foot: 'front', fit: 0.1, skill: 0 }).text, /good length/);
  assert.equal(explainShot({ band: 'full', foot: 'front', fit: 0.3, skill: 0 }), null);
  assert.equal(explainShot(null), null);
});

test('v8.0: the AI steps out to a full spinner, rarely to a short one, and a consistent batter times it better', () => {
  const sit = { legalBalls: 20, maxBalls: 60, wickets: 1, maxWickets: 10 };
  const rate = (len) => {
    const r = rng(5); let n = 0;
    for (let i = 0; i < 3000; i++) {
      const p = aiShotPlan({ batter: { bat: 70, power: 60 }, ball: { x: 0.2, y: 0.5, spin: true, len }, situation: sit, difficulty: 'hard', rnd: r, profile: { style: 'spinSpecialist', intent: 0.6, powerplay: 0, death: 0, loft: 0, defend: 0, advance: 1.5, sigmaSpin: 1, sigmaPace: 1, wideSwing: 1, run: 0, rotate: 0, strike: 0 } });
      if (p.advance) n++;
    }
    return n;
  };
  assert.ok(rate(2.8) > rate(7) * 3, `${rate(2.8)} vs ${rate(7)}`);
  const sigma = (cons) => {
    const r = rng(2); let ss = 0; const N = 3000;
    for (let i = 0; i < N; i++) { const p = aiShotPlan({ batter: { bat: 60 }, ball: { x: 0.2, y: 0.5, spin: false }, situation: sit, difficulty: 'medium', rnd: r, strengths: { consistency: cons, spin: 0, pace: 0 } }); ss += p.swing ? p.t * p.t : 0; }
    return ss;
  };
  assert.ok(sigma(1) < sigma(-1));
});

test('v8.0.1: batter behaviour spreads wider with difficulty, around the same average', async () => {
  const { batterProfile, SPREAD } = await import('../src/ai/ai.js');
  const sd = (xs) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };
  const ps = Array.from({ length: 300 }, (_, i) => ({ name: `B${i}`, bat: 30 + (i % 60), power: 30 + ((i * 7) % 60), role: 'bat' }));
  const spread = (d) => sd(ps.map((p) => batterProfile(p, d).loft));
  assert.ok(spread('easy') < spread('medium') && spread('medium') < spread('hard'));
  assert.deepEqual(batterProfile(ps[0]), batterProfile(ps[0]), 'no difficulty: the old table');
  assert.deepEqual(batterProfile(ps[3], 'hard'), batterProfile(ps[3], 'hard'));
  const mean = (d) => ps.reduce((a, p) => a + batterProfile(p, d).loft, 0) / ps.length;
  assert.ok(Math.abs(mean('hard') - mean('easy')) < 0.25, `${mean('easy')} ${mean('hard')}`);
  assert.ok(SPREAD.easy < SPREAD.medium && SPREAD.medium < SPREAD.hard);
  for (const p of ps) { const b = batterProfile(p, 'hard'); assert.ok(b.sigmaPace >= 0.7 && b.sigmaPace <= 1.4 && b.loft <= 2.2); }
});
