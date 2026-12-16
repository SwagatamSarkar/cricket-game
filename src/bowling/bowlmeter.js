import { rand } from '../core/rng.js';
// v6, pure: the user's bowling release meter, pace choice and no-ball risk.
//
// While you choose pace, line and length a marker sweeps from 0 to 1 and starts again (a sawtooth, so
// "early" and "late" mean something). Press once as it reaches the sweet spot: the closer you are, the
// smaller the error in line and length. Releasing late is also how you overstep (a no-ball).
// No rendering and no globals: time comes in as a number, randomness as `rnd`.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const PACES = ['slow', 'medium', 'fast'];
export const PACE_LABEL = { slow: 'Slow', medium: 'Medium', fast: 'Fast' };
// speed: multiplier on the ball speed. err: multiplier on line/length error. noBall: base chance of a
// no-ball when you release late (scaled by how badly you were timed).
export const PACE = {
  slow:   { speed: 0.88, err: 0.85, noBall: 0.04 },
  medium: { speed: 1.0,  err: 1.0,  noBall: 0.07 },
  fast:   { speed: 1.1,  err: 1.2,  noBall: 0.11 },
};
export const paceOf = (id) => PACE[id] || PACE.medium;
export const stepPace = (cur, dir) => PACES[clamp(PACES.indexOf(cur) + dir, 0, PACES.length - 1)];

// period: seconds for one sweep. perfect / good: half-widths of the zones around SWEET (0..1 of the bar).
export const SWEET = 0.72;
export const METER = {
  easy:   { period: 2.1, perfect: 0.07,  good: 0.15 },
  medium: { period: 1.7, perfect: 0.055, good: 0.12 },
  hard:   { period: 1.4, perfect: 0.045, good: 0.10 },
};
export const meterOf = (id) => METER[id] || METER.medium;

// Marker position in [0, 1) at time t seconds after the meter started. Bad input gives 0.
export function meterPos(t, period) {
  if (!Number.isFinite(t) || !Number.isFinite(period) || period <= 0) return 0;
  const p = (t % period) / period;
  return p < 0 ? p + 1 : p;
}

// errMul: multiplier on the line/length error. nb: how much of the base no-ball chance applies.
// wide: extra chance (added to the bowler's own) that the ball strays wide. v8.23: a poor release cost too little (a poor early
// release scored about the same as a perfect one in a 30-match check), so ok and poor now cost more error, more no-balls and wides.
const GRADES = {
  perfect: { errMul: 0.55, nb: 0,    wide: 0 },
  good:    { errMul: 0.85, nb: 0.15, wide: 0 },
  ok:      { errMul: 1.5,  nb: 1.0,  wide: 0.03 },
  poor:    { errMul: 2.6,  nb: 2.4,  wide: 0.11 },
};
const GRADES_OLD = {
  perfect: { errMul: 0.55, nb: 0,    wide: 0 },
  good:    { errMul: 0.85, nb: 0.15, wide: 0 },
  ok:      { errMul: 1.25, nb: 0.7,  wide: 0 },
  poor:    { errMul: 1.8,  nb: 1.6,  wide: 0 },
};

// Grade a press at marker position `pos`. Returns { grade, late, errMul, nb, label }.
export function releaseGrade(pos, difficulty = 'medium', legacy = false) {
  const m = meterOf(difficulty);
  const p = clamp(Number.isFinite(pos) ? pos : 0, 0, 1);
  const off = p - SWEET;
  const a = Math.abs(off);
  const late = off > 0;
  const grade = a <= m.perfect ? 'perfect' : a <= m.good ? 'good' : a <= m.good * 1.8 ? 'ok' : 'poor';
  const g = (legacy ? GRADES_OLD : GRADES)[grade];
  const label = grade === 'perfect' ? 'Perfect release' : grade === 'good' ? 'Good release'
    : grade === 'ok' ? (late ? 'A touch late' : 'A touch early')
    : (late ? 'Poor release (late)' : 'Poor release (early)');
  return { grade, late, errMul: g.errMul, nb: g.nb, wide: g.wide, label };
}

// Chance that this delivery is a no-ball. Only late releases overstep.
export function noBallChance({ pace = 'medium', grade = 'good', late = false, legacy = false } = {}) {
  if (!late) return 0;
  const T = legacy ? GRADES_OLD : GRADES;
  const g = T[grade] || T.good;
  return clamp(paceOf(pace).noBall * g.nb, 0, 0.4);
}

// Chance of a no-ball from an AI bowler (profile: { wideChance } from bowlerProfile).
export const aiNoBallChance = (profile = {}) => clamp(0.012 + 0.5 * (profile.wideChance ?? 0), 0, 0.06);

// Everything the bowling code needs for one delivery, from the user's choices.
// choice: { pace, line, length }, pos: marker position at the press. Returns
// { pace, speedMul, errMul, grade, late, noBall, label }.
export function resolveRelease({ pace = 'medium', pos, difficulty = 'medium', rnd = rand, legacy = false }) {
  const g = releaseGrade(pos, difficulty, legacy);
  const p = paceOf(pace);
  const noBall = rnd() < noBallChance({ pace, grade: g.grade, late: g.late, legacy });
  return { pace, speedMul: p.speed, errMul: g.errMul * p.err, grade: g.grade, late: g.late, noBall, wideAdd: g.wide, label: g.label };
}

// Marker layout for the HUD: where the zones sit on the bar (0..1).
export function meterLayout(difficulty = 'medium') {
  const m = meterOf(difficulty);
  return {
    goodFrom: clamp(SWEET - m.good, 0, 1), goodTo: clamp(SWEET + m.good, 0, 1),
    perfectFrom: clamp(SWEET - m.perfect, 0, 1), perfectTo: clamp(SWEET + m.perfect, 0, 1),
  };
}
