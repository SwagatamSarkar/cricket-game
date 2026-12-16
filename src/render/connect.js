// v6.1, pure: how hard a moment should feel.
//
// Four tiers for a bat-ball connection (edge, good, great, perfect), four for a bowling release
// (poor, ok, good, perfect), plus bounce and wicket profiles. A profile is plain numbers: the renderer
// turns them into hit-stop, slow-mo, camera shake and punch, flash, particles, trail and sound.
// `FxClock` runs the time-based part (hit-stop, slow-mo, shake, punch, flash decay) with no rendering.
// Every constant to tune by hand is in this file.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------- batting: connect tiers
export const TIERS = ['edge', 'good', 'great', 'perfect'];
// |t| from computeShot below these gives the tier. They match gradeTiming's "Perfect timing!" (0.2) and
// "Good, a touch early/late" (0.5) bands; anything later that is not a mishit or edge is still "good".
export const TIER_T = { perfect: 0.2, great: 0.5 };

export function connectTier({ t = 0, mishit = false, edge = false } = {}) {
  if (edge || mishit) return 'edge';
  const a = Number.isFinite(t) ? Math.abs(t) : 1;
  return a < TIER_T.perfect ? 'perfect' : a < TIER_T.great ? 'great' : 'good';
}

// Units: hitStop and slowDur, shakeDur, punchDur in seconds (real time); slowScale is the game-time
// multiplier during slow-mo; shake in metres of camera movement; punch in degrees of field of view;
// flash 0..1; particles is a count; trail is seconds of ball history drawn; sound.pitch/weight are 0..1.
const CONNECT = {
  edge:    { hitStop: 0.015, slowScale: 1,    slowDur: 0,    shake: 0.02, shakeDur: 0.12, punch: 0,   punchDur: 0.12, flash: 0.10, particles: 3,  dust: 3,  shock: 0,    trail: 0.10, color: '#b9b2a0', sound: { pitch: 0.2, weight: 0.3 } },
  good:    { hitStop: 0.025, slowScale: 0.8,  slowDur: 0.12, shake: 0.05, shakeDur: 0.16, punch: 0.8, punchDur: 0.18, flash: 0.25, particles: 8,  dust: 4,  shock: 0.5,  trail: 0.35, color: '#ffe08a', sound: { pitch: 0.5, weight: 0.5 } },
  great:   { hitStop: 0.035, slowScale: 0.65, slowDur: 0.18, shake: 0.09, shakeDur: 0.20, punch: 1.6, punchDur: 0.22, flash: 0.50, particles: 16, dust: 5,  shock: 0.8,  trail: 0.60, color: '#ffc83a', sound: { pitch: 0.7, weight: 0.75 } },
  perfect: { hitStop: 0.04,  slowScale: 0.5,  slowDur: 0.24, shake: 0.14, shakeDur: 0.26, punch: 2.6, punchDur: 0.28, flash: 0.85, particles: 28, dust: 6,  shock: 1,    trail: 0.90, color: '#fff0a0', sound: { pitch: 1,   weight: 1 } },
};
// Hard limits whatever the multipliers do.
export const LIMITS = { hitStop: 0.12, slowScale: 0.25, slowDur: 0.45, shake: 0.25, punch: 4, flash: 1, particles: 48, dust: 12, trail: 1.4 };

const lim = (p) => ({
  ...p,
  hitStop: clamp(p.hitStop, 0, LIMITS.hitStop),
  slowScale: clamp(p.slowScale, LIMITS.slowScale, 1),
  slowDur: clamp(p.slowDur, 0, LIMITS.slowDur),
  shake: clamp(p.shake, 0, LIMITS.shake),
  punch: clamp(p.punch, 0, LIMITS.punch),
  flash: clamp(p.flash, 0, LIMITS.flash),
  particles: Math.round(clamp(p.particles, 0, LIMITS.particles)),
  dust: Math.round(clamp(p.dust, 0, LIMITS.dust)),
  trail: clamp(p.trail, 0, LIMITS.trail),
});

// Scale how strong a profile is: m multiplies shake, punch, flash, particles and trail; slowdown and hit-stop
// scale with m too (slowScale moves toward 1 as m falls).
const scaleStrength = (p, m) => ({
  ...p,
  hitStop: p.hitStop * m,
  slowScale: 1 - (1 - p.slowScale) * m,
  slowDur: p.slowDur * m,
  shake: p.shake * m, punch: p.punch * m, flash: p.flash * m,
  particles: p.particles * m, dust: p.dust * m, trail: p.trail * m, shock: p.shock * m,
});

// shot: { vel: [x,y,z], type } from computeShot. Big hits (fast shots, which become fours and sixes) get a
// bonus on every tier but the edge, which stays small and dull. A defensive block is much quieter.
export function connectProfile(tier, shot = {}) {
  const base = CONNECT[tier] || CONNECT.good;
  const sp = Array.isArray(shot.vel) ? Math.hypot(...shot.vel) : 0;
  const speed = Number.isFinite(sp) ? sp : 0;
  const big = tier === 'edge' ? 0 : clamp((speed - 22) / 14, 0, 1);
  let p = scaleStrength(base, 1 + 0.35 * big);
  if (shot.type === 'defence') p = scaleStrength(p, 0.4);
  return { ...lim(p), tier, big };
}

