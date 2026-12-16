// v7.9: AI intelligence. Pure logic, no rendering. Four parts, all driven by information a human could see:
//   1. Gap awareness   - the AI batter reads the field positions and aims at gaps (gapValues, used by aiShotPlan).
//   2. Batter styles   - aggressor, accumulator, sound, spin/pace specialist, finisher (and tailender), derived from a
//                        player's existing ratings and name hash. No new rating system.
//   3. Match awareness - intent and running that follow the phase of the innings, wickets in hand, the batter being set
//                        or new, and the chase. Easy, Medium and Hard differ in decision quality (AWARENESS) as well as
//                        in execution.
//   4. Strategic field - AiCaptain picks a field preset from the match, the batter and the recent runs, instead of
//                        only reacting to where the user scored.
// Fairness rule: nothing here sees the future ball path or hidden state. Inputs are field positions, the scoreboard,
// ratings and the delivery as it reaches the bat (the same read aiShotPlan already had). Randomness is always passed in.
import { bearing, AIM_DEG, GAP_HALF_WIDTH } from '../fielding/fieldmap.js';
import { hashOf } from '../players/looks.js';
import { winProbability, clamp } from '../match/pressure.js';
import { autoPreset } from '../fielding/fielding.js';
import { BAT_Z } from '../ball/physics.js';

// How well each difficulty's AI decides (0 = ignores the match, 1 = reads it fully). Scales every decision term below.
export const AWARENESS = { easy: 0.35, medium: 0.7, hard: 1.0 };
export const awarenessOf = (id) => (AWARENESS[id] != null ? AWARENESS[id] : AWARENESS.medium);
// How strongly the AI batter weights a gap when choosing a direction (exponent on the gap value).
export const GAP_K = { easy: 0.5, medium: 1.0, hard: 1.5 };
export const gapKOf = (id) => (GAP_K[id] != null ? GAP_K[id] : GAP_K.medium);

// ---------------------------------------------------------------- batter styles
export const STYLES = ['aggressor', 'accumulator', 'sound', 'spinSpecialist', 'paceSpecialist', 'finisher', 'tailender'];
export const STYLE_LABEL = {
  aggressor: 'Aggressor', accumulator: 'Accumulator', sound: 'Technician', spinSpecialist: 'Spin specialist',
  paceSpecialist: 'Pace specialist', finisher: 'Finisher', tailender: 'Tailender',
};

// One player's style. Ratings decide the broad type (hitting power against batting skill); the name hash breaks ties
// and picks the specialists, so a given player is always the same type.
export function batterStyle(p) {
  const bat = p && p.bat != null ? p.bat : 60, power = p && p.power != null ? p.power : 60;
  if (bat < 40) return 'tailender';
  const h = hashOf(String((p && p.name) || 'x') + ':style');
  const j = (shift) => (((h >>> shift) & 0xff) % 100) / 99;   // 0..1, one independent-ish draw per shift
  const z = power - bat + 8;                                   // 0 is a typical specialist batter
  const score = {
    aggressor: z + 0.3 * (power - 65) + 7 * j(0),
    accumulator: -z + 0.2 * (bat - 65) + 7 * j(8),
    sound: 9 - Math.abs(z) + 0.3 * (bat - 65) + 7 * j(16),
    finisher: 0.5 * z + 0.5 * (power - 62) - 4 + (p && (p.role === 'allrounder' || p.role === 'keeper') ? 4 : 0) + 7 * j(24),
    spinSpecialist: 5 + 30 * Math.max(0, j(3) - 0.6) + 4 * j(11),
    paceSpecialist: 5 + 30 * Math.max(0, j(5) - 0.6) + 4 * j(19),
  };
  let best = 'sound', bv = -Infinity;
  for (const k of Object.keys(score)) if (score[k] > bv) { bv = score[k]; best = k; }
  return best;
}

