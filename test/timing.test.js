import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSIST, assistOf, forgiveT, contactTiming, gradeTiming, missCall, heldRecently, cueLayout, contactMs, withMs } from '../src/batting/timing.js';

test('assist gets looser as difficulty gets easier', () => {
  assert.ok(ASSIST.easy.accept > ASSIST.medium.accept && ASSIST.medium.accept > ASSIST.hard.accept);
  assert.ok(ASSIST.easy.forgive > ASSIST.medium.forgive && ASSIST.medium.forgive > ASSIST.hard.forgive);
  assert.equal(assistOf('nope'), ASSIST.medium);
});
test('forgiveT keeps sign and extremes, softens the middle', () => {
  assert.equal(forgiveT(0.5, 0), 0.5);
  assert.ok(Math.abs(forgiveT(0.5, 0.5)) < 0.5);
  assert.equal(forgiveT(1, 0.5), 1);
  assert.equal(forgiveT(-1, 0.5), -1);
  assert.ok(forgiveT(-0.5, 0.4) < 0);
  assert.equal(forgiveT(0, 0.4), 0);
});
test('contactTiming widens the hit window with accept', () => {
  assert.equal(contactTiming({ dz: 1.5, half: 1.2 }).hit, false);
  assert.equal(contactTiming({ dz: 1.5, half: 1.2, accept: 1.6 }).hit, true);
  assert.equal(contactTiming({ dz: 3, half: 1.2, accept: 1.6 }).hit, false);
  assert.equal(contactTiming({ dz: NaN, half: 1.2 }).hit, false);
});
test('contactTiming grades with forgiveness and keeps direction', () => {
  const a = contactTiming({ dz: -0.9, half: 1.2, accept: 1.6, forgive: 0 });
  const b = contactTiming({ dz: -0.9, half: 1.2, accept: 1.6, forgive: 0.5 });
  assert.ok(a.t < 0 && b.t < 0 && Math.abs(b.t) < Math.abs(a.t));
});
test('a timing error that was a mishit before is a clean hit with assist', () => {
  // 1.1 m late with a 1.3 m old window = 0.85 -> mishit; with assist it is well under that
  const t = contactTiming({ dz: 1.1, half: 1.3, accept: 1.6, forgive: 0.4 }).t;
  assert.ok(t < 0.6);
});
test('gradeTiming labels', () => {
  assert.equal(gradeTiming(0.05).tone, 'great');
  assert.match(gradeTiming(-0.35).label, /early/);
  assert.match(gradeTiming(0.35).label, /late/);
  assert.equal(gradeTiming(0.9, { mishit: true }).tone, 'bad');
  assert.equal(gradeTiming(0, { edge: true }).label, 'Edged');
});
test('missCall says early or late with milliseconds', () => {
  // ball 6 m away at 24 m/s; mid-swing 0.13 s => ball moved 3.12 m, still 2.88 m short: early
  const early = missCall({ zAtStart: 0, vz: 24, contactZ: 6 });
  assert.equal(early.side, -1);
  assert.ok(early.ms > 100 && /early/.test(early.label));
  const late = missCall({ zAtStart: 8, vz: 24, contactZ: 6 });
  assert.equal(late.side, 1);
  assert.match(late.label, /late/);
  assert.equal(missCall({ zAtStart: NaN, vz: 24, contactZ: 6 }).label, 'Missed');
});
test('heldRecently buffers key releases', () => {
  assert.equal(heldRecently({ down: true, now: 5 }), true);
  assert.equal(heldRecently({ down: false, releasedAt: 4.8, now: 5 }), true);
  assert.equal(heldRecently({ down: false, releasedAt: 4.0, now: 5 }), false);
  assert.equal(heldRecently({ down: false, now: 5 }), false);
});
test('cueLayout is ordered and within 0..1', () => {
  const c = cueLayout({ ballZ: 5, contactZ: 9, half: 1.2, accept: 1.6 });
  for (const v of Object.values(c)) assert.ok(v >= 0 && v <= 1);
  assert.ok(c.zoneFrom < c.perfectFrom && c.perfectFrom < c.perfectTo && c.perfectTo < c.zoneTo);
  assert.ok(cueLayout({ ballZ: 8, contactZ: 9, half: 1.2 }).dot > cueLayout({ ballZ: 2, contactZ: 9, half: 1.2 }).dot);
});

import { computeShot } from '../src/ball/physics.js';
test('computeShot edge parameters make edges rarer for the assisted human', () => {
  const edges = (opts) => { let n = 0; let s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 2000; i++) if (computeShot({ t: 0.6, rnd, ...opts }).edge) n++; return n; };
  assert.ok(edges({ edgeFrom: 0.65, edgeMax: 0.4 }) < edges({}));
  assert.equal(edges({ edgeFrom: 0.75, edgeMax: 0.3 }), 0);
});
test('assist difficulty tables define edge params', () => {
  for (const k of ['easy', 'medium', 'hard']) assert.ok(ASSIST[k].edgeFrom >= 0.5 && ASSIST[k].edgeMax <= 0.55);
});

test('contact timing is shown in milliseconds, early negative', () => {
  assert.equal(contactMs(-1, 25), -40);
  assert.equal(contactMs(0.5, 25), 20);
  assert.equal(contactMs(1, 0), null);
  assert.equal(withMs('Good, a touch late', 35), 'Good · 35 ms late');
  assert.equal(withMs('Early', -80), 'Early by 80 ms');
  assert.equal(withMs('Mistimed: too early', -95), 'Mistimed · 95 ms early');
  assert.equal(withMs('Perfect timing!', -6), 'Perfect timing! · 6 ms early');
  assert.equal(withMs('Edged', 40), 'Edged · 40 ms late');
  assert.equal(withMs('Perfect timing!', 0), 'Perfect timing! · on the button');
  assert.equal(withMs('Late', null), 'Late');
});
