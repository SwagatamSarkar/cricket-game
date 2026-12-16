import './game/view/ground.js';
import './game/context.js';
import { scene } from './game/view/ground.js';
import { ADVANCE, BOWLER_RELEASE, CAM_HOME, HOLD_BLEND, IN_HAND_SCALE, PHYS_DT, READY_AUTO, RELEASE_BLEND, SPOT_NEAR, SWING_TIME, aiCaptain, aimMarker, allFielders, badChanges, ball, ballMesh, ballVec, batterLook, batters, bcLook, bcPos, blob, bowler, bowlerAnim, bowlerStart, camLook, camTarget, camera, centreLook, challengeNow, chaseLine, coach, dbg, errorLog, fade, farLook, fielders, fx, fxOn, fxr, glGuard, hidePitchMap, holdPoint, innings, keeper, keyRel, keys, kf, landMarker, landMat, lat, logStorage, markerOn, menu, mood, netsEl, order, perfEl, perfStats, post, radarCtx, radarEl, recorder, relOff, resultTimeNow, runners, setupHist, shadowCam, showBanner, showTiming, simNow, simStep, sixPos, smooth01, sound, spreadCur, spreadRing, stanceEl, stats, tickBanner, tmpLook, tutSeen, umpire, urlParams, visualCam } from './game/context.js';
import { $, hud } from './game/hud/hud.js';
import { BUILD_ID, VERSION_LABEL } from './core/version.js';
import { applySetting, resetFielders, startMatch } from './game/flow/matchsetup.js';
import { S } from './game/state.js';
import { RUNUP_HFOV, SIX_HFOV, WIDE_HFOV, broadcastHfov, broadcastHome, broadcastShot, lensFov, normalizeCamera, phaseFor, sixShot, wideShot } from './camera/broadcast.js';
import { fadeThrough, liveState, logInput, setState, updateButtons } from './game/flow/session.js';
import { INTENT_LABEL } from './batting/intent.js';
import { BAT_Z, BOUNDARY, BOWL_Z, stepBall } from './ball/physics.js';
import { AIM_DEG, GAP_HALF_WIDTH, gapReport, radarPoint } from './fielding/fieldmap.js';
import { beginOverBreak, endIntro, endOverBreak, endReady, goMenu, goReady, skipIntro, tossAct } from './game/flow/matchflow.js';
import { displayKmh } from './bowling/bowling.js';
import { fxTrigger, physicsStep, stepDiveSlide, updateCue } from './game/play/ballplay.js';
import { setTurnEase } from './players/animation.js';
import { autoPlay, haltSim, renderSim, requestSim, stepSim } from './game/play/sim.js';
import { startSwing } from './game/play/batting.js';
import { stepCover, stepRun, updateRunners } from './game/play/fieldingstep.js';
import { drsKey, stepReview } from './game/play/review.js';
import { captureBall, endBallReplay, replayFail, startBallReplay, startReplay, stepBallReplay } from './game/view/replaycontrol.js';
import { aimStep, confirmPick, launchDelivery, nextDelivery, pickSet, pickStep, renderBowlPanel, updateAimMarker, updateMeter } from './game/play/delivery.js';
import { deliverReplay, endInnings, rematch, selectorOf, showScorecard, startSecondInnings } from './game/flow/results.js';
import { OVER_BREAK_SECONDS, breakLeft, overBreakDue } from './hud/overbreak.js';
import { applyTier, drawScene, followShadow, loadVenue, menuReduced, setCrowdDetail, setQualitySetting, updateCrowd, updateStumps } from './game/view/environment.js';
import { meterOf, meterPos, paceOf, releaseGrade } from './bowling/bowlmeter.js';
import { bowlSpread, markerFade, timeToBounce } from './ball/landing.js';
import { FLY_SECONDS, SPLASH_START, flyoverCamera } from './camera/flyover.js';
import { INTRO_DURATION, introStage, outroCamera, outroShowFor } from './camera/cutscene.js';
import { menuOrbit } from './menu/matchday.js';
import { AIM_LOOK, fovForAspect, hitCameraTarget } from './camera/framing.js';
import { TUTORIAL, TUTORIAL_KEY, stepAfter, tutorialDue } from './modes/tutorial.js';
import { closeTutorial, copyReport, helpTab, openTutorial, reportText, setHelp, setPaused, setPerf, syncHelpMarker, toggleHelp, togglePauseKey, tutGo, tutKey } from './game/flow/panels.js';
import { CAMERA_SETTLE_DIST, CAMERA_SETTLE_MAX } from './match/pacing.js';
import { paceWall } from './render/framepace.js';
import { autoStep } from './render/quality.js';
import { overlayLines } from './render/perf.js';
import { getSeed } from './core/rng.js';
import { noteError } from './core/bugreport.js';
import { canPause } from './menu/screens.js';
import { createKeys } from './game/input/keys.js';
import { cycleTime, press, toggleMute } from './game/flow/controls.js';
import { playNextChallenge, renderNets, retryChallenge, startChallenge, startPractice } from './game/flow/practice.js';
import { renderLive } from './hud/chartpanel.js';
import { normalizeForce, normalizeMachine } from './modes/practice.js';
import { connectProfile } from './render/connect.js';
import { loadLog } from './core/eventlog.js';

