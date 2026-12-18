// Split out of main.js (v8.32): the AI batter, preparing the ball and the swing.
import { S } from '../state.js';
import { ballQuality, winProbability } from '../../match/pressure.js';
import { MATCHUP_WINDOW, ball, ballMesh, base_, batSgn, blob, bowler, bowlerStart, dbg, fielders, forcedShot, fxr, hidePitchMap, histOf, humanBats, innings, keyRel, keys, learnOn, order, ppNow, ppOff, shotMem, showLower, simCamKey, simNow, sound, trackPts, wearOn } from '../context.js';
import { aiShotPlan, difficultyOf, userDelivery } from '../../match/match.js';
import { rand } from '../../core/rng.js';
import { batterProfile } from '../../ai/ai.js';
import { CONTACT_HALF, CONTACT_Z, makeDelivery, stepBall } from '../../ball/physics.js';
import { nameForChoice, timeToZ, updateWear } from './delivery.js';
import { bowlerProfile } from '../../players/teams.js';
import { bowlerGifts, paceRisk, pickVariation, userPaceVariation, userSpinVariation } from '../../bowling/bowling.js';
import { MACHINE_ERR, machineSpeed, machineVariation } from '../../modes/practice.js';
import { AI_PACE_DISCIPLINE, AI_SETUP_USE, GOOD_LENGTH_ZONE, aiSetupPlan, ballRecord as setupRecord, setupScore } from '../../ai/setup.js';
import { counterBall, learnUse } from '../../ai/learn.js';
import { SHOT_LABEL, classifyShot, poseOf } from '../../batting/shots.js';
import { aiNoBallChance } from '../../bowling/bowlmeter.js';
import { applyWear } from '../../ball/wear.js';
import { applyConditions, bounceFactors } from '../../ball/conditions.js';
import { aimPoint, predictBounce } from '../../ball/landing.js';
import { releaseProfile } from '../../render/connect.js';
import { jitterOf, ritualTime, runupScale } from '../../match/pacing.js';
import { setState } from '../flow/session.js';
import { suspenseSeconds } from '../../audio/crowdaudio.js';
import { startRecording } from '../view/replaycontrol.js';
import { assistOf, heldRecently } from '../../batting/timing.js';
import { battingFit } from '../../batting/batting.js';

