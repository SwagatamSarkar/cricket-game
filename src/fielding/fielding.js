// Pure fielding logic: catch probability, running between the wickets, field placements.
import { BAT_Z, stepBall } from '../ball/physics.js';
import { powerplayOvers } from '../match/powerplay.js';
import { rand } from '../core/rng.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Probability that a fielder holds a chance. dist = metres from the ball, height = ball height,
// speed = ball speed, skill 0..1.
export function catchChance({ dist = 0, speed = 10, height = 1.3, skill = 0.8, dive = false, edge = false, move = 0 }) {
  // v6.6.2: tuned so a fair chance (within about 0.6 m, between knee and head height, not hit at full pace) is held
  // about 80% of the time (see test/v662.test.js); hard ones (pace, awkward height, a stretch) still drop.
  let p = 0.49 + 0.4 * skill;
  p -= 0.006 * Math.max(0, speed - 16);
  if (height < 0.5) p -= 0.2;
  else if (height < 0.9) p -= 0.04;
  else if (height > 2.0) p -= 0.25;
  p -= 0.3 * Math.max(0, dist - 0.7);
  if (dive) p -= 0.1;
  if (edge) p -= 0.04; // late deflections are harder to pick up
  p += move; // v8.2: settled under the ball (+) or running on to it (-)
  return clamp(p, 0.03, 0.97);
}

// v7.10.1: a dropped catch used to leave the ball flying on at full pace, so a deep fielder who put one down watched it
// roll to the rope for four (and the same hit always did). A fumbled ball now loses most of its pace off his hands and
// drops near him, so he can pick it up and the batters usually get a run or two instead. Pure: mutates and returns `b`.
export const SPILL_KEEP = 0.16;
export function spillBall(b, keep = SPILL_KEEP) {
  b.vx *= keep; b.vz *= keep;
  b.vy = Math.min(b.vy, 0) * 0.3;
  b.ax = 0; b.turn = 0;
  return b;
}

// v6.6.2: a dive at a ball this hopeless is just a ball that beat the fielder: no catch is rolled and nothing is "dropped".
export const MIN_CATCH_CHANCE = 0.2;

// ---- running between the wickets (times in seconds after the ball is hit)
export const RUN_REACT = 0.2;
export const RUN_FIRST = 2.9;
export const RUN_NEXT = 2.5;
export const THROW_SPEED = 26;
export const THROW_RELEASE = 0.45;
export const MAX_RUNS = 3;

// Time at which run n is completed.
export const runTime = (n) => (n <= 0 ? 0 : RUN_REACT + RUN_FIRST + (n - 1) * RUN_NEXT);

// fieldTime: seconds until a fielder gets to the ball; throwDist: distance of the throw to the stumps.
// risk 0..1: how brave the batters are. Returns { runs, attempted, safe, runOut, arrive }.
// v7.9: `decide(safe)` lets the batters take fewer than the safe runs (strike rotation); they then take no extra risk.
/**
 * v8.2: how likely a throw is to hit the stumps when a batter is short. Falls with the throw's length, a fielder who dived
 * or is off balance, and a low fielding rating; skill 0.8 at 20 m is about 0.6 (the old fixed value).
 */
export function throwAccuracy({ skill = 0.8, dist = 20, offBalance = false } = {}) {
  return clamp(0.35 + 0.45 * skill - 0.006 * dist - (offBalance ? 0.12 : 0), 0.15, 0.9);
}
/** v8.2: chance that a missed throw at the stumps runs on past them for an extra run (more when it was a long throw). */
export const overthrowChance = (dist = 20, skill = 0.8) => clamp(0.12 + 0.006 * dist + 0.2 * (0.8 - skill), 0.05, 0.4);

/**
 * v8.3: having set off for a risky extra run, the batters see the fielder is going to win and turn back. Never when the run would
 * be late by less than 0.2 s (they commit); up to 70% when it is 0.7 s late or more, scaled by `aw` (0..1, how well the
 * batters read it: the AI's awareness, or a fixed 0.7 for yours).
 */
export const turnBackChance = (margin, aw = 0.7) => clamp((margin - 0.2) / 0.5, 0, 1) * 0.7 * clamp(aw, 0, 1);

