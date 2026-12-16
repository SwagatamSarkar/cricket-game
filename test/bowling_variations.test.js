import test from 'node:test';
import assert from 'node:assert/strict';
import { bowlerGifts, paceRisk, userPaceVariation, paceBallName, pickVariation, PACE_KINDS, GIFTS } from '../src/bowling/bowling.js';
import { deliveryRating, ratingOf, batterHint } from '../src/bowling/bowlfeedback.js';
import { mulberry32 } from '../src/core/rng.js';

const names = Array.from({ length: 400 }, (_, i) => `Pacer ${i}`);
const pacer = (name, bowl = 75) => ({ name, type: 'pace', bowl });

test('v8.1: gifts are stable per name, one specialty each, and neutral on average', () => {
  let sum = 0;
  for (const n of names) {
    const g = bowlerGifts(pacer(n));
    assert.deepEqual(g, bowlerGifts(pacer(n)));
    assert.ok(GIFTS.includes(g.specialty));
    assert.equal(GIFTS.filter((k) => g[k] > 1).length, 1);
    assert.ok(g.control >= 0.92 && g.control <= 1.1);
    sum += g.control;
  }
  assert.ok(Math.abs(sum / names.length - 1.01) < 0.03);
  const seen = new Set(names.map((n) => bowlerGifts(pacer(n)).specialty));
  assert.equal(seen.size, GIFTS.length);
});

test('v8.1: movement needs the right length, more movement strays more, a specialist strays less', () => {
  const full = paceRisk({ kind: 'away', length: 'full' }), short = paceRisk({ kind: 'away', length: 'short' });
  assert.ok(full.moveMul > short.moveMul * 1.8);
  assert.ok(paceRisk({ kind: 'cutter', length: 'short' }).moveMul > paceRisk({ kind: 'cutter', length: 'full' }).moveMul);
  assert.ok(paceRisk({ kind: 'away', amount: 'high' }).errMul > paceRisk({ kind: 'away', amount: 'low' }).errMul);
  assert.ok(paceRisk({ kind: 'slower' }).errMul > paceRisk({ kind: 'stock' }).errMul);
  assert.equal(paceRisk({ kind: 'stock' }).errMul, 1);
  const spec = paceRisk({ kind: 'away', length: 'full', gifts: { movement: 1.25, slower: 1, yorker: 1, bouncer: 1 } });
  assert.ok(spec.errMul < full.errMul && spec.moveMul > full.moveMul);
});

test('v8.1: the user can choose each pace delivery', () => {
  const rnd = mulberry32(2);
  const sw = names.map(pacer).find((p) => paceBallName(p, 'away') === 'Outswinger');
  const se = names.map(pacer).find((p) => paceBallName(p, 'away') === 'Seam away');
  assert.ok(sw && se);
  const out = userPaceVariation(sw, { kind: 'away', amount: 'med', length: 'full' }, rnd), inn = userPaceVariation(sw, { kind: 'in', amount: 'med', length: 'full' }, rnd);
  assert.ok(out.swing > 1 && inn.swing < -1 && out.turn === 0);
  const seam = userPaceVariation(se, { kind: 'away', amount: 'med', length: 'good' }, rnd);
  assert.ok(seam.turn > 0.5 && seam.swing === 0);
  assert.ok(userPaceVariation(sw, { kind: 'cutter', length: 'good' }, rnd).turn < -1);
  const slow = userPaceVariation(sw, { kind: 'slower' }, rnd);
  assert.ok(slow.speedMul < 0.85 && slow.speedMul > 0.6);
  assert.equal(userPaceVariation(sw, { kind: 'stock' }, rnd).swing, 0);
  const big = userPaceVariation(sw, { kind: 'away', amount: 'high', length: 'full' }, mulberry32(1)), small = userPaceVariation(sw, { kind: 'away', amount: 'low', length: 'full' }, mulberry32(1));
  assert.ok(big.swing > small.swing * 1.5);
  for (const k of PACE_KINDS) assert.ok(paceBallName(sw, k));
});

test('v8.1: the AI bowler mix is a probability table and favours his specialty', () => {
  const rnd = mulberry32(8);
  const spec = names.map(pacer).filter((p) => bowlerGifts(p).specialty === 'slower' && p.name);
  const none = names.map(pacer).filter((p) => bowlerGifts(p).specialty === 'yorker');
  const count = (list, nm) => list.reduce((a, p) => { let c = 0; for (let i = 0; i < 40; i++) if (pickVariation(p, rnd).name === nm) c++; return a + c; }, 0) / (list.length * 40);
  assert.ok(count(spec, 'Slower ball') > count(none, 'Slower ball') * 1.2);
});

test('v8.1: the rating line gives a verdict and the reasons', () => {
  assert.equal(ratingOf(0.9).label, 'Excellent ball');
  assert.equal(ratingOf(0.7).label, 'Good ball');
  assert.equal(ratingOf(0.2).label, 'Gift ball');
  const good = deliveryRating({ quality: 0.82, len: 4.4, x: 0.25, move: 0.5, landing: { label: 'On target' } });
  assert.equal(good.tone, 'great');
  assert.match(good.why, /Good length ball on off stump/);
  assert.match(good.why, /moved a lot/);
  const loose = deliveryRating({ quality: 0.3, len: 2.6, x: 0, landing: { label: 'Pitched 1.2 m fuller' } });
  assert.equal(loose.tone, 'bad');
  assert.match(loose.why, /half-volley/);
  assert.equal(deliveryRating({ noBall: true }).label, 'No ball');
  assert.equal(deliveryRating({ wide: true }).label, 'Wide');
  assert.equal(deliveryRating({ quality: 0.5 }).why, '');
});

test('v8.1: batter hints report the clearest weakness, or a strength, or nothing', () => {
  assert.equal(batterHint({ front: -0.5, back: 0.2, pace: 0, spin: 0 }).text, 'weak on the front foot: pitch it up');
  assert.equal(batterHint({ front: 0.1, back: -0.6, pace: -0.1, spin: -0.9 }, { spin: false }).area, 'back');
  assert.equal(batterHint({ front: 0.1, back: 0.1, pace: 0, spin: -0.9 }, { spin: true }).text, 'struggles against spin');
  assert.equal(batterHint({ front: 0.1, back: 0.6, pace: 0, spin: 0 }).kind, 'strong');
  assert.equal(batterHint({ front: 0, back: 0.1, pace: 0.1, spin: 0 }), null);
  assert.equal(batterHint(null), null);
});
