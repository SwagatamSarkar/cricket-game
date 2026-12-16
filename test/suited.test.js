import test from 'node:test';
import assert from 'node:assert/strict';
import { suitedShots, suitedText } from '../src/batting/suited.js';

const text = (o, hand) => suitedText(suitedShots(o), hand);

test('the line picks the key and the length picks the shot', () => {
  assert.equal(text({ pitchLen: 2.5, ballY: 0.4, ballX: 1.0 }), 'Suited: cover drive (D)');
  assert.equal(text({ pitchLen: 2.5, ballY: 0.4, ballX: 0.2 }), 'Suited: flick off the pads (A)');
  assert.equal(text({ pitchLen: 2.5, ballY: 0.4, ballX: 0.6 }), 'Suited: straight drive (no A/D)');
  assert.equal(text({ pitchLen: 7.5, ballY: 1.0, ballX: 1.0 }), 'Suited: square cut (D)');
  assert.equal(text({ pitchLen: 7.5, ballY: 1.2, ballX: 0.4 }), 'Suited: pull (no A/D)');
});
test('a ball with no good attacking shot is defended, or left when wide', () => {
  assert.equal(text({ pitchLen: 1.2, ballY: 0.2, ballX: 0.5 }), 'Suited: defend (S)');
  assert.equal(text({ pitchLen: 4.8, ballY: 0.7, ballX: 0.5 }), 'Suited: defend (S)');
  assert.equal(text({ pitchLen: 2.5, ballY: 0.6, ballX: 1.4 }), 'Suited: square drive (D)'); // v8.23
  assert.equal(text({ pitchLen: 5.4, ballY: 0.7, ballX: 1.4 }), 'Suited: square cut (D)');
});
test('spin offers stepping down to a full or good ball', () => {
  assert.equal(text({ pitchLen: 4.8, ballY: 0.6, ballX: 0.5, spin: true }), 'Suited: straight drive (no A/D) or step down (Shift)');
});
test('a left-hander has the keys mirrored', () => {
  assert.equal(text({ pitchLen: 2.5, ballY: 0.4, ballX: 1.0 }, -1), 'Suited: cover drive (A)');
});
test('a full toss gets no advice', () => {
  assert.equal(text({ pitchLen: null }), '');
});
