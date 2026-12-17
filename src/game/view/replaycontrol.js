// Split out of main.js (v8.32): ball replay and the bug-report replay.
import { S } from '../state.js';
import { apply as applyNodes, capture as captureNodes, collectNodes, frameSize } from '../../camera/replayrig.js';
import { _fwd, allFielders, ballMesh, batters, blob, bowler, bowlerAnim, camera, dbg, errorLog, farStumps, fxr, nearStumps, recorder, tmpLook, umpire } from '../context.js';
import { CUT_DELAY, WIDE_HFOV, broadcastHfov, broadcastHome, lensFov, normalizeCamera, wideShot } from '../../camera/broadcast.js';
import { drawScene } from './environment.js';
import { noteError } from '../../core/bugreport.js';
import { FLAG_HIT, FLAG_RELEASE, TAIL, advance, blend, bracket, firstFlagTime, replayStart } from '../../camera/replay.js';
import * as THREE from 'three';
import { hud } from '../hud/hud.js';
import { fovForAspect, phoneZoom } from '../../camera/framing.js';
import { Replayer, fingerprint, parseLog } from '../../core/eventlog.js';
import { normalizeForce, normalizeMachine } from '../../modes/practice.js';
import { startMatch } from '../flow/matchsetup.js';
import { startChallenge, startPractice } from '../flow/practice.js';

