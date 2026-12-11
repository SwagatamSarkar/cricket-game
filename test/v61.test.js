import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDelivery, stepBall, BAT_Z, computeShot } from '../src/physics.js';
import { bowlerProfile } from '../src/teams.js';
import { userDelivery, LINES, LENGTHS, LINE_X, LENGTH_RANGE } from '../src/match.js';
import { PACES, releaseGrade, paceOf, resolveRelease } from '../src/bowlmeter.js';
import { gradeTiming } from '../src/timing.js';
import {
  MARKER_LEAD, markerEnabled, normalizeMarker, predictBounce, markerFade, timeToBounce, bowlSpread, aimPoint, pitchReport,
} from '../src/landing.js';
import {
  TIERS, TIER_T, LIMITS, connectTier, connectProfile, RELEASE_TIERS, releaseProfile, bounceProfile, wicketProfile,
  scaleProfile, framesSlow, FxClock,
} from '../src/connect.js';

const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- setting
test('landing marker setting: Auto is Easy only, On and Off override, junk falls back to Auto', () => {
  assert.equal(markerEnabled('auto', 'easy'), true);
  assert.equal(markerEnabled('auto', 'medium'), false);
  assert.equal(markerEnabled('auto', 'hard'), false);
  for (const d of ['easy', 'medium', 'hard']) {
    assert.equal(markerEnabled('on', d), true);
    assert.equal(markerEnabled('off', d), false);
  }
  assert.equal(normalizeMarker('banana'), 'auto');
  assert.equal(normalizeMarker(undefined), 'auto');
  assert.equal(markerEnabled(undefined, 'easy'), true);
});

// ---------------------------------------------------------------- bounce prediction
// Run the game's own stepper at a different step size and find the first pitch bounce.
function simulateBounce(d, dt) {
  const [x, y, z] = d.pos; const [vx, vy, vz] = d.vel;
  const b = { x, y, z, vx, vy, vz, bounces: 0, onPitch: true, ax: d.ax, turn: d.turn, pitchX: d.pitchX };
  let t = 0;
  for (let i = 0; i < 6000; i++) { const hit = stepBall(b, dt); t += dt; if (hit) return { x: b.x, z: b.z, t }; }
  return null;
}

test('predictBounce matches the simulated first bounce across speed, length, line, swing and turn', () => {
  const rnd = seeded(7);
  for (let i = 0; i < 300; i++) {
    const d = makeDelivery({
      speed: 14 + 18 * rnd(), length: 0.9 + 7.4 * rnd(), line: (rnd() - 0.5) * 2.4,
      swing: (rnd() - 0.5) * 5, turn: (rnd() - 0.5) * 6,
    });
    const p = predictBounce(d);
    const s = simulateBounce(d, 1 / 1000);
    assert.ok(p && s, 'both find a bounce');
    assert.ok(Math.abs(p.x - s.x) < 0.04, `x ${p.x} vs ${s.x}`);
    assert.ok(Math.abs(p.z - s.z) < 0.12, `z ${p.z} vs ${s.z}`);
    assert.ok(Math.abs(p.t - s.t) < 0.012, `t ${p.t} vs ${s.t}`);
  }
});

test('predictBounce lands where the delivery was aimed (length from the stumps, pitchX)', () => {
  for (const length of [1.2, 3, 4.5, 7.5]) {
    const d = makeDelivery({ speed: 25, length, line: 0.2, swing: 1.5, turn: 1 });
    const p = predictBounce(d);
    assert.ok(Math.abs(p.length - length) < 0.25, `${p.length} vs ${length}`);
    assert.ok(Math.abs(p.x - d.pitchX) < 0.05);
    assert.ok(p.t > 0 && p.t < 2);
  }
});

test('markerFade: hidden before the lead and from the bounce, fades in and shrinks in between', () => {
  assert.equal(markerFade(MARKER_LEAD + 0.5).visible, false);
  assert.equal(markerFade(0).visible, false);
  assert.equal(markerFade(-1).visible, false);
  assert.equal(markerFade(NaN).visible, false);
  const a = markerFade(MARKER_LEAD - 0.05), b = markerFade(1.0), c = markerFade(0.5), e = markerFade(0.02);
  assert.ok(a.visible && a.alpha > 0 && a.alpha < 1, 'just appearing');
  assert.equal(b.alpha, 1);
  assert.ok(a.scale > b.scale && b.scale > c.scale && c.scale > e.scale, 'shrinks toward the landing point');
  assert.ok(e.scale >= 0.35 - 1e-9 && a.scale <= 1.7);
});