export function resolveRunning({ fieldTime, throwDist, risk = 0.3, accuracy = 0.6, rnd = rand, decide = null, overthrows = false, overP = 0, turnBack = 0 }) {
  const arrive = fieldTime + THROW_RELEASE + throwDist / THROW_SPEED;
  let safe = 0;
  while (safe < MAX_RUNS && runTime(safe + 1) <= arrive) safe++;
  if (decide && safe > 0) {
    const k = clamp(Math.floor(decide(safe)), 0, safe);
    if (k < safe) return { runs: k, attempted: k, safe, runOut: false, arrive };
  }
  let attempted = safe;
  if (safe < MAX_RUNS) {
    const margin = runTime(safe + 1) - arrive; // how late the next run would be
    if (margin < 0.9 && rnd() < (0.03 + 0.4 * risk) * (1 - margin / 0.9)) attempted = safe + 1;
  }
  const risky = attempted > safe;
  // v8.3: only drawn when asked for (turnBack > 0), so older callers keep their random stream
  if (risky && turnBack > 0 && rnd() < turnBackChance(runTime(safe + 1) - arrive, turnBack)) {
    return { runs: safe, attempted, safe, runOut: false, arrive, risky: true, missed: false, over: 0, turned: true };
  }
  const runOut = risky && rnd() < accuracy;
  // v8.2: a miss with a batter short can run on for an overthrow (only when asked for, so older callers keep their draws)
  const over = overthrows && risky && !runOut && rnd() < overP ? 1 : 0;
  return { runs: runOut ? attempted - 1 : attempted + over, attempted: attempted + over, safe, runOut, arrive, risky, missed: risky && !runOut, over };
}

// Field placements (x: + = off side, z: behind the batter is > BAT_Z). Nine fielders plus a keeper.
// v7.7: field presets. 'auto' picks one from the match situation (see autoPreset). Every preset has nine fielders plus the keeper.
export const FIELD_PRESETS = ['auto', 'attacking', 'balanced', 'defensive', 'death'];
export const FIELD_LABEL = { auto: 'Auto', attacking: 'Attack', balanced: 'Balanced', defensive: 'Defend', death: 'Death' };
const PACE_FIELDS = {
  // three slips and a gully: for a new ball or when wickets are needed
  attacking: { keeper: [0.1, BAT_Z + 9], fielders: [[2.0, BAT_Z + 8.4], [3.6, BAT_Z + 7.6], [16, -8], [-14, -10], [6.4, BAT_Z + 4.8], [38, -26], [-54, -4], [54, -2], [0, -56]] },
  // one slip and a gully, a ring of cover, mid-wicket and mid-off, four on the fence
  balanced: { keeper: [0.1, BAT_Z + 9], fielders: [[2.0, BAT_Z + 8.4], [6.4, BAT_Z + 4.8], [16, -8], [-14, -10], [8, -24], [38, -26], [-54, -4], [54, -2], [0, -56]] },
  // no catchers: a ring at the edge of the circle and sweepers
  defensive: { keeper: [0.1, BAT_Z + 9], fielders: [[30, 2], [26, -20], [8, -32], [-12, -32], [-28, -12], [-40, -4], [44, -34], [-42, -36], [0, -56]] },
  // boundary riders for the last overs: fine leg, third man, long-on, long-off, deep cover and deep square
  death: { keeper: [0.1, BAT_Z + 9], fielders: [[22, -14], [-20, -12], [50, -10], [40, -42], [0, -58], [-40, -42], [-52, -10], [-54, 14], [50, 22]] },
};
const SPIN_FIELDS = {
  attacking: { keeper: [0.1, BAT_Z + 5.5], fielders: [[2.2, BAT_Z + 7.2], [-3.2, BAT_Z - 2.4], [4.2, BAT_Z - 2.6], [-2.2, BAT_Z - 4], [16, -8], [-14, -10], [38, -26], [-54, -4], [0, -56]] },
  balanced: { keeper: [0.1, BAT_Z + 5.5], fielders: [[2.2, BAT_Z + 7.2], [-3.2, BAT_Z - 2.4], [16, -8], [-14, -10], [-36, -28], [38, -26], [-54, -4], [54, -2], [0, -56]] },
  defensive: { keeper: [0.1, BAT_Z + 5.5], fielders: [[30, 2], [26, -20], [8, -32], [-12, -32], [-28, -12], [-40, -4], [44, -34], [-42, -36], [0, -56]] },
  death: PACE_FIELDS.death,
};

/**
 * The preset the AI (or Auto) uses. Powerplay overs and a side in trouble get an attacking field, the last fifth of the
 * innings gets boundary riders, otherwise balanced. A chase that is going away from the batters also attacks.
 */
export function autoPreset({ legalBalls = 0, maxBalls = 30, perOver = 6, wickets = 0, maxWickets = 10, chasing = false, target = 0, runs = 0, legacyPp = false } = {}) {
  const overs = Math.max(1, Math.round(maxBalls / perOver));
  const over = Math.floor(legalBalls / perOver);
  const pp = legacyPp ? Math.max(1, Math.round(overs * 0.25)) : Math.max(1, powerplayOvers(overs)); // v8.3: one source for the length (legacyPp = V8OFF=powerplay)
  const dth = Math.max(1, Math.round(overs * 0.2));
  if (over >= overs - dth) return 'death';
  if (over < pp) return 'attacking';
  if (wickets >= Math.ceil(maxWickets * 0.6)) return 'attacking';
  if (chasing && target > 0) {
    const need = target - runs, left = Math.max(1, maxBalls - legalBalls);
    if (need / left > 1.6) return 'defensive'; // a big asking rate: the batters have to hit, so protect the boundary
  }
  return 'balanced';
}

