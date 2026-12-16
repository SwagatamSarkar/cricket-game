import './game/view/ground.js';
import './game/context.js';
import { scene } from './game/view/ground.js';
import { ADVANCE, AI_PLACE_SD, BOWLER_RELEASE, CAM_HOME, CATCH_RADIUS, FIELDER_ACCEL, FIELDER_SPEED, HOLD_BLEND, IN_HAND_SCALE, MATCHUP_WINDOW, NET, PHYS_DT, READY_AUTO, RED, RELEASE_BLEND, SPOT_FAR, SPOT_NEAR, SWING_TIME, _p, _rs, aiCaptain, aimMarker, allFielders, badChanges, ball, ballMesh, ballVec, batAssist, batSgn, batterLook, batters, bcLook, bcPos, blob, bowler, bowlerAnim, bowlerStart, camLook, camTarget, camera, centreLook, challengeNow, chaseLine, coach, dbg, drsOn, errorLog, fade, farLook, farStumps, fielderReaction, fielders, forcedShot, fx, fxOn, fxr, gatherOff, glGuard, hidePitchMap, holdBall, holdPoint, humanBats, innings, joinWhy, keeper, keyRel, keys, kf, landMarker, landMat, lat, latOf, logStorage, markerOn, menu, mood, nearStumps, netsEl, order, perfEl, perfStats, post, radarCtx, radarEl, recorder, relOff, resultTimeNow, runners, setupHist, shadowCam, showBanner, showTiming, simNow, simStep, sixPos, smooth01, sound, spreadCur, spreadRing, stanceEl, stats, tickBanner, tipOf, tmpLook, tutSeen, umpire, urlParams, visualCam } from './game/context.js';
import { $, hud } from './game/hud/hud.js';
import { BUILD_ID, VERSION_LABEL } from './core/version.js';
import { applySetting, placeRoles, resetFielders, startMatch } from './game/flow/matchsetup.js';
import { MIN_CATCH_CHANCE, RUN_REACT, THROW_RELEASE, THROW_SPEED, catchChance, chooseInterceptor, interceptPoint, overthrowChance, resolveRunning, runTime, shouldSetOff, spillBall, throwAccuracy } from './fielding/fielding.js';
import { S } from './game/state.js';
import { BAT_Z, BOUNDARY, BOWL_Z, computeShot, predictLanding, stepBall } from './ball/physics.js';
import { getSeed, rand } from './core/rng.js';
import { setupFit } from './ai/setup.js';
import { aiMoveEdgeOf } from './ball/edges.js';
import { poseOf } from './batting/shots.js';
import { flawFor } from './batting/mistime.js';
import { connectProfile, connectTier } from './render/connect.js';
import { finishDelivery, fxTrigger, physicsStep, runResult, startDiveSlide, stepDiveSlide, updateCue } from './game/play/ballplay.js';
import { fadeThrough, liveState, logInput, setState, updateButtons } from './game/flow/session.js';
import { gradeTiming, withMs } from './batting/timing.js';
import { explainShot } from './batting/batting.js';
import { suitedShots, suitedText } from './batting/suited.js';
import { MISFIELD_DELAY, catchMoveAdj, gatherStyle, gatherTime, misfieldChance, stopRadius } from './fielding/gather.js';
import { trackEdge, umpireEdge } from './umpiring/drs.js';
import { beginReview, drsKey, stepReview } from './game/play/review.js';
import { awarenessOf, runChoice } from './ai/ai.js';
import { aiRunRisk } from './match/match.js';
import { BACKUP_GATHER, BACKUP_RELEASE, BACKUP_SPEED, OVER_ROLL, chooseBackUp, chooseCover, coverSpeed, coverSpot, overrunSpot } from './fielding/cover.js';
import * as THREE from 'three';
import { applyTier, drawScene, followShadow, knockStumps, loadVenue, menuReduced, setCrowdDetail, setQualitySetting, updateCrowd, updateStumps } from './game/view/environment.js';
import { RUNUP_HFOV, SIX_HFOV, WIDE_HFOV, broadcastHfov, broadcastHome, broadcastShot, lensFov, normalizeCamera, phaseFor, sixShot, wideShot } from './camera/broadcast.js';
import { INTENT_LABEL } from './batting/intent.js';
import { AIM_DEG, GAP_HALF_WIDTH, gapReport, radarPoint } from './fielding/fieldmap.js';
import { beginOverBreak, endIntro, endOverBreak, endReady, goMenu, goReady, skipIntro, tossAct } from './game/flow/matchflow.js';
import { displayKmh } from './bowling/bowling.js';
import { setTurnEase } from './players/animation.js';
import { autoPlay, haltSim, renderSim, requestSim, stepSim } from './game/play/sim.js';
import { startSwing } from './game/play/batting.js';
import { captureBall, endBallReplay, replayFail, startBallReplay, startReplay, stepBallReplay } from './game/view/replaycontrol.js';
import { aimStep, confirmPick, launchDelivery, nextDelivery, pickSet, pickStep, renderBowlPanel, updateAimMarker, updateMeter } from './game/play/delivery.js';
import { deliverReplay, endInnings, rematch, selectorOf, showScorecard, startSecondInnings } from './game/flow/results.js';
import { OVER_BREAK_SECONDS, breakLeft, overBreakDue } from './hud/overbreak.js';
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
import { noteError } from './core/bugreport.js';
import { canPause } from './menu/screens.js';
import { createKeys } from './game/input/keys.js';
import { cycleTime, press, toggleMute } from './game/flow/controls.js';
import { playNextChallenge, renderNets, retryChallenge, startChallenge, startPractice } from './game/flow/practice.js';
import { renderLive } from './hud/chartpanel.js';
import { normalizeForce, normalizeMachine } from './modes/practice.js';
import { loadLog } from './core/eventlog.js';