function replayNodes() {
  // v8.6: the code-made figures keep their arms, legs, shoes and joint balls in the scene (not under the root), so they are listed too;
  // without them the limbs froze in the replay (the Xbot skeleton hid this, its bones sit under the root)
  if (!S.recNodes) S.recNodes = collectNodes([bowler, batters[0].root, batters[1].root, umpire.root, ...allFielders.map((f) => f.mesh), ...[bowlerAnim, batters[0], batters[1], umpire, ...allFielders.map((f) => f.anim)].flatMap((a) => (a.rig && a.rig.sceneMeshes) || []), ballMesh, blob, ...nearStumps.stumps, ...farStumps.stumps]);
  return S.recNodes;
}
function prewarmReplayCameras() {
  if (S.replayWarm || dbg.noRender) return;
  S.replayWarm = true;
  const sp = camera.position.clone(), sq = camera.quaternion.clone(), sf = camera.fov;
  const poses = [broadcastHome('bat', 'ball'), { pos: wideShot({ ballX: 30, ballZ: -30 }).pos, look: [30, 1, -30] }, { pos: wideShot({ ballX: -30, ballZ: -30 }).pos, look: [-30, 1, -30] }, { pos: wideShot({ ballX: 0, ballZ: -60 }).pos, look: [0, 1, -60] }];
  for (const p of poses) { camera.position.set(...p.pos); camera.lookAt(...p.look); camera.updateMatrixWorld(); drawScene(); }
  camera.position.copy(sp); camera.quaternion.copy(sq); camera.fov = sf; camera.updateProjectionMatrix();
  fxr.warm(S.renderer, camera); // v8.0.2: compile the contact effects before the first hit (it hitched at contact)
}
export function replayFail(err) {
  S.replayBroken = true; recorder.reset(); S.autoReplayPending = false;
  try { if (S.ballReplay) endBallReplay(); } catch (e) { S.ballReplay = null; document.body.classList.remove('ballreplay'); }
  console.error('Replay disabled after an error:', err);
  noteError(errorLog, `replay disabled: ${err && err.message || err}`);
}
export function startRecording() {
  if (dbg.noRender || S.replaying || S.practiceOn || S.replayBroken) return;
  try {
    prewarmReplayCameras();
    recorder.begin(frameSize(replayNodes()));
    S.recAcc = 0;
  } catch (err) { replayFail(err); }
}
export function captureBall(dt) {
  if (!recorder.recording || S.replayBroken) return;
  try { captureBallInner(dt); } catch (err) { replayFail(err); }
}
function captureBallInner(dt) {
  // v8.6: the DRS review freezes the scene for about 12 s; recording it filled the ring (the release fell out of it) and made the
  // slow-motion replay of a ball with no bat contact (lbw) run for 25 s or more. The review is not part of the replay.
  if (S.state === 'review') return;
  // v8.17: the intro plays after the first ball of an innings is prepared, and its frames counted as "after the release",
  // so a replay of that ball sat through the whole intro in slow motion (29 s against about 3 s). It is not recorded.
  if (S.state === 'intro') return;
  S.recAcc += dt;
  if (S.simTick & 1) return;
  const hit = S.state === 'hit' || S.state === 'run' || (S.state === 'result' && !!S.hitInfo);
  const slot = recorder.frame(S.recAcc, (S.state !== 'runup' ? FLAG_RELEASE : 0) | (hit ? FLAG_HIT : 0));
  S.recAcc = 0;
  if (slot) captureNodes(replayNodes(), slot);
  if (S.state === 'result' && S.stateTime > TAIL) recorder.end();
}
function lastRing() {
  if (recorder.recording && S.state === 'result') recorder.end();
  const r = !recorder.recording && recorder.cur && recorder.cur.length > 1 ? recorder.cur : recorder.last;
  return r && r.length > 1 && r.size === frameSize(replayNodes()) ? r : null;
}
export function startBallReplay() {
  if (S.ballReplay || S.replaying || S.simming || dbg.noRender || S.practiceOn || S.replayBroken) return false;
  try { return startBallReplayInner(); } catch (err) { replayFail(err); return false; }
}
function startBallReplayInner() {
  const ring = lastRing();
  if (!ring) return false;
  const nodes = replayNodes();
  const restore = new Float32Array(ring.size); captureNodes(nodes, restore);
  S.ballReplay = {
    ring, nodes, restore, out: new Float32Array(ring.size), t: replayStart(ring), hold: 0,
    camPos: camera.position.clone(), camQuat: camera.quaternion.clone(), camFov: camera.fov,
    pos: new THREE.Vector3(), look: new THREE.Vector3(), wide: false, init: false,
  };
  document.body.classList.add('ballreplay');
  hud.banner.classList.remove('show');
  return true;
}
function squareUp(o) { if (Math.abs(o.rotation.x) < 0.01 && Math.abs(o.rotation.z) < 0.01) return; _fwd.set(0, 0, 1).applyQuaternion(o.quaternion); o.rotation.set(0, Math.atan2(_fwd.x, _fwd.z), 0); }
export function endBallReplay() {
  if (!S.ballReplay) return;
  applyNodes(S.ballReplay.nodes, S.ballReplay.restore);
  // v8.7.4: restoring a pose writes a quaternion, and three.js turns that back into Euler angles as (pi, y, pi) for any heading past 90 degrees; the game then sets
  // `rotation.y` alone, so the keeper and slips (facing the bowler, 180 degrees) faced the wrong way after every replay or review. Put the figures back to a plain yaw.
  for (const o of [...allFielders.map((f) => f.mesh), bowler, umpire.root, batters[0].root, batters[1].root]) squareUp(o);
  camera.position.copy(S.ballReplay.camPos); camera.quaternion.copy(S.ballReplay.camQuat); camera.fov = S.ballReplay.camFov; camera.updateProjectionMatrix();
  S.ballReplay = null;
  document.body.classList.remove('ballreplay');
}
// One simulation-rate step of the replay; draws only when `draw` is set.
export function stepBallReplay(rdt, draw) {
  const br = S.ballReplay, ring = br.ring;
  br.wall = (br.wall || 0) + rdt; if (br.wall > 40) { endBallReplay(); return; } // never let a replay hold the game for long
  const endT = ring.time(ring.length - 1);
  if (br.t >= endT) { br.hold += rdt; if (br.hold > 0.4) { endBallReplay(); return; } }
  else br.t = advance(ring, br.t, rdt);
  if (!draw) return;
  const bk = bracket(ring, br.t);
  blend(br.out, ring.frame(bk.a), ring.frame(bk.b), bk.u);
  applyNodes(br.nodes, br.out);
  // camera: the Broadcast home view, then the wide shot after the bat meets the ball
  const hitT = firstFlagTime(ring, FLAG_HIT);
  const wide = hitT !== null && br.t >= hitT + CUT_DELAY;
  const bp = ballMesh.position;
  const home = broadcastHome('bat', 'ball');
  const tgtPos = wide ? wideShot({ ballX: bp.x, ballZ: bp.z }).pos : home.pos;
  const tgtLook = wide ? [bp.x, Math.max(0.5, bp.y), bp.z] : home.look;
  if (!br.init || (wide && !br.wide)) { br.pos.set(...tgtPos); br.look.set(...tgtLook); br.init = true; }
  else { const k = 1 - Math.exp(-rdt * (wide ? 3 : 4) * 60 / 60 * 4); br.pos.lerp(tmpLook.set(...tgtPos), k); br.look.lerp(tmpLook.set(...tgtLook), 1 - Math.exp(-rdt * 60 * 0.18)); }
  br.wide = wide;
  const h = wide ? WIDE_HFOV : broadcastHfov('bat', 'ball');
  camera.fov = (h < 60 ? lensFov(camera.aspect, h) : fovForAspect(camera.aspect, h)) * (document.body.classList.contains('touch-only') ? (S.phoneZoom ??= phoneZoom(location.search)) : 1); // v9.0: the phone zoom, as in live play (visual only)
  camera.updateProjectionMatrix();
  camera.position.copy(br.pos); camera.lookAt(br.look);
  S.stadium.update(rdt, camera, S.cfg.motion === 'reduced');
  drawScene();
}
export function finishReplay() { S.replayDone = { seed: S.runLog.seed, ticks: S.simTick, balls: S.runLog.balls.length, fingerprint: fingerprint(S.runLog.toJSON()), log: S.runLog.toJSON() }; S.replaying = false; S.replayer = null; S.replayEnv = null; }
// Replay a saved log from nothing: same seed, same config, same inputs on the same ticks.
export function startReplay(log) {
  const parsed = parseLog(log);
  if (!parsed.ok) return parsed;
  const L = parsed.log;
  S.replayDone = null; S.replaying = true; S.replayEnv = L.env; S.replayer = new Replayer(L);
  S.simCam = normalizeCamera(L.env.cam);
  if (dbg.noRender) dbg.fixedDt = L.env.step;
  if (L.env.machine) S.practiceMachine = normalizeMachine(L.env.machine);
  if (L.env.force) S.practiceForce = normalizeForce(L.env.force);
  if (L.env.carry) { S.aimSel = { ...S.aimSel, ...L.env.carry.aim }; S.fieldChoice = L.env.carry.field; }
  if (L.mode === 'match') startMatch(L.cfg, { seed: L.seed });
  else if (L.mode === 'challenge') { if (!startChallenge(L.cfg.challenge, { seed: L.seed, cfg: L.cfg })) { S.replaying = false; S.replayer = null; S.replayEnv = null; return { ok: false, error: 'unknown challenge' }; } }
  else startPractice(L.cfg, L.mode === 'practice-bowl' ? 'bowl' : 'bat', { seed: L.seed });
  return { ok: true };
}