test('timeToBounce counts the run-up, then the flight, and ends at the bounce', () => {
  assert.ok(Math.abs(timeToBounce({ state: 'runup', stateTime: 0.4, runupTime: 1.1, bounceT: 0.6 }) - 1.3) < 1e-9);
  assert.ok(Math.abs(timeToBounce({ state: 'bowling', releaseT: 0.25, bounceT: 0.6 }) - 0.35) < 1e-9);
  assert.equal(timeToBounce({ state: 'bowling', releaseT: 0.25, bounceT: 0.6, bounces: 1 }), -1);
  assert.equal(timeToBounce({ state: 'hit', bounceT: 0.6 }), -1);
  assert.equal(timeToBounce({ state: 'runup', bounceT: undefined }), -1);
});

test('a typical delivery shows the marker for the whole 1.5 s lead (run-up plus flight)', () => {
  const d = makeDelivery({ speed: 24, length: 4.5, line: 0 });
  const p = predictBounce(d);
  const total = 1.1 + p.t;
  assert.ok(total > MARKER_LEAD, `run-up + flight ${total.toFixed(2)} s`);
  // 1.5 s before the bounce the ring is just starting; at the bounce it is gone
  assert.equal(markerFade(timeToBounce({ state: 'runup', stateTime: total - MARKER_LEAD - 0.01, runupTime: 1.1, bounceT: p.t })).visible, false);
  assert.equal(markerFade(timeToBounce({ state: 'runup', stateTime: total - MARKER_LEAD + 0.05, runupTime: 1.1, bounceT: p.t })).visible, true);
});

// ---------------------------------------------------------------- bowling aids
const PROFILE = (bowl) => bowlerProfile({ bowl, type: 'pace' }, () => 0.5);

test('bowlSpread contains every ordinary (non-wide) delivery userDelivery can produce', () => {
  const rnd = seeded(11);
  for (const bowl of [40, 70, 95]) for (const difficulty of ['easy', 'medium', 'hard']) for (const length of LENGTHS) for (const errMul of [0.55, 1, 1.8]) {
    const profile = PROFILE(bowl);
    const sp = bowlSpread({ profile, difficulty, errMul, length });
    for (let i = 0; i < 200; i++) {
      const ud = userDelivery({ profile, line: 'middle', length, difficulty, errMul, rnd });
      if (ud.wide) continue;
      assert.ok(Math.abs(ud.line - LINE_X.middle) <= sp.wx + 1e-9, `line ${ud.line} vs ${sp.wx}`);
      const [lo, hi] = LENGTH_RANGE[length];
      const mid = (lo + hi) / 2;
      assert.ok(Math.abs(ud.length - mid) <= sp.wz + 1e-9 || ud.length === 0.7 || ud.length === 8.6, `len ${ud.length} vs ${mid}+-${sp.wz}`);
    }
  }
});

test('bowlSpread shrinks with a better release and a better bowler, and grows on harder levels', () => {
  const pr = PROFILE(70);
  const at = (errMul, difficulty = 'medium', profile = pr) => bowlSpread({ profile, difficulty, errMul, length: 'good' });
  assert.ok(at(0.55).wx < at(1).wx && at(1).wx < at(1.8).wx);
  assert.ok(at(0.55).wz < at(1.8).wz);
  assert.ok(bowlSpread({ profile: PROFILE(95), errMul: 1 }).wx < bowlSpread({ profile: PROFILE(40), errMul: 1 }).wx);
  assert.ok(at(1, 'easy').wx < at(1, 'medium').wx && at(1, 'medium').wx < at(1, 'hard').wx);
  // the release meter's grades feed it: perfect is tighter than poor
  const tight = at(releaseGrade(0.72, 'medium').errMul * paceOf('medium').err);
  const loose = at(releaseGrade(0.05, 'medium').errMul * paceOf('medium').err);
  assert.ok(tight.wx < loose.wx);
  assert.deepEqual(bowlSpread(), bowlSpread({})); // defaults work
});

test('aimPoint is the centre of the length band on the chosen line', () => {
  for (const line of LINES) for (const length of LENGTHS) {
    const a = aimPoint(line, length), [lo, hi] = LENGTH_RANGE[length];
    assert.equal(a.x, LINE_X[line]);
    assert.ok(Math.abs(a.z - (BAT_Z - (lo + hi) / 2)) < 1e-9);
  }
});

