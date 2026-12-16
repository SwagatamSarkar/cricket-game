import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyShot, SHOT_LABEL, LATE_CUT_AT } from '../src/batting/shots.js';
import { computeShot, CONTACT_Z, LOFT_CARRY } from '../src/ball/physics.js';
import { SHOT_POSES } from '../src/players/animation.js';
import { FORCE_SHOTS } from '../src/modes/practice.js';
import { releaseGrade, noBallChance, resolveRelease } from '../src/bowling/bowlmeter.js';
import { userDelivery } from '../src/match/match.js';

const carry = (shot) => {
  const [vx, vy, vz] = shot.vel; const b = { x: 0, y: 1, z: CONTACT_Z, vx, vy, vz }; const dt = 0.005;
  for (let t = 0; t < 10; t += dt) { b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.1 && b.vy < 0) break; }
  return Math.hypot(b.x, b.z - 10);
};
const BOUNDARY = 62;

test('a lofted drive is a six only when it is timed well', () => {
  assert.ok(LOFT_CARRY < 1);
  for (const [name, args] of [['pace', { ballSpeed: 30, pitchLen: 3, ballY: 0.8 }], ['spin', { ballSpeed: 18, pitchLen: 3.5, ballY: 0.8, spin: true }]]) {
    const at = (t) => carry(computeShot({ t, aim: 0, loft: true, ...args }));
    assert.ok(at(0.4) < BOUNDARY, `${name}: timing 0.4 off carried ${at(0.4)}`);
    assert.ok(at(-0.4) < BOUNDARY, `${name}: timing -0.4 carried ${at(-0.4)}`);
  }
  assert.ok(carry(computeShot({ t: 0, aim: 0, loft: true, ballSpeed: 30, pitchLen: 3, ballY: 0.8 })) > BOUNDARY, 'a clean one still clears the rope');
  const old = computeShot({ t: 0.3, aim: 0, loft: true, ballSpeed: 30, pitchLen: 3, ballY: 0.8, v8off: { loftcarry: true } });
  assert.ok(carry(old) > BOUNDARY, 'V8OFF=loftcarry restores the old carry');
});

test('a poor release costs more and risks no-balls and wides; a good one is unchanged', () => {
  assert.equal(releaseGrade(0.72).wide, 0);
  assert.ok(releaseGrade(0.0).errMul >= 2.5 && releaseGrade(0.0).wide > 0.05);
  assert.ok(releaseGrade(0.0).errMul > releaseGrade(0.0, 'medium', true).errMul);
  assert.ok(noBallChance({ pace: 'fast', grade: 'poor', late: true }) > noBallChance({ pace: 'fast', grade: 'poor', late: true, legacy: true }));
  assert.ok(noBallChance({ pace: 'fast', grade: 'poor', late: true }) <= 0.4);
  assert.equal(resolveRelease({ pos: 0.0, rnd: () => 0.5 }).wideAdd, releaseGrade(0.0).wide);
  const wides = (wideAdd) => { let n = 0, i = 0; const r = () => ((i = (i * 7919 + 104729) % 100003) / 100003); for (let k = 0; k < 4000; k++) if (userDelivery({ profile: { lineSpread: 1.2, wideChance: 0.03 }, errMul: 1, wideAdd, rnd: r }).wide) n++; return n / 4000; };
  assert.ok(wides(0.11) > wides(0) + 0.08);
});

test('the late cut is reachable and the new shots are chosen by the ball and the keys', () => {
  const short = { pitchLen: 7.4, ballY: 0.9, ballX: 1.0, aim: 1 };
  assert.equal(classifyShot({ ...short, t: LATE_CUT_AT + 0.05 }), 'lateCut');
  assert.equal(classifyShot({ ...short, t: 0.1 }), 'cut');
  assert.equal(classifyShot({ ...short, t: 0.3, legacy: true }), 'cut');
  const pads = { pitchLen: 3, ballY: 0.7, ballX: 0.1, aim: -1 };
  assert.equal(classifyShot({ ...pads, t: 0 }), 'flick');
  assert.equal(classifyShot({ ...pads, t: 0.4 }), 'glance');
  assert.equal(classifyShot({ pitchLen: 3, ballY: 0.7, ballX: 1.4, aim: 1 }), 'squareDrive');
  assert.equal(classifyShot({ pitchLen: 5.5, ballY: 0.8, ballX: 0.5 }), 'punch');
  assert.equal(classifyShot({ pitchLen: 5.5, ballY: 0.8, ballX: 0.9, aim: 1 }), 'punch');
  assert.equal(classifyShot({ pitchLen: 1.2, ballY: 0.4, ballX: 0.4, loft: true, ballSpeed: 30 }), 'scoop');
  assert.equal(classifyShot({ pitchLen: 1.2, ballY: 0.4, ballX: 0.4, loft: true, ballSpeed: 18 }), 'lofted');
  assert.equal(classifyShot({ pitchLen: 5.5, ballY: 0.8, ballX: 0.5, legacy: true }), 'drive');
});

