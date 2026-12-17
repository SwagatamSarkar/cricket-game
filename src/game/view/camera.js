// Split out of main.js (v8.32): camera, field radar and what is drawn each frame.
import { S } from '../state.js';
import { RUNUP_HFOV, SIX_HFOV, WIDE_HFOV, broadcastHfov, broadcastHome, broadcastShot, lensFov, normalizeCamera, phaseFor, sixShot, wideShot } from '../../camera/broadcast.js';
import { fadeThrough, logInput, updateButtons } from '../flow/session.js';
import { CAM_HOME, HOLD_BLEND, IN_HAND_SCALE, RELEASE_BLEND, aimMarker, allFielders, ball, ballMesh, bcLook, bcPos, blob, bowlerAnim, camLook, camTarget, camera, dbg, fxr, holdPoint, keys, kf, landMarker, landMat, lat, markerOn, radarCtx, radarEl, recorder, relOff, shadowCam, sixPos, smooth01, sound, spreadCur, spreadRing, stanceEl, tmpLook, visualCam } from '../context.js';
import { INTENT_LABEL } from '../../batting/intent.js';
import { BAT_Z, BOUNDARY, BOWL_Z } from '../../ball/physics.js';
import { AIM_DEG, GAP_HALF_WIDTH, gapReport, radarPoint } from '../../fielding/fieldmap.js';
import { updateMeter } from '../play/delivery.js';
import { meterOf, meterPos, paceOf, releaseGrade } from '../../bowling/bowlmeter.js';
import { bowlSpread, markerFade, timeToBounce } from '../../ball/landing.js';
import { FLY_SECONDS, SPLASH_START, flyoverCamera } from '../../camera/flyover.js';
import { INTRO_DURATION, introStage, outroCamera, outroShowFor } from '../../camera/cutscene.js';
import { hud } from '../hud/hud.js';
import { endIntro } from '../flow/matchflow.js';
import { showScorecard } from '../flow/results.js';
import { menuOrbit } from '../../menu/matchday.js';
import { drawScene, followShadow, menuReduced, updateCrowd } from './environment.js';
import { AIM_LOOK, fovForAspect, hitCameraTarget, phoneZoom } from '../../camera/framing.js';
import { updateCue } from '../play/ballplay.js';
import { captureBall } from './replaycontrol.js';

export function setCamera(m, { log = true } = {}) {
  S.camMode = normalizeCamera(m);
  try { window.localStorage.setItem('cricket-camera', S.camMode); } catch {}
  if (!S.replaying) { S.simCam = S.camMode; if (log) logInput('cam', S.camMode); }
  try { updateButtons(); } catch {}
}
export function updateStance() {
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
// tick phase: aim marker, spread ring and the batting bounce ring
export function updateAimAids(now, rawDt) {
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
export function updateBallVisual(dt, inPlay) {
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
export function stepCamera(now, dt) {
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
export function renderFrame(now, dt, rawDt, fo, doRender) {
  S.pendingVisDt += dt; S.pendingRawDt += rawDt;
  if (!dbg.noRender && doRender) {
    updateCrowd(S.pendingVisDt);
    S.stadium.update(S.pendingVisDt, camera, S.cfg.motion === 'reduced');
    fxr.update(S.pendingRawDt, camera, fo ? fo.flash : 0);
    S.pendingVisDt = 0; S.pendingRawDt = 0;
    // camera shake and punch ride on top of the camera for this frame only, so they never feed back into its easing
    const sx = fo ? fo.shake[0] : 0, sy = fo ? fo.shake[1] : 0, zoom = fo ? fo.zoom : 0;
    if (sx || sy) { camera.position.x += sx; camera.position.y += sy; }
    const fov0 = camera.fov, pz = document.body.classList.contains('touch-only') ? (S.phoneZoom ??= phoneZoom(location.search)) : 1; // v8.36: phones draw a tighter picture (visual only)
    if (zoom > 0 || pz !== 1) { camera.fov = fov0 * pz - zoom; camera.updateProjectionMatrix(); }
    followShadow();
    drawScene();
    if (zoom > 0 || pz !== 1) { camera.fov = fov0; camera.updateProjectionMatrix(); }
    if (sx || sy) { camera.position.x -= sx; camera.position.y -= sy; }
  }
  if (!dbg.noRender && doRender) {
    updateCue(); updateStance(); drawRadar(now);
    lat.resolve('swing', performance.now()); lat.resolve('release', performance.now());
  }
  if (recorder.recording && !dbg.noRender && !S.simming) captureBall(dt);
}
