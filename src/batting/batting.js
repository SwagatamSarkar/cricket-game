// v8.0, pure: batting depth.
//
// Four parts, all numbers in one file so they can be tuned by hand:
//   1. Length bands and footwork. The ball's length decides whether front foot, back foot or stepping out is the right
//      way to play it. `battingFit` gives the match between the footwork and the ball (-1 awful .. +1 ideal).
//   2. Batting strengths. Per-batter front foot, back foot, pace, spin, power, defence and consistency (-1..1), derived
//      from his ratings and his name, so a player is always the same. They move the fit and the odds of edges and mishits.
//   3. Timing consequences. Early, perfect and late each change power, elevation and the way a mishit goes.
//   4. `explainShot` turns all of it into one short reason for the feedback line.
// Nothing here draws a random number except `mishitShape`, which takes the sim's `rnd` from its caller, so replays match.
import { hashOf } from '../players/looks.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------- length bands
// Metres from the stumps where the ball pitches. The bowler's four choices sit inside these (yorker 0.9-1.5, full 2-3.2,
// good 3.8-5.2, short 6.8-8.2); 'length' is the back-of-a-length ball between good and short. SHORT_AT matches SHORT_PITCH.
export const BANDS = ['yorker', 'full', 'good', 'length', 'short'];
export const BAND_AT = { yorker: 1.8, full: 3.5, good: 5.4, length: 6.0 };   // upper edge of each band
export const BAND_LABEL = { yorker: 'a yorker', full: 'a full ball', good: 'a good length ball', length: 'a back of a length ball', short: 'a short ball' };
export function lengthBand(len) {
  if (len == null || !Number.isFinite(len)) return null;
  for (const b of ['yorker', 'full', 'good', 'length']) if (len < BAND_AT[b]) return b;
  return 'short';
}

// ---------------------------------------------------------------- footwork
export const FEET = ['front', 'back', 'out'];
const BACK_SHOTS = new Set(['cut', 'lateCut', 'upperCut', 'pull', 'hook', 'punch']);
// v8.23: a leg-side shot at a back-of-a-length ball is played off the back foot. Off the front foot it ballooned to 2.3 to 2.7 m
// toward the leg side, straight into a short leg (a flick to a back-of-a-length spinner was caught every time).
const LEG_BACK_AT_LENGTH = new Set(['flick', 'glance', 'onDrive']);
export function footOf({ type, advance = false, band = null, legacy = false }) {
  if (advance) return 'out';
  if (BACK_SHOTS.has(type)) return 'back';
  if (!legacy && band === 'length' && LEG_BACK_AT_LENGTH.has(type)) return 'back';
  if ((type === 'defence' || type === 'edge') && (band === 'short' || band === 'length')) return 'back';
  return 'front';
}

// How well each footwork suits each length (-1 .. 1). The good length is the hard one for everybody: neither forward nor back
// is clearly right, which is why bowlers aim there. Stepping out turns a full ball into a half-volley and punishes a short one.
export const FIT = {
  front: { yorker: 0.1, full: 1, good: 0.1, length: -0.5, short: -0.9 },
  back:  { yorker: -1, full: -0.8, good: 0.2, length: 0.7, short: 1 },
  out:   { yorker: 0.4, full: 1, good: 0.5, length: -0.6, short: -1 },
};
// Sweeps are played down on one knee to a ball you can reach; a short ball cannot be swept.
const SWEEP_FIT = { yorker: -0.7, full: 0.6, good: 0.5, length: -0.2, short: -0.6 };

// Base fit for a footwork, a length and the kind of bowler. Against pace, stepping out gains little and costs a lot (the
// ball is on you before you are there); against spin it is the standard way to take a good length ball on.
export function baseFit({ foot, band, type = null, spin = false }) {
  if (!band) return 0;
  let f = type === 'sweep' || type === 'reverseSweep' ? SWEEP_FIT[band] : FIT[foot][band];
  if (spin) {
    if (foot === 'out' && band !== 'length' && band !== 'short') f += 0.2;
    if (foot === 'front' && band === 'good') f += 0.2;               // smother the turn
    if (foot === 'back' && band === 'full') f += 0.1;                // a spinner's full ball is slower: more time
  } else if (foot === 'out') {
    f = f > 0 ? f * 0.55 : f * 1.25;
  }
  return clamp(f, -1, 1);
}