test('new shots go where they should and have a label, a pose and a place in the nets picker', () => {
  const deg = (v) => (Math.atan2(v[0], -v[2]) * 180) / Math.PI;
  const g = computeShot({ t: 0.5, aim: -1, ballX: 0.1, pitchLen: 3, ballY: 0.7 });
  assert.equal(g.type, 'glance'); assert.ok(deg(g.vel) < -95, `glance ${deg(g.vel)}`);
  const sd = computeShot({ t: 0, aim: 1, ballX: 1.4, pitchLen: 3, ballY: 0.7 });
  assert.equal(sd.type, 'squareDrive'); assert.ok(deg(sd.vel) > 45 && deg(sd.vel) < 90);
  const pu = computeShot({ t: 0, aim: 0, ballX: 0.5, pitchLen: 5.5, ballY: 0.8 });
  assert.equal(pu.type, 'punch'); assert.equal(pu.foot, 'back');
  const sc = computeShot({ t: 0, aim: 0, loft: true, ballSpeed: 30, ballX: 0.4, pitchLen: 1.2, ballY: 0.4 });
  assert.equal(sc.type, 'scoop'); assert.ok(deg(sc.vel) < -120 || deg(sc.vel) > 120);
  for (const t of ['glance', 'squareDrive', 'punch', 'scoop']) { assert.ok(SHOT_LABEL[t], t); assert.ok(SHOT_POSES[t], t); assert.ok(FORCE_SHOTS.includes(t), t); }
});

test('AI placement error spreads shots and V8OFF=placement removes it', () => {
  const run = (o) => { let i = 0; const r = () => ((i = (i * 7919 + 104729) % 100003) / 100003); return computeShot({ t: 0, aim: 1, ballX: 0.5, pitchLen: 3, ballY: 0.7, rnd: r, ...o }).thetaDeg; };
  assert.notEqual(run({ placeSd: 7 }), run({}));
  assert.equal(run({ placeSd: 7, v8off: { placement: true } }), run({}));
});

test('the settings guide covers every shot the keys can play', async () => {
  const { SHOT_GUIDE, guideRows } = await import('../src/batting/shotguide.js');
  const types = SHOT_GUIDE.map((g) => g.type);
  for (const t of Object.keys(SHOT_LABEL)) if (t !== 'edge') assert.ok(types.includes(t), `guide missing ${t}`);
  assert.equal(new Set(types).size, types.length);
  for (const g of guideRows()) { assert.ok(g.label && g.keys && g.foot && g.ball && g.tip, g.type); }
});

test('a leg-side shot at a back-of-a-length spinner is a back-foot shot that stays down', async () => {
  const { footOf } = await import('../src/batting/batting.js');
  for (const t of ['flick', 'glance', 'onDrive']) { assert.equal(footOf({ type: t, band: 'length' }), 'back', t); assert.equal(footOf({ type: t, band: 'full' }), 'front', t); }
  assert.equal(footOf({ type: 'flick', band: 'length', legacy: true }), 'front');
  const args = { aim: -1, ballSpeed: 18, pitchLen: 5.5, ballX: 0, ballY: 1.0, spin: true };
  const apex = (s) => { const [vx, vy, vz] = s.vel; return 1 + (vy * vy) / (2 * 9.8); };
  const now = computeShot({ t: 0, ...args }), old = computeShot({ t: 0, ...args, v8off: { newshots: true } });
  assert.ok(apex(now) < 2.0, `apex ${apex(now)}`);
  assert.ok(apex(old) > 2.0, 'the old front-foot flick rose into a short leg\'s reach');
});

test('a short, quick, rising ball is harder to hit than a slow or full one; V8OFF=menace removes it', async () => {
  const { shortMenace, battingFit } = await import('../src/batting/batting.js');
  assert.equal(shortMenace({ band: 'full', ballSpeed: 33, ballY: 1.3 }), 0);
  assert.equal(shortMenace({ band: 'short', ballSpeed: 17, ballY: 1.3 }), 0, 'a short ball from a spinner is not a threat');
  assert.ok(shortMenace({ band: 'short', ballSpeed: 31, ballY: 1.2 }) > 0.6);
  assert.ok(shortMenace({ band: 'short', ballSpeed: 31, ballY: 1.2 }) > shortMenace({ band: 'short', ballSpeed: 25, ballY: 0.9 }));
  assert.ok(shortMenace({ band: 'length', ballSpeed: 31, ballY: 1.2 }) < shortMenace({ band: 'short', ballSpeed: 31, ballY: 1.2 }));
  const a = { type: 'pull', pitchLen: 7.5, ballSpeed: 31, ballY: 1.2 };
  const on = battingFit(a), off = battingFit({ ...a, noMenace: true });
  assert.ok(on.mishitAt < off.mishitAt && on.edgeMul > off.edgeMul && on.qMul < off.qMul && on.speedMul < off.speedMul);
  const full = { type: 'drive', pitchLen: 3, ballSpeed: 31, ballY: 0.8 };
  assert.equal(battingFit(full).mishitAt, battingFit({ ...full, noMenace: true }).mishitAt);
});