const OLD_AI_POWER = { easy: 1.02, medium: 0.96, hard: 0.88 }; // the v9.2 values, for V8OFF=retune93
export function planAI() {
  const arr = predictArrival();
  S.arrNow = arr;
  S.lastQuality = ballQuality({ x: arr.x, y: arr.y, pitchLen: S.pitchLen, speed: S.ballSpeed, move: S.moveNow, slower: S.variation.speedMul < 0.8, spin: S.bowlerKind === 'spin' });
  if (!(dbg.v8off && dbg.v8off.setup)) S.lastQuality = Math.max(0, Math.min(1, S.lastQuality + 0.1 * S.setupNow.score)); // v8.1.1: a set-up ball is harder to read
  const situation = {
    chasing: S.match.isChase, target: S.match.target,
    runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls,
    maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets,
    ...(ppOff() ? {} : { pp: ppNow() }), // v8.3: the real powerplay drives his powerplay intent
  };
  const plan = aiShotPlan({
    batter: S.curBatter,
    ball: {
      x: arr.x * batSgn(), y: arr.y, speed: S.ballSpeed, spin: S.bowlerKind === 'spin',
      move: Math.min(1, (Math.abs(S.variation.swing) + Math.abs(S.variation.turn)) / 3),
      slower: S.variation.speedMul < 0.8, len: S.pitchLen,
    },
    strengths: S.batStrengths,
    situation, difficulty: S.cfg.difficulty, rnd: dbg.aiRnd || rand,
    quality: S.lastQuality, pressure: S.tracker.value(situation), tune: dbg.v8off && dbg.v8off.retune93 ? { aiPower: OLD_AI_POWER[S.cfg.difficulty], spinSigma: 1, loftChance: 0.3, ...dbg.aiTune } : dbg.aiTune || null, // V8OFF=retune93 restores the pre-v9.3 AI batting numbers
    profile: S.aiProfileNow = batterProfile(S.curBatter, dbg.noSpread ? null : S.cfg.difficulty), faced: S.tracker.faced,
    field: S.practiceOn || dbg.noGapAI ? null : fielders.map((f) => [f.home.x * batSgn(), f.home.z]),
  });
  S.aiIntentNow = plan.intent;
  S.aiCtx = { left: S.match.maxBalls - innings.legalBalls, need: S.match.isChase ? S.match.target - innings.runs : null, wk: innings.wickets, swing: plan.swing, loft: !!plan.loft, defend: !!plan.defend, intent: +plan.intent.toFixed(2) }; // v8.4 measurement
  const half = CONTACT_HALF * S.windowMul;
  const swingAt = plan.swing ? Math.max(0, timeToZ(CONTACT_Z + Math.min(plan.t, 1) * half) - 0.12) : 0;
  return { plan, swingAt };
}
// a last over, or a chase that is still close in its closing stages
export function isTenseNow() {
  if (!S.match || S.practiceOn) return false;
  const left = S.match.maxBalls - innings.legalBalls;
  if (S.challenge) return left <= 2; // the whole challenge is a last over: hold only its end
  if (left <= innings.ballsPerOver) return true;
  if (!S.match.isChase || left > S.match.maxBalls * 0.3) return false;
  const pr = winProbability({ target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets });
  return pr > 0.3 && pr < 0.7;
}
export function prepareDelivery(choice, rel) {
  // The bowler's rating shapes speed, accuracy and wides; the variation shapes the movement.
  const prof = bowlerProfile(S.curBowler);
  const gifts = bowlerGifts(S.curBowler);
  prof.lineSpread /= gifts.control; // v8.1: a steady bowler strays less (a loose one more); averages out
  S.variation = pickVariation(S.curBowler);
  if (choice && !S.practiceOn && S.bowlerKind === 'spin') S.variation = userSpinVariation(S.curBowler, { kind: choice.spin, amount: choice.amount, pace: choice.pace }, dbg.bowlRnd || rand); // v7.7
  let line, length;
  const machineOn = S.practiceOn && S.userBatting && !!S.practiceBall;
  if (machineOn) {
    // the ball machine: your settings, a small fixed error and never a wide
    const pb = S.practiceBall;
    const mv = machineVariation(pb.type, dbg.bowlRnd || rand);
    const ud = userDelivery({ profile: { ...prof, wideChance: 0 }, line: pb.line, length: pb.length, difficulty: 'medium', errMul: MACHINE_ERR, rnd: dbg.bowlRnd || rand });
    S.variation = { ...mv, name: nameForChoice({ ...mv, name: mv.name === 'Straight' ? 'Good length' : mv.name }, pb.length, S.bowlerKind) };
    line = ud.line; length = ud.length;
  } else if (choice) {
    // v8.1: a pace bowler chooses the delivery too; trying more costs accuracy, and it only works at the right length
    let risk = { errMul: 1 };
    if (!S.practiceOn && S.bowlerKind === 'pace') {
      S.variation = userPaceVariation(S.curBowler, { kind: choice.ball, amount: choice.amount, length: choice.length }, dbg.bowlRnd || rand);
      risk = paceRisk({ kind: choice.ball, amount: choice.amount, length: choice.length, gifts });
    }
    const ud = userDelivery({ profile: prof, line: choice.line, length: choice.length, difficulty: S.cfg.difficulty, errMul: (rel ? rel.errMul : 1) * risk.errMul, wideAdd: rel ? rel.wideAdd || 0 : 0, rnd: dbg.bowlRnd || rand });
    S.variation = { ...S.variation, length: null, name: nameForChoice(S.variation, choice.length, S.bowlerKind) };
    S.deliveryNote = { grade: rel ? rel.grade : null, wide: !!ud.wide };
    line = ud.line; length = ud.length;
  } else {
    const wide = rand() < prof.wideChance;
    line = wide
      ? (rand() < 0.5 ? -1 : 1) * (1.3 + rand() * 0.5)
      : (rand() - 0.5) * prof.lineSpread * 1.1;
    let [lo, hi] = S.variation.length || [prof.lengthMin, prof.lengthMax];
    const disc = S.practiceOn || S.bowlerKind !== 'pace' || S.variation.length || dbg.v8off && (dbg.v8off.bowldisc || dbg.v8off.retune93) ? 0 : AI_PACE_DISCIPLINE[S.cfg.difficulty] || 0; // v9.4
    if (disc > 0 && rand() < disc) [lo, hi] = GOOD_LENGTH_ZONE;
    length = lo + rand() * (hi - lo);
    // v8.1.1: with some probability he follows the plan that sets this batter up (src/ai/setup.js), instead of a random ball
    const sp = S.practiceOn ? null : aiSetupPlan(histOf(order.striker), S.batStrengths, S.bowlerKind, { rnd: rand, use: AI_SETUP_USE[S.cfg.difficulty] ?? 0.4 });
    if (sp) {
      length = sp.len + (rand() - 0.5) * 0.6;
      line = wide ? line : sp.x + (rand() - 0.5) * prof.lineSpread * 0.8;
      if (S.bowlerKind === 'pace' && sp.speed === 'slow') S.variation = base_({ name: 'Slower ball', speedMul: 0.76 });
      else if (S.variation.speedMul < 0.85 || /^(Yorker|Bouncer)$/.test(S.variation.name)) S.variation = base_({});
      S.variation = { ...S.variation, length: null, name: nameForChoice(S.variation, sp.band === 'length' ? 'good' : sp.band, S.bowlerKind) };
    }
    // v8.26: he has noticed a shot that keeps scoring off him and bowls to take it away (the sim's rand, drawn only when he might)
    const dom = S.userBatting && !S.practiceOn && learnOn() ? shotMem.dominant(innings.legalBalls) : null;
    const lu = learnUse(difficultyOf(S.cfg.difficulty).fieldAdapt, dom);
    if (lu > 0 && rand() < lu) {
      const cb = counterBall(dom.type);
      length = cb.len + (rand() - 0.5) * 0.6;
      line = wide ? line : cb.x + (rand() - 0.5) * prof.lineSpread * 0.8;
      if (S.variation.speedMul < 0.85 || /^(Yorker|Bouncer)$/.test(S.variation.name)) S.variation = base_({});
      S.variation = { ...S.variation, length: null, name: nameForChoice(S.variation, cb.len < 1.8 ? 'yorker' : cb.len < 3.4 ? 'full' : cb.len < 5.6 ? 'good' : 'short', S.bowlerKind) };
      if (!S.learnNoted.has(dom.type) && dom.level >= 0.5) { S.learnNoted.add(dom.type); showLower('Bowler has noticed', `Your ${(SHOT_LABEL[dom.type] || dom.type).toLowerCase()}s are scoring`, 'he is bowling to stop them'); }
    }
  }
  S.ballSpeed = machineOn ? machineSpeed(S.practiceBall) : prof.speed * S.variation.speedMul * (rel ? rel.speedMul : 1);
  S.noBallNow = machineOn ? false : rel ? rel.noBall : (dbg.noBallRnd || rand)() < aiNoBallChance(prof);
  // v8.1.1: the ground and the weather change the movement, the bounce and the pace off the pitch (not in the nets)
  // v8.6 pitch wear: the more that has been bowled on it, the more it turns and the less it bounces (V8OFF=wear)
  const cm = S.practiceOn ? null : wearOn() ? applyWear(S.condMul, S.wearNow, S.wearBalls) : S.condMul;
  if (!S.practiceOn) { S.wearBalls++; updateWear(); }
  S.variation = applyConditions(S.variation, S.bowlerKind, cm);
  const bf = bounceFactors(cm);
  // v8.9: lines are chosen on the batter's own off side (the user's Off / Leg, the AI's set-up plan); a left-hander mirrors them.
  // Swing and turn from the bowler himself keep their world direction (the natural matchup); the user's Away / In pick follows the batter.
  const hs = batSgn();
  if (hs < 0 && choice && !S.practiceOn && S.bowlerKind === 'pace') S.variation = { ...S.variation, swing: S.variation.swing * hs };
  S.delivery = makeDelivery({ speed: S.ballSpeed, length, line: line * hs, swing: S.variation.swing, turn: S.variation.turn, bvy: bf.bvy, bvz: bf.bvz });
  // v8.1.1: how far this ball follows from what the batter has faced
  { const rec = S.practiceOn ? null : setupRecord({ len: length, x: line, kind: S.bowlerKind, speedMul: S.variation.speedMul });
    S.setupNow = rec ? { ...setupScore(histOf(order.striker), rec, S.batStrengths), rec } : { score: 0, reasons: [], rec: null }; }
  S.pitchLen = length;
  S.moveNow = Math.min(1, Math.max(Math.abs(S.variation.swing || 0) / 2.6, Math.abs(S.variation.turn || 0) / 3));
  // v8.9 matchup (V8OFF=lefty): movement away from the batter's bat (+) is harder to read than movement into him (-). It is signed
  // and centred, so a right-hander sees the mirror of what a left-hander sees from the same bowler; at most +-3% of the hitting window.
  S.matchupNow = dbg.v8off && dbg.v8off.lefty || S.practiceOn ? 0 : Math.max(-1, Math.min(1, Math.sign((S.variation.swing || 0) + (S.variation.turn || 0)) * hs * S.moveNow));
  S.windowMul *= 1 - MATCHUP_WINDOW * S.matchupNow;
  S.bounceInfo = S.userBatting ? predictBounce(S.delivery) : null; // drawn only while the marker is on, which can change mid-ball
  S.relFx = rel ? releaseProfile({ grade: rel.grade, pace: rel.pace }) : null;
  S.aimTarget = choice ? (() => { const a = aimPoint(choice.line, choice.length); return { ...a, x: a.x * hs }; })() : null;
  S.pitchReportNow = null;
  hidePitchMap();
  fxr.clearTrail();
  S.runupTime = (S.bowlerKind === 'pace' ? 1.1 : 0.85) * runupScale(S.cfg.pace) + S.bowlerAct.release; // v7.12: +-0.05 s by action

  const [x, y, z] = S.delivery.pos;
  const [vx, vy, vz] = S.delivery.vel;
  S.ballHeld = null;
  Object.assign(ball, { x, y, z, vx, vy, vz, bounces: 0, onPitch: true, ax: S.delivery.ax, turn: S.delivery.turn, pitchX: S.delivery.pitchX, bvy: S.delivery.bvy, bvz: S.delivery.bvz });
  trackPts.length = 0; S.trackN = 0; S.trackBounce = null;
  S.ballHeld = null;
  ballMesh.visible = false;
  blob.visible = false;
  bowler.position.copy(bowlerStart);
  S.releaseT = 0;
  S.stepTimer = 0;
  setState('runup');
  S.stateTime = 0;
  // v8.2: the bowler stands at his mark and the batter settles before the run-up (not in the nets); the length is derived from
  // the ball number, never from a random source, so a replay keeps the same timeline
  const nb = S.lastBatterChanged;
  S.lastBatterChanged = false;
  S.ritualLeft = S.practiceOn || S.simming || dbg.v8off && dbg.v8off.ritual ? 0 : ritualTime(S.cfg.pace, { newOver: innings.legalBalls % innings.ballsPerOver === 0, newBatter: nb, tense: isTenseNow(), jitter: jitterOf(innings.legalBalls, innings.runs, innings.wickets, simCamKey()) });
  if (!S.practiceOn && !S.simming) { const ss = suspenseSeconds(isTenseNow(), S.ritualLeft); if (ss > 0) sound.suspense(ss); } // v8.7
  startRecording();
  S.ai = humanBats() ? null : planAI();
}
// Where the ball will be (x, height) when it reaches the bat, used to choose the shot animation.
function predictArrival() {
  const b = { ...ball };
  for (let i = 0; i < 600 && b.z < CONTACT_Z; i++) stepBall(b, 1 / 120);
  return { x: b.x, y: b.y };
}
/** v9.0: where the ball will arrive, batter-relative (+ = off side), and its pitching length: what a tap assist reads. */
export function arrivalLine() { const a = predictArrival(); return { ballX: (a.x - S.strikerRig.root.position.x) * batSgn(), pitchLen: S.pitchLen }; }
export function startSwing(p = null) {
  if (S.state !== 'runup' && S.state !== 'bowling') return;
  if (S.swing.used) return;
  if (!humanBats() && !p) return; // the user only bats when their side does
  if (S.ritualLeft > 0 && !p) return; // v8.2: the bowler has not started his run-up yet
  const nowS = simNow();
  const held = (k) => heldRecently({ down: keys[k], releasedAt: keyRel[k], now: nowS, grace: assistOf(S.cfg.difficulty).grace });
  const o = p || { aim: (held('d') ? 1 : 0) - (held('a') ? 1 : 0), loft: held('w'), defend: held('s'), advance: held('shift') && !held('s') };
  S.swing.zStart = ball.z; S.swing.vzStart = Math.max(1, ball.vz);
  S.swing.used = true;
  S.swing.active = true;
  S.swing.t = 0; S.swing.pt = 0; S.swing.judged = false;
  S.swing.aim = p ? o.aim * batSgn() : o.aim; // the AI plans on the batter's own off side; swing.aim is screen-relative (D = +1)
  S.swing.loft = o.loft;
  S.swing.defend = o.defend;
  S.swing.advance = !!o.advance && !o.defend;
  S.swing.ai = !!p;
  const arr = predictArrival();
  const type = forcedShot() || classifyShot({
    thetaDeg: S.swing.aim * batSgn() * 25, loft: S.swing.loft, defend: S.swing.defend,
    ballY: arr.y, ballX: (arr.x - S.strikerRig.root.position.x) * batSgn(), spin: S.bowlerKind === 'spin',
    pitchLen: S.pitchLen, aim: S.swing.aim * batSgn(), ballSpeed: S.ballSpeed, t: 0, legacy: !!(dbg.v8off && dbg.v8off.newshots),
  });
  S.lastShotType = type;
  const bf = battingFit({ type, advance: S.swing.advance, pitchLen: S.pitchLen, spin: S.bowlerKind === 'spin', strengths: S.batStrengths, defend: S.swing.defend, loft: S.swing.loft, legacy: !!(dbg.v8off && dbg.v8off.newshots) });
  S.swing.foot = bf.foot; S.swing.band = bf.band; S.swing.fit = bf.fit; S.swing.skill = bf.skill;
  S.strikerRig.startSwing({ type: poseOf(type), foot: bf.foot });
  sound.whoosh();
}