// ---------------------------------------------------------------- batting strengths
export const STRENGTHS = ['front', 'back', 'pace', 'spin', 'power', 'defence', 'consistency'];
export const NEUTRAL_STRENGTHS = { front: 0, back: 0, pace: 0, spin: 0, power: 0, defence: 0, consistency: 0 };

// One draw in -1..1 from a hash.
const draw = (h, shift) => (((h >>> shift) & 0xff) / 127.5) - 1;
const r2 = (v) => Math.round(v * 100) / 100;

// A player's strengths: `p` = { name, bat, power, role }. Ratings give the overall level (b, a better batter is better at
// everything), the name picks where he leans (front foot or back foot, pace or spin), his style adds to the specialists.
// `style` is ai.js's batterStyle(p), passed in (ai.js imports physics.js, which imports this file).
export function strengthsFor(p, style = 'sound') {
  if (!p) return { ...NEUTRAL_STRENGTHS };
  const h = hashOf(String(p.name || 'x') + ':bs');
  const bat = p.bat != null ? p.bat : 60, pow = p.power != null ? p.power : 60;
  const b = clamp((bat - 60) / 40, -1, 1);
  const lean = 0.6 * draw(h, 0);               // + = front-foot player, - = back-foot player
  const kind = 0.55 * draw(h, 8);              // + = better against spin, - = better against pace
  const specSpin = style === 'spinSpecialist' ? 0.4 : style === 'paceSpecialist' ? -0.2 : 0;
  const specPace = style === 'paceSpecialist' ? 0.4 : style === 'spinSpecialist' ? -0.2 : 0;
  const tech = style === 'sound' || style === 'accumulator' ? 0.2 : style === 'aggressor' || style === 'finisher' ? -0.15 : 0;
  return {
    front: r2(clamp(0.4 * b + lean, -1, 1)),
    back: r2(clamp(0.4 * b - lean, -1, 1)),
    spin: r2(clamp(0.4 * b + kind + specSpin, -1, 1)),
    pace: r2(clamp(0.4 * b - kind + specPace, -1, 1)),
    power: r2(clamp((pow - 60) / 35, -1, 1)),
    defence: r2(clamp(0.5 * b + 0.4 * draw(h, 16) + tech, -1, 1)),
    consistency: r2(clamp(0.65 * b + 0.35 * draw(h, 24), -1, 1)),
  };
}

// How good this batter is at what he is being asked to do now (-1..1): the footwork he is using and the bowling he faces.
export function skillAgainst(s, { foot, spin, defend = false }) {
  if (!s) return 0;
  const f = foot === 'back' ? s.back : s.front;                    // stepping out is front-foot play
  const k = spin ? s.spin : s.pace;
  let v = 0.6 * f + 0.4 * k;
  if (defend) v = 0.7 * v + 0.3 * s.defence;
  return clamp(v, -1, 1);
}