test('pitchReport: distance, direction words and tone', () => {
  const t = { x: 0, z: 5 };
  assert.equal(pitchReport({ target: t, pitched: { x: 0.05, z: 5.1 } }).label, 'On target');
  const fuller = pitchReport({ target: t, pitched: { x: 0, z: 5.8 } });
  assert.ok(/fuller/.test(fuller.label) && /0\.8 m/.test(fuller.label), fuller.label);
  const shortOff = pitchReport({ target: t, pitched: { x: 0.6, z: 4.2 } });
  assert.ok(/shorter/.test(shortOff.label) && /off side/.test(shortOff.label), shortOff.label);
  assert.ok(/leg side/.test(pitchReport({ target: t, pitched: { x: -0.7, z: 5 } }).label));
  assert.equal(pitchReport({ target: t, pitched: { x: 0.1, z: 5.2 } }).tone, 'great');
  assert.equal(pitchReport({ target: t, pitched: { x: 0.6, z: 5.3 } }).tone, 'good');
  assert.equal(pitchReport({ target: t, pitched: { x: 2, z: 7 } }).tone, 'bad');
  const r = pitchReport({ target: t, pitched: { x: 0.3, z: 5.4 } });
  assert.ok(Math.abs(r.dist - 0.5) < 1e-9);
});

// ---------------------------------------------------------------- connect tiers
test('connectTier maps timing onto four tiers and matches gradeTiming', () => {
  assert.equal(connectTier({ t: 0 }), 'perfect');
  assert.equal(connectTier({ t: TIER_T.perfect - 0.01 }), 'perfect');
  assert.equal(connectTier({ t: -(TIER_T.perfect + 0.01) }), 'great');
  assert.equal(connectTier({ t: TIER_T.great - 0.01 }), 'great');
  assert.equal(connectTier({ t: 0.7 }), 'good');
  assert.equal(connectTier({ t: 0, edge: true }), 'edge');
  assert.equal(connectTier({ t: 0, mishit: true }), 'edge');
  assert.equal(connectTier({ t: NaN }), 'good');
  assert.equal(connectTier(), 'perfect');
  // same cut-offs as the on-screen label
  for (const t of [0, 0.1, 0.19, 0.2, 0.3, 0.49, 0.5, 0.8, -0.1, -0.4, -0.8]) {
    const tone = gradeTiming(t).tone, tier = connectTier({ t });
    if (tone === 'great') assert.equal(tier, 'perfect');
    if (tone === 'good') assert.equal(tier, 'great');
    if (tone === 'ok') assert.equal(tier, 'good');
  }
});

const SHOTS = [
  { type: 'drive', vel: [3, 5, -20] }, { type: 'drive', vel: [3, 12, -30] }, { type: 'pull', vel: [-8, 6, -33] },
  { type: 'defence', vel: [0.5, 0.5, -3] }, {}, { type: 'edge', vel: [1, 3, -8] },
];
const KEYS = ['hitStop', 'slowDur', 'shake', 'punch', 'flash', 'particles', 'dust', 'trail', 'shock'];

test('connect effects never decrease from edge to perfect', () => {
  for (const shot of SHOTS) {
    const ps = TIERS.map((t) => connectProfile(t, shot));
    for (let i = 1; i < ps.length; i++) {
      for (const k of KEYS) assert.ok(ps[i][k] >= ps[i - 1][k], `${shot.type || 'none'} ${k}: ${ps[i - 1].tier} ${ps[i - 1][k]} -> ${ps[i].tier} ${ps[i][k]}`);
      assert.ok(ps[i].slowScale <= ps[i - 1].slowScale, 'slow-mo gets stronger (scale falls)');
      assert.ok(ps[i].sound.pitch >= ps[i - 1].sound.pitch && ps[i].sound.weight >= ps[i - 1].sound.weight);
    }
  }
});

