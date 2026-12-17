// Split out of main.js (v8.32): the per-frame steps the loop calls.
import { S } from '../state.js';
import { beginOverBreak, endOverBreak, endReady, goReady } from '../flow/matchflow.js';
import { ADVANCE, BOWLER_RELEASE, PHYS_DT, READY_AUTO, SPOT_NEAR, SWING_TIME, allFielders, ball, ballMesh, ballVec, batterLook, blob, bowler, bowlerAnim, bowlerStart, centreLook, challengeNow, dbg, farLook, fxr, innings, keeper, resultTimeNow, runners, showBanner, smooth01, sound, tickBanner, umpire } from '../context.js';
import { BAT_Z, stepBall } from '../../ball/physics.js';
import { liveState, setState } from '../flow/session.js';
import { $, hud } from '../hud/hud.js';
import { displayKmh } from '../../bowling/bowling.js';
import { fxTrigger, physicsStep, stepDiveSlide } from '../play/ballplay.js';
import { setTurnEase } from '../../players/animation.js';
import { autoPlay, stepSim } from '../play/sim.js';
import { startSwing } from '../play/batting.js';
import { stepCover, stepRun, updateRunners } from '../play/fieldingstep.js';
import { stepReview } from '../play/review.js';
import { startBallReplay } from './replaycontrol.js';
import { nextDelivery } from '../play/delivery.js';
import { endInnings } from '../flow/results.js';
import { OVER_BREAK_SECONDS, breakLeft, overBreakDue } from '../../hud/overbreak.js';
import { updateStumps } from './environment.js';