scene.add(spreadRing.mesh);
$('ver').textContent = VERSION_LABEL;
document.body.classList.add('in-menu');
applySetting('pace');
resetFielders();
function setCamera(m, { log = true } = {}) {
  S.camMode = normalizeCamera(m);
  try { window.localStorage.setItem('cricket-camera', S.camMode); } catch {}
  if (!S.replaying) { S.simCam = S.camMode; if (log) logInput('cam', S.camMode); }
  try { updateButtons(); } catch {}
}
function updateStance() {
  if (!stanceEl) return;
  const show = S.userBatting && S.state !== 'menu' && S.state !== 'toss' && S.state !== 'intro';
  const text = `${INTENT_LABEL[S.stance]} <small>Q / E</small>`;
  stanceEl.classList.toggle('show', show);
  stanceEl.dataset.s = S.stance;
  if (text !== S.stanceShown) { S.stanceShown = text; stanceEl.innerHTML = text; }
}
function drawRadar(now) {
  if (!radarEl || !radarCtx) return;
  const show = S.radarOn && S.userBatting && (S.state === 'runup' || S.state === 'bowling') && !S.swing.hitDone;
  radarEl.classList.toggle('show', !!show);
  if (!show || now - S.radarAt < 60) return;
  S.radarAt = now;
  const size = radarEl.width, c = radarCtx, R = 70, mid = size / 2, sc = size / 2 / R;
  c.clearRect(0, 0, size, size);
  c.save();
  if (visualCam() === 'broadcast') { c.translate(mid, mid); c.rotate(Math.PI); c.translate(-mid, -mid); } // the Broadcast camera looks the other way
  c.fillStyle = 'rgba(12,30,18,0.72)'; c.beginPath(); c.arc(mid, mid, mid - 1, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(mid, mid, BOUNDARY * sc, 0, 7); c.stroke();
  c.fillStyle = 'rgba(214,190,130,0.7)'; c.fillRect(mid - 1.5, mid - 11 * sc, 3, 22 * sc); // pitch
  const pts = allFielders.map((f) => [f.mesh.position.x, f.mesh.position.z]);
  const aim = S.swing.used ? S.swing.aim : (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  const g = gapReport({ aim, fielders: pts, fromZ: BAT_Z });
  // the aim wedge from the batter: green = a gap, amber = a fielder covers the line
  const bx = mid, by = mid + BAT_Z * sc;
  const th = aim * AIM_DEG * Math.PI / 180, hw = GAP_HALF_WIDTH * Math.PI / 180;
  c.fillStyle = g.open ? 'rgba(125,255,168,0.35)' : 'rgba(255,190,60,0.30)';
  c.beginPath(); c.moveTo(bx, by);
  c.arc(bx, by, (BOUNDARY + 4) * sc, -Math.PI / 2 + th - hw, -Math.PI / 2 + th + hw); c.closePath(); c.fill();
  pts.forEach(([x, z], i) => {
    const p = radarPoint(x, z, size, R);
    c.fillStyle = i === g.by ? '#ffbe3c' : '#ffffff';
    c.beginPath(); c.arc(p.px, p.py, 3, 0, 7); c.fill();
  });
  c.fillStyle = '#7ec8ff'; c.beginPath(); c.arc(bx, by, 3.5, 0, 7); c.fill(); // batter
  c.restore();
}
// tick phase: the get-ready card hold and the banner timer
function stepHolds(dt) {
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
function stepSwingClock(dt) {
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
function stepBowler(dt) {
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
    ? { state: 'runup', p: runP, idle: S.state === 'runup' && S.ritualLeft > 0 }
    : { state: 'after', tAfter: S.releaseT, take: S.cover && S.cover.bowler ? S.cover.take : 0 })) });
}
// tick phase: bots, sim, AI swing, batters, keeper, fielders and umpire; returns whether the ball is in play
function stepActors(dt) {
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
function stepPlay(dt, inPlay) {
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
function stepFlow(dt) {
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
function stepLooseBall(dt) {
  // The ball keeps rolling visibly during the result pause for a missed ball
  if (S.state === 'result' && S.resultPending && !S.hitInfo && !S.passInfo) {
    stepBall(ball, dt);
  }

  updateStumps(dt);
}
// tick phase: aim marker, spread ring and the batting bounce ring
function updateAimAids(now, rawDt) {
  const aiming = S.state === 'aim';
  const panelOn = aiming || S.state === 'pick';
  const target = aiming && markerOn();
  if (target !== aimMarker.visible) aimMarker.visible = target;
  if (panelOn !== document.body.classList.contains('aiming')) document.body.classList.toggle('aiming', panelOn);
  if (aiming) { aimMarker.scale.setScalar(1 + 0.12 * Math.sin(now / 160)); updateMeter(); }
  // Bowling aid: the ring shows how far this delivery may stray, and tightens as the release marker nears the sweet spot.
  if (aiming && markerOn() && S.aimProf) {
    const g = releaseGrade(meterPos(S.stateTime, meterOf(S.cfg.difficulty).period), S.cfg.difficulty, !!(dbg.v8off && dbg.v8off.relcost));
    const sp = bowlSpread({ profile: S.aimProf, difficulty: S.cfg.difficulty, errMul: g.errMul * paceOf(S.aimSel.pace).err, length: S.aimSel.length });
    const wx = Math.max(0.12, sp.wx), wz = Math.max(0.12, sp.wz);
    if (spreadCur.x < 0) { spreadCur.x = wx; spreadCur.z = wz; } else { const k = Math.min(1, rawDt * 14); spreadCur.x += (wx - spreadCur.x) * k; spreadCur.z += (wz - spreadCur.z) * k; }
    spreadRing.set(spreadCur.x, spreadCur.z);
    spreadRing.mat.color.setHex(g.grade === 'perfect' || g.grade === 'good' ? 0x7dffa8 : g.grade === 'ok' ? 0xffe27a : 0xff8a80);
    spreadRing.mesh.position.set(aimMarker.position.x, 0.04, aimMarker.position.z);
    spreadRing.mesh.visible = true;
  } else if (spreadRing.mesh.visible) spreadRing.mesh.visible = false;
  // Batting aid: a ring fades in about 1.5 s before the bounce and closes on the spot.
  if (S.userBatting && S.bounceInfo && markerOn() && (S.state === 'runup' || S.state === 'bowling') && !S.swing.hitDone) {
    const f = markerFade(timeToBounce({ state: S.state, stateTime: S.stateTime, runupTime: S.runupTime, releaseT: S.releaseT, bounceT: S.bounceInfo.t, bounces: ball.bounces }));
    landMarker.visible = f.visible;
    if (f.visible) { landMarker.position.set(S.bounceInfo.x, 0.045, S.bounceInfo.z); landMarker.scale.setScalar(f.scale); landMat.opacity = 0.9 * f.alpha; }
  } else if (landMarker.visible) landMarker.visible = false;
}
// tick phase: where the ball mesh and its shadow are drawn
function updateBallVisual(dt, inPlay) {
  ballMesh.position.set(ball.x, ball.y, ball.z);
  // v8.2: the sim releases the ball from one fixed point, so it used to pop in up to a metre from the bowler's hand (round the wicket,
  // a slinger, a left-armer). Visual only: it leaves the real hand and eases onto the sim path over RELEASE_BLEND seconds.
  if (S.relOffPending) { S.relOffPending = false; bowlerAnim.handWorld(relOff).sub(ballMesh.position); }
  const heldBall = !(dbg.v8off && dbg.v8off.release);
  if (S.state === 'bowling' && S.releaseT < RELEASE_BLEND && heldBall) {
    const k = smooth01(S.releaseT / RELEASE_BLEND);
    ballMesh.position.addScaledVector(relOff, 1 - k);
    ballMesh.scale.setScalar(IN_HAND_SCALE + (1 - IN_HAND_SCALE) * k);
  } else if (S.state === 'runup' && heldBall) { // v8.2: the ball is in his hand through the run-up (visual only; it was invisible until the release)
    bowlerAnim.handWorld(ballMesh.position);
    ballMesh.scale.setScalar(IN_HAND_SCALE);
    ballMesh.visible = true;
  } else if (ballMesh.scale.x !== 1) ballMesh.scale.setScalar(1);
  if (ballMesh.visible && inPlay) fxr.track(ball.x, ball.y, ball.z);
  blob.position.set(ball.x, 0.02, ball.z);
  if (S.cover && S.cover.loose) { ballMesh.position.copy(S.cover.loose); blob.position.set(ballMesh.position.x, 0.02, ballMesh.position.z); }
  if (S.ballHeld) {
    S.ballHeld.t += dt;
    ballMesh.position.lerp(S.ballHeld.anim.heldAt(holdPoint), smooth01(S.ballHeld.t / HOLD_BLEND));
    blob.position.set(ballMesh.position.x, 0.02, ballMesh.position.z);
  }
  if (ballMesh.visible && inPlay) { ballMesh.rotation.x -= dt * 22; ballMesh.rotation.z += dt * 3; }
  blob.scale.setScalar(Math.max(0.4, 1.4 - ball.y * 0.15));
}
// tick phase: the camera for this state (intro, outro, menu, Classic, Broadcast)
function stepCamera(now, dt) {
  // Camera: slow fly-around on the menu; broadcast view behind the batter in play;
  // once the ball is hit, rise and follow.
  let lookNow = camLook;
  let bcActive = false;
  if (S.state === 'intro') {
    S.introT += dt;
    S.venueSplash?.update(S.introT - SPLASH_START);
    const cardT = S.introT - FLY_SECONDS, st = cardT < 0 ? null : introStage(cardT);
    if (st !== S.introStageNow) {
      if (S.introStageNow === null) { hud.intro.className = 'show'; void hud.intro.offsetWidth; }
      S.introStageNow = st;
      hud.intro.className = `show stage-${st}`;
      if (st === 'play') sound.cheer(0.7);
    }
    if (cardT >= INTRO_DURATION && !S.introSkipping) { S.introSkipping = true; fadeThrough(endIntro); }
    const c = flyoverCamera(S.introT, { target: S.introTarget, role: S.userBatting ? 'bat' : 'bowl' });
    camera.position.set(...c.pos);
    camLook.set(...c.look);
    S.camHfov = c.hfov; camera.fov = lensFov(camera.aspect, S.camHfov); camera.updateProjectionMatrix();
  } else if (S.state === 'outro' || S.state === 'finished') {
    S.outroT += dt;
    if (S.state === 'outro' && S.outroT > outroShowFor(S.outroKind)) showScorecard();
    if (S.outroKind === 'won' && !dbg.noRender && S.outroT > S.nextFirework) { S.nextFirework = S.outroT + 1.5; S.stadium.celebrate('innings', { x: (Math.random() - 0.5) * 24, z: (Math.random() - 0.5) * 24 }); }
    const c = outroCamera(S.outroT, S.outroKind);
    camera.position.set(...c.pos);
    camLook.set(...c.look);
  } else if (S.state === 'menu' || S.state === 'toss') {
    const mo = menuOrbit(now / 1000, { reduced: menuReduced(now) }); // v8.8: slower orbit with a gentle rise and fall
    camTarget.set(mo.x, mo.y, mo.z);
    camLook.lerp(tmpLook.set(0, 1.5, 0), 0.1);
    camera.position.lerp(camTarget, 0.05);
  } else {
    const stumpingView = (S.state === 'pass' || (S.state === 'result' && S.passInfo)) && S.swing.advanceDist > 0.5;
    if (S.state === 'hit' || S.state === 'run' || stumpingView || (S.state === 'result' && S.hitInfo)) {
      camTarget.set(...hitCameraTarget({ ballX: ball.x, ballZ: ball.z, behind: !!(S.hitInfo && S.hitInfo.behind) }));
      if (S.hitInfo && S.hitInfo.six && ball.bounces === 0 && S.state !== 'result') { // v8.7.2 sixes camera (Classic): look ahead toward the rope, not up at the ball
        const sx = sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: S.hitInfo.landing.x, landZ: S.hitInfo.landing.z });
        camLook.lerp(tmpLook.set(...sx.look), kf(4.8));
      } else camLook.lerp(tmpLook.set(ball.x, Math.max(0.5, ball.y), stumpingView ? BAT_Z + 6 : ball.z), kf(4.8));
    } else {
      camTarget.copy(CAM_HOME);
      // while you aim, look down at the pitch so the target and spread rings clear the bowling panel (see AIM_LOOK)
      if (S.state === 'aim') camLook.lerp(tmpLook.set(...AIM_LOOK), kf(6));
      else camLook.lerp(tmpLook.set(0, 1.2, BOWL_Z + 4), kf(6));
    }
    // returning home (not following the ball) is quicker than following it; both are now frame-rate independent
    const following = S.state === 'hit' || S.state === 'run' || stumpingView || (S.state === 'result' && S.hitInfo);
    // the Classic camera always runs (in shadowCam) so the sim's settle check is identical whichever camera is drawn
    shadowCam.lerp(camTarget, kf(S.state === 'hit' && S.hitInfo && S.hitInfo.behind ? 8.4 : following ? 2.4 : 4.2));
    // v8.14 Classic six: the drawn camera rises to the Broadcast six shot's spot (no cut) so the rope and crowd stay under the ball.
    // Only the drawn camera: shadowCam, which the sim waits on, is untouched. V8OFF=sixcam turns it off with the rest of the six camera.
    const sixHit = !!(S.hitInfo && S.hitInfo.six) && (S.state === 'hit' || S.state === 'run' || S.state === 'result');
    if (sixHit && S.sixLift < 0.001) sixPos.set(...sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: S.hitInfo.landing.x, landZ: S.hitInfo.landing.z }).pos);
    S.sixLift += ((sixHit ? 1 : 0) - S.sixLift) * kf(sixHit ? 1.8 : 3);
    if (visualCam() === 'classic') camera.position.copy(shadowCam).lerp(sixPos, S.sixLift);
    else {
      // v7.4 Broadcast: behind the bowler, high and wide; after a hit it follows briefly, then cuts to a wide of the field
      bcActive = true;
      if (!S.bcPosInit) { bcPos.copy(camera.position); bcLook.copy(camLook); S.bcPosInit = true; }
      const hitNow = !stumpingView && (S.state === 'hit' || S.state === 'run' || (S.state === 'result' && !!S.hitInfo));
      if (hitNow) S.hitCamT += dt; else { S.hitCamT = 0; S.wideCut = false; }
      const shot = broadcastShot({ hit: hitNow, since: S.hitCamT });
      if (shot === 'wide') {
        const sixCam = !!(S.hitInfo && S.hitInfo.six && ball.bounces === 0);
        const w = sixCam ? sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: S.hitInfo.landing.x, landZ: S.hitInfo.landing.z }) : wideShot({ ballX: ball.x, ballZ: ball.z });
        const lk = sixCam ? w.look : [ball.x, Math.max(0.5, ball.y), ball.z];
        if (!S.wideCut) { bcPos.set(...w.pos); bcLook.set(sixCam ? lk[0] : ball.x, sixCam ? lk[1] : 0.8, sixCam ? lk[2] : ball.z); S.wideCut = true; }
        else { bcPos.lerp(tmpLook.set(...w.pos), kf(1.4)); bcLook.lerp(tmpLook.set(...lk), kf(5)); }
      } else {
        const ph = phaseFor(S.state), h = broadcastHome(S.userBatting ? 'bat' : 'bowl', ph);
        bcPos.lerp(tmpLook.set(...h.pos), kf(S.wideCutWas ? 5 : 4));
        bcLook.lerp(tmpLook.set(...h.look), kf(ph === 'ball' ? 7 : 5)); // pans to the batter as the ball is bowled
      }
      S.wideCutWas = S.wideCut;
      camera.position.copy(bcPos);
      lookNow = bcLook;
      S.wantHfov = shot === 'wide' ? (S.hitInfo && S.hitInfo.six && ball.bounces === 0 ? SIX_HFOV : WIDE_HFOV) : broadcastHfov(S.userBatting ? 'bat' : 'bowl', phaseFor(S.state));
    }
  }
  if (!bcActive) { S.bcPosInit = false; S.wantHfov = S.state === 'intro' ? S.camHfov : S.state === 'outro' || S.state === 'finished' ? RUNUP_HFOV : 72; if (S.state !== 'menu' && S.state !== 'toss' && S.state !== 'intro' && S.state !== 'outro' && S.state !== 'finished') {} else shadowCam.copy(camera.position); }
  document.body.classList.toggle('bc', bcActive);
  if (Math.abs(S.camHfov - S.wantHfov) > 0.01) { S.camHfov += (S.wantHfov - S.camHfov) * Math.min(1, kf(S.wantHfov < S.camHfov ? 6 : 3)); camera.fov = S.camHfov < 60 ? lensFov(camera.aspect, S.camHfov) : fovForAspect(camera.aspect, S.camHfov); camera.updateProjectionMatrix(); }
  camera.lookAt(lookNow);
  if (window.__cricket.camOverride) { // debugging aid: { pos:[x,y,z], look:[x,y,z] }
    camera.position.set(...window.__cricket.camOverride.pos);
    camera.lookAt(...window.__cricket.camOverride.look);
  }
}
// tick phase: effects, crowd, draw and the ball recorder
function renderFrame(now, dt, rawDt, fo, doRender) {
  S.pendingVisDt += dt; S.pendingRawDt += rawDt;
  if (!dbg.noRender && doRender) {
    updateCrowd(S.pendingVisDt);
    S.stadium.update(S.pendingVisDt, camera, S.cfg.motion === 'reduced');
    fxr.update(S.pendingRawDt, camera, fo ? fo.flash : 0);
    S.pendingVisDt = 0; S.pendingRawDt = 0;
    // camera shake and punch ride on top of the camera for this frame only, so they never feed back into its easing
    const sx = fo ? fo.shake[0] : 0, sy = fo ? fo.shake[1] : 0, zoom = fo ? fo.zoom : 0;
    if (sx || sy) { camera.position.x += sx; camera.position.y += sy; }
    const fov0 = camera.fov;
    if (zoom > 0) { camera.fov = fov0 - zoom; camera.updateProjectionMatrix(); }
    followShadow();
    drawScene();
    if (zoom > 0) { camera.fov = fov0; camera.updateProjectionMatrix(); }
    if (sx || sy) { camera.position.x -= sx; camera.position.y -= sy; }
  }
  if (!dbg.noRender && doRender) {
    updateCue(); updateStance(); drawRadar(now);
    lat.resolve('swing', performance.now()); lat.resolve('release', performance.now());
  }
  if (recorder.recording && !dbg.noRender && !S.simming) captureBall(dt);
}
function tick(now, forcedDt = 0, doRender = true) {
  if (glGuard.blocked) { S.last = now; return; }
  // v7.0: replayed inputs arrive before anything else, so a replay can un-pause itself
  if (S.replayer) deliverReplay();
  if (!S.tutOpen) { // v8.6: the first-run cards open at the start of your first batting or bowling ball (never in the nets, a replay or a headless run)
    const role = tutorialDue({ practice: S.practiceOn, replaying: !!(S.replaying || S.replayer), headless: !!(dbg.autoplay || dbg.noRender || dbg.skipIntro || S.simming), off: urlParams.has('notutorial'), userBatting: S.userBatting, state: S.state, seen: tutSeen() });
    if (role) openTutorial(role);
  }
  if (dbg.paused || S.helpOpen || S.paused || S.tutOpen) { S.last = now; return; }
  if (S.ballReplay) { const rdt = forcedDt || Math.min(0.05, (now - S.last) / 1000); S.last = now; try { stepBallReplay(rdt, doRender); } catch (err) { replayFail(err); } return; }
  const rawDt = forcedDt || dbg.fixedDt || Math.min(0.05, (now - S.last) / 1000);
  if (!dbg.fixedDt && !forcedDt) S.frameMs += (Math.min(100, now - S.last) - S.frameMs) * 0.05;
  S.last = now;
  S.tickDt = rawDt;
  S.simTick++;
  if (S.simTimers.length) {
    const due = S.simTimers.filter((t) => !t.dead && t.due <= S.simTick);
    S.simTimers = S.simTimers.filter((t) => !t.dead && t.due > S.simTick);
    for (const t of due) t.fn();
  }
  // v6.1: hit-stop and slow-mo scale the game clock only; the camera, particles and rendering run on real time.
  const fo = fxOn() ? fx.step(rawDt) : null;
  const dt = fo ? fo.dt : rawDt;
  S.stateTime += dt;
  // v6.6.2: after a long hit the camera is still travelling home; hold the run-up (briefly) until it is back
  if (S.state === 'runup' && !S.simming && S.settleT < CAMERA_SETTLE_MAX && shadowCam.distanceTo(CAM_HOME) > CAMERA_SETTLE_DIST) { S.settleT += dt; S.stateTime = 0; }
  else if (S.state === 'runup' && S.ritualLeft > 0 && !S.readyOn) { S.ritualLeft -= dt; S.stateTime = 0; }

  stepHolds(dt);
  stepSwingClock(dt);
  stepBowler(dt);
  const inPlay = stepActors(dt);
  stepPlay(dt, inPlay);
  if (stepFlow(dt)) return;
  stepLooseBall(dt);
  updateAimAids(now, rawDt);
  updateBallVisual(dt, inPlay);
  stepCamera(now, dt);
  renderFrame(now, dt, rawDt, fo, doRender);
  if (dbg.afterTick) dbg.afterTick();
}
function loopError(err) {
  S.loopErrs++;
  console.error('tick error', err);
  const t = document.getElementById('errtoast');
  if (t) { t.textContent = 'Tick error #' + S.loopErrs + ' in state ' + S.state + ' (please screenshot): ' + String(err && err.stack || err).slice(0, 400); t.style.display = 'block'; }
}
function frame(now) {
  if (dbg.noRender && dbg.fixedDt) {
    for (let i = 0; i < (dbg.stepsPerTick || 1); i++) tick(performance.now());
    setTimeout(() => frame(performance.now()), 0);
  } else if (S.simming) { // v8.20: as many ticks as fit in a frame, nothing drawn
    S.lastWall = now; S.simAcc = 0;
    const until = performance.now() + 30;
    while (S.simming && !S.paused && !S.helpOpen && !dbg.paused && performance.now() < until) { try { tick(now, simStep(), false); } catch (err) { loopError(err); break; } }
    renderSim();
    requestAnimationFrame(frame);
  } else {
    // v7.0: the simulation always advances in fixed steps (so a seeded match is the same on every machine); the frame
    // only decides how many steps are due. Only the last step of a frame is drawn.
    const wall = Math.min(100, now - S.lastWall); S.lastWall = now;
    S.frameMs += (wall - S.frameMs) * 0.05;
    perfStats.push(wall);
    S.simAcc = Math.min(0.25, S.simAcc + paceWall(wall, simStep() * 1000) / 1000); // v8.1.3: a frame near one step counts as one step (src/render/framepace.js)
    const step = simStep();
    let n = 0;
    const j0 = dbg.prof ? performance.now() : 0;
    if (dbg.prof) { S.renderer.info.autoReset = false; S.renderer.info.reset(); } // count every pass (shadows, scene, bloom), not just the last
    while (S.simAcc >= step && n < 8) { S.simAcc -= step; n++; try { tick(now, step, S.simAcc < step); } catch (err) { loopError(err); break; } }
    if (dbg.prof) dbg.prof.push({ ms: performance.now() - j0, wall, n, state: S.state, hit: S.hitInfo ? S.hitInfo.time : -1, hits: dbg.hits ? dbg.hits.length : 0, progs: S.renderer.info.programs ? S.renderer.info.programs.length : 0, tex: S.renderer.info.memory.textures, geo: S.renderer.info.memory.geometries, calls: S.renderer.info.render.calls, tris: S.renderer.info.render.triangles }); // v8.1.2: JS time per frame (tools/hitprof.cjs)
    if (S.qualitySetting === 'auto' && !S.paused && !glGuard.blocked && S.state !== 'menu') {
      const r = autoStep(S.autoState, { dt: wall / 1000, ms: S.frameMs, tier: S.tier, ceiling: 'standard' });
      S.autoState = r.state;
      if (r.changed) applyTier(r.tier);
    }
    if (S.perfOn && now - S.perfAt > 250) { S.perfAt = now; perfEl.textContent = overlayLines(perfStats, lat, { tier: S.tier, setting: S.qualitySetting, pixelRatio: S.renderer.getPixelRatio(), dprRaw: window.devicePixelRatio, seed: getSeed(), tick: S.simTick }).join('\n'); }
    stallWatch(now);
    requestAnimationFrame(frame);
  }
}
function stallWatch(now) {
  if (S.state !== 'bowling' || glGuard.blocked || S.paused || dbg.paused || S.helpOpen || S.tutOpen || S.ballReplay || document.hidden) { S.stallAt = now; S.stallZ = NaN; return; }
  if (ball.z !== S.stallZ) { S.stallZ = ball.z; S.stallAt = now; return; }
  if (now - S.stallAt > 2500) {
    const t = document.getElementById('errtoast');
    if (t) { t.textContent = 'STALL (please screenshot): state=' + S.state + ' tick=' + S.simTick + ' z=' + ball.z.toFixed(2) + ' y=' + ball.y.toFixed(2) + ' vz=' + ball.vz.toFixed(2) + ' stateTime=' + S.stateTime.toFixed(2) + ' acc=' + S.acc + ' swing=' + JSON.stringify({ a: S.swing.active, u: S.swing.used, ai: S.swing.ai }) + ' frameMs=' + S.frameMs.toFixed(0); t.style.display = 'block'; noteError(errorLog, t.textContent); }
    S.stallAt = now + 1e9;
  }
}
$('tut').addEventListener('pointerdown', (e) => e.stopPropagation());
$('tutNext').addEventListener('click', () => { sound.ui(); tutGo(stepAfter(' ', S.tutStep, TUTORIAL[S.tutRole].length)); });
$('tutBack').addEventListener('click', () => { sound.ui(); tutGo(stepAfter('arrowleft', S.tutStep, TUTORIAL[S.tutRole].length)); });
$('tutSkip').addEventListener('click', () => { sound.ui(); closeTutorial(); });
$('helpTut').addEventListener('click', () => { // from the controls panel: show the cards for what you are doing now, or batting if you are in a menu
  sound.ui(); setHelp(false);
  if (S.state === 'menu') { S.tutCache = { bat: false, bowl: false }; try { window.localStorage.removeItem(TUTORIAL_KEY); } catch {} return; } // next real match shows them again
  openTutorial(S.userBatting ? 'bat' : 'bowl');
});
document.querySelectorAll('#help .htabs button').forEach((b) => { b.onclick = () => helpTab(b.dataset.tab); });
document.querySelectorAll('#helpMarker button').forEach((b) => {
  b.addEventListener('click', () => {
    b.blur(); sound.ui();
    menu.setMarker(b.dataset.v);
    if (S.cfg) S.cfg.marker = b.dataset.v;
    if (S.cfg && !markerOn()) hidePitchMap();
    syncHelpMarker();
  });
});
$('helpReportBtn').addEventListener('click', (e) => { e.currentTarget.blur(); sound.ui(); copyReport(); });
for (const type of ['keydown', 'keyup']) $('helpReportText').addEventListener(type, (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // Cmd+C here must not change the camera
$('pResume').addEventListener('click', () => { sound.ui(); setPaused(false); });
$('pHelp').addEventListener('click', () => { sound.ui(); setHelp(true); });
$('pQuit').addEventListener('click', () => { sound.ui(); setPaused(false); goMenu(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || S.paused || !canPause(S.state) || dbg.autoplay || dbg.noRender) return;
  logInput('kd', 'p'); // a replay must pause here too, or the P that resumes would pause it for good
  setPaused(true);
});
$('help').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === $('help')) { logInput('ck', '#helpX'); setHelp(false); } }); // logged as the close button
$('helpX').addEventListener('click', () => setHelp(false));
createKeys({ // v8.25: src/game/input/keys.js (reads these at the moment of use; assigns only liveCharts, stance and radarOn)
  lat, sound, menu,
  get tutOpen() { return S.tutOpen; }, get ballReplay() { return S.ballReplay; }, get replaying() { return S.replaying; }, get paused() { return S.paused; }, get helpOpen() { return S.helpOpen; },
  get state() { return S.state; }, get flying() { return S.state === 'intro' && S.introT < FLY_SECONDS; }, get userBatting() { return S.userBatting; }, get perfOn() { return S.perfOn; }, get simming() { return S.simming; }, get toss() { return S.toss; },
  get chartBalls() { return S.chartBalls; }, get bowlerKind() { return S.bowlerKind; }, get aimSel() { return S.aimSel; }, get simCam() { return S.simCam; }, get challenge() { return S.challenge; }, get camMode() { return S.camMode; },
  get liveCharts() { return S.liveCharts; }, set liveCharts(v) { S.liveCharts = v; }, get stance() { return S.stance; }, set stance(v) { S.stance = v; }, get radarOn() { return S.radarOn; }, set radarOn(v) { S.radarOn = v; },
  keys, keyRel,
  tutKey: (k) => tutKey(k), endBallReplay: () => endBallReplay(), startBallReplay: () => startBallReplay(), setPerf: (on) => setPerf(on), setHelp: (on) => setHelp(on), toggleHelp: () => toggleHelp(),
  toggleMute: () => toggleMute(), setPaused: (on) => setPaused(on), togglePauseKey: () => togglePauseKey(), drsKey: (k) => drsKey(k), press: () => press(), goMenu: () => goMenu(), haltSim: () => haltSim(),
  requestSim: (m) => requestSim(m), tossAct: (x) => tossAct(x), pickSet: (i, c) => pickSet(i, c), pickStep: (d) => pickStep(d), updateStance: () => updateStance(), aimStep: (k, d) => aimStep(k, d),
  playNextChallenge: () => playNextChallenge(), cycleTime: () => cycleTime(), setCamera: (m, o) => setCamera(m, o), showTiming: (...a) => showTiming(...a), renderLive: (...a) => renderLive(...a),
  logInput: (k, v) => logInput(k, v), simNow: () => simNow(),
});
// Browsers only allow audio after a user gesture, so wake it on the first one.
window.addEventListener('pointerdown', () => sound.init(), { capture: true });
window.addEventListener('keydown', () => sound.init(), { capture: true });
window.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (S.ballReplay) { S.swallowClick = true; endBallReplay(); return; }
  logInput('pd', 0);
  if (S.state === 'aim') lat.mark('release', e.timeStamp); else if (S.userBatting && (S.state === 'runup' || S.state === 'bowling')) lat.mark('swing', e.timeStamp);
  press();
});
document.addEventListener('click', (e) => { if (S.swallowClick) { S.swallowClick = false; e.stopPropagation(); e.preventDefault(); return; } if (S.runLog && !S.replaying && e.isTrusted !== false && e.target.closest && e.target.closest('button') && !e.target.closest('#helpMarker, #helpReport')) { const sel = selectorOf(e.target); if (sel && S.state !== 'menu') logInput('ck', sel); } }, true);
for (const id of ['topright', 'menu', 'overlay', 'hintkey', 'toss', 'result', 'bowlpanel', 'nets', 'simbar']) {
  $(id).addEventListener('pointerdown', (e) => e.stopPropagation()); // UI clicks must not swing the bat
}
netsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'ntExit') { sound.ui(); goMenu(); return; }
  if (b.dataset.h) { coach.enabled = b.dataset.h !== 'off'; try { window.localStorage.setItem('cricket-nethints', coach.enabled ? 'on' : 'off'); } catch {} sound.ui(); renderNets(); return; }
  if (b.dataset.f) {
    S.practiceForce = normalizeForce(b.dataset.f);
    try { window.localStorage.setItem('cricket-force', S.practiceForce); } catch {}
    sound.ui(); renderNets(); return;
  }
  if (!b.dataset.m) return;
  const [k, v] = b.dataset.m.split(':');
  S.practiceMachine = normalizeMachine({ ...S.practiceMachine, [k]: v });
  try { window.localStorage.setItem('cricket-machine', JSON.stringify(S.practiceMachine)); } catch {}
  sound.ui();
  renderNets();
});
hud.btnMute.addEventListener('click', toggleMute);
hud.btnTime.addEventListener('click', cycleTime);
$('btn-again').addEventListener('click', () => { sound.ui(true); if (S.challenge) retryChallenge(); else startSecondInnings(); });
$('btn-next').addEventListener('click', () => { sound.ui(true); playNextChallenge(); });
for (const [id, mode] of [['simOver', 'over'], ['simInn', 'innings']]) $(id).addEventListener('click', (e) => { e.currentTarget.blur(); sound.ui(); requestSim(mode); }); // blur: Space must not press it again
$('btn-teams').addEventListener('click', () => { sound.ui(); goMenu(); });
$('btn-rematch').addEventListener('click', () => { sound.ui(true); rematch(); });
$('btn-teams2').addEventListener('click', () => { sound.ui(); goMenu(); });
$('tossBtns').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sound.init(); sound.ui();
  tossAct(b.dataset.act);
});
hud.bowlpanel.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (S.state === 'pick') {
    if (b.id === 'bpPick') confirmPick();
    else if (b.dataset.bowler !== undefined) pickSet(Number(b.dataset.bowler), true);
    return;
  }
  if (S.state !== 'aim') return;
  if (b.dataset.pace) { S.aimSel.pace = b.dataset.pace; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.field) { S.fieldChoice = b.dataset.field; applySetting(S.bowlerKind); resetFielders(); sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.spin) { S.aimSel.spin = b.dataset.spin; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.ball) { S.aimSel.ball = b.dataset.ball; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.amt) { S.aimSel.amount = b.dataset.amt; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.line) { S.aimSel.line = b.dataset.line; sound.ui(); renderBowlPanel(); updateAimMarker(); }
  if (b.dataset.len) { S.aimSel.length = b.dataset.len; sound.ui(); renderBowlPanel(); updateAimMarker(); }
});
$('hintkey').addEventListener('click', () => { logInput('ck', '#hintkey'); toggleHelp(); }); // not a <button>, so it is logged here
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = S.camHfov < 60 ? lensFov(camera.aspect, S.camHfov) : fovForAspect(camera.aspect, S.camHfov);
  camera.updateProjectionMatrix();
  S.renderer.setSize(window.innerWidth, window.innerHeight);
  post.setSize(window.innerWidth, window.innerHeight);
});
// Expose a little state for debugging in the console and for automated tests.
window.__cricket = {
  get fade() { return fade; }, // v8.10 test hook: the light-change state
  get ballReplay() { return !!S.ballReplay; }, startBallReplay, endBallReplay, recorder,
  // test hook: advance the simulation by n fixed ticks and draw the last one (used by tools/ screenshots)
  stepTicks(n = 1) { const was = dbg.paused; dbg.paused = false; for (let i = 0; i < n; i++) tick(performance.now(), 1 / 60, i === n - 1); dbg.paused = was; },
  setCamera, get camMode() { return S.camMode; }, get simCam() { return S.simCam; }, get hfov() { return camera.fov; },
  loadVenue, mood, setCrowdDetail, get crowdDetail() { return S.crowdDetail; }, innings, order, ball, stadium: S.stadium, sound, fielders, keeper, umpire, menu, dbg, keys, camera, scene, bowlerAnim, batters,
  render(dt = 0.016) { S.stadium.update(dt, camera); drawScene(); },
  get state() { return S.state; },
  get badChanges() { return badChanges; },
  get glStatus() { return glGuard.status; }, get glContext() { return S.renderer.getContext(); }, // tools/smoke.cjs
  get cfg() { return S.cfg; },
  get batter() { return S.curBatter; },
  get bowler() { return S.curBowler; },
  get runners() { return runners; },
  get strikerRig() { return S.strikerRig; },
  get nonRig() { return S.nonRig; },
  get variation() { return S.variation; },
  start: startMatch, startReplay, get replayDone() { return S.replayDone; }, get lastLog() { return S.lastRunLog ? S.lastRunLog.toJSON() : null; },
  get simTick() { return S.simTick; }, build: BUILD_ID, get errors() { return errorLog; }, reportText, get tier() { return S.tier; }, setQuality: setQualitySetting, setPerf, get perfStats() { return perfStats; }, get lat() { return lat; }, get seed() { return getSeed(); },
  skipIntro, showScorecard, stats,
  get match() { return S.match; },
  get heldGap() { return S.ballHeld ? ballMesh.position.distanceTo(S.ballHeld.anim.heldAt(holdPoint)) : null; },
  get record() { return S.record; }, get series() { return S.series; },
  get userBatting() { return S.userBatting; },
  get cover() { return S.cover && { far: S.cover.pl.targetFar, bowler: S.cover.bowler, keeper: S.cover.mesh === keeper.mesh, thrower: S.cover.pl.f === keeper ? 'keeper' : 'field', t: S.cover.t, due: S.cover.due, set: S.cover.set, took: S.cover.took, over: !!S.cover.pl.res.over, returned: !!S.cover.pl.res.over && S.cover.took && !S.cover.back, gap: Math.hypot(S.cover.spot.x - S.cover.mesh.position.x, S.cover.spot.z - S.cover.mesh.position.z) }; },
  get ai() { return S.ai; },
  get chase() { return chaseLine(); },
  get userShots() { return S.userShots; },
  get aiFieldReason() { return S.aiFieldReason; }, get fieldNow() { return S.fieldNow; }, get aiProfile() { return S.aiProfileNow; }, aiCaptain,
  aimSel: S.aimSel, launch: launchDelivery,
  fx, fxr, fxTrigger,
  startPractice, startChallenge, get challenge() { return S.challenge; }, get challengeResult() { return S.challengeResult; },
  get practice() { return { on: S.practiceOn, mode: S.practiceMode, machine: S.practiceMachine, ball: S.practiceBall }; },
  setMachine(m) { S.practiceMachine = normalizeMachine({ ...S.practiceMachine, ...m }); renderNets(); return S.practiceMachine; },
  get frameMs() { return S.frameMs; },
  get bounceInfo() { return S.bounceInfo; },
  get pitchReport() { return S.pitchReportNow; }, get lastRating() { return S.lastRating; }, get condMul() { return S.condMul; }, get setupNow() { return S.setupNow; }, setupHist,
  // contact-sheet aid: play the effects for one batting tier at the ball's current position
  fxTest(tier = 'perfect', shot = { type: 'drive', vel: [3, 9, -28] }) {
    dbg.fx = true;
    const prof = connectProfile(tier, shot);
    const pf = fxTrigger(prof, ball.x, ball.y, ball.z);
    if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: prof.color, width: 0.1 + 0.12 * pf.trail, streak: tier === 'great' || tier === 'perfect' });
    return prof;
  },
  get pickOpts() { return S.pickOpts; },
  get bowlerOvers() { return S.bowlerOvers; },
  get noBall() { return S.noBallNow; },
  get freeHit() { return S.freeHitNow; },
  pick: pickSet,
};
if (urlParams.get('replay') === 'last') { const l = loadLog(logStorage); if (l.ok) setTimeout(() => startReplay(l.log), 0); }
menu.show();
menu.setReady();
if (!urlParams.has('nosplash')) menu.go('splash'); // v6.4: splash once per page load (add ?nosplash to skip)
updateButtons();
requestAnimationFrame(frame);
export { setCamera }; // temporary, while the split is in progress