// Numbers that show up in the AI's decisions. All are small multipliers or offsets around a neutral batter (below).
//   intent: offset to how hard he goes for runs; powerplay/death: extra intent in those phases; loft/defend/advance:
//   multipliers on loft chance, defence chance and stepping out to spin; sigmaSpin/sigmaPace: timing-error multipliers
//   against each bowling kind (below 1 = better); wideSwing: multiplier on swinging at wide balls; run: offset to
//   running risk; rotate: how keen he is to turn the strike over (0..1); strike: how hard he tries to keep it (0..1).
export const NEUTRAL_PROFILE = {
  style: 'sound', intent: 0, powerplay: 0, death: 0, loft: 1, defend: 1, advance: 1, sigmaSpin: 1, sigmaPace: 1, wideSwing: 1,
  run: 0, rotate: 0.3, strike: 0.3,
};
const PROFILES = {
  aggressor:      { intent: 0.10, powerplay: 0.08, death: 0.05, loft: 1.3, defend: 0.7, advance: 1.2, sigmaSpin: 1.04, sigmaPace: 1.04, wideSwing: 1.3, run: -0.05, rotate: 0.15, strike: 0.2 },
  accumulator:    { intent: -0.09, powerplay: -0.04, death: 0.04, loft: 0.55, defend: 1.3, advance: 0.8, sigmaSpin: 0.95, sigmaPace: 0.95, wideSwing: 0.7, run: 0.08, rotate: 0.6, strike: 0.3 },
  sound:          { intent: 0, powerplay: 0, death: 0.04, loft: 0.85, defend: 1.0, advance: 1.0, sigmaSpin: 0.9, sigmaPace: 0.9, wideSwing: 0.85, run: 0.02, rotate: 0.4, strike: 0.3 },
  spinSpecialist: { intent: 0.02, powerplay: -0.02, death: 0, loft: 1.0, defend: 0.9, advance: 1.5, sigmaSpin: 0.78, sigmaPace: 1.12, wideSwing: 1.0, run: 0.04, rotate: 0.5, strike: 0.3 },
  paceSpecialist: { intent: 0.02, powerplay: 0.05, death: 0, loft: 1.05, defend: 0.9, advance: 0.6, sigmaSpin: 1.14, sigmaPace: 0.8, wideSwing: 1.0, run: 0, rotate: 0.3, strike: 0.3 },
  finisher:       { intent: 0.02, powerplay: -0.06, death: 0.18, loft: 1.25, defend: 0.8, advance: 1.0, sigmaSpin: 1.0, sigmaPace: 1.0, wideSwing: 1.15, run: 0.03, rotate: 0.2, strike: 0.6 },
  tailender:      { intent: 0.06, powerplay: 0, death: 0.05, loft: 1.15, defend: 0.85, advance: 0.7, sigmaSpin: 1.2, sigmaPace: 1.2, wideSwing: 1.3, run: -0.02, rotate: 0.2, strike: 0 },
};
// v8.0.1: how widely batters differ in what they do. The style tables above are the centre; with a difficulty given, every
// multiplier is stretched away from 1 (in log terms, so the average stays put) and each batter gets his own small quirk
// from his name (a hitter who loves the loft, one who rarely steps out). Easy batters are alike and predictable; Hard's are
// distinct and harder to read. Offsets (intent, powerplay, death, run) are stretched around their own value.
export const SPREAD = { easy: 0.8, medium: 1.4, hard: 1.9 };
export const spreadOf = (id) => (SPREAD[id] != null ? SPREAD[id] : SPREAD.medium);
const MULT_KEYS = ['loft', 'defend', 'advance', 'sigmaSpin', 'sigmaPace', 'wideSwing'];
const SIGMA_KEYS = new Set(['sigmaSpin', 'sigmaPace']);
const OFFSET_KEYS = ['intent', 'powerplay', 'death', 'run'];
export function batterProfile(p, difficulty = null) {
  const style = batterStyle(p);
  const base = { style, ...PROFILES[style] };
  if (!difficulty) return base;
  const k = spreadOf(difficulty);
  const h = hashOf(String((p && p.name) || 'x') + ':quirk');
  const q = (i) => (((h >>> ((i * 5) % 24)) & 0xff) / 127.5) - 1;     // -1..1, one per trait
  const out = { ...base, spread: k };
  MULT_KEYS.forEach((key, i) => {
    const sigma = SIGMA_KEYS.has(key);
    const v = Math.exp(k * Math.log(base[key]) + (sigma ? 0.08 : 0.22) * k * q(i));
    out[key] = clamp(v, sigma ? 0.7 : 0.3, sigma ? 1.4 : 2.2);
  });
  OFFSET_KEYS.forEach((key, i) => { out[key] = base[key] * k + 0.03 * k * q(i + 6); });
  return out;
}

// ---------------------------------------------------------------- gap awareness
export const RING_RADIUS = 40;   // metres from the batter: inside is the inner ring, outside is the deep field
export const GAP_REACH = 75;

// For each aim line (-1 leg, 0 straight, +1 off): how many inner-ring and deep fielders stand in that line, and how
// valuable the line is for a ground shot and for a lofted one (-1 .. 1). Only fielders in front of the batter count.
// fielders: [[x, z], ...] (positions are public: any batter can see them).
export function gapValues(fielders, fromZ = BAT_Z) {
  return [-1, 0, 1].map((aim) => {
    const a = aim * AIM_DEG;
    let ring = 0, deep = 0;
    for (const [x, z] of fielders || []) {
      const d = Math.hypot(x, z - fromZ);
      if (z > fromZ - 0.5 || d > GAP_REACH) continue;
      if (Math.abs(bearing(x, z, fromZ) - a) > GAP_HALF_WIDTH) continue;
      if (d < RING_RADIUS) ring++; else deep++;
    }
    // a ground shot is stopped by the ring (a single at best) and runs on to the rope if nobody is in the line;
    // a lofted shot clears the ring and is caught or cut off by the deep field
    const ground = ring && deep ? 0 : ring ? 0.1 : deep ? 0.55 : 1;
    const air = deep ? -0.8 : ring ? 0.3 : 1;
    return { aim, ring, deep, ground, air };
  });
}

