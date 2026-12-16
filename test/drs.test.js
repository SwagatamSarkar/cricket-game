import test from 'node:test';
import assert from 'node:assert/strict';
import { trackLbw, umpireLbw, trackEdge, umpireEdge, reviewResult, offerReview, aiReviews, edgeTrace, freshReviews, verdictText, normalizeDrs, PITCH_LEG_LIMIT } from '../src/umpiring/drs.js';
import { STUMP_HALF_WIDTH, STUMP_HEIGHT, BALL_R } from '../src/ball/physics.js';

const seeded = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

test('drs: tracking an lbw: hitting, umpire\'s call and missing', () => {
  assert.equal(trackLbw({ pitchX: 0, projX: 0, projY: 0.3 }).wickets, 'hitting');
  assert.equal(trackLbw({ pitchX: 0, projX: STUMP_HALF_WIDTH + BALL_R * 0.5, projY: 0.3 }).wickets, "umpire's call");
  assert.equal(trackLbw({ pitchX: 0, projX: STUMP_HALF_WIDTH + 0.3, projY: 0.3 }).wickets, 'missing');
  assert.equal(trackLbw({ pitchX: 0, projX: 0, projY: STUMP_HEIGHT + 0.05 }).wickets, "umpire's call");
  assert.equal(trackLbw({ pitchX: 0, projX: 0, projY: STUMP_HEIGHT + 0.4 }).wickets, 'missing');
});
test('drs: a ball pitched outside leg is never out, whatever it hits', () => {
  const t = trackLbw({ pitchX: PITCH_LEG_LIMIT - 0.05, projX: 0, projY: 0.3 });
  assert.equal(t.pitching, 'outside leg'); assert.equal(t.truthOut, false); assert.equal(t.umpiresCall, false);
});
test('drs: truth is out only when pitching is in line and the ball is hitting', () => {
  assert.equal(trackLbw({ pitchX: 0, projX: 0.05, projY: 0.4 }).truthOut, true);
  assert.equal(trackLbw({ pitchX: 0, projX: 0.2, projY: 0.4 }).truthOut, false);
  assert.equal(trackLbw({ pitchX: 0, projX: 0.2, projY: 0.4 }).umpiresCall, true);
});
test('drs: the on-field umpire is mostly right and sometimes wrong close to the edge', () => {
  const rnd = seeded(5);
  const rate = (t) => { let n = 0; for (let i = 0; i < 2000; i++) if (umpireLbw(t, rnd)) n++; return n / 2000; };
  assert.ok(rate({ pitchX: 0, projX: 0, projY: 0.3 }) > 0.97, 'dead centre is given');
  assert.ok(rate({ pitchX: 0, projX: 0.6, projY: 0.3 }) < 0.01, 'well wide is not');
  const edge = rate({ pitchX: 0, projX: 0.24, projY: 0.3 });
  assert.ok(edge > 0.2 && edge < 0.85, `an edge-of-stumps ball is a coin toss, got ${edge}`);
  assert.ok(rate({ pitchX: PITCH_LEG_LIMIT - 0.5, projX: 0, projY: 0.3 }) < 0.01, 'pitched well outside leg');
});
test('drs: review result: overturned, stands, umpire\'s call keeps the review', () => {
  const hit = trackLbw({ pitchX: 0, projX: 0, projY: 0.3 }), miss = trackLbw({ pitchX: 0, projX: 0.5, projY: 0.3 }), call = trackLbw({ pitchX: 0, projX: 0.2, projY: 0.3 });
  assert.deepEqual(reviewResult({ onFieldOut: true, track: miss }), { result: 'overturned', umpiresCall: false, keeps: true, out: false });
  assert.deepEqual(reviewResult({ onFieldOut: false, track: hit }), { result: 'overturned', umpiresCall: false, keeps: true, out: true });
  assert.deepEqual(reviewResult({ onFieldOut: true, track: hit }), { result: 'stands', umpiresCall: false, keeps: false, out: true });
  assert.deepEqual(reviewResult({ onFieldOut: false, track: miss }), { result: 'stands', umpiresCall: false, keeps: false, out: false });
  assert.deepEqual(reviewResult({ onFieldOut: true, track: call }), { result: 'stands', umpiresCall: true, keeps: true, out: true });
  assert.deepEqual(reviewResult({ onFieldOut: false, track: call }), { result: 'stands', umpiresCall: true, keeps: true, out: false });
});
test('drs: edges: a real nick is mostly heard, a close miss is rarely given', () => {
  const rnd = seeded(11);
  let heard = 0, fooled = 0, farFooled = 0;
  for (let i = 0; i < 4000; i++) { if (umpireEdge({ edge: true }, rnd)) heard++; if (umpireEdge({ edge: false, close: true }, rnd)) fooled++; if (umpireEdge({ edge: false, close: false }, rnd)) farFooled++; }
  assert.ok(heard / 4000 > 0.88 && heard / 4000 < 0.96);
  assert.ok(fooled / 4000 > 0.02 && fooled / 4000 < 0.09);
  assert.equal(farFooled, 0);
  assert.equal(reviewResult({ onFieldOut: false, track: trackEdge({ edge: true }) }).out, true);
  assert.equal(reviewResult({ onFieldOut: true, track: trackEdge({ edge: false }) }).out, false);
});
test('drs: the edge trace spikes only for an edge', () => {
  const e = edgeTrace(true, 3), n = edgeTrace(false, 3);
  const peak = (t) => Math.max(...t.samples.slice(t.at, t.at + 9).map(Math.abs));
  assert.ok(peak(e) > 0.5); assert.ok(peak(n) < 0.2);
  assert.deepEqual(edgeTrace(true, 3), e, 'stable for a seed');
});
test('drs: reviews are one per innings per side', () => {
  assert.deepEqual(freshReviews(), { bat: 1, field: 1 });
  assert.equal(normalizeDrs('off'), 'off'); assert.equal(normalizeDrs('whatever'), 'on');
});
test('drs: the user is offered a review on an out, and on a close pad ball given not out, not on a clear miss', () => {
  const near = trackLbw({ pitchX: 0, projX: 0.3, projY: 0.3 }), far = trackLbw({ pitchX: 0, projX: 0.9, projY: 0.3 });
  assert.equal(offerReview({ onFieldOut: true, track: far }), true);
  assert.equal(offerReview({ onFieldOut: false, track: near }), true);
  assert.equal(offerReview({ onFieldOut: false, track: far }), false);
  assert.equal(offerReview({ onFieldOut: false, track: trackEdge({ edge: false }) }), false);
  assert.equal(offerReview({ onFieldOut: false, track: trackEdge({ edge: true }) }), true);
});
test('drs: the AI usually reviews a wrong decision, rarely a right one, and never with none left', () => {
  const wrong = trackLbw({ pitchX: 0, projX: 0.7, projY: 0.3 }), right = trackLbw({ pitchX: 0, projX: 0, projY: 0.3 });
  for (const d of ['easy', 'medium', 'hard']) {
    const rnd = seeded(2); let w = 0, r = 0;
    for (let i = 0; i < 2000; i++) { if (aiReviews({ onFieldOut: true, track: wrong, left: 1, difficulty: d }, rnd)) w++; if (aiReviews({ onFieldOut: true, track: right, left: 1, difficulty: d }, rnd)) r++; }
    assert.ok(w / 2000 > 0.7, `${d} wrong ${w / 2000}`); assert.ok(r / 2000 < 0.12, `${d} right ${r / 2000}`);
  }
  assert.equal(aiReviews({ onFieldOut: true, track: wrong, left: 0 }, seeded(1)), false);
  const hard = (u) => { const rnd = seeded(8); let n = 0; for (let i = 0; i < 3000; i++) if (aiReviews({ onFieldOut: true, track: right, left: 1, difficulty: 'hard', urgency: u }, rnd)) n++; return n; };
  assert.ok(hard(1) > hard(0), 'urgency makes it braver');
});
test('drs: verdict text', () => {
  const ov = { result: 'overturned', umpiresCall: false, keeps: true, out: false };
  assert.equal(verdictText({ onFieldOut: true, res: ov, kind: 'lbw' }).head, 'NOT OUT');
  assert.equal(verdictText({ onFieldOut: true, res: { result: 'stands', umpiresCall: true, keeps: true, out: true }, kind: 'lbw' }).head, "UMPIRE'S CALL");
  assert.equal(verdictText({ onFieldOut: false, res: { ...ov, out: true }, kind: 'edge' }).sub, 'Decision overturned: caught behind');
});