export function fieldSetting(kind, preset = 'balanced') {
  const table = kind === 'spin' ? SPIN_FIELDS : PACE_FIELDS;
  return table[preset] || table.balanced;
}

// v6.3: where a fielder behind the batter can meet a ball that has just come off the bat (an edge).
// `ball` is the ball state after the shot; `fielders` is a list of [x, z]. Follows the ball with the game's
// own stepper and returns the fielder whose reach (lateral distance to the path while the ball is at a
// catchable height) is smallest: { index, x, y, z, t, dist }, or null if nobody can get near it.
export function interceptPoint(ball, fielders, { maxDist = 4, maxT = 1.6, dt = 1 / 60 } = {}) {
  const b = { x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: 0, onPitch: false, ax: 0, turn: 0 };
  let best = null;
  for (let t = 0; t < maxT; t += dt) {
    if (stepBall(b, dt) || b.bounces > 0) break;
    if (b.y < 0.3 || b.y > 2.4) continue;
    fielders.forEach(([fx, fz], index) => {
      const dist = Math.hypot(fx - b.x, fz - b.z);
      if (dist < maxDist && (!best || dist < best.dist)) best = { index, x: b.x, y: b.y, z: b.z, t, dist };
    });
  }
  return best;
}


// v6.6: who can actually get to a ball that has been hit. Follows the ball with the game's own stepper and, for each
// fielder, finds the first moment he could be at the ball's position (reaction delay, then running at `speed`) while the
// ball is at a playable height. Returns one entry per fielder: { t, x, z } or null if he never gets there.
// The old rule sent whoever stood nearest to where the ball first landed, so a flick to leg always went to the same man.
export function interceptTimes(ball, fielders, { speed = 8, reaction = 0.25, maxT = 7, dt = 1 / 30, boundary = 62, maxY = 2.2, catchBand = [0.8, 2.0] } = {}) {
  const b = { x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces || 0, onPitch: false, ax: 0, turn: 0 };
  // v6.6.2: for each fielder keep the first point where he can take the ball in the air (`air`, at catching height) as
  // well as the first point where he can stop it at all. An air interception wins, so fielders go to a catching
  // position under a high ball instead of to where it first rolls.
  const ground = fielders.map(() => null), air = fielders.map(() => null);
  for (let t = dt; t < maxT; t += dt) {
    stepBall(b, dt);
    if (Math.hypot(b.x, b.z) >= boundary) break;
    if (b.y > maxY) continue;
    const inBand = b.bounces === 0 && b.vy <= 0 && b.y >= catchBand[0] && b.y <= catchBand[1];
    fielders.forEach(([fx, fz], i) => {
      const can = reaction + Math.hypot(fx - b.x, fz - b.z) / speed <= t;
      if (!can) return;
      if (!ground[i]) ground[i] = { t, x: b.x, z: b.z };
      if (inBand && !air[i]) air[i] = { t, x: b.x, z: b.z, air: true };
    });
  }
  return fielders.map((_, i) => air[i] || ground[i]);
}

// The fielder who gets to the ball first: { index, t, x, z, air, all } or null when nobody can. A fielder who can
// take it in the air beats one who can only collect it on the ground, even if the ground fielder is a touch earlier.
export function chooseInterceptor(ball, fielders, opts) {
  const all = interceptTimes(ball, fielders, opts);
  let best = -1;
  const better = (e, cur) => !cur || (e.air && !cur.air) || (!!e.air === !!cur.air && e.t < cur.t);
  all.forEach((e, i) => { if (e && better(e, best < 0 ? null : all[best])) best = i; });
  return best < 0 ? null : { index: best, ...all[best], all };
}

// v7.2: when do the batters set off? Once the ball is clearly through the field. Edges used to be excluded outright, which
// meant a ball nicked past the slips and rolling away for several seconds was always a dot ball. Now an edge is treated like
// any other hit, but waits a little longer so a slip or keeper chance is settled before anyone sets off.
export function shouldSetOff({ time, nearest, sixBound = false, edge = false, extra = false }) {
  if (sixBound) return false;
  if (extra) return time > 0.2 && nearest > 3; // v8.18: a bye or leg bye is called at once
  return time > (edge ? 0.9 : 0.5) && nearest > 5;
}