// Prior over the three aims from where the ball is (leg, straight, off), the same shape the AI always used.
export function aimPrior(ballX) {
  if (ballX > 0.4) return [0.2, 0.25, 0.55];
  if (ballX < -0.2) return [0.55, 0.25, 0.2];
  return [0.25, 0.5, 0.25];
}

// How much more a lofted shot is worth than a ground shot across the lines he might play (-1 .. 1).
export function airAdvantage(gv, prior) {
  let s = 0;
  gv.forEach((g, i) => { s += prior[i] * (g.air - g.ground); });
  return s;
}

// Choose the aim (-1, 0, 1) with one random number `r`. The prior is tilted toward open lines; `k` is the difficulty's
// reading strength. Returns { aim, gap } where `gap` is the chosen line's values.
export function chooseAim({ gv, prior, loft, k, r }) {
  const w = gv.map((g, i) => prior[i] * Math.exp(k * (loft ? g.air : g.ground)));
  const total = w[0] + w[1] + w[2];
  const x = r * total;
  const i = x < w[0] ? 0 : x < w[0] + w[1] ? 1 : 2;
  return { aim: i - 1, gap: gv[i] };
}

// ---------------------------------------------------------------- match awareness
// Extra intent from the match, scaled by the difficulty's awareness. `faced` = balls the batter has faced.
export function matchIntentAdjust({ difficulty = 'medium', profile = NEUTRAL_PROFILE, situation, faced = null }) {
  const aw = awarenessOf(difficulty);
  const s = situation;
  const frac = s.maxBalls ? s.legalBalls / s.maxBalls : 0;
  let adj = profile.intent;                                     // who he is always shows
  if (situation.pp !== undefined ? situation.pp : frac < 0.25) adj += aw * profile.powerplay; // v8.3: `pp` is the real powerplay when the caller knows it
  if (frac >= 0.8) adj += aw * profile.death;
  if (faced != null) {
    if (faced < 4) adj -= 0.08 * aw;                            // plays himself in
    else if (faced >= 14) adj += 0.06 * aw;                     // set: can accelerate
  }
  const lost = s.maxWickets ? s.wickets / s.maxWickets : 0;
  if (frac < 0.7 && lost >= 0.4) adj -= 0.1 * aw;               // lost early wickets: rebuild
  if (s.chasing && s.target != null) {
    const left = Math.max(1, s.maxBalls - s.legalBalls);
    const rr = Math.max(0, s.target - s.runs) / left * 6;
    if (rr <= 6.5 && s.wickets >= 3) adj -= 0.05 * aw;          // cruising: no need to take risks
    if (rr >= 12 && frac >= 0.5) adj += 0.06 * aw;              // behind the rate: throw everything at it
  }
  return adj;
}

// ---------------------------------------------------------------- running between the wickets
// Bravery when there is a chance of an extra run (feeds resolveRunning's `risk`). Style, the chase and wickets in hand
// shape it; with no profile this is the plain v7.8 formula.
export function runRisk({ intent, difficulty = 'medium', profile = null, situation = null }) {
  let r = 0.2 + 0.3 * intent;
  if (!profile) return r;
  const aw = awarenessOf(difficulty);
  r += profile.run;
  if (situation) {
    const s = situation, frac = s.maxBalls ? s.legalBalls / s.maxBalls : 0;
    if (s.chasing && s.target != null) {
      const left = Math.max(1, s.maxBalls - s.legalBalls);
      const rr = Math.max(0, s.target - s.runs) / left * 6;
      if (rr > 10) r += 0.1 * aw;                               // every run counts
    }
    if (s.maxWickets && s.wickets >= s.maxWickets - 2 && frac < 0.9) r -= 0.08 * aw; // protect the last wickets
  }
  return clamp(r, 0.05, 0.7);
}