// ---------------------------------------------------------------- the fit and what it does
export const FIT_REF = 0.35;
// Everything the footwork and the batter's skill change, from one call. `fit` is -1..1 (ideal at 1).
//   qMul / speedMul: shot quality and power; edgeMul: multiplier on the chance of an edge (a bad fit finds the edge more);
//   mishitAt: |timing| beyond which the shot is a mishit; elevAdd: degrees added to a ground shot's elevation (a hurried
//   shot balloons, a well-placed one stays down).
// v8.23: a short ball is not a free hit. How threatening it is (0..1) grows with the bowler's pace and with how high the ball
// rises at the bat; a short ball from a spinner or a slow bowler is not threatening. Only short and back-of-a-length balls count.
export const MENACE_PACE_FROM = 19;   // m/s: below this a short ball is just short (v8.33: was 22, so ordinary pace bowlers count too)
export function shortMenace({ band = null, ballSpeed = 0, ballY = 0 } = {}) {
  if (band !== 'short' && band !== 'length') return 0;
  const pace = clamp((ballSpeed - MENACE_PACE_FROM) / 8, 0, 1);
  const rise = clamp((ballY - 0.85) / 0.6, 0, 1);
  return clamp((0.65 * pace + 0.35 * rise) * pace ** 0.5, 0, 1) * (band === 'short' ? 1 : 0.4);
}
export function battingFit({ type, advance = false, pitchLen = null, spin = false, strengths = null, defend = false, loft = false, setup = 0, legacy = false, noMenace = false, ballSpeed = 0, ballY = 0 } = {}) {
  const band = lengthBand(pitchLen);
  const foot = footOf({ type, advance, band, legacy });
  const base = baseFit({ foot, band, type, spin });
  const skill = skillAgainst(strengths, { foot, spin, defend });
  // v8.1.1: a batter who has been set up (src/ai/setup.js, `setup` is the fit points lost) is in the wrong place; one who has read the
  // bowler (a negative value) gains a little. It goes through the same edge, mishit and quality effects as a bad footwork choice.
  const fit = band ? clamp(base + 0.3 * skill - setup, -1, 1.1) : 0;
  const cons = strengths ? strengths.consistency : 0;
  // Effects are measured from a typical fit (FIT_REF), not from zero: most balls are full or good length played off the front
  // foot, so a bonus for every positive fit would raise every batter's scoring (balance run, v8.0). Better than typical gets a
  // small bonus; worse gets a real penalty.
  const rel = band ? fit - FIT_REF : 0;
  const bad = Math.max(0, -rel);
  const eff = Math.min(0, rel) + 0.35 * Math.max(0, rel);   // a good fit helps a little, a bad one hurts in full
  // v8.23: the menace of a short, quick, rising ball: harder to middle (a tighter mishit window, more edges, a little less power).
  const m = legacy || noMenace ? 0 : shortMenace({ band, ballSpeed, ballY }) * (1 - 0.3 * Math.max(0, cons)) * (type === 'defence' ? 0.5 : 1);
  const edgeMul = clamp((1 - 0.1 * Math.max(0, rel) + 0.7 * bad) * (1 - 0.25 * cons), 0.5, 1.9) * (1 + 1.5 * m);
  const mishitAt = clamp(0.85 + 0.05 * eff + 0.04 * cons - 0.3 * m, 0.6, 0.97);
  // (the power strength is not applied here: the match already scales shot power by the batter's power rating)
  return {
    foot, band, base, skill, fit, menace: m,
    qMul: (1 + 0.08 * eff) * (1 - 0.25 * m),
    speedMul: (1 + 0.06 * eff) * (1 - 0.22 * m),
    edgeMul, mishitAt,
    elevAdd: loft ? 0 : 7 * bad,
  };
}
export const NEUTRAL_FIT = { foot: 'front', band: null, base: 0, skill: 0, fit: 0, qMul: 1, speedMul: 1, edgeMul: 1, mishitAt: 0.85, elevAdd: 0 };

// ---------------------------------------------------------------- timing consequences
// tc: -1 early .. +1 late. Early = the ball is hit out in front, across the line: a ground shot comes up in the air, a lofted
// one is hit under (skied, short of the distance). Perfect = the middle of the bat: more power and the ball stays down.
// Late = jammed or hit square and behind: slower, a ground shot stays low and a lofted one goes flat.
export function timingEffect({ tc = 0, loft = false, defend = false } = {}) {
  const a = Math.abs(tc);
  if (defend) return { kind: a < 0.2 ? 'perfect' : tc < 0 ? 'early' : 'late', speedMul: 1, elevAdd: 0, elevMul: 1 };
  if (a < 0.2) return { kind: 'perfect', speedMul: 1 + 0.025 * (1 - a / 0.2), elevAdd: 0, elevMul: loft ? 1 : 0.9 };
  const e = clamp((a - 0.2) / 0.65, 0, 1);
  if (tc < 0) {
    return loft
      ? { kind: 'early', speedMul: 1 - 0.3 * e, elevAdd: 8 * e, elevMul: 1 }
      : { kind: 'early', speedMul: 1 - 0.12 * e, elevAdd: 7 * e, elevMul: 1 };
  }
  return loft
    ? { kind: 'late', speedMul: 1 - 0.12 * e, elevAdd: -9 * e, elevMul: 1 }
    : { kind: 'late', speedMul: 1 - 0.18 * e, elevAdd: -2 * e, elevMul: 1 };
}

