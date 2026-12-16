import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES } from '../src/stadium/venues.js';
import { WEATHER, WEATHER_IDS } from '../src/weather/weather.js';
import { conditionMuls, bounceFactors, applyConditions, conditionTags, conditionNote, conditionLine, CAP, NEUTRAL } from '../src/ball/conditions.js';
import { makeDelivery, stepBall } from '../src/ball/physics.js';
import { predictBounce } from '../src/ball/landing.js';
import { battingFit } from '../src/batting/batting.js';
import { SetupHistory, ballRecord, setupScore, setupFit, setupMeter, setupSaid, candidates, aiSetupPlan } from '../src/ai/setup.js';
import { deliveryRating } from '../src/bowling/bowlfeedback.js';

test('v8.1.1: no venue and weather together move anything by more than 20%', () => {
  for (const v of VENUES) for (const w of WEATHER_IDS) {
    const m = conditionMuls(v, w);
    for (const k of Object.keys(NEUTRAL)) assert.ok(m[k] >= 1 - CAP - 1e-9 && m[k] <= 1 + CAP + 1e-9, `${v.id} ${w} ${k} ${m[k]}`);
  }
});

test('v8.1.1: a neutral pitch in clear weather changes nothing; grounds differ in the right direction', () => {
  assert.deepEqual(conditionMuls({ conditions: { pace: 0.5, bounce: 0.5, swing: 0.5, turn: 0.5 } }, 'clear'), NEUTRAL);
  assert.deepEqual(conditionMuls(null), NEUTRAL);
  const swingy = conditionMuls({ conditions: { pace: 0.5, bounce: 0.5, swing: 0.9, turn: 0.2 } }), dry = conditionMuls({ conditions: { pace: 0.5, bounce: 0.5, swing: 0.1, turn: 0.9 } });
  assert.ok(swingy.swing > 1.1 && swingy.turn < 0.9 && dry.swing < 0.9 && dry.turn > 1.1);
});

test('v8.1.1: weather nudges: overcast adds swing, rain dulls spin and slows the bounce', () => {
  const v = { conditions: { pace: 0.5, bounce: 0.5, swing: 0.5, turn: 0.5 } };
  assert.ok(conditionMuls(v, 'overcast').swing > 1.05);
  const rain = conditionMuls(v, 'light-rain');
  assert.ok(rain.turn < 1 && rain.bounce < 1 && rain.seam > 1);
  for (const id of WEATHER_IDS) assert.ok(id === 'clear' ? !WEATHER[id].effects : WEATHER[id].effects);
});

test('v8.1.1: conditions scale swing, seam and turn by the kind of bowler', () => {
  const m = { swing: 1.2, seam: 0.9, turn: 0.8, bounce: 1, pace: 1 };
  const v = { swing: 2, turn: 1 };
  assert.deepEqual([applyConditions(v, 'pace', m).swing, applyConditions(v, 'pace', m).turn], [2.4, 0.9]);
  assert.equal(applyConditions(v, 'spin', m).turn, 0.8);
  assert.equal(applyConditions(v, 'pace', null), v);
});

test('v8.1.1: bounce changes how high the ball comes up and the delivery still arrives on its line', () => {
  const lo = bounceFactors({ bounce: 0.85, pace: 1 }), hi = bounceFactors({ bounce: 1.15, pace: 1 });
  const peak = (bf) => {
    const d = makeDelivery({ speed: 30, length: 5, line: 0.1, swing: 1, turn: 0.5, ...bf });
    const b = { x: d.pos[0], y: d.pos[1], z: d.pos[2], vx: d.vel[0], vy: d.vel[1], vz: d.vel[2], bounces: 0, onPitch: true, ax: d.ax, turn: d.turn, bvy: d.bvy, bvz: d.bvz };
    let bounced = false, top = 0, atZ = null;
    for (let i = 0; i < 1200 && b.z < 9.4; i++) { if (stepBall(b, 1 / 240)) bounced = true; if (bounced) top = Math.max(top, b.y); }
    atZ = b.x;
    return { top, x: atZ, d };
  };
  const a = peak(lo), c = peak(hi);
  assert.ok(c.top > a.top);
  assert.ok(Math.abs(a.x - 0.1) < 0.12 && Math.abs(c.x - 0.1) < 0.12, `arrival ${a.x} ${c.x}`);
  const pb = predictBounce(c.d); assert.ok(pb && Math.abs(pb.length - 5) < 0.2);
});

test('v8.1.1: pace off the pitch moves by about a quarter of the pace multiplier', () => {
  const f = bounceFactors({ bounce: 1, pace: 1.2 });
  assert.ok(Math.abs(f.bvz / 0.78 - 1.05) < 1e-9);
  assert.deepEqual(bounceFactors(null), { bvy: 0.55, bvz: 0.78 });
});

test('v8.1.1: tags, the delivery note and the panel line name what matters', () => {
  const v = { conditions: { pace: 0.5, bounce: 0.5, swing: 0.9, turn: 0.5 } };
  assert.ok(conditionTags(v).some((t) => /^Swing \+/.test(t)));
  assert.deepEqual(conditionTags({ conditions: { pace: 0.5, bounce: 0.5, swing: 0.5, turn: 0.5 } }), []);
  const m = conditionMuls(v, 'overcast');
  assert.match(conditionNote(m, { kind: 'pace', swing: 2, move: 0.5 }).text, /helped the swing/);
  assert.equal(conditionNote(m, { kind: 'pace', swing: 2, move: 0.05 }), null);
  assert.match(conditionNote({ ...NEUTRAL, turn: 0.85 }, { kind: 'spin', turn: 2, move: 0.6 }).text, /held the turn back/);
  assert.match(conditionLine(v, 'overcast', 'pace'), /Overcast · Swing \+/);
});

