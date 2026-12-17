// v8.36: the Casual touch shot table (pure) and the flags it feeds to the unchanged classifyShot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { touchFlags, TAP_ASSIST, ASSIST_FROM } from '../src/batting/touchshot.js';
import { classifyShot } from '../src/batting/shots.js';

const tap = { kind: 'tap', side: 0, loft: false, defend: false };
const sw = (side, loft = false, defend = false) => ({ kind: 'swipe', side, loft, defend });

test('a tap is aim 0, no loft, no defend, no advance', () => {
  assert.deepEqual(touchFlags({ gesture: tap }), { aim: 0, loft: false, defend: false, advance: false });
});
test('swipe sides set aim in screen terms (right = +1 like D, left = -1 like A)', () => {
  assert.equal(touchFlags({ gesture: sw(1) }).aim, 1);
  assert.equal(touchFlags({ gesture: sw(-1) }).aim, -1);
  assert.equal(touchFlags({ gesture: sw(0) }).aim, 0);
});
test('an upward swipe lofts, alone or with a side; a tap never lofts', () => {
  assert.deepEqual(touchFlags({ gesture: sw(0, true) }), { aim: 0, loft: true, defend: false, advance: false });
  assert.deepEqual(touchFlags({ gesture: sw(1, true) }), { aim: 1, loft: true, defend: false, advance: false });
  assert.equal(touchFlags({ gesture: { ...tap, loft: true } }).loft, false);
});
test('defend wins over everything, as in classifyShot', () => {
  assert.deepEqual(touchFlags({ gesture: { ...tap, defend: true } }), { aim: 0, loft: false, defend: true, advance: false });
  assert.deepEqual(touchFlags({ gesture: sw(1, true, true) }), { aim: 0, loft: false, defend: true, advance: false });
});
test('advance is never set in Casual', () => {
  for (const g of [tap, sw(1), sw(-1, true), { ...tap, defend: true }]) assert.equal(touchFlags({ gesture: g }).advance, false);
});
test('missing or odd input gives a plain tap', () => {
  assert.deepEqual(touchFlags(), { aim: 0, loft: false, defend: false, advance: false });
  assert.deepEqual(touchFlags({ gesture: { kind: 'swipe', side: 7 } }), { aim: 0, loft: false, defend: false, advance: false });
});
test('the tap assist is off by default and, when on, drives only a wide ball on a tap', () => {
  assert.equal(TAP_ASSIST, false);
  const wide = { ballX: ASSIST_FROM + 0.2 }, straight = { ballX: 0.4 };
  assert.equal(touchFlags({ gesture: tap, ball: wide }).aim, 0);
  assert.equal(touchFlags({ gesture: tap, ball: wide, assist: true }).aim, 1);
  assert.equal(touchFlags({ gesture: tap, ball: straight, assist: true }).aim, 0);
  assert.equal(touchFlags({ gesture: sw(-1), ball: wide, assist: true }).aim, -1);
});

// The table the design lists: tap on each line x length, run through the real classifyShot. (aim 0, batter-relative; ballX + = off side.)
const lines = { wide: 1.4, off: 0.85, straight: 0.4, leg: 0.1, pads: -0.2 };
const lengths = { full: { pitchLen: 1.5, ballY: 0.4 }, good: { pitchLen: 4, ballY: 0.7 }, short: { pitchLen: 7, ballY: 1.0 } };
test('tap table: each line x length picks a real shot, and short balls are never a front-foot drive', () => {
  for (const [ln, ballX] of Object.entries(lines)) {
    for (const [lg, L] of Object.entries(lengths)) {
      const f = touchFlags({ gesture: tap });
      const shot = classifyShot({ ...L, ballX, loft: f.loft, defend: f.defend, aim: f.aim, spin: false, ballSpeed: 28 });
      assert.equal(typeof shot, 'string', `${ln} ${lg}`);
      if (lg === 'short') assert.ok(['cut', 'lateCut', 'pull', 'hook', 'upperCut'].includes(shot), `${ln} short gave ${shot}`);
    }
  }
  assert.equal(classifyShot({ ...lengths.good, ballX: lines.wide, aim: 0, ballSpeed: 28 }), 'squareDrive'); // a wide ball of good length is square-driven by itself
  assert.equal(classifyShot({ ...lengths.short, ballX: lines.wide, aim: 0, ballSpeed: 28 }), 'cut');
  // design section 1 says a tap on the pads is flicked; classifyShot only flicks with the leg-side aim, so a plain tap drives it (flagged in HANDOFF; the assist row is the fix if hand-play wants it)
  assert.equal(classifyShot({ ...lengths.good, ballX: lines.pads, aim: 0, ballSpeed: 28 }), 'drive');
  assert.equal(classifyShot({ ...lengths.good, ballX: lines.pads, aim: -1, ballSpeed: 28 }), 'flick');
  assert.equal(classifyShot({ ...lengths.full, ballX: lines.straight, aim: 0, ballSpeed: 28 }), 'drive');
});
test('swipe sides override: a leg swipe at a straight ball is on the leg side, an off swipe on the off side', () => {
  const ball = { ...lengths.good, ballX: lines.straight, ballSpeed: 28 };
  const left = touchFlags({ gesture: sw(-1) }), right = touchFlags({ gesture: sw(1) });
  assert.ok(['flick', 'onDrive', 'glance'].includes(classifyShot({ ...ball, aim: left.aim })));
  assert.ok(['cover', 'punch', 'cut', 'squareDrive', 'lateCut'].includes(classifyShot({ ...ball, aim: right.aim })));
});
test('loft and defend reach classifyShot', () => {
  const ball = { pitchLen: 3, ballY: 0.5, ballX: lines.straight, ballSpeed: 28 };
  const lo = touchFlags({ gesture: sw(0, true) });
  assert.equal(classifyShot({ ...ball, loft: lo.loft, aim: lo.aim }), 'lofted');
  const d = touchFlags({ gesture: { ...tap, defend: true } });
  assert.equal(classifyShot({ ...ball, defend: d.defend, aim: d.aim }), 'defence');
});