scene.add(spreadRing.mesh);
$('ver').textContent = VERSION_LABEL;
document.body.classList.add('in-menu');
applySetting('pace');
resetFielders();
// Position and heading of a runner at run-clock time `tau`, for `n` attempted runs.
function runState(isStriker, tau, n, out, turn = false) {
  const A = isStriker ? SPOT_NEAR : SPOT_FAR;
  const B = isStriker ? SPOT_FAR : SPOT_NEAR;
  let from = A, to = A, p = 0, moving = false;
  for (let i = 1; i <= n; i++) {
    const s = i === 1 ? RUN_REACT : runTime(i - 1);
    const e = runTime(i);
    const a = i % 2 === 1 ? A : B, b = i % 2 === 1 ? B : A;
    if (tau < s) { from = a; to = a; break; }
    if (tau <= e) {
      from = a; to = b; p = (tau - s) / (e - s); moving = true;
      if (turn && i === n) { if (p < 0.5) p *= 0.9; else { from = b; to = a; p = 1 - 0.9 * (1 - p); } } // v8.3: set off, get 45% of the way, turn and go back to the end he left
      break;
    }
    from = b; to = b;
    if (turn && i === n) { from = a; to = a; } // a turned-back run ends where it began
  }
  const eased = p * 0.6 + smooth01(p) * 0.4;
  out.pos.lerpVectors(from, to, eased);
  out.pos.x += (isStriker ? 0 : 0.9) * Math.sin(Math.PI * p); // separate lanes so they pass each other
  out.heading = Math.atan2(to.x - from.x, to.z - from.z);
  out.moving = moving;
  return out;
}
function startRunners() {
  runners.active = true; runners.mode = 'go'; runners.tau = RUN_REACT; runners.n = 3; runners.frozen = false; runners.turn = false;
}
function abortRunners() {
  if (!runners.active || runners.mode === 'return') return;
  runners.start[0].copy(S.strikerRig.root.position);
  runners.start[1].copy(S.nonRig.root.position);
  runners.rigs = [S.strikerRig, S.nonRig];
  runners.mode = 'return'; runners.t = 0;
}
function updateRunners(dt) {
  if (!runners.active) return;
  if (runners.mode === 'return') {
    runners.t += dt;
    const u = smooth01(runners.t / 1.0);
    const spots = [SPOT_NEAR, SPOT_FAR];
    runners.rigs.forEach((rig, i) => {
      if (rig.mode === 'out' || rig.mode === 'milestone') return; // v7.11: a dismissed batter walks off; a centurion salutes
      _p.lerpVectors(runners.start[i], spots[i], u);
      const d = spots[i].clone().sub(runners.start[i]);
      rig.root.position.copy(_p);
      if (u < 1 && d.lengthSq() > 0.01) { rig.setMode('run'); rig.root.rotation.y = Math.atan2(d.x, d.z); } else rig.setMode('rest');
    });
    if (runners.t >= 1.0) { runners.active = false; placeRoles(); }
    return;
  }
  if (!runners.frozen) runners.tau += dt;
  [[S.strikerRig, true], [S.nonRig, false]].forEach(([rig, isStriker]) => {
    if (rig.mode === 'out' || rig.mode === 'milestone') return;
    runState(isStriker, runners.tau, runners.n, _rs, runners.turn);
    rig.root.position.copy(_rs.pos);
    if (_rs.moving && !runners.frozen) { rig.setMode('run'); rig.root.rotation.y = _rs.heading; }
    else { rig.setMode('rest'); rig.root.rotation.y = rig.root.position.z > 0 ? Math.PI : 0; }
  });
}
function registerHit(t, ms = null) { // ms: your own timing, shown in the readout
  if (typeof dbg.hitT === 'number') t = dbg.hitT; // debugging aid: force the timing of the next hits
  const hsg = batSgn();
  const relX = (ball.x - S.strikerRig.root.position.x) * hsg; // batter-relative: + = his off side
  const shot = computeShot({
    t, aim: S.swing.aim * hsg, loft: S.swing.loft, ballSpeed: S.ballSpeed, power: S.swing.ai ? S.powerMul * (S.ai && S.ai.plan.power != null ? S.ai.plan.power : 1) : S.powerMul * batAssist().power,
    defend: S.swing.defend, ballY: ball.y, ballX: relX, spin: S.bowlerKind === 'spin',
    pitchLen: S.pitchLen, move: S.moveNow, force: S.swing.ai ? null : forcedShot(),
    advance: S.swing.advance ? 1 : 0, rnd: dbg.shotRnd || rand, strengths: S.batStrengths, v8off: dbg.v8off || null, setup: dbg.v8off && dbg.v8off.setup ? 0 : setupFit(S.setupNow.score),
    ...(S.swing.ai ? { moveEdge: aiMoveEdgeOf(S.cfg.difficulty), placeSd: AI_PLACE_SD[S.cfg.difficulty] ?? AI_PLACE_SD.medium } : { edgeFrom: batAssist().edgeFrom, edgeMax: batAssist().edgeMax, moveEdge: batAssist().moveEdge }),
    moveDir: Math.sign((S.variation.swing || 0) + (S.variation.turn || 0)) * hsg, moveEdgeMul: 1 + MATCHUP_WINDOW * S.matchupNow, // v7.9.1: movement edges follow the movement (away = outside edge)
  });
  if (hsg < 0) shot.vel[0] = -shot.vel[0]; // back to world x (the physics ran on the batter's own off side)
  S.strikerRig.setContact({
    x: ball.x, y: ball.y, z: ball.z, type: poseOf(shot.type), foot: shot.foot,
    theta: shot.edge ? 0 : Math.atan2(shot.vel[0], -shot.vel[2]),
    flaw: dbg.v8off && dbg.v8off.mistime ? null : flawFor({ t, mishitKind: shot.mishit ? shot.mishitKind : null, edge: !!shot.edge }),
  });
  const tier = connectTier({ t, mishit: shot.mishit, edge: shot.edge });
  const prof = connectProfile(tier, { vel: shot.vel, type: shot.type });
  const pf = fxTrigger(prof, ball.x, ball.y, ball.z);
  sound.batHit(shot.quality, shot.mishit || shot.edge, pf ? prof.sound : null);
  if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: prof.color, width: 0.1 + 0.12 * pf.trail, streak: tier === 'great' || tier === 'perfect' });
  else fxr.clearTrail();
  ball.vx = shot.vel[0]; ball.vy = shot.vel[1]; ball.vz = shot.vel[2];
  ball.bounces = 0;
  ball.onPitch = false;
  ball.ax = 0; ball.turn = 0;
  const land = predictLanding(ball);

  // Anyone who could plausibly reach it chases; the nearest to the landing spot goes first.
  const forward = land.z < BAT_Z - 3;
  const candidates = allFielders.filter((f) => (forward ? !f.behind : true));
  const sorted = [...candidates].sort((a, b) =>
    Math.hypot(a.mesh.position.x - land.x, a.mesh.position.z - land.z) -
    Math.hypot(b.mesh.position.x - land.x, b.mesh.position.z - land.z));
  // v6.6: the fielder who can actually reach the ball's path first goes for it (not just whoever stands nearest the landing spot)
  const fpos = (f) => [f.mesh.position.x, f.mesh.position.z];
  const meetIc = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: 0 }, candidates.map(fpos));
  for (const f of allFielders) f.vNow = 0;
  S.hitInfo = {
    time: 0, chaser: meetIc ? candidates[meetIc.index] : sorted[0], meet: meetIc ? { x: meetIc.x, z: meetIc.z } : null, landing: land, mishit: shot.mishit, edge: shot.edge, shot,
    rolled: new Set(), near: new Map(), dived: false, dive: null, went: false,
    six: !shot.edge && Math.hypot(land.x, land.z) > BOUNDARY + 1 && !(dbg.v8off && dbg.v8off.sixcam), // v8.7.2: flight carries the rope (sixes camera)
  };
  // v6.3: a ball hit behind the batter (an edge, a late cut) goes to whoever stands where it flies: the slips, gully or keeper
  if (shot.edge || land.z > BAT_Z - 1) {
    const bf = allFielders.filter((f) => f.behind);
    const ic = interceptPoint(ball, bf.map((f) => [f.mesh.position.x, f.mesh.position.z]));
    if (ic) { S.hitInfo.chaser = bf[ic.index]; S.hitInfo.landing = { x: ic.x, z: ic.z }; S.hitInfo.meet = null; }
    S.hitInfo.behind = true;
  }
  if (shot.edge && fxOn()) fx.trigger({ hitStop: 0.05, slowScale: 0.45, slowDur: 0.6, shake: 0.03, shakeDur: 0.15 });
  setState('hit');
  S.stateTime = 0;

  dbg.hits = dbg.hits || [];
  dbg.hits.push({ type: shot.type, vx: +shot.vel[0].toFixed(1), left: hsg < 0, edge: shot.edge, six: S.hitInfo.six, t: +t.toFixed(2), sp: +Math.hypot(...shot.vel).toFixed(1), y: +ball.y.toFixed(2) });
  const g = gradeTiming(t, { mishit: shot.mishit, edge: shot.edge });
  const moveWhy = S.bowlerKind === 'spin' ? 'turn' : Math.abs(S.variation.swing || 0) > 0 ? 'swing' : 'seam';
  const why = explainShot(shot); // v8.0: why it worked or failed (footwork, length, strengths, the kind of mishit)
  const head = shot.edge ? `Edge! · ${shot.edgeKind === 'movement' ? withMs(`beaten by ${moveWhy}`, ms) : withMs(g.label, ms)}` : shot.mishit && shot.mishitKind ? `${shot.label} · ${withMs(shot.mishitKind, ms)}` : `${shot.label} · ${withMs(g.label, ms)}`;
  const poor = !S.swing.ai && (shot.edge || shot.mishit || g.tone === 'ok' || (why && why.tone === 'bad'));
  const suited = poor ? suitedText(suitedShots({ pitchLen: S.pitchLen, ballY: ball.y, ballX: relX, spin: S.bowlerKind === 'spin' }), hsg) : '';
  const tip = S.practiceOn && coach.enabled && !S.swing.ai ? tipOf(coach.bat({ t, pitchLen: S.pitchLen, aim: S.swing.aim * batSgn(), ballX: relX, fit: shot.fit, spin: S.bowlerKind === 'spin', defend: S.swing.defend, loft: S.swing.loft })) : '';
  showTiming(head, why && why.tone === 'bad' && g.tone === 'ok' ? 'bad' : g.tone, joinWhy(why ? why.text : '', tip), suited);
}
function stepFielding(dt) {
  if (S.practiceOn) return stepNetBall(dt);
  S.hitInfo.time += dt;
  const chaser = S.hitInfo.chaser;
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);

  // v6.5: once the ball is on the ground, hand the chase to whoever can reach it soonest (checked twice a second),
  // so a fielder who has dived, or was simply sent the wrong way, does not leave the ball with nobody chasing it.
  if (ball.bounces > 0 && !S.hitInfo.dive && S.hitInfo.time - (S.hitInfo.lastPick || 0) > 0.5) {
    S.hitInfo.lastPick = S.hitInfo.time;
    const pos = allFielders.map((f) => [f.mesh.position.x, f.mesh.position.z]);
    const ic = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces }, pos);
    const cur = ic ? ic.all[allFielders.indexOf(chaser)] : null;
    let best = chaser;
    if (ic && (!cur || ic.t < cur.t - 0.3)) best = allFielders[ic.index];
    if (best !== chaser) {
      if (chaser.anim.mode === 'run') chaser.anim.setMode(chaser.behind ? 'crouch' : 'ready');
      S.hitInfo.chaser = best;
      return stepFielding(0);
    }
  }

  for (const f of allFielders) if (f.slide && !f.slide.held) stepDiveSlide(f, dt);
  // Chaser moves toward the landing spot, then toward the ball once it has bounced.
  if (S.hitInfo.dive) {
    const d = S.hitInfo.dive;
    d.t += dt;
    if (d.t < 0.25) { chaser.mesh.position.x += d.dx * dt; chaser.mesh.position.z += d.dz * dt; }
    else if (d.t > 0.75) S.hitInfo.dive = null; // v6.5: back on his feet, chase resumes (it used to stop here for good)
  } else if (S.hitInfo.time > fielderReaction(chaser)) {
    const tgt = S.hitInfo.meet || S.hitInfo.landing;
    const tx = ball.bounces === 0 ? tgt.x : ball.x;
    const tz = ball.bounces === 0 ? tgt.z : ball.z;
    const dx = tx - chaser.mesh.position.x, dz = tz - chaser.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3) {
      // v6.6.2: speed ramps up (about 0.35 s to full pace) and he turns toward the ball instead of snapping round
      chaser.vNow = Math.min(FIELDER_SPEED, (chaser.vNow || 0) + FIELDER_ACCEL * dt);
      const step = Math.min(d, chaser.vNow * dt);
      chaser.mesh.position.x += (dx / d) * step;
      chaser.mesh.position.z += (dz / d) * step;
      const want = Math.atan2(dx, dz);
      let da = want - chaser.mesh.rotation.y;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      chaser.mesh.rotation.y += da * Math.min(1, 14 * dt);
      chaser.anim.snapTurn(); // v8.18: the 14 rad/s turn above is the whole turn; a second, slower ease had him running sideways
      chaser.anim.setPace(chaser.vNow);
      chaser.anim.setMode('run');
      // v7.10: stoop to a ball running along the ground as he closes on it (animation only)
      if (ball.bounces > 0 && ball.y < 0.6 && d < 2.6) chaser.anim.setReach((2.6 - d) / 1.6, latOf(chaser, ball.x, ball.z));
      else chaser.anim.setReach(0);
    } else if (chaser.anim.mode === 'run') {
      chaser.vNow = 0;
      chaser.anim.setReach(0);
      chaser.anim.setMode(chaser.behind ? 'crouch' : 'ready');
    }
  }

  // Batters set off once the ball is clearly through the field.
  if (!S.hitInfo.went && S.hitInfo.time > (S.hitInfo.extra ? 0.2 : 0.5)) { // (shouldSetOff applies the longer edge delay)
    const nearest = Math.min(...allFielders.map((f) => Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z)));
    const sixBound = ball.bounces === 0 && Math.hypot(S.hitInfo.landing.x, S.hitInfo.landing.z) > BOUNDARY + 1;
    if (shouldSetOff({ time: S.hitInfo.time, nearest, sixBound, edge: !!S.hitInfo.edge, extra: !!S.hitInfo.extra })) { S.hitInfo.went = true; startRunners(); }
  }

  const dist0 = Math.hypot(ball.x, ball.z);

  // Boundary
  if (dist0 >= BOUNDARY) {
    const six = ball.bounces === 0;
    const r = six && !S.hitInfo.extra ? 6 : 4;
    finishDelivery({ wicket: false, ...runResult(r), where: { x: ball.x, z: ball.z } });
    return;
  }

  // Catches: each fielder gets one chance per ball, and chances can be dropped.
  // v6.6.2: the chance is rolled at the ball's closest approach (not the moment it first enters his reach, which was its
  // farthest point and inflated the stretch penalty), and a hopeless dive is just a ball that beat him, not a "Dropped!".
  const inBand = !S.hitInfo.extra && ball.bounces === 0 && ball.y < 2.6 && ball.y > 0.3;
  if (inBand) {
    for (const f of allFielders) {
      if (S.hitInfo.rolled.has(f)) continue;
      const dist = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
      const diving = f === chaser && dist >= CATCH_RADIUS && dist < 2.4 && ball.y < 1.4;
      if (dist < CATCH_RADIUS || diving) {
        const nr = S.hitInfo.near.get(f);
        if (!nr || dist < nr.dist) S.hitInfo.near.set(f, { dist, speed, h: ball.y, diving, lat: latOf(f, ball.x, ball.z), mv: f.vNow || 0 });
      }
    }
  }
  for (const [f, nr] of S.hitInfo.near) {
    if (S.hitInfo.rolled.has(f)) continue;
    const dNow = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
    const leaving = !inBand || dNow > nr.dist + 0.04 || ball.y <= 0.45;
    if (!leaving) continue;
    S.hitInfo.rolled.add(f);
    const p = catchChance({ dist: nr.dist, speed: nr.speed, height: nr.h, skill: f.skill, dive: nr.diving, edge: S.hitInfo.edge, move: gatherOff() || (dbg.v8off && dbg.v8off.catchmove) ? 0 : catchMoveAdj(nr.mv) });
    if (p < MIN_CATCH_CHANCE) continue; // beaten: no roll, nothing dropped
    const roll = rand();
    (dbg.catchLog = dbg.catchLog || []).push({ p: +p.toFixed(2), dist: +nr.dist.toFixed(2), speed: +nr.speed.toFixed(1), h: +nr.h.toFixed(2), dive: nr.diving, edge: !!S.hitInfo.edge, role: f.role, held: roll < p });
    if (roll < p) {
      if (nr.diving) f.anim.setDive(nr.h, nr.lat, true, (nr.dist - CATCH_RADIUS) / 1.2); else f.anim.setCatch(nr.h, nr.lat);
      f.anim.setMode(nr.diving ? 'dive' : f.role === 'keeper' ? 'keeperTake' : 'catch');
      holdBall(f);
      if (nr.diving) startDiveSlide(f, nr, true);
      const behindStumps = f.behind;
      const how = S.hitInfo.edge && f.role === 'keeper' ? 'caught behind' : 'caught';
      const text = how === 'caught behind' ? 'CAUGHT BEHIND!' : S.hitInfo.edge && behindStumps ? 'CAUGHT IN THE SLIPS!' : nr.diving ? 'DIVING CATCH!' : 'CAUGHT!';
      const caughtO = { runs: 0, wicket: true, extra: null, how, text, color: RED, where: { x: ball.x, z: ball.z } };
      if (drsOn() && S.hitInfo.edge && (how === 'caught behind' || behindStumps)) { // v8.4: a nick: the umpire may not hear it, and the bowling side can review
        const heard = umpireEdge({ edge: true }, rand);
        beginReview({ kind: 'edge', onFieldOut: heard, track: trackEdge({ edge: true }), done: (out) => (out ? finishDelivery(caughtO) : finishDelivery({ runs: 0, wicket: false, extra: null, text: 'NOT OUT', color: '#cfd8dc', where: caughtO.where })) });
        return;
      }
      finishDelivery(caughtO);
      return;
    }
    if (nr.diving) f.anim.setDive(nr.h, nr.lat, false, (nr.dist - CATCH_RADIUS) / 1.2); else f.anim.setCatch(nr.h, nr.lat);
    f.anim.setMode(nr.diving ? 'dive' : 'fumble');
    if (nr.diving) startDiveSlide(f, nr, false);
    bowlerAnim.react('drop');
    spillBall(ball); // v7.10.1: it pops out and drops near him instead of carrying on to the rope
    dbg.spills = (dbg.spills || 0) + 1;
    showTiming('Dropped!');
    sound.groan();
  }

  // Dive at a fast ground ball that is nearly past the chaser
  if (!S.hitInfo.dived && ball.bounces > 0 && ball.y < 0.8 && speed > 7) {
    const dx = ball.x - chaser.mesh.position.x, dz = ball.z - chaser.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.0 && d < 2.6) {
      S.hitInfo.dived = true;
      chaser.mesh.rotation.y = Math.atan2(dx, dz);
      chaser.anim.setDive(0.2, 0, false);
      chaser.anim.setMode('dive');
      S.hitInfo.dive = { dx: (dx / d) * 9, dz: (dz / d) * 9, t: 0 };
    }
  }

  // Pick-up after the ball has touched the ground
  if (ball.bounces > 0 && ball.y < 1.0) {
    for (const f of allFielders) {
      if (f === S.hitInfo.skip && S.hitInfo.time < 0.9) continue; // the keeper has to turn round first
      const radius = S.hitInfo.dived ? (gatherOff() ? 1.4 : stopRadius(chaser.skill, f === chaser)) : 0.9;
      if (Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z) < radius) {
        pickUp(f);
        return;
      }
    }
  }

  // v6.5: a ball that has all but stopped is collected by the nearest fielder instead of waiting for the timeout
  if (ball.bounces > 0 && ball.y < 0.3 && speed < 0.6) {
    S.hitInfo.still = (S.hitInfo.still || 0) + dt;
    if (S.hitInfo.still > 0.6) {
      let near = allFielders[0], nd = Infinity;
      for (const f of allFielders) { const d = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z); if (d < nd) { nd = d; near = f; } }
      pickUp(near);
      return;
    }
  } else S.hitInfo.still = 0;

  // Safety timeout
  if (S.hitInfo.time > 14) {
    dbg.stallTimeouts = (dbg.stallTimeouts || 0) + 1;
    finishDelivery({ wicket: false, ...runResult(1), where: { x: ball.x, z: ball.z } });
  }
}
// v7.2 nets: no fielders. The ball runs until it meets the netting, drops, and the delivery ends.
function stepNetBall(dt) {
  S.hitInfo.time += dt;
  const out = Math.abs(ball.x) > NET.halfW || ball.z < NET.zFar || ball.z > NET.zNear || ball.y > NET.roof;
  if (out && !S.hitInfo.netT) {
    S.hitInfo.netT = S.hitInfo.time;
    ball.x = Math.max(-NET.halfW, Math.min(NET.halfW, ball.x));
    ball.z = Math.max(NET.zFar, Math.min(NET.zNear, ball.z));
    if (ball.y > NET.roof) { ball.y = NET.roof; ball.vy = -Math.abs(ball.vy) * 0.2; }
    ball.vx *= -0.08; ball.vz *= -0.08;
    sound.bounce(0.5);
  }
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  const rest = ball.bounces > 0 && ball.y < 0.3 && speed < 0.6;
  if (rest) S.hitInfo.still = (S.hitInfo.still || 0) + dt; else S.hitInfo.still = 0;
  if ((S.hitInfo.netT && S.hitInfo.time - S.hitInfo.netT > 0.8) || S.hitInfo.still > 0.6 || S.hitInfo.time > 10) {
    finishDelivery({ runs: 0, wicket: false, extra: null, text: S.hitInfo.netT ? 'INTO THE NET' : 'STOPPED', color: '#cfd8dc', where: { x: ball.x, z: ball.z } });
  }
}
function pickUp(f) {
  const bs = Math.hypot(ball.vx, ball.vy, ball.vz), arrive = f.vNow || 0, nearRope = Math.hypot(ball.x, ball.z) > BOUNDARY - 9;
  (dbg.pickTimes = dbg.pickTimes || []).push(+S.hitInfo.time.toFixed(2));
  const dived = f.anim.mode === 'dive';
  if (!dived) f.anim.setMode('pick');
  ball.vx = ball.vy = ball.vz = 0;
  setState('run');
  S.stateTime = 0;
  const fp = f.mesh.position;
  const o0 = { x: ball.x, z: ball.z };

  if (!S.hitInfo.went) { // batters never set off: dot ball
    const o = runResult(0);
    S.plan = { n: 0, f, t: 0, res: { runs: 0, runOut: false, attempted: 0 }, endAt: 0.5, fp: fp.clone(), where: o0, text: o.text, color: o.color };
    return;
  }
  // v8.2: how he gathers it (dive, scoop on the move, two hands set) costs or saves a little time, and a fast ball can get through
  const style = gatherStyle({ dived, arrivalSpeed: arrive });
  const mis = !gatherOff() && rand() < misfieldChance({ speed: bs, skill: f.skill, style });
  const gTime = gatherOff() ? 0 : gatherTime(style, f.skill) + (mis ? MISFIELD_DELAY : 0);
  if (mis) { f.anim.setCatch(0.3, 0); f.anim.setMode('fumble'); bowlerAnim.react('drop'); showTiming('Misfield!', 'bad', 'it got through his hands'); }
  else if (dived && bs >= 12 && !gatherOff()) showTiming(nearRope ? 'Saved a boundary!' : 'Great stop!', 'great', 'he dived and stopped it');
  const tauRun = runners.tau + (dived ? 0.35 : 0) + gTime;
  const dNear = Math.hypot(fp.x, fp.z - BAT_Z), dFar = Math.hypot(fp.x, fp.z - BOWL_Z);
  const runInProgress = (arr) => { let k = 1; while (runTime(k) <= arr) k++; return k; };
  // throw at the nearer end; whoever is heading there is in danger
  const targetFar = dFar < dNear;
  const dTarget = targetFar ? dFar : dNear;
  const aiSit = humanBats() ? null : { chasing: S.match.isChase, target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets, ballsPerOver: innings.ballsPerOver };
  const res = resolveRunning({
    fieldTime: tauRun, throwDist: dTarget, rnd: rand,
    accuracy: dbg.accuracy ?? (dbg.v8off && dbg.v8off.throw ? 0.6 : throwAccuracy({ skill: f.skill, dist: dTarget, offBalance: dived })), overthrows: !(dbg.v8off && dbg.v8off.throw), overP: dbg.overP ?? overthrowChance(dTarget, f.skill),
    turnBack: dbg.turnBack ?? (S.practiceOn || (dbg.v8off && dbg.v8off.turnback) ? 0 : humanBats() ? 0.7 : awarenessOf(S.cfg.difficulty)), // v8.3: turn back from a run that would be late
    risk: dbg.risk ?? (humanBats() ? 0.3 : aiRunRisk(S.aiIntentNow, { profile: S.aiProfileNow, difficulty: S.cfg.difficulty, situation: aiSit })),
    decide: humanBats() || S.practiceOn ? null : (safe) => runChoice({ safe, striker: S.curBatter, non: S.curNon, difficulty: S.cfg.difficulty, profile: S.aiProfileNow, situation: aiSit, rnd: rand }), // v7.9 strike rotation
  });
  const k = runInProgress(res.arrive);
  const who = targetFar === (k % 2 === 1) ? 'striker' : 'nonStriker';
  if (res.attempted === 0 && runners.active && runners.tau > RUN_REACT) abortRunners(); // already out of the crease: walk back
  if (runners.mode !== 'return') runners.mode = 'plan'; // v8.18: 'plan' used to overwrite the walk back, so they jumped to the crease
  runners.n = Math.max(res.attempted, 0);
  runners.turn = !!res.turned;
  if (res.turned) showTiming('Turned back', '', 'the fielder was too quick for the extra run');
  S.plan = {
    n: res.attempted, f, t: 0, res, targetFar, who, fp: fp.clone(), where: o0,
    dist: dTarget, mis, throwAt: THROW_RELEASE + (dived ? 0.35 : 0) + Math.max(0, gTime), flightT: dTarget / THROW_SPEED,
    arrived: false, thrown: false,
  };
  if (res.attempted === 0) { S.plan.endAt = 0.5; S.plan.n = 0; }
  else startCover(S.plan);
}
function startCover(pl) {
  const stumpsZ = pl.targetFar ? BOWL_Z : BAT_Z;
  const people = allFielders.map((f) => ({ x: f.mesh.position.x, z: f.mesh.position.z, keeper: f === keeper })), thrower = allFielders.indexOf(pl.f);
  const who = chooseCover({ far: pl.targetFar, stumpsZ, thrower, people });
  if (!who) return;
  const f = who.bowler ? null : allFielders[who.index];
  if (f) f.walk = false;
  S.cover = { pl, mesh: f ? f.mesh : bowler, anim: f ? f.anim : bowlerAnim, bowler: !f, spot: coverSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ }), t: 0, due: pl.throwAt + pl.flightT, set: false, took: false, take: 0, back: null, loose: null };
  if (pl.res.over) {
    const spot = overrunSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ });
    const i = chooseBackUp({ spot, people, exclude: [thrower, who.bowler ? -1 : who.index] });
    if (i >= 0) { allFielders[i].walk = false; S.cover.back = { f: allFielders[i], spot, stumpsZ, there: false, got: -1 }; }
  }
}
// v8.20: the overthrow. The ball runs on (only the drawn ball moves: the sim's stays put), is gathered and thrown back.
function stepBackUp(c, dt) {
  const b = c.back, f = b.f, p = f.mesh.position, over = c.t - c.due;
  if (b.got < 0) {
    const dx = b.spot.x - p.x, dz = b.spot.z - p.z, d = Math.hypot(dx, dz);
    if (!b.there && d > 0.6) {
      const v = coverSpeed(d, OVER_ROLL - over), step = Math.min(d, v * dt);
      p.x += (dx / d) * step; p.z += (dz / d) * step;
      f.mesh.rotation.y = Math.atan2(dx, dz); f.anim.snapTurn(); f.anim.setPace(v); if (f.anim.mode !== 'run') f.anim.setMode('run');
    } else {
      if (!b.there) { b.there = true; f.anim.setMode('crouch'); }
      f.mesh.rotation.y = Math.atan2(-p.x, b.stumpsZ - p.z); f.anim.snapTurn();
    }
    if (over >= 0) { // past the stumps and slowing to a stop
      const u = Math.min(1, over / OVER_ROLL), e = 1 - (1 - u) * (1 - u);
      c.loose = c.loose || new THREE.Vector3();
      c.loose.set(b.spot.x * e, 0.3 + (0.12 - 0.3) * u, b.stumpsZ + (b.spot.z - b.stumpsZ) * e);
    }
    if (b.there && over >= OVER_ROLL) { b.got = c.t; f.anim.setMode('pick'); holdBall(f); c.loose = null; }
    return;
  }
  const s = c.t - b.got;
  if (s >= BACKUP_GATHER && f.anim.mode === 'pick') f.anim.setMode('throw');
  if (s < BACKUP_RELEASE) return;
  if (!b.from) { b.from = ballMesh.position.clone(); S.ballHeld = null; }
  const u = Math.min(1, (s - BACKUP_RELEASE) / Math.max(0.2, Math.hypot(b.from.x, b.from.z - b.stumpsZ) / BACKUP_SPEED));
  c.loose = c.loose || new THREE.Vector3();
  c.loose.set(b.from.x * (1 - u), b.from.y + (0.6 - b.from.y) * u + 1.4 * Math.sin(Math.PI * u), b.from.z + (b.stumpsZ - b.from.z) * u);
  if (s > BACKUP_RELEASE + 0.4 && f.anim.mode === 'throw') f.anim.setMode('ready');
  if (u >= 1 && c.set) { c.loose = null; holdBall(c); c.back = null; c.took = true; }
}
function stepCover(dt) {
  const c = S.cover;
  if (!c) return;
  if (!c.bowler && !['ready', 'crouch', 'run', 'keeperTake', 'bails'].includes(c.anim.mode)) return; // he has moved on to a reaction
  c.t += dt;
  const p = c.mesh.position, dx = c.spot.x - p.x, dz = c.spot.z - p.z, d = Math.hypot(dx, dz);
  if (!c.set && d > 0.12) {
    const v = coverSpeed(d, c.due - c.t), step = Math.min(d, v * dt);
    p.x += (dx / d) * step; p.z += (dz / d) * step;
    if (!c.bowler) { c.mesh.rotation.y = Math.atan2(dx, dz); c.anim.snapTurn(); c.anim.setPace(v); if (c.anim.mode !== 'run') c.anim.setMode('run'); }
  } else {
    if (!c.set) { c.set = true; if (!c.bowler) c.anim.setMode('keeperTake'); }
    const from = c.back && c.back.got >= 0 ? c.back.f.mesh.position : c.pl.fp;
    c.mesh.rotation.y = Math.atan2(from.x - p.x, from.z - p.z);
    if (!c.bowler) c.anim.snapTurn();
  }
  c.take = Math.min(1, c.take + dt / 0.25);
  if (c.back) stepBackUp(c, dt);
  if (!c.took && c.set && c.t >= c.due && !c.pl.res.over) {
    c.took = true;
    holdBall(c);
    if (c.pl.res.runOut && !c.bowler) c.anim.setMode('bails');
  }
}
function endCover() {
  if (S.cover && S.cover.bowler) bowler.rotation.y = 0;
  S.cover = null;
}
function stepRun(dt) {
  const pl = S.plan;
  pl.t += dt;
  const fy = pl.fp;
  if (pl.n === 0) {
    ball.x = fy.x; ball.y = 0.2; ball.z = fy.z;
    if (pl.t >= pl.endAt) finishDelivery({ runs: 0, wicket: false, extra: null, text: pl.text || 'DOT BALL', color: pl.color || '#cfd8dc', where: pl.where });
    return;
  }
  const target = pl.targetFar ? farStumps : nearStumps;
  const pf = pl.f;
  // v7.2: he does not stop dead: the run-in carries through the pick-up, then he turns square to the target to throw
  if (pl.carry === undefined) pl.carry = pf.vNow || 0;
  if (pl.carry > 0.3 && pl.t < 0.35) {
    const v = pl.carry * (1 - pl.t / 0.35);
    const h = pf.mesh.rotation.y;
    pf.mesh.position.x += Math.sin(h) * v * dt; pf.mesh.position.z += Math.cos(h) * v * dt;
    fy.copy(pf.mesh.position);
    pf.anim.setPace(v);
  }
  if (pl.t < pl.throwAt) {
    let da = Math.atan2(target.x === undefined ? 0 : target.x - fy.x, target.z - fy.z) - pf.mesh.rotation.y;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (pl.t > 0.15) pf.mesh.rotation.y += da * Math.min(1, 9 * dt);
    ball.x = fy.x; ball.y = 0.6; ball.z = fy.z;
    // v7.10: the wind-up is 0.22 s and ends exactly at the release; a fielder who dived gets up into it from the ground
    if (pl.mis && pf.anim.mode === 'fumble' && pl.t > 0.45) pf.anim.setMode('pick');
    if (pl.t > pl.throwAt - 0.22 && (pl.f.anim.mode === 'pick' || pl.f.anim.mode === 'dive')) pl.f.anim.setMode('throw');
  } else {
    const u = Math.min(1, (pl.t - pl.throwAt) / Math.max(0.05, pl.flightT));
    ball.x = fy.x + (0 - fy.x) * u;
    ball.z = fy.z + (target.z - fy.z) * u;
    ball.y = 1.0 + (0.3 - 1.0) * u + 2.2 * Math.sin(Math.PI * u) * Math.min(1, pl.dist / 30);
    if (pl.f.anim.mode === 'throw' && pl.t > pl.throwAt + 0.4) pl.f.anim.setMode(pl.f.behind ? 'crouch' : 'ready');
    if (u >= 1 && !pl.arrived) {
      pl.arrived = true;
      sound.bounce(0.7);
      // v8.2: say what the throw did when a batter was short
      if (pl.res.missed) showTiming(pl.res.over ? 'Overthrow!' : 'Throw missed the stumps', pl.res.over ? 'good' : '', pl.res.over ? 'the throw ran on: an extra run' : 'the batter was short but the throw missed');
      if (pl.res.runOut) {
        knockStumps(target, pl.targetFar ? -1 : 1);
        runners.frozen = true;
        finishDelivery({
          runs: pl.res.runs, wicket: true, extra: (S.hitInfo && S.hitInfo.extra) || null, how: 'run out', runOutWho: pl.who,
          text: pl.dist > 25 ? 'RUN OUT! Direct hit from the deep' : 'RUN OUT!', color: RED, where: { x: 0, z: target.z },
        });
        return;
      }
    }
  }
  const runsDone = runners.tau >= runTime(pl.n);
  if (pl.arrived && runsDone) {
    finishDelivery({ wicket: false, ...runResult(pl.res.runs), where: pl.where });
  }
}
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
export { abortRunners, registerHit, stepFielding, endCover, setCamera }; // temporary, while the split is in progress