test('every connect, release, bounce and wicket profile stays within bounds', () => {
  const all = [];
  for (const shot of [...SHOTS, { type: 'drive', vel: [0, 40, -60] }, { type: 'drive', vel: [NaN, 1, 1] }]) for (const t of [...TIERS, 'nonsense']) all.push(connectProfile(t, shot));
  for (const g of [...RELEASE_TIERS, 'nonsense']) for (const pace of [...PACES, 'warp']) all.push(releaseProfile({ grade: g, pace }));
  for (const h of ['bowled', 'lbw', 'stumped', 'caught', 'caught behind', 'run out', 'obstructing', undefined]) all.push(wicketProfile(h));
  for (const p of all) {
    for (const k of ['hitStop', 'slowDur', 'shake', 'punch', 'flash', 'particles', 'dust', 'trail']) {
      assert.ok(Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= LIMITS[k] + 1e-9, `${k} = ${p[k]}`);
    }
    assert.ok(p.slowScale >= LIMITS.slowScale && p.slowScale <= 1);
    assert.ok(Number.isInteger(p.particles) && Number.isInteger(p.dust));
    assert.ok(/^#[0-9a-f]{6}$/i.test(p.color));
  }
});

test('big hits get a bonus, edges stay small and dull, blocks are quiet', () => {
  const soft = connectProfile('perfect', { type: 'drive', vel: [0, 4, -14] });
  const six = connectProfile('perfect', { type: 'drive', vel: [3, 14, -32] });
  assert.ok(six.shake > soft.shake && six.flash > soft.flash && six.particles > soft.particles && six.trail > soft.trail && six.big > soft.big);
  const edgeSoft = connectProfile('edge', { type: 'edge', vel: [1, 3, -8] });
  const edgeFast = connectProfile('edge', { type: 'edge', vel: [1, 8, -30] });
  assert.deepEqual({ ...edgeFast, big: 0 }, { ...edgeSoft, big: 0 }, 'no bonus on an edge');
  assert.ok(edgeFast.shake < connectProfile('good', { type: 'drive', vel: [0, 3, -20] }).shake);
  assert.ok(edgeFast.flash <= 0.12 && edgeFast.particles <= 4 && edgeFast.slowScale === 1);
  const block = connectProfile('perfect', { type: 'defence', vel: [0, 1, -3] });
  assert.ok(block.shake < 0.5 * connectProfile('perfect', { type: 'drive', vel: [0, 3, -20] }).shake);
  // a real computeShot result works as input
  const shot = computeShot({ t: 0.05, aim: 0, loft: true, ballSpeed: 28, power: 1.2, ballY: 0.7, ballX: 0 });
  assert.equal(connectProfile(connectTier({ t: 0.05 }), shot).tier, 'perfect');
});

// ---------------------------------------------------------------- release, bounce, wicket
test('release effects grow with the release grade and with pace', () => {
  const ps = RELEASE_TIERS.map((g) => releaseProfile({ grade: g, pace: 'medium' }));
  for (let i = 1; i < ps.length; i++) for (const k of ['hitStop', 'slowDur', 'shake', 'punch', 'flash', 'particles', 'trail']) assert.ok(ps[i][k] >= ps[i - 1][k], `${k} ${ps[i - 1].tier}->${ps[i].tier}`);
  assert.equal(releaseProfile({ grade: 'poor' }).trail, 0);
  assert.equal(releaseProfile({ grade: 'poor' }).flash, 0);
  const slow = releaseProfile({ grade: 'good', pace: 'slow' }), fast = releaseProfile({ grade: 'good', pace: 'fast' });
  assert.ok(fast.trail > slow.trail && fast.flash > slow.flash);
  // release grades come from the real meter
  for (const g of ['perfect', 'good', 'ok', 'poor']) assert.ok(RELEASE_TIERS.includes(resolveRelease({ pos: { perfect: 0.72, good: 0.62, ok: 0.5, poor: 0.05 }[g], rnd: () => 0.99 }).grade));
});

test('bounce puff scales with pace and is bigger for yorkers and good lengths', () => {
  const slow = bounceProfile({ speed: 14, length: 6 }), fast = bounceProfile({ speed: 32, length: 6 });
  assert.ok(fast.dust > slow.dust && fast.ring > slow.ring && fast.vol > slow.vol);
  const yorker = bounceProfile({ speed: 28, length: 1.2 }), full = bounceProfile({ speed: 28, length: 2.6 }), good = bounceProfile({ speed: 28, length: 4.5 }), short = bounceProfile({ speed: 28, length: 7.5 });
  assert.ok(yorker.dust > full.dust && good.dust > full.dust && good.dust > short.dust);
  assert.ok(yorker.spot && good.spot && !full.spot && !short.spot);
  for (const p of [slow, fast, yorker, short, bounceProfile(), bounceProfile({ speed: NaN })]) {
    assert.ok(p.dust >= 2 && p.dust <= 14 && p.ring > 0 && p.ring <= 0.6 && p.vol >= 0.3 && p.vol <= 1);
  }
});

test('wicket profiles: bowled is the biggest, run out the smallest, unknown kinds fall back to caught', () => {
  const b = wicketProfile('bowled'), l = wicketProfile('lbw'), c = wicketProfile('caught'), r = wicketProfile('run out');
  assert.ok(b.hitStop > l.hitStop && l.hitStop > c.hitStop && c.hitStop > r.hitStop);
  assert.ok(b.shake > l.shake && l.shake > c.shake && c.shake > r.shake);
  assert.equal(wicketProfile('???').how, 'caught');
  assert.deepEqual(wicketProfile('caught behind').shake, c.shake);
});

test('reduce motion halves shake and flash; slow frames halve them again and trim particles', () => {
  const p = connectProfile('perfect', { type: 'drive', vel: [0, 5, -26] });
  const rm = scaleProfile(p, { reduceMotion: true });
  assert.ok(Math.abs(rm.shake - p.shake / 2) < 1e-12 && Math.abs(rm.flash - p.flash / 2) < 1e-12);
  assert.equal(rm.particles, p.particles);
  assert.equal(rm.hitStop, p.hitStop);
  const both = scaleProfile(p, { reduceMotion: true, slowFrames: true });
  assert.ok(Math.abs(both.shake - p.shake / 4) < 1e-12);
  assert.ok(both.particles < p.particles);
  assert.equal(scaleProfile(p), p);
  assert.equal(framesSlow(16.7), false);
  assert.equal(framesSlow(30), true);
  assert.equal(framesSlow(NaN), false);
});

// ---------------------------------------------------------------- the effect clock
const run = (fx, seconds, step = 1 / 60) => {
  let game = 0, real = 0, maxShake = 0, maxZoom = 0, maxFlash = 0;
  for (; real < seconds - 1e-9; real += step) {
    const o = fx.step(step);
    game += o.dt;
    maxShake = Math.max(maxShake, Math.hypot(...o.shake)); maxZoom = Math.max(maxZoom, o.zoom); maxFlash = Math.max(maxFlash, o.flash);
  }
  return { game, real, maxShake, maxZoom, maxFlash };
};

test('FxClock: idle clock passes time through unchanged', () => {
  const fx = new FxClock();
  assert.equal(fx.active, false);
  const o = fx.step(0.016);
  assert.equal(o.dt, 0.016);
  assert.deepEqual(o.shake, [0, 0]);
  assert.equal(o.zoom, 0); assert.equal(o.flash, 0);
});

test('FxClock: hit-stop freezes game time for its length, then time resumes', () => {
  const fx = new FxClock();
  fx.trigger({ hitStop: 0.085, slowScale: 1, slowDur: 0, shake: 0, shakeDur: 0, punch: 0, flash: 0 });
  assert.equal(fx.step(0.03).dt, 0);
  assert.equal(fx.step(0.03).dt, 0);
  const o = fx.step(0.03); // 0.025 s of the hold is left, 0.005 s of game time passes
  assert.ok(Math.abs(o.dt - 0.005) < 1e-9, `${o.dt}`);
  assert.equal(fx.step(0.016).dt, 0.016);
  assert.equal(fx.active, false);
});

test('FxClock: slow-mo scales game time after the hit-stop, eases back, and loses a bounded amount of time', () => {
  const fx = new FxClock();
  const p = connectProfile('perfect', { type: 'drive', vel: [0, 5, -25] });
  fx.trigger(p);
  const first = fx.step(0.001); assert.equal(first.dt, 0); // still in hit-stop
  const r = run(fx, 1);
  const lost = r.real - r.game;
  assert.ok(lost > 0 && lost <= p.hitStop + p.slowDur * (1 - p.slowScale) + 0.02, `lost ${lost}`);
  assert.equal(fx.active, false);
  assert.equal(fx.step(0.016).dt, 0.016);
  // during slow-mo the step is between the scale and 1
  const fx2 = new FxClock(); fx2.trigger({ hitStop: 0, slowScale: 0.4, slowDur: 0.3, shake: 0, shakeDur: 0, punch: 0, flash: 0 });
  // v8.1.2: time eases INTO the slow-mo (the first frame is nearly full speed), reaches the scale, then eases back out
  const d = fx2.step(0.016).dt / 0.016;
  assert.ok(d > 0.6 && d <= 1, `first frame ${d}`);
  let low = d, prev = d, rising = false;
  for (let i = 0; i < 14; i++) { const x = fx2.step(0.016).dt / 0.016; assert.ok(x >= 0.4 - 1e-9 && x <= 1 + 1e-9); if (x < low) low = x; if (x > prev + 1e-9) rising = true; if (rising) assert.ok(x >= prev - 1e-9); prev = x; }
  assert.ok(low < 0.6 && low >= 0.4 - 1e-9, `deepest ${low}`);
});

test('FxClock: shake, punch and flash stay within their amplitude and fade to zero', () => {
  const fx = new FxClock();
  const p = connectProfile('perfect', { type: 'drive', vel: [0, 5, -30] });
  fx.trigger(p);
  const r = run(fx, 1);
  assert.ok(r.maxShake > 0 && r.maxShake <= p.shake * Math.SQRT2 * 0.5 * 1.6 + 1e-9, `${r.maxShake}`);
  assert.ok(r.maxZoom > 0 && r.maxZoom <= p.punch + 1e-9);
  assert.ok(r.maxFlash > 0 && r.maxFlash <= p.flash + 1e-9);
  const o = fx.step(0.016);
  assert.deepEqual(o.shake, [0, 0]); assert.equal(o.zoom, 0); assert.equal(o.flash, 0);
});

test('FxClock: a small event does not cut off a big one, but a bigger one takes over', () => {
  const fx = new FxClock();
  fx.trigger(wicketProfile('bowled'));
  fx.step(0.02);
  const before = fx.shake.amp;
  fx.trigger(connectProfile('edge', { type: 'edge', vel: [0, 1, -8] }));
  assert.equal(fx.shake.amp, before, 'edge does not replace the wicket shake');
  assert.ok(fx.slow.scale <= wicketProfile('bowled').slowScale + 1e-9);
  const fx2 = new FxClock();
  fx2.trigger(connectProfile('good', { type: 'drive', vel: [0, 2, -20] }));
  fx2.trigger(connectProfile('perfect', { type: 'drive', vel: [0, 2, -20] }));
  assert.equal(fx2.shake.amp, connectProfile('perfect', { type: 'drive', vel: [0, 2, -20] }).shake);
  fx2.trigger(null); // ignored
});

test('FxClock: bad or huge time steps are clamped, reset clears everything', () => {
  const fx = new FxClock();
  assert.equal(fx.step(NaN).dt, 0);
  assert.equal(fx.step(-1).dt, 0);
  assert.equal(fx.step(5).dt, 0.1);
  fx.trigger(wicketProfile('bowled'));
  assert.equal(fx.active, true);
  fx.reset();
  assert.equal(fx.active, false);
  assert.equal(fx.step(0.016).dt, 0.016);
});

// ---------------------------------------------------------------- aim camera
import { AIM_LOOK, PANEL_TOP_FRAC, screenY, fovForAspect, homePosition } from '../src/framing.js';

test('screenY projects ground points sensibly', () => {
  const pos = homePosition(), vfov = fovForAspect(16 / 9);
  const look = [0, 1.2, -6];
  const far = screenY([0, 0, -8.8], pos, look, vfov), near = screenY([0, 0, 8.8], pos, look, vfov);
  assert.ok(far < near, 'the far crease is higher on screen than the near one');
  assert.ok(Math.abs(screenY(look, pos, look, vfov) - 0.5) < 1e-9, 'the look point is the screen centre');
  assert.ok(Number.isNaN(screenY([0, 0, 30], pos, look, vfov)), 'behind the camera');
});

test('while aiming, every target ring clears the bowling panel (home view does not)', () => {
  const pos = homePosition(), vfov = fovForAspect(16 / 9);
  const home = [0, 1.2, -6];
  let homeHidden = 0;
  for (const line of LINES) for (const length of LENGTHS) {
    const a = aimPoint(line, length);
    const y = screenY([a.x, 0.04, a.z], pos, AIM_LOOK, vfov);
    assert.ok(y < PANEL_TOP_FRAC - 0.02, `${line}/${length} at ${y.toFixed(2)} of the screen height`);
    if (screenY([a.x, 0.04, a.z], pos, home, vfov) > PANEL_TOP_FRAC) homeHidden++;
  }
  assert.ok(homeHidden >= 6, `the old view hid ${homeHidden} of 12 targets behind the panel`);
});
