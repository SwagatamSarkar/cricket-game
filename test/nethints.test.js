import test from 'node:test';
import assert from 'node:assert/strict';
import { NetCoach, hintsEnabled } from '../src/modes/nethints.js';

test('nets coach: early and late swings get a timing tip, good timing none', () => {
  const c = new NetCoach();
  assert.match(c.bat({ t: -0.8 }).text, /early/);
  assert.match(c.bat({ t: 0.9 }).text, /late/);
  assert.match(c.bat({ missSide: -1 }).text, /early/);
  assert.equal(c.bat({ t: 0.1 }), null);
});
test('nets coach: footwork tip names the right foot for the length', () => {
  const c = new NetCoach();
  const full = c.bat({ t: 0, pitchLen: 2.5, fit: -0.6 });
  assert.equal(full.topic, 'foot'); assert.match(full.text, /full ball.*forward/i);
  const short = c.bat({ t: 0, pitchLen: 7.5, fit: -0.6 });
  assert.match(short.text, /short ball.*back/i);
  assert.equal(c.bat({ t: 0, pitchLen: 2.5, fit: 0.5 }), null);
});
test('nets coach: aim tip only when you aim away from a wide or pad ball', () => {
  const c = new NetCoach();
  assert.equal(c.bat({ t: 0, ballX: 1.2, aim: -1 }).topic, 'aim');
  assert.equal(c.bat({ t: 0, ballX: 1.2, aim: 1 }), null);
  assert.equal(c.bat({ t: 0, ballX: 1.2, aim: 0 }), null);
  assert.match(c.bat({ t: 0, ballX: -0.5, aim: 1 }).text, /leg/);
});
test('nets coach: three good in a row silence a topic; two slips bring it back', () => {
  const c = new NetCoach();
  for (let i = 0; i < 3; i++) assert.equal(c.bat({ t: 0 }), null);
  assert.ok(c.quiet('timing'));
  assert.equal(c.bat({ t: -0.9 }), null);          // one slip: still quiet
  assert.match(c.bat({ t: -0.9 }).text, /early/);  // second slip: back
  assert.ok(!c.quiet('timing'));
});
test('nets coach: bowling tips (release, length vs the batter, line)', () => {
  const c = new NetCoach();
  assert.equal(c.bowl({ grade: 'poor' }).topic, 'release');
  assert.equal(c.bowl({ grade: 'good', length: 'good', weak: { kind: 'weak', area: 'front' } }).topic, 'length');
  assert.equal(c.bowl({ grade: 'good', length: 'full', weak: { kind: 'weak', area: 'front' } }), null);
  assert.equal(new NetCoach().bowl({ grade: 'good', line: 'leg' }).topic, 'line');
});
test('nets coach: the switch reads safely', () => {
  assert.equal(hintsEnabled(null), true); assert.equal(hintsEnabled('off'), false); assert.equal(hintsEnabled('on'), true);
});