// A believable mishit. Early: a leading edge that loops up in front, or an inside edge that dribbles toward the leg side.
// Late: a top edge that goes up and back, or the toe end that dribbles off the bat. `rnd` is the sim's random source;
// `theta` is the angle the shot was meant to go (+ off side, beyond 90 behind square), so a mishit still follows the stroke.
// Returns { kind, thetaDeg, elevDeg, speedMul }.
export function mishitShape(tc, rnd, theta = 0) {
  if (tc < 0) {
    if (rnd() < 0.6) return { kind: 'leading edge', thetaDeg: theta + 25 * rnd(), elevDeg: 38 + 22 * rnd(), speedMul: 0.45 };
    return { kind: 'inside edge', thetaDeg: theta - (25 + 20 * rnd()), elevDeg: 4 + 14 * rnd(), speedMul: 0.5 };
  }
  if (rnd() < 0.55) return { kind: 'top edge', thetaDeg: (theta < 0 ? -1 : 1) * (95 + 45 * rnd()), elevDeg: 55 + 20 * rnd(), speedMul: 0.4 };
  return { kind: 'toe end', thetaDeg: theta + 20 * (rnd() - 0.5), elevDeg: 2 + 6 * rnd(), speedMul: 0.3 };
}

// ---------------------------------------------------------------- feedback
const FOOT_WORD = { front: 'front foot', back: 'back foot', out: 'stepped out' };

// One short reason for how the shot went. `shot` is computeShot's result (it carries foot, band, fit, timingKind,
// mishitKind); returns { text, tone } or null when there is nothing worth saying.
export function explainShot(shot) {
  if (!shot || !shot.band) return shot && shot.mishitKind ? { text: shot.mishitKind, tone: 'bad' } : null;
  const band = BAND_LABEL[shot.band], foot = FOOT_WORD[shot.foot], fit = shot.fit;
  const to = `${foot} to ${band}`;
  if (shot.edge) {
    if (shot.edgeKind === 'movement') return null;           // the caller already says "beaten by swing/turn"
    if (fit <= -0.35) return { text: `${to}: wrong length for it`, tone: 'bad' };
    return { text: `${shot.timingKind || 'late'} on it`, tone: 'bad' };
  }
  if (shot.mishitKind) return { text: `${shot.mishitKind}: ${fit <= -0.35 ? `${to}, hurried` : shot.timingKind === 'early' ? 'too early' : 'too late'}`, tone: 'bad' };
  if (fit >= 0.6) return { text: `${to}: the right length`, tone: 'good' };
  if (fit <= -0.45) return { text: `${to}: the wrong length`, tone: 'bad' };
  if (shot.band === 'good' && shot.foot !== 'out') return { text: 'good length: hard to get right', tone: '' };
  if (shot.skill >= 0.45) return { text: `${foot}: his strength`, tone: 'good' };
  if (shot.skill <= -0.45) return { text: `${foot}: not his strength`, tone: 'bad' };
  return null;
}

// What a ball asks of the batter, for the AI and for anyone who wants to show it: the footwork that suits the length.
export function bestFoot({ pitchLen, spin = false }) {
  const band = lengthBand(pitchLen);
  if (!band) return 'front';
  let best = 'front', bv = -Infinity;
  for (const foot of FEET) {
    const v = baseFit({ foot, band, spin });
    if (v > bv) { bv = v; best = foot; }
  }
  return best;
}
