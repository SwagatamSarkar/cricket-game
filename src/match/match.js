// Pure match-flow logic for v5: toss, two innings, target and chase, result, difficulty,
// AI batting decisions, the user's bowling choices, adaptive AI fields and the win/loss record.
// No rendering and no globals: randomness comes in as `rnd` (returns [0,1)), storage is injected.
import { BAT_Z } from '../ball/physics.js';
import { rand } from '../core/rng.js';
import { pressureOf } from './pressure.js';
import { lengthBand } from '../batting/batting.js';
import { runRisk, matchIntentAdjust, gapValues, aimPrior, airAdvantage, chooseAim, gapKOf, awarenessOf, NEUTRAL_PROFILE } from '../ai/ai.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------- difficulty
// aiTimingSigma : spread of the AI batter's timing error (timing units, 1 = edge of the hitting window)
// aiAggression  : base intent of AI batters, 0..1
// bowlError     : multiplier on the error in the user's line/length when bowling (more = less accurate)
// userWindow    : multiplier on the user's batting timing window
// fieldSkill    : multiplier on AI fielders' catching skill when the user bats
// aiPower       : scale on the AI batter's shot speed (v7.8: tuned with tools/balance.cjs)
// aiSpin        : v9.3, multiplier on the AI batter's timing error against spin (below 1 = steadier; the AI was far too weak against spin)
// aiLoft        : v9.4, chance scale for the AI batter to loft the ball (was one global 0.3; more lofting means more sixes and more catches)
// fieldAdapt    : how strongly the AI re-sets its field to where the user scores, 0..1
export const DIFFICULTIES = {
  easy:   { id: 'easy',   label: 'Easy',   aiTimingSigma: 0.42, aiAggression: 0.35, bowlError: 0.6,  userWindow: 1.2,  fieldSkill: 0.85, fieldAdapt: 0,    aiPower: 1.02, aiSpin: 1, aiLoft: 0.3 },
  medium: { id: 'medium', label: 'Medium', aiTimingSigma: 0.30, aiAggression: 0.5,  bowlError: 1.0,  userWindow: 1.0,  fieldSkill: 1.0,  fieldAdapt: 0.55, aiPower: 1.0, aiSpin: 0.6, aiLoft: 0.4 },
  hard:   { id: 'hard',   label: 'Hard',   aiTimingSigma: 0.21, aiAggression: 0.62, bowlError: 1.25, userWindow: 0.88, fieldSkill: 1.1,  fieldAdapt: 0.8,  aiPower: 0.92, aiSpin: 0.5, aiLoft: 0.55 },
};
export const DIFFICULTY_IDS = ['easy', 'medium', 'hard'];
export const difficultyOf = (id) => DIFFICULTIES[id] || DIFFICULTIES.medium;

// ---------------------------------------------------------------- toss
export const flipCoin = (rnd = rand) => (rnd() < 0.5 ? 'heads' : 'tails');

// call: 'heads' | 'tails' (the user's call). Returns { flip, userWon }.
export function resolveToss({ call, rnd = rand }) {
  const flip = flipCoin(rnd);
  return { flip, userWon: flip === call };
}

// The AI side's choice when it wins the toss. Chasing is slightly favoured, more so under lights.
export function aiTossDecision({ time = 'day', rnd = rand } = {}) {
  const pBowl = 0.62 + (time === 'night' ? 0.18 : time === 'dusk' ? 0.1 : 0);
  return rnd() < pBowl ? 'bowl' : 'bat';
}

// ---------------------------------------------------------------- chase
// Where a chase stands. target = first-innings runs + 1.
export function chaseStatus({ target, runs, wickets, legalBalls, maxBalls, maxWickets = 10 }) {
  const needed = Math.max(0, target - runs);
  const ballsLeft = Math.max(0, maxBalls - legalBalls);
  const reqRate = needed === 0 ? 0 : ballsLeft > 0 ? (needed / ballsLeft) * 6 : Infinity;
  let state = 'live';
  if (runs >= target) state = 'won';
  else if (wickets >= maxWickets || ballsLeft === 0) state = runs === target - 1 ? 'tied' : 'lost';
  return { needed, ballsLeft, reqRate, wicketsLeft: Math.max(0, maxWickets - wickets), state };
}