// ---------------------------------------------------------------- bowling: release tiers
export const RELEASE_TIERS = ['poor', 'ok', 'good', 'perfect'];
const RELEASE = {
  poor:    { hitStop: 0,     slowScale: 1,    slowDur: 0,    shake: 0,    shakeDur: 0.1,  punch: 0,   punchDur: 0.12, flash: 0,    particles: 0,  dust: 0, shock: 0,   trail: 0,    color: '#9aa4a8', sound: { pitch: 0.2, weight: 0.3 } },
  ok:      { hitStop: 0,     slowScale: 1,    slowDur: 0,    shake: 0.01, shakeDur: 0.1,  punch: 0.2, punchDur: 0.14, flash: 0.15, particles: 2,  dust: 0, shock: 0.3, trail: 0.20, color: '#d8d2b8', sound: { pitch: 0.45, weight: 0.45 } },
  good:    { hitStop: 0.02,  slowScale: 0.8,  slowDur: 0.08, shake: 0.03, shakeDur: 0.14, punch: 0.5, punchDur: 0.16, flash: 0.35, particles: 6,  dust: 0, shock: 0.6, trail: 0.40, color: '#ffe08a', sound: { pitch: 0.7, weight: 0.7 } },
  perfect: { hitStop: 0.04,  slowScale: 0.6,  slowDur: 0.14, shake: 0.06, shakeDur: 0.18, punch: 0.9, punchDur: 0.2,  flash: 0.6,  particles: 12, dust: 0, shock: 1,   trail: 0.60, color: '#fff0a0', sound: { pitch: 1,   weight: 1 } },
};
// A faster ball leaves a longer trail and a stronger flash.
const PACE_FX = { slow: 0.75, medium: 1, fast: 1.3 };

export const releaseTier = (grade) => (RELEASE_TIERS.includes(grade) ? grade : 'ok');

// grade: 'poor' | 'ok' | 'good' | 'perfect' from releaseGrade (src/bowling/bowlmeter.js).
export function releaseProfile({ grade = 'ok', pace = 'medium' } = {}) {
  const tier = releaseTier(grade);
  const k = PACE_FX[pace] ?? 1;
  const b = RELEASE[tier];
  const p = { ...b, flash: b.flash * (0.85 + 0.15 * k), trail: b.trail * k };
  return { ...lim(p), tier };
}

// ---------------------------------------------------------------- the bounce
// speed: ball speed in m/s; length: metres from the batter's stumps where it pitches. Yorkers and
// good-length balls make the bigger puff. Returns { dust, ring, ringAlpha, vol }.
export function bounceProfile({ speed = 24, length = 4.5 } = {}) {
  const s = clamp((Number.isFinite(speed) ? speed : 24) / 28, 0.45, 1.3);
  const spot = length < 1.7 ? 1.35 : length >= 3.6 && length <= 5.4 ? 1.2 : 1;
  const k = s * spot;
  return {
    dust: Math.round(clamp(6 * k, 2, 14)),
    ring: clamp(0.35 * k, 0.15, 0.6),   // metres: how far the ring grows
    ringAlpha: clamp(0.35 * k, 0.1, 0.55),
    vol: clamp(0.35 + 0.5 * k, 0.3, 1),
    spot: spot > 1,
  };
}

// ---------------------------------------------------------------- wickets
const WICKET = {
  bowled:         { hitStop: 0.09, slowScale: 0.40, slowDur: 0.35, shake: 0.16, shakeDur: 0.30, punch: 2.0, punchDur: 0.3,  flash: 0.70, particles: 18, dust: 6, shock: 1,   trail: 0,    color: '#ff9f80' },
  lbw:            { hitStop: 0.07, slowScale: 0.50, slowDur: 0.30, shake: 0.12, shakeDur: 0.26, punch: 1.4, punchDur: 0.26, flash: 0.50, particles: 8,  dust: 2, shock: 0.6, trail: 0,    color: '#ff9f80' },
  stumped:        { hitStop: 0.06, slowScale: 0.55, slowDur: 0.25, shake: 0.09, shakeDur: 0.20, punch: 1.0, punchDur: 0.22, flash: 0.40, particles: 10, dust: 2, shock: 0.5, trail: 0,    color: '#ffb08a' },
  caught:         { hitStop: 0.05, slowScale: 0.60, slowDur: 0.20, shake: 0.07, shakeDur: 0.18, punch: 0.8, punchDur: 0.2,  flash: 0.30, particles: 4,  dust: 0, shock: 0.4, trail: 0,    color: '#ffc0a0' },
  'caught behind':{ hitStop: 0.05, slowScale: 0.60, slowDur: 0.20, shake: 0.07, shakeDur: 0.18, punch: 0.8, punchDur: 0.2,  flash: 0.30, particles: 4,  dust: 0, shock: 0.4, trail: 0,    color: '#ffc0a0' },
  'run out':      { hitStop: 0.04, slowScale: 0.70, slowDur: 0.15, shake: 0.05, shakeDur: 0.15, punch: 0.5, punchDur: 0.18, flash: 0.25, particles: 6,  dust: 2, shock: 0.4, trail: 0,    color: '#ffd0a0' },
};
export const wicketProfile = (how) => ({ ...lim(WICKET[how] || WICKET.caught), how: WICKET[how] ? how : 'caught' });