// Called with the number of runs that are safe to take. Returns how many the batters actually take (0..safe).
// Strike rotation: a better batter on strike with a weak partner declines the single that would hand over the strike
// (hardest on the last ball of an over); a weak striker with a better partner takes one and not two. Randomised so
// it is never a fixed pattern. Never declines when the chase needs every run. `striker`/`non` are player ratings.
export function runChoice({ safe, striker, non, difficulty = 'medium', profile = null, situation, rnd }) {
  if (safe <= 0 || !striker || !non) return safe;
  profile = profile || NEUTRAL_PROFILE;
  const aw = awarenessOf(difficulty);
  if (aw < 0.5) return safe;                                    // Easy never plays the strike game
  const s = situation;
  const left = Math.max(1, s.maxBalls - s.legalBalls);
  if (left <= 2) return safe;
  if (s.chasing && s.target != null && Math.max(0, s.target - s.runs) / left * 6 > 11) return safe;
  const diff = (non.bat ?? 60) - (striker.bat ?? 60);           // + = partner is better
  const lastOfOver = s.ballsPerOver ? (s.legalBalls % s.ballsPerOver) === s.ballsPerOver - 1 : false;
  if (diff <= -28 && safe % 2 === 1) {                          // keep the strike with the good batter
    const p = (0.35 + 0.3 * profile.strike + (lastOfOver ? 0.2 : 0)) * aw;
    if (rnd() < p) return safe - 1;
  } else if (diff >= 28 && safe % 2 === 0) {                    // get the good partner on strike
    if (rnd() < (0.3 + 0.3 * profile.rotate) * aw) return safe - 1;
  }
  return safe;
}

// ---------------------------------------------------------------- strategic AI field
// The AI captain. Starts from the match-driven autoPreset and then reads the batter, the recent runs and the chase.
// Easy just uses autoPreset. To avoid the field teleporting every ball it only changes at the start of an over, after a
// wicket, after a boundary or when a dot-ball squeeze begins.
export class AiCaptain {
  constructor() { this.preset = null; this.stamp = ''; this.reason = ''; }
  reset() { this.preset = null; this.stamp = ''; this.reason = ''; }

  // ctx: { difficulty, situation { chasing, target, runs, wickets, legalBalls, maxBalls, maxWickets, ballsPerOver },
  //        tracker { dotStreak, sinceBoundary, faced, recentBoundaries }, batter (player ratings) }
  choose(ctx) {
    const { difficulty = 'medium', situation: s, tracker: t = {}, batter = null } = ctx;
    const per = s.ballsPerOver || 6;
    const base = autoPreset({ legalBalls: s.legalBalls, maxBalls: s.maxBalls, perOver: per, wickets: s.wickets, maxWickets: s.maxWickets, chasing: s.chasing, target: s.target || 0, runs: s.runs, legacyPp: !!ctx.legacyPp });
    const aw = awarenessOf(difficulty);
    if (aw < 0.5) { this.preset = base; this.reason = ''; return { preset: base, reason: '' }; }
    const over = Math.floor(s.legalBalls / per);
    const squeeze = (t.dotStreak || 0) >= 3;
    const stamp = `${over}|${s.wickets}|${t.sinceBoundary === 0 ? 'b' : ''}|${squeeze ? 's' : ''}`;
    if (this.preset && stamp === this.stamp) return { preset: this.preset, reason: this.reason };
    const { preset, reason } = this._decide(base, ctx, per, over, squeeze);
    this.preset = preset; this.reason = reason; this.stamp = stamp;
    return { preset, reason };
  }

  _decide(base, ctx, per, over, squeeze) {
    const { difficulty = 'medium', situation: s, tracker: t = {}, batter = null } = ctx;
    const aw = awarenessOf(difficulty);
    const overs = Math.max(1, Math.round(s.maxBalls / per));
    const deathFrom = overs - Math.max(1, Math.round(overs * 0.2));
    if (over >= deathFrom) return { preset: base, reason: '' };          // the death field is always right
    const style = batter ? batterStyle(batter) : 'sound';
    if ((t.faced ?? 99) < 3) return { preset: 'attacking', reason: 'New batter: slips in' };
    if (style === 'tailender') return { preset: 'attacking', reason: 'Tailender: attack' };
    if ((t.recentBoundaries || 0) >= 2) return { preset: 'defensive', reason: 'Boundaries flowing: ring back' };
    if (squeeze) return { preset: 'attacking', reason: 'Squeeze on: catchers up' };
    if (s.chasing && s.target != null) {
      const p = winProbability({ target: s.target, runs: s.runs, wickets: s.wickets, legalBalls: s.legalBalls, maxBalls: s.maxBalls, maxWickets: s.maxWickets });
      if (p >= 0.62 && aw >= 0.7) return { preset: 'attacking', reason: 'Chase on: need wickets' };
      if (p <= 0.3 && aw >= 0.7) return { preset: 'defensive', reason: 'Protect the lead' };
    }
    if ((style === 'aggressor' || style === 'finisher') && (t.faced ?? 0) >= 8 && aw >= 0.7) return { preset: 'defensive', reason: 'Set hitter: protect the boundary' };
    return { preset: base, reason: '' };
  }
}