export function chaseText(c) {
  if (c.state === 'won') return 'Target reached';
  const balls = `${c.ballsLeft} ball${c.ballsLeft === 1 ? '' : 's'}`;
  const rr = Number.isFinite(c.reqRate) ? ` · RRR ${c.reqRate.toFixed(2)}` : '';
  return `Need ${c.needed} from ${balls}${rr}`;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- the match
// v6: with `superOver: true` a tied match goes to super overs: one over each, two wickets, the side that
// batted second in the match bats first, and the pair repeats (with the order reversed each time) until
// one side scores more. `supers` holds the super-over innings in order, two per round.
export const SUPER_OVERS = 1;
export const SUPER_WICKETS = 2;

export class Match {
  constructor({ user, opp, overs = 5, difficulty = 'medium', maxWickets = 10, ballsPerOver = 6, superOver = false }) {
    this.user = user; this.opp = opp; this.overs = overs; this.difficulty = difficulty;
    this.mainWickets = maxWickets; this.ballsPerOver = ballsPerOver;
    this.superOverEnabled = !!superOver;
    this.toss = null;
    this.innings = []; // completed innings summaries, in order
    this.supers = [];  // completed super-over innings, two per round
  }

  // ---- phase helpers
  get mainDone() { return this.innings.length >= 2; }
  get mainTied() { return this.mainDone && this.innings[0].runs === this.innings[1].runs; }
  get superDecided() {
    const n = this.supers.length;
    return n >= 2 && n % 2 === 0 && this.supers[n - 2].runs !== this.supers[n - 1].runs;
  }
  // True while super overs are being played.
  get inSuper() { return this.superOverEnabled && this.mainTied && !this.superDecided; }
  get maxOvers() { return this.inSuper ? SUPER_OVERS : this.overs; }
  get maxWickets() { return this.inSuper ? SUPER_WICKETS : this.mainWickets; }
  get maxBalls() { return this.maxOvers * this.ballsPerOver; }
  // 0-based number of the super over round being played (or the last one played).
  get superRound() { return Math.floor(Math.max(0, this.supers.length - (this.superDecided ? 1 : 0)) / 2); }
  // True when the innings being played is the chase (second innings of the match or of a super over).
  get isChase() { return this.inSuper ? this.supers.length % 2 === 1 : this.innings.length === 1; }
  // What the break card between innings should offer next: 'chase' | 'super' | 'superChase' | 'superAgain' | null.
  get breakKind() {
    if (this.isOver) return null;
    if (!this.mainDone) return 'chase';
    const n = this.supers.length;
    if (n === 0) return 'super';
    return n % 2 === 1 ? 'superChase' : 'superAgain';
  }

  // winner: 'user' | 'opp'; decision: 'bat' | 'bowl'
  setToss({ winner, decision, call = null, flip = null }) {
    if (winner !== 'user' && winner !== 'opp') throw new Error('winner must be user or opp');
    if (decision !== 'bat' && decision !== 'bowl') throw new Error('decision must be bat or bowl');
    this.toss = { winner, decision, call, flip };
  }

  other(side) { return side === 'user' ? 'opp' : 'user'; }

  get firstBatting() {
    if (!this.toss) throw new Error('Toss not set');
    return this.toss.decision === 'bat' ? this.toss.winner : this.other(this.toss.winner);
  }
  // 0 = first innings, 1 = chase, 2 = main match over (within a super over: 0 or 1)
  get inningsIndex() { return this.inSuper ? this.supers.length % 2 : this.innings.length; }
  get isOver() {
    if (!this.mainDone) return false;
    if (!this.mainTied || !this.superOverEnabled) return true;
    return this.superDecided;
  }
  get battingSide() {
    if (this.inSuper) {
      const first = this.superRound % 2 === 0 ? this.other(this.firstBatting) : this.firstBatting;
      return this.supers.length % 2 === 0 ? first : this.other(first);
    }
    return this.inningsIndex === 0 ? this.firstBatting : this.other(this.firstBatting);
  }
  get fieldingSide() { return this.other(this.battingSide); }
  get userBatting() { return this.battingSide === 'user'; }
  teamId(side) { return side === 'user' ? this.user : this.opp; }

  // First-innings runs + 1, once the first innings is in (within a super over: that round's first innings).
  get target() {
    if (this.inSuper) return this.supers.length % 2 === 1 ? this.supers[this.supers.length - 1].runs + 1 : null;
    return this.innings.length ? this.innings[0].runs + 1 : null;
  }

  chase(live) {
    return chaseStatus({ target: this.target, ...live, maxBalls: this.maxBalls, maxWickets: this.maxWickets });
  }

  // True when the current innings should end now (all out, overs up, or the chase is decided).
  inningsOver(live) {
    if (live.wickets >= this.maxWickets || live.legalBalls >= this.maxBalls) return true;
    return this.isChase && live.runs >= this.target;
  }

  // summary: { runs, wickets, legalBalls, ...anything else to keep (extras, fours, ...) }
  completeInnings(summary) {
    if (this.isOver) throw new Error('Match is already over');
    const entry = { side: this.battingSide, ...summary };
    if (this.inSuper) this.supers.push(entry);
    else this.innings.push(entry);
  }

  // { winner: 'user' | 'opp' | 'tie', marginType: 'runs' | 'wickets' | null, margin, outcome }
  result() {
    if (!this.isOver) return null;
    const [a, b] = this.innings;
    let winner, marginType = null, margin = 0;
    if (b.runs > a.runs) { winner = b.side; marginType = 'wickets'; margin = Math.max(0, this.maxWickets - b.wickets); }
    else if (b.runs < a.runs) { winner = a.side; marginType = 'runs'; margin = a.runs - b.runs; }
    else winner = 'tie';
    if (winner === 'tie' && this.superOverEnabled) { // settled by the last super-over round
      const n = this.supers.length;
      const x = this.supers[n - 2], y = this.supers[n - 1];
      const w = y.runs > x.runs ? y.side : x.side;
      return { winner: w, marginType: 'superover', margin: Math.abs(x.runs - y.runs), outcome: w === 'user' ? 'won' : 'lost', superOvers: n / 2 };
    }
    const outcome = winner === 'tie' ? 'tied' : winner === 'user' ? 'won' : 'lost';
    return { winner, marginType, margin, outcome };
  }
}

// "India won by 24 runs", "Australia won by 3 wickets", "Match tied".
export function resultText(res, names) {
  if (!res) return '';
  if (res.winner === 'tie') return 'Match tied';
  const who = names[res.winner];
  if (res.marginType === 'superover') return `${who} won the super over${res.superOvers > 1 ? ` (after ${res.superOvers} super overs)` : ''}`;
  if (res.marginType === 'runs') return `${who} won by ${plural(res.margin, 'run')}`;
  return res.margin > 0 ? `${who} won by ${plural(res.margin, 'wicket')}` : `${who} won off the last wicket`;
}

// ---------------------------------------------------------------- AI batting
function gauss(rnd) {
  const u = Math.max(1e-9, rnd()), v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// v8.0.2: 0 up to 8 an over, 1 at 14 or more: how badly a chase needs boundaries. Zero for a first innings and a comfortable chase,
// so normal play is unchanged; it only bites when the required rate climbs.
export const chaseNeed = (rr) => clamp(((Number.isFinite(rr) ? rr : 18) - 8) / 6, 0, 1);
function needOf(s) {
  if (!s || !s.chasing || s.target == null) return 0;
  const left = Math.max(1, s.maxBalls - s.legalBalls);
  return chaseNeed(Math.max(0, s.target - s.runs) / left * 6);
}

// How hard the AI side is going for runs, 0..1.
// situation: { chasing, target, runs, wickets, legalBalls, maxBalls, maxWickets }
// v7.9: `profile` (batter style, see src/ai/ai.js) and `faced` add the match-awareness terms; without them it is the v7.8 formula.
export function aiIntent({ difficulty = 'medium', situation, pressure = 0, profile = null, faced = null }) {
  const d = difficultyOf(difficulty);
  const s = situation;
  const frac = s.maxBalls ? s.legalBalls / s.maxBalls : 0;
  let intent = d.aiAggression + 0.25 * Math.max(0, frac - 0.6) / 0.4;
  if (s.chasing && s.target != null) {
    const c = chaseStatus({ target: s.target, runs: s.runs, wickets: s.wickets, legalBalls: s.legalBalls, maxBalls: s.maxBalls, maxWickets: s.maxWickets });
    const rr = Number.isFinite(c.reqRate) ? c.reqRate : 18;
    intent += 0.3 * clamp((rr - 7) / 7, -1, 1.5) + 0.2 * chaseNeed(rr); // v8.0.2: behind the rate he really goes for it
  }
  intent -= 0.025 * s.wickets;
  intent += 0.3 * pressure * pressureOf(difficulty).crack; // v7.8: a batter under pressure forces the issue (more risk, more false shots)
  if (profile) intent += matchIntentAdjust({ difficulty, profile, situation: s, faced });
  return clamp(intent, 0.05, 0.95);
}

// How brave the AI batters are when running, 0..1 (feeds resolveRunning's `risk`).
// v7.9: with a style `profile` and the `situation` it is situation-aware (see runRisk in src/ai/ai.js).
export const aiRunRisk = (intent, opts = null) => (opts && opts.profile ? runRisk({ intent, ...opts }) : 0.2 + 0.3 * intent);

// One delivery from the AI batter's point of view.
// batter: { bat, power } ratings 0..100. ball: where it will be at the bat – { x, y } (x absolute,
// y height), plus speed, spin (facing a spinner), move (0..1 swing/turn), slower (slower ball).
// Returns { swing, t, aim, loft, defend, advance, intent }. `t` is the planned timing in the same
// units as the human hit: 0 = middle of the window, negative = early (leg side), positive = late.
const LOFT_CHANCE = 0.3; // v7.8: was 0.55 (sixes were ~18% of balls); overridable through `tune.loftChance`
// v7.9: optional `profile` (batter style), `field` ([[x, z], ...] fielder positions) and `faced` make it read the field and the match.
export function aiShotPlan({ batter, ball, situation, difficulty = 'medium', rnd = rand, quality = null, pressure = 0, tune = null, profile = null, field = null, faced = null, strengths = null }) {
  const d = difficultyOf(difficulty);
  const pr = pressureOf(difficulty);
  const pf = profile || NEUTRAL_PROFILE;
  // v7.10.1: the last over is a slog (and the last fifth of the innings leans that way): no forward defence, more intent
  const ballsLeft = situation && situation.maxBalls ? situation.maxBalls - (situation.legalBalls || 0) : null;
  const lastOver = ballsLeft != null && situation.maxBalls >= 12 && ballsLeft <= 6;
  const death = ballsLeft != null && situation.maxBalls >= 12 && ballsLeft <= situation.maxBalls * 0.2;
  const intent = Math.max(aiIntent({ difficulty, situation, pressure, profile, faced }), lastOver ? 0.85 : 0);
  const q = quality == null ? 0 : quality;   // v7.8: how good this ball is (see src/match/pressure.js); null keeps the old behaviour
  const none = { swing: false, t: 0, aim: 0, loft: false, defend: false, advance: false, intent, power: 1, q };

  const inReach = Math.abs(ball.x) <= 1.4 && ball.y >= 0.12 && ball.y <= 2.0;
  const onTarget = Math.abs(ball.x) < 0.35 && ball.y < 0.95;
  const wide = Math.abs(ball.x) > 1.0;

  // v8.4: a steep chase in the closing overs is a slog: nearly every ball is a swing for the fence (tune.slog = 0 switches it off)
  const slog = clamp(needOf(situation) * (death ? 1 : 0.5) * (tune && tune.slog != null ? tune.slog : 1), 0, 1);
  let swing;
  if (!inReach) swing = false;
  else if (onTarget) swing = true;
  else if (wide) swing = rnd() < 0.18 * intent * pf.wideSwing * (1 + 2 * slog);
  else swing = rnd() < 0.5 + 0.45 * intent;
  if (!swing) return none;

  const need = needOf(situation); // v8.0.2
  const defend = !lastOver && rnd() < clamp(((1 - intent) * 0.5 + (onTarget ? 0.1 : 0)) * pf.defend * (death ? 0.3 : 1) * (1 - 0.8 * need), 0, 0.8);
  let loft = false, aim = 0, advance = false, gap = null;
  if (!defend) {
    // v7.9 gap awareness: with the field known, a field that is thin in the air (a ring with the boundary open) invites
    // the lofted shot and a field with riders out invites the ground shot; the direction then follows the open line.
    const prior = aimPrior(ball.x);
    const gv = field ? gapValues(field) : null;
    const loftMod = gv ? clamp(1 + 0.45 * awarenessOf(difficulty) * airAdvantage(gv, prior), 0.45, 1.6) : 1;
    loft = rnd() < Math.max(0.85 * slog, intent * (tune && tune.loftChance != null ? tune.loftChance : d.aiLoft != null ? d.aiLoft : LOFT_CHANCE) * (0.5 + (batter.power ?? 60) / 100) * pf.loft * loftMod * (1 + 1.0 * need));
    const r = rnd();
    if (gv) { const c = chooseAim({ gv, prior, loft, k: gapKOf(difficulty), r }); aim = c.aim; gap = c.gap; }
    else if (ball.x > 0.4) aim = r < 0.55 ? 1 : r < 0.8 ? 0 : -1;
    else if (ball.x < -0.2) aim = r < 0.55 ? -1 : r < 0.8 ? 0 : 1;
    else aim = r < 0.25 ? -1 : r < 0.75 ? 0 : 1;
    // v8.0: he steps out to a ball he can get to the pitch of (full or good length) and stays in for the rest; a spin
    // player is bolder. The length is read as the ball arrives, as the quality read above already does.
    const lenF = ball.len == null ? 1 : lengthBand(ball.len) === 'short' || lengthBand(ball.len) === 'length' ? 0.15 : 1;
    advance = !!ball.spin && !loft ? rnd() < 0.25 * intent * pf.advance * lenF * (1 + 0.5 * (strengths ? strengths.spin : 0)) : false;
  }

  const bat = batter.bat ?? 60;
  let sigma = d.aiTimingSigma * (1.3 - 0.6 * bat / 100) * (1 + 0.3 * clamp(ball.move ?? 0, 0, 1)) * (ball.spin ? pf.sigmaSpin : pf.sigmaPace);
  // v7.8: a good ball and a rattled batter both widen the timing error; Hard exploits loose balls, Easy cracks sooner
  const tn = { qSigma: 0.1, pSigma: 0.1, qPower: 0.25, pPower: 0.08, loftChance: 0.3, loftPower: 0.95, ...(tune || {}) };
  sigma *= 1 + tn.qSigma * q / pr.punish + tn.pSigma * pr.crack * pressure;
  if (strengths) sigma *= clamp(1 - 0.12 * strengths.consistency - 0.08 * (ball.spin ? strengths.spin : strengths.pace), 0.75, 1.25); // v8.0
  if (loft) sigma *= 1.1;
  if (ball.spin) sigma *= tn.spinSigma != null ? tn.spinSigma : d.aiSpin; // v9.3: a steadier AI bat against spin (`tune.spinSigma` overrides for trials)
  if (defend) sigma *= 0.7;
  let t = gauss(rnd) * sigma;
  if (ball.slower) t -= 0.25 * (1.2 - bat / 100); // through the shot early against a slower ball
  // shot speed: the difficulty's base, softer against a good ball and under pressure (a loose ball is hit hard)
  const power = (tune && tune.aiPower != null ? tune.aiPower : d.aiPower) * clamp(1 - tn.qPower * q / pr.punish - tn.pPower * pr.crack * pressure, 0.5, 1.05) * (loft ? tn.loftPower : 1);
  return { swing: true, t: clamp(t, -1.6, 1.6), aim, loft, defend, advance, intent, power, q, gap, style: pf.style };
}

// ---------------------------------------------------------------- the user's bowling
export const LINES = ['leg', 'middle', 'off'];
export const LENGTHS = ['yorker', 'full', 'good', 'short'];
export const LINE_X = { leg: -0.2, middle: 0.0, off: 0.45 };
export const LENGTH_RANGE = { yorker: [0.9, 1.5], full: [2.0, 3.2], good: [3.8, 5.2], short: [6.8, 8.2] };
export const LINE_LABEL = { leg: 'Leg', middle: 'Middle', off: 'Off' };
export const LENGTH_LABEL = { yorker: 'Yorker', full: 'Full', good: 'Good', short: 'Short' };

// Step a selector by +1 / -1 within its list, staying inside the ends.
export const stepChoice = (list, cur, dir) => list[clamp(list.indexOf(cur) + dir, 0, list.length - 1)];

// Turn the user's chosen line/length into the delivery that is actually bowled. The bowler's rating
// (via `profile`: { lineSpread, wideChance } from bowlerProfile) and the difficulty set the error.
// Returns { line, length, wide } where line is x at the stumps and length is metres from the stumps.
export function userDelivery({ profile, line = 'middle', length = 'good', difficulty = 'medium', errMul = 1, wideAdd = 0, rnd = rand }) {
  const d = { ...difficultyOf(difficulty) };
  d.bowlError *= errMul; // v6: the release meter and pace choice scale the error
  const f = clamp((profile.lineSpread ?? 1) / 1.6, 0.3, 1);
  if (rnd() < (profile.wideChance ?? 0) * 0.5 * d.bowlError + wideAdd) { // v8.23: wideAdd is the release grade's extra risk
    const side = line === 'leg' ? -1 : line === 'off' ? 1 : (rnd() < 0.5 ? -1 : 1);
    return { line: side * (1.25 + 0.4 * rnd()), length: clamp(sampleLength(length, rnd), 0.7, 8.6), wide: true };
  }
  const x = LINE_X[line] + (rnd() - 0.5) * (profile.lineSpread ?? 1) * 0.9 * d.bowlError;
  const len = sampleLength(length, rnd) + (rnd() - 0.5) * 2.0 * f * d.bowlError;
  return { line: x, length: clamp(len, 0.7, 8.6), wide: false };
}
function sampleLength(length, rnd) {
  const [lo, hi] = LENGTH_RANGE[length] || LENGTH_RANGE.good;
  return lo + (hi - lo) * rnd();
}

// ---------------------------------------------------------------- adaptive AI field
// Move outfielders toward where the user keeps scoring. `shots` = landing points { x, z } of the
// user's scoring shots (boundaries and twos/threes). `setting` = { keeper:[x,z], fielders:[[x,z]...] }.
// strength 0..1 sets how many fielders move (up to 3). Returns a new setting.
export function adaptField(setting, shots, strength) {
  const copy = { keeper: [...setting.keeper], fielders: setting.fielders.map((f) => [...f]) };
  if (strength <= 0 || shots.length < 3) return copy;
  let sx = 0, sz = 0;
  for (const s of shots) {
    const m = Math.hypot(s.x, s.z) || 1;
    sx += s.x / m; sz += s.z / m;
  }
  const mag = Math.hypot(sx, sz) / shots.length;
  if (mag < 0.25) return copy; // scoring all round the ground: nothing to adapt to
  const hx = sx / (mag * shots.length), hz = sz / (mag * shots.length);
  const n = Math.round(strength * 3);
  const cand = copy.fielders
    .map((f, i) => ({ i, r: Math.hypot(f[0], f[1]), cos: (f[0] * hx + f[1] * hz) / (Math.hypot(f[0], f[1]) || 1) }))
    .filter((c) => c.r >= 18 && copy.fielders[c.i][1] < BAT_Z - 3)
    .sort((a, b) => a.cos - b.cos)
    .slice(0, n);
  cand.forEach((c, k) => {
    const r = clamp(c.r, 20, 54);
    const off = (k - (cand.length - 1) / 2) * 8; // fan them out sideways
    copy.fielders[c.i] = [hx * r - hz * off, hz * r + hx * off];
  });
  return copy;
}

// ---------------------------------------------------------------- win/loss record
export const RECORD_KEY = 'cricket-record-v5';
const blank = () => ({ played: 0, won: 0, lost: 0, tied: 0 });
export const emptyRecord = () => ({
  v: 1, ...blank(), streak: 0, bestStreak: 0, best: {}, faced: 0, bounds: 0, // v8.34: legal balls you batted in real matches, and boundaries among them
  byDifficulty: { easy: blank(), medium: blank(), hard: blank() }, recent: [],
});

const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
// Accepts anything (corrupt storage included) and returns a valid record.
export function normalizeRecord(raw) {
  const r = emptyRecord();
  if (!raw || typeof raw !== 'object') return r;
  for (const k of ['played', 'won', 'lost', 'tied', 'bestStreak']) r[k] = num(raw[k]);
  r.faced = num(raw.faced); r.bounds = Math.min(num(raw.bounds), r.faced);
  r.streak = Number.isFinite(raw.streak) ? Math.trunc(raw.streak) : 0;
  if (raw.best && typeof raw.best === 'object') {
    for (const [o, v] of Object.entries(raw.best)) if (num(v) > 0) r.best[o] = num(v);
  }
  for (const id of DIFFICULTY_IDS) {
    const b = raw.byDifficulty && raw.byDifficulty[id];
    if (b) for (const k of ['played', 'won', 'lost', 'tied']) r.byDifficulty[id][k] = num(b[k]);
  }
  if (Array.isArray(raw.recent)) r.recent = raw.recent.filter((e) => e && typeof e === 'object').slice(0, 10);
  return r;
}

// outcome: 'won' | 'lost' | 'tied'. userBest = the user's highest innings total in the match.
// Returns a new record (the input is not changed).
export function applyResult(rec, { outcome, overs, userBest = 0, userRuns = null, oppRuns = null, opp = null, difficulty = 'medium', when = null, venue = null, faced = 0, bounds = 0 }) {
  if (!['won', 'lost', 'tied'].includes(outcome)) throw new Error('bad outcome');
  const r = normalizeRecord(JSON.parse(JSON.stringify(rec || {})));
  r.played++; r[outcome]++;
  r.faced += num(faced); r.bounds = Math.min(r.bounds + num(bounds), r.faced);
  const diff = DIFFICULTY_IDS.includes(difficulty) ? difficulty : 'medium';
  r.byDifficulty[diff].played++; r.byDifficulty[diff][outcome]++;
  if (outcome === 'won') r.streak = r.streak > 0 ? r.streak + 1 : 1;
  else if (outcome === 'lost') r.streak = r.streak < 0 ? r.streak - 1 : -1;
  else r.streak = 0;
  r.bestStreak = Math.max(r.bestStreak, r.streak);
  const key = String(overs);
  const isNewBest = userBest > (r.best[key] || 0);
  if (isNewBest) r.best[key] = userBest;
  r.recent.unshift({ outcome, overs, userRuns, oppRuns, opp, difficulty: diff, when, venue: typeof venue === 'string' ? venue : null });
  r.recent = r.recent.slice(0, 10);
  r.newBest = isNewBest; // transient flag for the result card; not persisted by saveRecord
  return r;
}

export const winPercent = (r) => (r.played ? Math.round((r.won / r.played) * 100) : 0);

// `storage` is anything with getItem/setItem (localStorage, or a stub in tests). Never throws.
// seedBest: { [overs]: score } used only when nothing is stored yet (e.g. pre-v5 best scores).
export function loadRecord(storage, seedBest = {}) {
  let raw = null;
  try { raw = JSON.parse(storage.getItem(RECORD_KEY) || 'null'); } catch { raw = null; }
  const r = normalizeRecord(raw);
  if (!raw) for (const [o, v] of Object.entries(seedBest)) if (num(v) > 0) r.best[o] = num(v);
  return r;
}
export function saveRecord(storage, rec) {
  try {
    const { newBest, ...clean } = rec;
    storage.setItem(RECORD_KEY, JSON.stringify(clean));
    return true;
  } catch { return false; }
}