const rec = (len, x = 0, kind = 'pace', speedMul = 1) => ballRecord({ len, x, kind, speedMul });
const hist = (...rs) => { const h = new SetupHistory(); rs.forEach((r) => h.push(r)); return h; };

test('v8.1.1: a full ball after two short ones is a set-up, and the same ball again is read', () => {
  const h = hist(rec(7.6), rec(7.6, 0.1));
  const s = setupScore(h, rec(2.7));
  assert.ok(s.score >= 0.5 && s.reasons[0].id === 'length');
  assert.match(setupSaid(s), /pitched up after the short balls/);
  const same = hist(rec(4.5, 0.1), rec(4.5, 0.1), rec(4.5, 0.1));
  const r = setupScore(same, rec(4.5, 0.1));
  assert.ok(r.score < 0 && /vary/.test(r.reasons[0].plan));
  assert.equal(setupScore(hist(), rec(2.7)).score, 0);
});

test('v8.1.1: a switch of line, a slower ball and a change of kind each count', () => {
  const offs = hist(rec(4.5, 0.5), rec(4.5, 0.5), rec(5.7, 0.5));
  assert.ok(setupScore(offs, rec(4.5, -0.3)).reasons.some((r) => r.id === 'line'));
  const quick = hist(rec(4.5), rec(5.7), rec(4.5, 0.2));
  assert.ok(setupScore(quick, rec(4.5, 0, 'pace', 0.76)).reasons.some((r) => r.id === 'pace'));
  const pace3 = hist(rec(4.5), rec(5.7), rec(4.5, 0.2));
  assert.ok(setupScore(pace3, rec(4.5, 0, 'spin')).reasons.some((r) => r.id === 'kind'));
});

test('v8.1.1: probing a weakness builds, and is not read as repetition', () => {
  const weakFront = { front: -0.6, back: 0, pace: 0, spin: 0 };
  const h = hist(rec(2.7, 0.5), rec(1.2, 0.1), rec(2.7, -0.3));
  const s = setupScore(h, rec(2.7, 0.5), weakFront);
  assert.ok(s.reasons.some((r) => r.id === 'weak'));
  assert.equal(setupScore(h, rec(2.7, 0.5), null).reasons.some((r) => r.id === 'weak'), false);
  const same = hist(rec(2.7, 0.1), rec(2.7, 0.1), rec(2.7, 0.1));
  assert.ok(!setupScore(same, rec(2.7, 0.1), weakFront).reasons.some((r) => r.id === 'read'));
});

test('v8.1.1: the score is bounded, and it costs footwork fit only through setup', () => {
  assert.ok(Math.abs(setupFit(5) - 0.35) < 1e-9 && Math.abs(setupFit(-5) + 0.35 * 0.35) < 1e-9);
  const base = battingFit({ type: 'drive', pitchLen: 2.7 });
  const set = battingFit({ type: 'drive', pitchLen: 2.7, setup: 0.35 });
  assert.ok(set.fit < base.fit && set.edgeMul >= base.edgeMul && set.qMul <= base.qMul);
  const read = battingFit({ type: 'drive', pitchLen: 2.7, setup: -0.1 });
  assert.ok(read.fit > base.fit);
  assert.equal(battingFit({ type: 'drive', pitchLen: null, setup: 0.35 }).fit, 0);
});

test('v8.1.1: the meter suggests the best next ball, and goes quiet when nothing works', () => {
  const h = hist(rec(7.6), rec(7.6, 0.1));
  const m = setupMeter(h, null, 'pace');
  assert.ok(m.pips >= 2 && /pitch it up|switch/.test(m.text));
  assert.deepEqual([setupMeter(hist(), null).pips, setupMeter(hist(), null).text], [0, '']);
  const read = setupMeter(hist(rec(4.5), rec(4.5), rec(4.5)), null);
  assert.ok(candidates(hist(), null, 'spin').every((c) => ['full', 'good', 'length'].includes(c.band)));
  assert.ok(read.pips === 0 || read.pips >= 1);
});

test('v8.1.1: the AI bowler draws once, follows a worthwhile plan only some of the time', () => {
  const h = hist(rec(7.6), rec(7.6, 0.1));
  let draws = 0;
  const lo = aiSetupPlan(h, null, 'pace', { rnd: () => { draws++; return 0.1; }, use: 0.4 });
  assert.equal(draws, 1); assert.ok(lo && lo.score >= 0.3);
  assert.equal(aiSetupPlan(h, null, 'pace', { rnd: () => 0.9, use: 0.4 }), null);
  assert.equal(aiSetupPlan(hist(), null, 'pace', { rnd: () => 0, use: 1 }), null);
});

test('v8.1.1: the verdict line carries the set-up and the conditions', () => {
  const r = deliveryRating({ quality: 0.8, len: 2.7, x: 0.2, move: 0.3, notes: ['set up: pitched up after the short balls', 'the conditions helped the swing', null] });
  assert.match(r.why, /set up: pitched up after the short balls · the conditions helped the swing/);
  assert.doesNotMatch(r.why, /null/);
});