// ---------------------------------------------------------------- reduce motion and slow frames
// Halves shake, punch and flash for reduce-motion, and again when frames are running slow.
export function scaleProfile(p, { reduceMotion = false, slowFrames = false } = {}) {
  const k = (reduceMotion ? 0.5 : 1) * (slowFrames ? 0.5 : 1);
  if (k === 1) return p;
  return { ...p, shake: p.shake * k, punch: p.punch * k, flash: p.flash * k, particles: Math.round(p.particles * (slowFrames ? 0.5 : 1)), dust: Math.round(p.dust * (slowFrames ? 0.5 : 1)) };
}

// Frame-time average -> are frames slow? (used to halve effects). ms: smoothed frame time.
export const framesSlow = (ms) => Number.isFinite(ms) && ms > 22;

// ---------------------------------------------------------------- the effect clock
// Game time runs through here: hit-stop freezes it, slow-mo scales it, both measured in real time, so the
// render loop and the camera keep moving while the simulation (input buffer, fixed-step physics) stays in
// step with its own clock. Camera shake, punch and flash decay in real time too.
// v8.1.2: seconds the slow-mo takes to reach its full depth (the contact hit-stop and a sudden slow-down read as a stutter)
export const SLOW_RAMP = 0.05;

export class FxClock {
  constructor() { this.reset(); }
  reset() {
    this.hold = 0;
    this.slow = { t: 0, dur: 0, scale: 1 };
    this.shake = { t: 0, dur: 0, amp: 0 };
    this.punch = { t: 0, dur: 0, amt: 0 };
    this.flash = { t: 0, dur: 0, amt: 0 };
    this.clock = 0;
  }
  get active() { return this.hold > 0 || this.slow.t < this.slow.dur || this.shake.t < this.shake.dur || this.punch.t < this.punch.dur || this.flash.t < this.flash.dur; }

  // A new effect replaces a running one only when it is stronger, so a small event never cuts off a big one.
  trigger(p) {
    if (!p) return;
    if (p.hitStop > this.hold) this.hold = p.hitStop;
    const left = (e) => Math.max(0, e.dur - e.t);
    if (p.slowDur > 0 && p.slowScale < 1 && (1 - p.slowScale) * p.slowDur >= (1 - this.slow.scale) * left(this.slow)) {
      this.slow = { t: 0, dur: p.slowDur, scale: p.slowScale };
    }
    if (p.shake > 0 && p.shake >= this.shake.amp * (1 - this.shake.t / (this.shake.dur || 1)) ** 2) this.shake = { t: 0, dur: p.shakeDur, amp: p.shake };
    if (p.punch > 0 && p.punch >= this.punch.amt * (1 - this.punch.t / (this.punch.dur || 1)) ** 2) this.punch = { t: 0, dur: p.punchDur ?? 0.2, amt: p.punch };
    if (p.flash > 0 && p.flash >= this.flash.amt * (1 - this.flash.t / (this.flash.dur || 1)) ** 2) this.flash = { t: 0, dur: 0.18, amt: p.flash };
  }

  // Advance by `rawDt` real seconds. Returns { dt, shake: [x, y], zoom, flash }: dt is the game-time step.
  step(rawDt) {
    const r = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, 0.1);
    this.clock += r;
    let rest = r;
    if (this.hold > 0) { const u = Math.min(this.hold, rest); this.hold -= u; rest -= u; }
    let dt = rest;
    const s = this.slow;
    if (rest > 0 && s.t < s.dur) {
      const u = clamp(s.t / s.dur, 0, 1);
      // v8.1.2: eases IN over the first RAMP seconds as well as back out, so time never lurches from full speed to the slow scale in one frame
      const k = clamp(s.t / SLOW_RAMP, 0, 1), kin = k * k * (3 - 2 * k);
      dt = rest * (1 - (1 - s.scale) * (1 - u * u) * kin);
      s.t += rest;
    }
    const env = (e, key) => (e.t < e.dur ? e[key] * (1 - e.t / e.dur) ** 2 : 0);
    const amp = env(this.shake, 'amp');
    const c = this.clock;
    const shake = [
      amp * 0.5 * (Math.sin(c * 61) + 0.6 * Math.sin(c * 97 + 1)) || 0, // `|| 0` turns -0 into 0
      amp * 0.5 * (Math.sin(c * 73 + 2) + 0.5 * Math.sin(c * 113)) || 0,
    ];
    const zoom = env(this.punch, 'amt');
    const flash = env(this.flash, 'amt');
    this.shake.t += r; this.punch.t += r; this.flash.t += r;
    return { dt, shake, zoom, flash };
  }
}