// tick phase: the get-ready card hold and the banner timer
export function stepHolds(dt) {
  if (S.readyOn) { // v7.10.1: hold the first ball of a chase behind the get-ready card
    if (S.state !== 'runup') endReady();
    else {
      S.stateTime = 0;
      if (S.readyGo < 0) S.readyT += dt;
      if (S.readyGo < 0 && (dbg.autoplay || (S.readyT >= READY_AUTO && !(dbg.v8off && dbg.v8off.autoready)))) goReady(); // the test bot has no key to press
      if (S.readyGo >= 0) { S.readyGo -= dt; if (S.readyGo <= 0) endReady(); }
    }
  }
  tickBanner(dt);
}
// tick phase: the swing timing window and the step down the pitch
export function stepSwingClock(dt) {
  // swing timing window (the visual swing is animated by the batter rig)
  if (S.swing.active) {
    S.swing.t += dt;
    if (S.state !== 'bowling') S.swing.pt += dt; // physicsStep advances it while the ball is live
    if (S.swing.t > SWING_TIME + 0.25) S.swing.active = false;
  }
  // stepping down the pitch
  if (S.swing.used && S.swing.advance && !runners.active && (S.state === 'runup' || S.state === 'bowling' || S.state === 'pass' || S.state === 'hit')) {
    S.swing.advanceDist = ADVANCE * smooth01(S.swing.t / 0.3);
    S.strikerRig.root.position.z = SPOT_NEAR.z - S.swing.advanceDist;
  }
}
// tick phase: bowler run-up, release and the bowler animation
export function stepBowler(dt) {
  // bowler run-up and delivery
  let runP = 0;
  if (S.state === 'runup') {
    runP = Math.min(1, S.stateTime / S.runupTime);
    bowler.position.lerpVectors(bowlerStart, BOWLER_RELEASE, dbg.v8off && dbg.v8off.brace ? runP : bowlerAnim.rootP(runP, S.bowlerKind));
    S.stepTimer -= dt;
    if (S.stepTimer <= 0 && runP < 0.92) { sound.step(); S.stepTimer = 0.17; }
    if (runP >= 1) {
      keeper.walk = false; keeper.mesh.position.copy(keeper.home); keeper.mesh.rotation.y = Math.atan2(-keeper.home.x, BAT_Z - keeper.home.z); keeper.anim.snapTurn(); keeper.anim.setRest('crouch'); keeper.anim.setMode('crouch');
      setState('bowling');
      S.stateTime = 0;
      S.releaseT = 0;
      S.relOffPending = !(dbg.v8off && dbg.v8off.release);
      ballMesh.visible = true;
      blob.visible = true;
      hud.delivery.textContent = `${displayKmh(S.ballSpeed)} km/h`;
      hud.delivery.classList.add('show');
      if (S.noBallNow) { showBanner('NO BALL!', '#ffd23f', 'free hit next ball'); }
      if (S.relFx) { // v6.1: your release lands here, when the ball leaves the hand
        const pf = fxTrigger(S.relFx, ball.x, ball.y, ball.z, { speed: 0.6 });
        if (!dbg.noRender) sound.releaseSnap(S.relFx.sound);
        if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: S.relFx.color, width: 0.08 + 0.1 * pf.trail, streak: S.relFx.tier === 'perfect' });
        S.relFx = null;
      }
    }
  } else if (S.state !== 'menu') {
    S.releaseT += dt;
  }
  setTurnEase(!(dbg.v8off && dbg.v8off.turnease));
  const bp = window.__cricket.bowlerPose; // debugging aid: freeze the bowler at { state, p, tAfter }
  if (S.state === 'menu' || S.state === 'toss') bowler.position.set(0, -60, 0); // bowler is off stage while choosing teams
  else if (bp) bowler.position.lerpVectors(bowlerStart, BOWLER_RELEASE, bowlerAnim.rootP(bp.p ?? 1, S.bowlerKind));
  bowlerAnim.update(dt, { kind: S.bowlerKind, ...(bp || (S.state === 'runup' || S.state === 'menu' || S.state === 'intro' || S.state === 'aim' || S.state === 'pick' || S.state === 'toss'
    ? { state: 'runup', p: runP, idle: S.state !== 'runup' || S.ritualLeft > 0 } // v8.33: at his mark (not jogging on the spot) in the intro and while you pick or aim
    : { state: 'after', tAfter: S.releaseT, take: S.cover && S.cover.bowler ? S.cover.take : 0 })) });
}
// tick phase: bots, sim, AI swing, batters, keeper, fielders and umpire; returns whether the ball is in play
export function stepActors(dt) {
  if (dbg.autoplay) autoPlay();
  stepSim();
  if (S.ai && S.state === 'bowling' && !S.swing.used && S.ai.plan.swing && S.stateTime >= S.ai.swingAt) {
    const pl = S.ai.plan;
    startSwing({ aim: pl.aim, loft: pl.loft, defend: pl.defend, advance: pl.advance });
  }

  // batters: backlift follows the bowler's approach; head tracks the ball
  ballVec.set(ball.x, ball.y, ball.z);
  const inPlay = S.state === 'bowling' || S.state === 'pass' || S.state === 'hit';
  const celebrating = S.state === 'outro' || S.state === 'finished';
  S.strikerRig.update(dt, {
    runup: S.state === 'runup' ? S.stateTime / S.runupTime : (S.state === 'menu' || S.state === 'toss' || S.state === 'aim' || S.state === 'pick' || S.state === 'finished' || S.state === 'intro' || S.state === 'outro' ? 0 : 1),
    ball: inPlay ? ballVec : null,
    look: celebrating ? centreLook : (S.strikerRig.root.position.z > 0 ? farLook : batterLook),
  });
  S.nonRig.update(dt, { look: celebrating ? centreLook : (S.nonRig.root.position.z > 0 ? farLook : batterLook) });
  updateRunners(dt);

  // fielders watch the ball once it is in play (and keep watching it after a hit)
  const ballLive = inPlay || S.state === 'run' || (S.state === 'result' && S.hitInfo);
  const bowlerComing = (S.state === 'runup' && S.ritualLeft <= 0) || S.state === 'bowling';
  for (const f of allFielders) if (f.slide && f.slide.held) stepDiveSlide(f, dt);
  if (keeper.walk && bowlerComing) { keeper.walk = false; keeper.mesh.position.copy(keeper.home); keeper.mesh.rotation.y = Math.atan2(-keeper.home.x, BAT_Z - keeper.home.z); keeper.anim.snapTurn(); keeper.anim.setRest('crouch'); keeper.anim.setMode('crouch'); } // v8.7.2: he does not walk while the bowler runs in; v8.9: and faces the batter at once (the eased half turn was visible as a spin before the ball)
  if (keeper.walk) { // the keeper jogs to his new spot, then settles
    const k = keeper.mesh.position, dz = keeper.home.z - k.z, dx = keeper.home.x - k.x, d = Math.hypot(dx, dz);
    if (d < 0.1) { keeper.walk = false; k.copy(keeper.home); keeper.mesh.rotation.y = Math.atan2(-keeper.home.x, BAT_Z - keeper.home.z); keeper.anim.setRest('crouch'); keeper.anim.setMode('crouch'); }
    else { keeper.walkT += dt; const v = 4.5 * Math.min(1, keeper.walkT / 0.35), st = Math.min(d, v * dt); k.x += dx / d * st; k.z += dz / d * st; keeper.mesh.rotation.y = Math.atan2(dx, dz); keeper.anim.snapTurn(); keeper.anim.setPace(v); } // v8.9: heading at once, so he does not shuffle sideways while the turn eases
  }
  for (const f of allFielders) { f.anim.setAlert(bowlerComing); f.anim.update(dt, ballLive ? ballVec : (celebrating ? centreLook : batterLook)); }
  // v7.10: a stumping is made at the stumps: the keeper steps up to them as he sweeps the bails (his position is not used after a wicket)
  if (keeper.anim.mode === 'bails' && keeper.anim.modeTime < 0.3) keeper.mesh.position.z = Math.max(BAT_Z + 1.3, keeper.mesh.position.z - 12 * dt);
  umpire.update(dt, batterLook);
  return inPlay;
}
// tick phase: physics steps, the run, the cover fielder and the review
export function stepPlay(dt, inPlay) {
  if (inPlay) {
    S.acc += dt;
    while (S.acc >= PHYS_DT && (S.state === 'bowling' || S.state === 'hit' || S.state === 'pass')) {
      physicsStep(PHYS_DT);
      S.acc -= PHYS_DT;
    }
  } else {
    S.acc = 0;
  }
  if (S.state === 'run') stepRun(dt);
  if (S.state === 'run' || S.state === 'result') stepCover(dt);
  if (S.state === 'review') stepReview(dt);
}
// tick phase: what follows a ball (auto replay, over break, next delivery, innings end); true when a replay took over the frame
export function stepFlow(dt) {
  if (S.autoReplayPending && S.state === 'result' && !S.overBreakOn && S.stateTime > resultTimeNow()) {
    S.autoReplayPending = false;
    if (startBallReplay()) return true;
  }
  if (S.simming) { // no holds or over cards between simulated balls
    if (S.overBreakOn) nextDelivery();
    else if (S.state === 'result' && S.stateTime > 0.1) {
      if (S.match.inningsOver(liveState())) endInnings(); else nextDelivery();
    }
  } else if (S.overBreakOn) {
    if (S.state !== 'result') endOverBreak();
    else {
      S.overBreakT += dt;
      const bar = $('obbar'); if (bar) bar.style.transform = `scaleX(${breakLeft(S.overBreakT).toFixed(3)})`;
      if (S.overBreakT >= OVER_BREAK_SECONDS) nextDelivery();
    }
  } else if (S.state === 'result' && S.stateTime > resultTimeNow()) {
    if (!S.practiceOn && (S.match.inningsOver(liveState()) || (S.challenge && challengeNow().status !== 'live'))) endInnings();
    else if (overBreakDue({ legalBalls: innings.legalBalls, perOver: innings.ballsPerOver, inningsOver: false, practice: S.practiceOn, shownFor: S.overBreakShownFor })) beginOverBreak();
    else nextDelivery();
  }
  return false;
}
// tick phase: the ball rolls on during the result pause; the stumps settle
export function stepLooseBall(dt) {
  // The ball keeps rolling visibly during the result pause for a missed ball
  if (S.state === 'result' && S.resultPending && !S.hitInfo && !S.passInfo) {
    stepBall(ball, dt);
  }

  updateStumps(dt);
}
