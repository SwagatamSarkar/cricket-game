// Split out of main.js (v8.32): everything else that runs at load: renderer, lights, players, ball, page wiring and starting values.
import { dual } from '../core/hints.js';
import { S } from './state.js';
import { QUALITY, autoPick, newAutoState, normalizeQuality, normalizeTier, pixelRatioFor, isMobileUa } from '../render/quality.js';
import * as THREE from 'three';
import { createGlGuard, showNoWebGL, createRenderer } from '../render/glguard.js';
import { applyTime, applyTimeMix, loadVenue, setCrowdDetail, setQualitySetting } from './view/environment.js';
import { fovForAspect } from '../camera/framing.js';
import { setBoldTraits } from '../players/traits.js';
import { SKINS, setBoldLooks } from '../players/looks.js';
import { createPost } from '../render/post.js';
import { flatLook, scene, skylineFor } from './view/ground.js';
import { HOME_POS } from '../camera/cutscene.js';
import { createStadium } from '../stadium/stadium.js';
import { BALL_R, BAT_Z, BOUNDARY, BOWL_Z, STANCE_X, STUMP_HEIGHT } from '../ball/physics.js';
import { shapeFor } from '../stadium/stadiumshape.js';
import { DEFAULT_VENUE, venueById } from '../stadium/venues.js';
import { profileFor } from '../stadium/groundprofile.js';
import { SoundFX } from '../audio/audio.js';
import { CrowdMood, DETAIL as CROWD_DETAIL, normalizeDetail } from '../stadium/crowd.js';
import { setCharacterDetail } from '../players/humanoid.js';
import { FrameStats, LatencyTracker } from '../render/perf.js';
import { createBatter, createBowler, createFielder } from '../players/animation.js';
import { actionFor } from '../bowling/bowlstyle.js';
import { AiCaptain } from '../ai/ai.js';
import { inPowerplay } from '../match/powerplay.js';
import { EllipseRing, createFxRender } from '../render/fxrender.js';
import { createPitchMap } from './view/pitchmap.js';
import { FxClock } from '../render/connect.js';
import { createHudControl } from './hud/hud.js';
import { createHudScore } from './hud/hudscore.js';
import { liveState, saveRunLog, updateButtons } from './flow/session.js';
import { renderNets, startChallenge, startPractice } from './flow/practice.js';
import { BattingOrder, Innings } from '../match/rules.js';
import { HatTrick } from '../hud/gfx.js';
import { Partnership } from '../match/partnership.js';
import { freshReviews } from '../umpiring/drs.js';
import { PressureTracker } from '../match/pressure.js';
import { NEUTRAL as NEUTRAL_CONDITIONS } from '../ball/conditions.js';
import { SetupHistory } from '../ai/setup.js';
import { resultTime } from '../match/pacing.js';
import { normalizeForce, normalizeMachine } from '../modes/practice.js';
import { MatchStats } from '../match/stats.js';
import { loadRecord } from '../match/match.js';
import { loadSeries, newSeries, saveSeries } from '../modes/series.js';
import { loadTournament } from '../modes/tournament.js';
import { ShotMemory } from '../ai/learn.js';
import { forkRng } from '../core/rng.js';
import { NEUTRAL_STRENGTHS } from '../batting/batting.js';
import { applyIntent } from '../batting/intent.js';
import { assistOf } from '../batting/timing.js';
import { markerEnabled, normalizeMarker } from '../ball/landing.js';
import { isLeft, sideSign } from '../players/hand.js';
import { challengeState, loadProgress } from '../modes/challenges.js';
import { overTally, startMatch } from './flow/matchsetup.js';
import { NetCoach, hintsEnabled } from '../modes/nethints.js';
import { fillIntroCards } from './hud/introfill.js';
import { tossLine } from './flow/matchflow.js';
import { createVenueSplash } from '../stadium/venuesplash.js';
import { turnGainPct, wearWord } from '../ball/wear.js';
import { normalizeCamera } from '../camera/broadcast.js';
import { BallRecorder, FrameRing } from '../camera/replay.js';
import { noteError } from '../core/bugreport.js';
import { initMenu } from '../menu/ui.js';
import { setHelp } from './flow/panels.js';
import { importSave, startSeriesMatch } from './flow/results.js';
import { createTournament, endTournament, simMyMatch, simRest, startTournamentMatch } from './flow/tournament.js';
import { makeSaveCode } from '../modes/savecode.js';
import { setCamera } from './view/camera.js';
import { canSim } from '../match/sim.js';
import { TUTORIAL_KEY, parseSeen } from '../modes/tutorial.js';

// ---------------------------------------------------------------- config
export const WICKETS = 10;
export const PHYS_DT = 1 / 240;
export const SWING_TIME = 0.28, SWING_ACTIVE_FROM = 0.03, SWING_ACTIVE_TO = 0.25;
const RESULT_TIME = 2.3; // v6.6.2: now resultTimeNow() (pace setting); kept as the Quick value
export const ADVANCE = 1.5; // metres a batter steps down the pitch
export const FIELDER_SPEED = 8, FIELDER_REACTION = 0.25, CATCH_RADIUS = 1.2, FIELDER_ACCEL = 23;
// v7.1: a player's look (skin, hair, face, number) comes from `src/players/looks.js`.

// ---------------------------------------------------------------- renderer / scene
// v7.0 quality tier: ?quality=low|standard|high|auto, else the Settings choice, else auto. Antialiasing is fixed when the
// renderer is created, so it follows the tier chosen at startup; everything else changes live.
const qUrl = new URLSearchParams(location.search).get('quality');
S.qualitySetting = normalizeQuality(qUrl || (() => { try { return window.localStorage.getItem('cricket-quality'); } catch { return null; } })());
export const gpuInfo = (() => {
  let renderer = '';
  try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} // v9.2.1: the probe hands its context back (a console may allow few)
  return { renderer, cores: navigator.hardwareConcurrency, memoryGB: navigator.deviceMemory, mobile: isMobileUa(navigator.userAgent), xbox: /Xbox/i.test(navigator.userAgent) };
})();
S.tier = S.qualitySetting === 'auto' ? autoPick(gpuInfo) : normalizeTier(S.qualitySetting);
S.tierStart = S.tier; S.tierChanges = [];
S.renderer = undefined;
try { S.renderer = createRenderer(THREE, QUALITY[S.tier].antialias); } catch (err) { showNoWebGL(err); throw err; }
// A lost context pauses the game (tick checks `blocked`); what was rendered into textures has to be drawn again.
export const glGuard = createGlGuard(S.renderer.domElement, { onRestored: () => { S.envRT = null; applyTimeMix(...S.lastMix); S.replayWarm = false; } });
S.renderer.setPixelRatio(pixelRatioFor(S.tier, window.devicePixelRatio, gpuInfo.mobile));
S.renderer.setSize(window.innerWidth, window.innerHeight);
// v7.0 lighting pass: Khronos neutral tone mapping keeps kit and flag colours true while rolling off the bright sun on
// grass and sky, so highlights stop clipping to flat white. Exposure is nudged up a little to match the old brightness.
S.renderer.toneMapping = THREE.NeutralToneMapping;
S.renderer.toneMappingExposure = 1.08;
S.renderer.shadowMap.enabled = true;
S.renderer.shadowMap.type = /[?&]flat\b/.test(location.search) ? THREE.PCFShadowMap : THREE.VSMShadowMap; // v8.10: VSM gives soft edges (?flat keeps PCF); // three r187 removed PCFSoftShadowMap (it logged a warning and fell back to this)
document.body.prepend(S.renderer.domElement);
export const camera = new THREE.PerspectiveCamera(fovForAspect(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.1, 400);
if (/[?&]oldplayers\b/.test(location.search)) { setBoldTraits(false); setBoldLooks(false); } // v8.29: the earlier players, to compare
export const post = createPost(S.renderer, scene, camera);
post.setOn(!flatLook && QUALITY[S.tier].post !== false);
export const CAM_HOME = new THREE.Vector3(...HOME_POS);
camera.position.set(38, 13, 40);
export const hemi = new THREE.HemisphereLight(0xffffff, 0x3a6b3a, 0.85);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(30, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(QUALITY[S.tier].shadowMap, QUALITY[S.tier].shadowMap);
Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 170 }); // v8.10: 88 m box that follows the camera focus (followShadow)
scene.add(sun.target);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = /[?&]flat\b/.test(location.search) ? 1.6 : 3.5; // v8.7: a slightly softer PCF edge; v8.10: VSM blur
sun.shadow.blurSamples = 12;
scene.add(sun);
// A soft warm rim light from behind the fielders lifts the players off the grass and crowd.
export const rim = new THREE.DirectionalLight(0xfff0d8, 0.4);
rim.position.set(8, 14, -46);
scene.add(rim);
rim.visible = QUALITY[S.tier].rimLight;
S.stadium = createStadium(scene, { boundary: BOUNDARY, sun, hemi, shape: shapeFor(venueById(DEFAULT_VENUE).stadium), skyline: skylineFor(venueById(DEFAULT_VENUE)), profile: profileFor(DEFAULT_VENUE), venueId: DEFAULT_VENUE });
S.loadedVenue = DEFAULT_VENUE;
// v7.2: swap the whole stadium for another city's. Cheap enough to do between matches (a few thousand instances).
// v8.8: the menu runs before any match config exists, so read the saved Motion setting (checked once a second)
S.menuRedAt = -1e9, S.menuRed = false;
// ---- v7.2 nets: a netted lane (side nets, a far net behind the bowler, a back net behind the batter and a roof)
export const NET = { halfW: 3.4, zFar: BOWL_Z - 12, zNear: BAT_Z + 9, roof: 4.2 };
export const netsCage = (() => {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
  const c2 = cv.getContext('2d'); c2.strokeStyle = 'rgba(235,240,245,0.95)'; c2.lineWidth = 2.5; c2.strokeRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const wall = (w, h, x, y, z, ry, rx) => {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 0.16, h / 0.16);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.4 }));
    m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); g.add(m);
  };
  const L = NET.zNear - NET.zFar, cz = (NET.zNear + NET.zFar) / 2, W = NET.halfW * 2;
  wall(L, NET.roof, -NET.halfW, NET.roof / 2, cz, Math.PI / 2); wall(L, NET.roof, NET.halfW, NET.roof / 2, cz, Math.PI / 2);
  wall(W, NET.roof, 0, NET.roof / 2, NET.zFar, 0); wall(W, NET.roof, 0, NET.roof / 2, NET.zNear, 0);
  // v7.11.1: no roof. It sat between the camera (3.5 m up, inside the cage) and the sky, a net-textured band over the top of the view.
  const pole = new THREE.MeshLambertMaterial({ color: 0x20262c });
  for (const x of [-NET.halfW, NET.halfW]) for (let z = NET.zFar; z <= NET.zNear + 0.01; z += L / 4) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, NET.roof, 6), pole); m.position.set(x, NET.roof / 2, z); g.add(m);
  }
  g.visible = false; scene.add(g); return g;
})();
export const sound = new SoundFX();
// v7.5 crowd behaviour. The mood runs on the display clock with its own random stream, so it can never touch the sim or a replay.
S.crowdDetail = normalizeDetail((() => { try { return window.localStorage.getItem('cricket-crowddetail'); } catch { return null; } })());
const crowdRnd = (() => { let a = 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
export const mood = new CrowdMood(crowdRnd);
S.crowdPressure = 0, S.lastNoise = -1;
export function applyCrowdDetail() {
  const d = CROWD_DETAIL[S.crowdDetail];
  S.stadium.setCrowdDensity(QUALITY[S.tier].crowd * d.density);
  S.stadium.setFlags(d.flags);
}
applyCrowdDetail();
setCharacterDetail(QUALITY[S.tier].detail);
S.autoState = newAutoState();
export const perfStats = new FrameStats(240), sessionStats = new FrameStats(3600), lat = new LatencyTracker();
S.perfOn = false, S.perfAt = 0;
// v8.10: the sun's shadow box follows where the camera looks (snapped to 8 m so the shadow edges do not swim), so fielders near the rope
// have shadows too. The light keeps its direction; only the box moves.
export const sunDir = new THREE.Vector3().copy(sun.position), shadowFocus = new THREE.Vector3(), tmpDir = new THREE.Vector3();
S.envRT = null, S.lastMix = ['day', 'day', 0];
export const ENV_K = { day: 0.55, dusk: 0.45, night: 0.35 };
// v8.10: the light changes during a 20-over match (Rules > Light changes; day to dusk to night, or dusk to night), by the share of balls bowled.
export const fade = { on: false, start: 'day', last: -1 };
// ---------------------------------------------------------------- stumps (both ends)
function makeStumps(z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xf3e2b3 });
  const stumps = [];
  for (const x of [-0.1, 0, 0.1]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, STUMP_HEIGHT, 8), mat);
    s.position.set(x, STUMP_HEIGHT / 2, 0);
    s.castShadow = true;
    g.add(s);
    stumps.push(s);
  }
  // bails sit in the grooves on top and fly off when the stumps are hit
  const bailMat = new THREE.MeshLambertMaterial({ color: 0xffe9a8 });
  for (const x of [-0.05, 0.05]) {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6), bailMat);
    bail.rotation.z = Math.PI / 2;
    bail.position.set(x, STUMP_HEIGHT + 0.012, 0);
    bail.castShadow = true;
    g.add(bail);
    stumps.push(bail);
  }
  g.position.z = z;
  scene.add(g);
  return {
    z, stumps,
    home: stumps.map((s) => ({ pos: s.position.clone(), rot: s.rotation.clone() })),
    flight: stumps.map(() => ({ v: new THREE.Vector3(), w: new THREE.Vector3() })),
    flying: false,
  };
}
export const nearStumps = makeStumps(BAT_Z);
export const farStumps = makeStumps(BOWL_Z);
export const stumpSets = [nearStumps, farStumps];
// ---------------------------------------------------------------- people
export const SPOT_NEAR = new THREE.Vector3(STANCE_X, 0, 9.7);        // striker's stance
export const SPOT_FAR = new THREE.Vector3(-1.55, 0, BOWL_Z + 1.1);   // non-striker's spot at the bowler's end
export const batters = [createBatter(scene), createBatter(scene)];
S.strikerRig = batters[0], S.nonRig = batters[1];
export const bowlerAnim = createBowler(scene);
export const bowler = bowlerAnim.root;
export const umpire = createFielder(scene, { shirt: 0xf2f2f2, pants: 0x2a2a2a, hat: 0x1b1b1b });
umpire.root.position.set(0, 0, BOWL_Z - 1.8); // v8.6: directly behind the bowler-end stumps; v8.7.3: the bowler's run-up passes to the side of him (RUN_WIDE_*)
umpire.setMode('stand');
export const ballVec = new THREE.Vector3();
export const batterLook = new THREE.Vector3(STANCE_X, 1.4, BAT_Z);
export const farLook = new THREE.Vector3(SPOT_FAR.x, 1.4, SPOT_FAR.z);
S.releaseT = 0; // seconds since the bowler released the ball
export const IN_HAND_SCALE = 0.7, RELEASE_BLEND = 0.12, relOff = new THREE.Vector3();
S.relOffPending = false;
S.runupTime = 1.1;
S.stepTimer = 0;
S.bowlerKind = 'pace';
S.bowlerAct = actionFor('x', 'pace', 50); // v7.12: this bowler's action (release shift is the one sim-affecting part)
export const BOWLER_RELEASE = new THREE.Vector3(0.2, 0, BOWL_Z + 0.4);
export const bowlerStart = new THREE.Vector3(0.6, 0, BOWL_Z - 7);
export const RUN_WIDE_PACE = 3.6, RUN_WIDE_SPIN = 2.4; // v8.7.3: he runs in from off to the side (a slight diagonal) so the umpire can stand directly behind the stumps; the release point is unchanged
export const fielders = Array.from({ length: 9 }, (_, i) => {
  const anim = createFielder(scene);
  anim.setKit({ skin: SKINS[i % SKINS.length] });
  return { mesh: anim.root, anim, home: new THREE.Vector3(), role: 'field', skill: 0.7 + 0.04 * (i % 4) };
});
const keeperAnim = createFielder(scene, { gloves: true, pads: true, helmet: 0x1b2a40 });
export const keeper = { mesh: keeperAnim.root, anim: keeperAnim, home: new THREE.Vector3(), role: 'keeper', skill: 0.9 };
export const allFielders = [...fielders, keeper];
for (const f of allFielders) f.baseSkill = f.skill;
// v7.7: the user's chosen field when bowling ('auto' follows the match); the AI always uses Auto.
S.fieldChoice = 'auto', S.fieldNow = 'balanced';
// v7.9: when the AI bowls, its captain reads the batter, the recent runs and the chase (see AiCaptain in src/ai/ai.js).
export const aiCaptain = new AiCaptain();
S.aiFieldReason = '';
// v8.3: the powerplay (V8OFF=powerplay restores the old first-quarter behaviour and no fielding restriction)
export const learnOn = () => !(dbg.v8off && dbg.v8off.learn);
export const ppOff = () => !!(dbg.v8off && dbg.v8off.powerplay);
const ppState = () => ({ legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, perOver: innings.ballsPerOver });
export const ppNow = () => !!(S.match && innings && !S.practiceOn && !ppOff() && inPowerplay(ppState()));
S.keeperStanceNow = 'back';
// v8.0.3: last picks, so the same reaction does not come twice running (visual randomness only; never the sim's rand)
export const lastReact = { mood: null, field: null, bowl: null, cheer: null, fb: null, bowl2: null };
// Ball + shadow blob
export const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R * 1.25, 16, 12),
  new THREE.MeshStandardMaterial({ color: 0xc41e1e, roughness: 0.5 })
);
ballMesh.castShadow = true;
const seam = new THREE.Mesh(new THREE.TorusGeometry(BALL_R * 1.25, 0.004, 4, 20), new THREE.MeshBasicMaterial({ color: 0xf2e6d0 }));
ballMesh.add(seam);
scene.add(ballMesh);
// v8.19: a ball that is caught or kept goes into the hands and stays there. The sim ball stops where it was taken, so it
// used to hang in mid air while the taker dived on, got up or celebrated. Visual only: the sim ball is not moved.
S.ballHeld = null; // { anim, t }
export const HOLD_BLEND = 0.12;
export const holdPoint = new THREE.Vector3();
export const holdBall = (f) => { S.ballHeld = { anim: f.anim, t: 0 }; };
export const blob = new THREE.Mesh(
  new THREE.CircleGeometry(0.22, 16).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
);
scene.add(blob);
// Marker on the pitch showing where the user's delivery is aimed
export const aimMarker = new THREE.Group();
{
  const mat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.95, depthTest: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32).rotateX(-Math.PI / 2), mat);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16).rotateX(-Math.PI / 2), mat);
  aimMarker.add(ring, dot);
  aimMarker.renderOrder = 5; ring.renderOrder = 5; dot.renderOrder = 5;
  aimMarker.position.y = 0.04;
  aimMarker.visible = false;
  scene.add(aimMarker);
}
// ---- v6.1: on-pitch aids and effects
// Batting: a ring that fades in and closes on the bounce point. Bowling: an ellipse for how far you may stray
// (the spread ring) and, after the pitch, where it landed against where you aimed (the pitch map).
export const landMat = new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0, depthTest: false });
export const landMarker = new THREE.Group();
{
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.5, 40).rotateX(-Math.PI / 2), landMat);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 14).rotateX(-Math.PI / 2), landMat);
  // a faint disc under the ring so it still reads against the sandy pitch and the batter's kit
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a9fb5, transparent: true, opacity: 0.3, depthTest: false }));
  landMarker.add(disc, ring, dot);
  disc.renderOrder = 6;
  landMarker.renderOrder = 6; ring.renderOrder = 6; dot.renderOrder = 6;
  landMarker.visible = false;
  scene.add(landMarker);
}
export const spreadRing = new EllipseRing({ color: 0xffe27a, opacity: 0.7, thickness: 0.07 });
export const { showPitchMap, hidePitchMap } = createPitchMap(scene); // v8.25: src/game/view/pitchmap.js
export const fx = new FxClock();
export const fxr = createFxRender(scene, { flashEl: document.getElementById('fxflash') });
S.frameMs = 16.7;                        // smoothed frame time; effects halve when it creeps up
S.pitchLen = null, S.moveNow = 0;           // v6.3: where this delivery pitches (metres in front of the batter) and how much it moves (0..1)
S.bounceInfo = null;                     // predicted bounce { x, z, t } for the delivery in the air (batting aid)
S.relFx = null;                          // release effects to play when the ball leaves the hand (your bowling)
S.lastRating = null;
S.deliveryNote = null; // v8.1: what the last user delivery was (release grade, wide) for the rating line
S.arrNow = null;
S.aimTarget = null, S.aimProf = null;      // where your delivery is aimed; your bowler's profile for the spread ring
S.pitchReportNow = null;                 // how far the last ball pitched from the target
export const spreadCur = { x: -1, z: -1 };
// ---------------------------------------------------------------- HUD
export const { showBanner, tickBanner, showTiming, showLower, clearStrips, holdLower, dropLowerQueue, say } = createHudControl({ isSimming: () => !!S.simming, isTutOpen: () => S.tutOpen, resultTime: () => resultTimeNow() }); // v8.24: src/game/hud/hud.js
export const { renderScore, renderCards, chaseLine, renderDrsInfo, resetScoreBump } = createHudScore({ // v8.25: src/game/hud/hudscore.js (reads these at call time; never assigns them)
  get innings() { return innings; }, get stand() { return stand; }, get order() { return order; }, get stats() { return stats; }, get stadium() { return S.stadium; },
  get match() { return S.match; }, get challenge() { return S.challenge; }, get userBatting() { return S.userBatting; }, get tracker() { return S.tracker; },
  get battingTeam() { return S.battingTeam; }, get battingRoster() { return S.battingRoster; }, get curBowler() { return S.curBowler; }, get curBowlerIdx() { return S.curBowlerIdx; },
  get deliveriesBowled() { return S.deliveriesBowled; }, get practiceOn() { return S.practiceOn; }, get practiceMode() { return S.practiceMode; },
  get drsLeft() { return S.drsLeft; }, get cfg() { return S.cfg; }, get dbg() { return dbg; },
  liveState: () => liveState(), challengeNow: () => challengeNow(), gfxOn: () => gfxOn(), ppNow: () => ppNow(), standOff: () => standOff(), lefty: (p) => lefty(p), renderNets: () => renderNets(),
});
// ---------------------------------------------------------------- game state
export const innings = new Innings({ overs: 5, wickets: WICKETS });
export const hatTrick = new HatTrick(); // v8.4
export const gfxOn = () => !S.simming && !S.practiceOn && !!S.cfg && S.cfg.gfx !== 'off' && !(dbg.v8off && dbg.v8off.gfx);
export const showCard = (c) => showLower(c.k, c.t, c.s, c);
// v8.7: the commentary ticker (display only: wall-clock timers are fine, nothing here reaches the sim)
export const commentaryOn = () => !S.simming && !S.practiceOn && !!S.cfg && S.cfg.commentary !== 'off' && !(dbg.v8off && dbg.v8off.commentary);
export const stand = new Partnership(); // v8.3: the current stand and the best of the innings
// v8.4: decision review. drsLeft: reviews left this innings for the batting side (against an out) and the fielding side (against a not-out)
S.drsLeft = freshReviews(), S.drsRun = null;
export const trackPts = [];
 S.trackN = 0, S.trackBounce = null; // the ball's path this delivery, for the ball-tracking view
export const drsOn = () => !S.practiceOn && !!S.match && S.cfg.drs !== 'off' && !(dbg.v8off && dbg.v8off.drs);
export const standOff = () => !!(dbg.v8off && dbg.v8off.partnership);
S.tracker = new PressureTracker({}), S.lastQuality = 0.5; // v7.8: pressure on the batters this innings, and the last ball's quality
S.wearRateNow = 1, S.wearBalls = 0, S.wearNow = 0;    // v8.6 pitch wear: how fast this ground wears, the deliveries bowled on the pitch, and the level 0..1 (src/ball/wear.js)
export const wearOn = () => !!S.cfg && S.cfg.wear === 'on' && !(dbg.v8off && dbg.v8off.wear); // v8.15: off unless chosen in the menu
S.condMul = { ...NEUTRAL_CONDITIONS };       // v8.1.1: this ground's and weather's effect on the ball (src/ball/conditions.js)
export const setupHist = new Map();                   // v8.1.1: the balls each batter has faced this innings, by batting-order index (src/ai/setup.js)
S.setupNow = { score: 0, reasons: [] };      // v8.1.1: how far the ball in flight follows from what its batter has faced
export const histOf = (idx) => { let h = setupHist.get(idx); if (!h) { h = new SetupHistory(); setupHist.set(idx, h); } return h; };
export const order = new BattingOrder(11);
export const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, bounces: 0, onPitch: true, ax: 0, turn: 0, pitchX: 0 };
S.state = 'menu'; // the states, and the changes allowed between them, are in src/core/states.js
// Every change goes through here. An unlisted one still happens, and is reported so the headless runs can fail on it.
export const badChanges = [];
S.stateTime = 0;
S.settleT = 0; // v6.6.2: time the run-up has waited for the camera to come home
S.ritualLeft = 0, S.resultExtra = 0; // v8.2: the pause at the mark before a run-up; extra hold after a wicket, a big hit or a milestone
export const resultTimeNow = () => resultTime(S.cfg.pace) + S.resultExtra; // v7.3: the over break card now provides the end-of-over wait
S.delivery = null;
S.variation = null;
S.swing = { active: false, t: 0, hitDone: false, aim: 0, loft: false, used: false, defend: false, advance: false, advanceDist: 0, ai: false };
S.hitInfo = null;
S.passInfo = null;
S.plan = null;
S.padDone = false;
S.resultPending = null;
S.ballSpeed = 24;
S.cfg = { user: 'IND', opp: 'AUS', overs: 5, time: 'day', difficulty: 'medium' };
// v6.2 practice (the nets): no score, overs or wickets. 'bat' = a ball machine you set up; 'bowl' = your bowling controls.
S.practiceOn = false, S.practiceMode = 'bat', S.practiceBall = null;
S.practiceMachine = normalizeMachine((() => { try { return JSON.parse(window.localStorage.getItem('cricket-machine')); } catch { return null; } })());
S.practiceForce = normalizeForce((() => { try { return window.localStorage.getItem('cricket-force'); } catch { return null; } })());
export const forcedShot = () => (S.practiceOn && S.userBatting && S.practiceForce !== 'auto' ? S.practiceForce : null);
S.battingTeam = null, S.fieldingTeam = null, S.battingRoster = null, S.bowlingRoster = null;
S.curBatter = null, S.curNon = null, S.curBowler = null, S.lastBatterName = null, S.lastOver = -1;
S.introduced = new Set(); // v8.6: batters who have had their card this innings (the old check compared the striker's name, so it fired on a single and missed a new batter who walked in at the non-striker's end)
S.powerMul = 1, S.windowMul = 1;
S.matchupNow = 0;
 export const MATCHUP_WINDOW = 0.03; // v8.9: see prepareDelivery
export const stats = new MatchStats();
// v8.4: wagon wheel and pitch map data for the innings in play (chart records, see charts.js); V8OFF=charts leaves the screens empty
S.chartBalls = [], S.pitchedAt = null;
export const chartsOff = () => !!(dbg.v8off && dbg.v8off.charts);
S.liveCharts = (() => { try { return window.localStorage.getItem('cricket-livecharts') !== 'off'; } catch { return true; } })();
export const chartNames = () => ({ batNames: S.battingRoster.players.map((p) => p.short), bowlNames: S.bowlingRoster.attack.map((p) => p.short) });
export const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const legacyBest = () => { const o = {}; for (const n of [2, 5, 10]) { try { o[n] = Number(store.getItem(`cricket-best-${n}`) || 0); } catch { o[n] = 0; } } return o; };
S.record = loadRecord(store, legacyBest());
S.series = loadSeries(store); // v8.19: the series being played, or null
S.tournament = loadTournament(store); // v8.33: the tournament being played, or null
S.match = null, S.userBatting = true;
S.aimSel = { pace: 'medium', line: 'middle', length: 'good', spin: 'stock', amount: 'med', ball: 'stock' };  // the user's chosen pace, line and length when bowling
S.noBallNow = false, S.freeHitNow = false;       // v6: this delivery is a no-ball / a free hit
S.bowlerOvers = [0, 0, 0, 0, 0], S.lastBowlerIdx = -1; // overs started per bowler this innings; who bowled the last over
S.pickOpts = [], S.pickSel = 0, S.pendingOver = null;   // the bowler picker
S.ai = null, S.aiIntentNow = 0.5;                  // AI batter's plan for the current ball
S.aiProfileNow = null;                           // v7.9: the AI batter's style profile (src/ai/ai.js)
export const shotMem = new ShotMemory();   // v8.26: which of your shots scored, fading with the balls (the AI bowler learns from it)
S.learnNoted = new Set();         // shot types he has already been said to notice this innings
S.batTally = { faced: 0, bounds: 0 }; // v8.34
S.userShots = [];                                // where the user has been scoring (drives the AI field)
S.queued = false;                                // a screen transition is already under way
S.toss = { stage: 'idle' }, S.tossTimers = [];
S.introTarget = undefined, S.venueSplash = undefined, S.introT = 0, S.outroT = 0, S.introStageNow = null, S.introSkipping = false, S.introResume = 'runup';
S.curBowlerIdx = 0, S.deliveriesBowled = 0, S.overRuns = 0;
S.outroKind = 'break', S.nextFirework = 0; // v8.0.3: which cutscene: 'break' | 'won' | 'lost' | 'tied'
export const centreLook = new THREE.Vector3(0, 1.5, 0);
S.fadeTimer = null;
export const keyRel = {};
export const keys = { w: false, a: false, d: false, s: false, shift: false };
S.helpOpen = false;
S.tutOpen = false, S.tutRole = 'bat', S.tutStep = 0; // v8.6: the first-run how-to-play cards (src/modes/tutorial.js)
S.paused = false;                          // v6.4: P pauses during play (also when the tab is hidden)
export const urlParams = new URLSearchParams(location.search);
// v8.6: the players are code-made (the Xbot model and its loader were removed, so a build has no third-party asset)
export const dbg = { noRender: false, autoplay: false, log: [] };
// v6.1: effects (hit-stop, slow-mo, shake, particles, trail) are off in headless autoplay so tests and balance runs
// stay identical; `dbg.fx = true` forces them on (screenshots), `dbg.fx = false` forces them off.
// v7.0: switches that change the simulation are read through `replayEnv` while a log is replayed, so a replay does not
// depend on whether this run is rendered or headless. Outside a replay they follow `dbg` as before.
S.replayEnv = null;
// v8.20: while an over or an innings is being simulated the AI plays both sides (src/match/sim.js), with no effects, sound or drawing
S.simming = null;
export const humanBats = () => S.userBatting && !S.simming;
export const fxOn = () => !S.simming && (S.replayEnv ? !!S.replayEnv.fx : dbg.fx !== undefined ? !!dbg.fx : !dbg.noRender && !dbg.autoplay);
export const envIntro = () => (S.replayEnv ? !!S.replayEnv.intro : !(dbg.noRender || dbg.skipIntro));
export const envOutroSkip = () => (S.replayEnv ? !!S.replayEnv.outroSkip : !!(dbg.noRender || dbg.skipOutro));
const SIM_STEP = 1 / 60;                     // every match runs on this fixed step unless dbg.fixedDt overrides it (headless tests)
export const simStep = () => dbg.fixedDt || SIM_STEP;
S.simTick = 0;                             // ticks since the current run began (match or nets); logs are stamped with it
export const simNow = () => S.simTick * simStep();    // seconds of simulation time: used instead of the wall clock
S.simTimers = [];
export const simAfter = (fn, ms) => { const h = { due: S.simTick + Math.max(1, Math.ceil(ms / 1000 / simStep())), fn, dead: false }; S.simTimers.push(h); return h; };
export const simCancel = (h) => { if (h) h.dead = true; };
S.botRand = forkRng(1, 'bot');            // test bots draw from their own stream so they never disturb the match stream
// ---- the run log: seed + inputs + one record per ball
S.urlSeedUsed = false;
S.runLog = null, S.replayer = null, S.replaying = false;
export const logStorage = (() => { try { return window.localStorage; } catch { return { setItem() { throw new Error('no storage'); }, getItem() { return null; } }; } })();
S.lastRunLog = null;
export const endRun = () => { if (S.runLog) { saveRunLog(S.runLog.result); S.runLog = null; } };
S.lastShotType = null;
S.batStrengths = { ...NEUTRAL_STRENGTHS };   // v8.0: the striker's front/back foot, pace/spin, power, defence and consistency
// v6.6.2 batting intent (Q more defensive, E more attacking) adjusts the human's assist numbers
S.stance = 'balanced';
export const batAssist = () => applyIntent(assistOf(S.cfg.difficulty), S.stance);
export const markerOn = () => markerEnabled(S.cfg.marker); // every mark on the pitch: bounce ring, your target, spread ring and pitch map
export const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// v8.9: +1 for a right-hander, -1 for a left-hander. Keys, the ball line and the world x of a shot are screen-relative; the shot
// logic (classify, fit, physics, AI) works from the batter's own off side (+), so it is mirrored at those boundaries.
export const lefty = (p) => !!p && !(dbg.v8off && dbg.v8off.lefty) && isLeft(p); // plays left-handed in this match
export const batSgn = () => (dbg.v8off && dbg.v8off.lefty ? 1 : sideSign(S.curBatter));
// ---- v8.17: one-over challenges (src/modes/challenges.js). One innings of one over; a goal with a target gets a made-up first
// innings so the chase logic (AI intent, the target on the HUD) works as in a match. Nothing goes on the win/loss record.
S.challenge = null, S.challengeResult = null;
S.challengeProgress = null; // read after `store` exists, on first use
export const progressNow = () => S.challengeProgress || (S.challengeProgress = loadProgress(store));
export const challengeNow = () => challengeState(S.challenge, overTally());
export const netsEl = document.getElementById('nets');
// v8.6: nets hints (timing, footwork, aim, bowling), switchable, fewer once you get a topic right (src/modes/nethints.js)
export const coach = new NetCoach({ enabled: hintsEnabled((() => { try { return window.localStorage.getItem('cricket-nethints'); } catch { return null; } })()) });
export const tipOf = (h) => (S.practiceOn && coach.enabled && h ? `Tip: ${h.text}` : '');
export const joinWhy = (a, b) => [a, b].filter(Boolean).join(' · ');
S.netsHtml = '';
// ---- the toss: you call, the winner chooses to bat or bowl
export const tossLater = (fn, ms) => { S.tossTimers.push(simAfter(fn, ms)); };
export const tossBtn = (act, label, key) => `<button class="btn primary" data-act="${act}">${label} <kbd>${key}</kbd></button>`;
// ---- intro cutscene: stadium flyover, then the two team cards, then PLAY!
export const fillIntro = () => {
  fillIntroCards({ cfg: S.cfg, battingTeam: S.battingTeam, fieldingTeam: S.fieldingTeam, battingRoster: S.battingRoster, bowlingRoster: S.bowlingRoster, loadedVenue: S.loadedVenue, curBatter: S.curBatter, curNon: S.curNon, curBowler: S.curBowler, toss: tossLine(), gfx: gfxOn(), lefty });
  (S.venueSplash ||= createVenueSplash(scene)).set(gfxOn() ? venueById(S.loadedVenue) : null, camera.aspect);
};
// v7.3: the break between overs. The game stays in 'result' (so camera and fielders carry on) while the card shows for
// about 4 s of simulation time; Space or a click skips it. Because it runs on sim time and its skip is a logged input, replays match.
S.overBreakOn = false, S.overBreakT = 0, S.overBreakShownFor = -1;
// v7.10.1: a "get ready" card before the first ball of an innings you bat after the first (the chase, a super over). It waits
// for you (Space or a click), then the bowler holds at his mark for a short beat before running in. Sim time, so replays match.
S.readyOn = false, S.readyT = 0, S.readyGo = -1; // readyGo: sim seconds left of the beat after you press start (-1 = still waiting)
export const READY_BEAT = 1.5, READY_AUTO = 5; // v8.15: the card closes by itself after READY_AUTO sim seconds (V8OFF=autoready)
export const meterEl = { dot: null };
S.batHint = null; // v8.1: a hint about the batter at the crease, shown while you choose
export const wearText = (kind) => (S.practiceOn || !wearOn() || S.wearNow < 0.12 ? '' : `Pitch ${wearWord(S.wearNow)}${kind === 'spin' && turnGainPct(S.wearNow) >= 3 ? ` · turn +${turnGainPct(S.wearNow)}%` : ''}`);
// Decide how the AI batter plays this ball and when to start the swing.
S.aiCtx = null;
export const base_ = (o) => ({ name: 'Good length', swing: 0, turn: 0, speedMul: 1, length: null, ...o });
// Build the delivery. choice = { line, length } from the user, or null for the AI bowler.
S.lastBatterChanged = false;
export const simCamKey = () => (S.simCam === 'broadcast' ? 1 : 0);
// ---------------------------------------------------------------- running between the wickets
export const runners = { active: false, mode: 'go', tau: 0, n: 3, t: 0, frozen: false, start: [new THREE.Vector3(), new THREE.Vector3()] };
export const _p = new THREE.Vector3();
export const _rs = { pos: new THREE.Vector3(), heading: 0, moving: false };
// ---------------------------------------------------------------- per-step logic
export const PAD_Z = BAT_Z - 0.4;
export const RED = '#ff6b5e';
export const HUD_LENGTH = { yorker: 'Yorker', full: 'Full', good: 'Good length', length: 'Back of a length', short: 'Short' };
// v8.18: a bye or leg bye is a ball in play: fielders chase it and the batters run, with no catches to be had.
export const byeRunning = () => !S.practiceOn && !(dbg.v8off && dbg.v8off.byerun);
export const AI_PLACE_SD = { easy: 9, medium: 7, hard: 5 }; // v8.23: degrees of placement error for AI shots (see computeShot)
// v7.10: sideways offset (m, + = the fielder's left) of a world point from where he stands and faces; animation only
export const latOf = (f, x, z) => { const h = f.mesh.rotation.y; return (x - f.mesh.position.x) * Math.cos(h) - (z - f.mesh.position.z) * Math.sin(h); };
// v7.2: a sharper fielder gets going sooner (0.2 s for the best, 0.3 s for the worst); no randomness, so replays hold
export const fielderReaction = (f) => FIELDER_REACTION + 0.05 - 0.1 * Math.min(1, Math.max(0, f.skill || 0.5));
// The ball is fielded: decide what the batters do and whether a throw beats them.
export const gatherOff = () => !!(dbg.v8off && dbg.v8off.gather);
// v8.20: somebody takes the throw at the stumps (src/fielding/cover.js). Visual only: they set off after the ball is fielded, when
// the run is already decided. If they are late the ball reaches the stumps as before and they gather it on arrival.
S.cover = null;
// ---------------------------------------------------------------- main loop
S.acc = 0;
S.last = performance.now();
// v7.4: camera setting. `camMode` is what the player chose. `simCam` is the mode the SIMULATION uses (it mirrors A/D and widens the
// timing window), changed only through setCamera() so it is logged; a replay re-creates it from the log. What is drawn in a replay is
// always Broadcast (see visualCam). `shadowCam` runs the Classic camera's easing in the background so the sim's "wait for the camera
// to settle" check never depends on which camera is drawn.
// v8.12: Broadcast until you choose otherwise (C or Settings); your choice is saved.
S.camMode = normalizeCamera((() => { try { return window.localStorage.getItem('cricket-camera'); } catch { return null; } })() ?? 'broadcast');
S.simCam = S.camMode;
export const shadowCam = new THREE.Vector3(38, 13, 40);
S.hitCamT = 0, S.wideCut = false, S.wideCutWas = false, S.camHfov = 72, S.wantHfov = 72, S.bcPosInit = false;
export const bcPos = new THREE.Vector3(), bcLook = new THREE.Vector3();
export const visualCam = () => (S.replaying ? 'broadcast' : S.camMode);
export const camTarget = new THREE.Vector3(38, 13, 40);
export const camLook = new THREE.Vector3(0, 1, 0);
S.sixLift = 0; // v8.14: 0..1, how far the drawn Classic camera has risen into its six shot
export const sixPos = new THREE.Vector3();
export const tmpLook = new THREE.Vector3();
S.botOff = null;
// One simulation/render step. `frame` below schedules it (several per timeout in the no-render test mode).
// ---- v6.6.2: stance chip and field radar
export const stanceEl = document.getElementById('stance');
S.stanceShown = '';
export const radarEl = document.getElementById('radar');
export const radarCtx = radarEl ? radarEl.getContext('2d') : null;
S.radarOn = (() => { try { return window.localStorage.getItem('cricket-radar') !== '0'; } catch { return true; } })();
S.radarAt = 0;
export const kf = (k) => 1 - Math.exp(-k * Math.min(0.1, S.tickDt || 1 / 60)); // frame-rate independent lerp factor (k per second)
S.tickDt = 1 / 60;
S.pendingVisDt = 0, S.pendingRawDt = 0;
// ---------------------------------------------------------------- v7.7: last-ball replay (visual only)
// A recorder samples the final pose of every actor every other tick; playback re-poses the scene from those frames in the
// Broadcast view and never touches the simulation (the sim is simply not stepped meanwhile). It is named `ballReplay` because
// `replaying` already means the event-log replay.
export const recorder = new BallRecorder((size) => new FrameRing(480, size));
S.recNodes = null, S.recAcc = 0, S.autoReplayPending = false, S.ballReplay = null, S.swallowClick = false;
// The first replay used to hitch: the replay cameras see parts of the ground (back stands, sky, far scenery) that the play
// camera never draws, so their buffers and shaders were first uploaded mid-replay. Draw them once, unseen, before the first ball.
S.replayWarm = false;
// The replay is a visual extra: if anything in it ever throws, switch it off for the session and keep the match going.
S.replayBroken = new URLSearchParams(location.search).has('noballreplay'); // v7.7.5: last-ball replay is ON again (the freeze was the intro, not the replay); ?noballreplay turns it off
export const errorLog = []; // the last few errors, for the bug report
// Any uncaught error shows a small red note, so a freeze can be reported with a screenshot instead of a guess.
{ const t = document.createElement('div'); t.id = 'errtoast'; t.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;max-width:60vw;padding:6px 10px;background:#7a1018;color:#fff;font:12px/1.3 monospace;border-radius:4px;display:none;white-space:pre-wrap';
  document.body.appendChild(t);
  const show = (m) => { noteError(errorLog, m); t.textContent = 'Error (please screenshot): ' + String(m).slice(0, 220); t.style.display = 'block'; };
  window.addEventListener('error', (e) => show(e.message + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', (e) => show(e.reason && e.reason.message || e.reason)); }
const replayTag = document.createElement('div');
replayTag.id = 'replaytag';
replayTag.innerHTML = '<span class="rt-dot"></span><b>REPLAY</b><small>last ball · ' + dual('Space to skip', 'tap to skip') + '</small>';
const replayFrame = document.createElement('div'); // cinematic bars, a red edge and a big corner watermark so a replay can never be mistaken for live play
replayFrame.id = 'replayframe';
replayFrame.innerHTML = '<i class="rf-top"></i><i class="rf-bot"></i><span class="rf-mark">REPLAY</span>';
document.body.appendChild(replayFrame);
document.body.appendChild(replayTag);
{ const st = document.createElement('style'); st.textContent = [
  '#replaytag{position:fixed;left:50%;transform:translateX(-50%);top:10px;z-index:41;display:none;align-items:center;gap:12px;padding:8px 20px;background:#c8202c;color:#fff;font:800 22px system-ui,sans-serif;letter-spacing:.22em;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.5);pointer-events:none}',
  '#replaytag small{font-weight:500;letter-spacing:.04em;opacity:.9;font-size:13px}',
  '#replaytag .rt-dot{width:12px;height:12px;border-radius:50%;background:#fff;animation:rtblink 1s infinite}@keyframes rtblink{50%{opacity:.2}}',
  '#replayframe{position:fixed;inset:0;z-index:40;display:none;pointer-events:none;box-shadow:inset 0 0 0 5px #c8202c,inset 0 0 160px rgba(0,0,0,.45)}',
  '#replayframe i{position:absolute;left:0;right:0;height:7vh;background:#000}#replayframe .rf-top{top:0}#replayframe .rf-bot{bottom:0}',
  '#replayframe .rf-mark{position:absolute;right:3vw;bottom:9vh;font:900 clamp(40px,9vw,120px) system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.28);text-shadow:0 2px 12px rgba(0,0,0,.35)}',
  'body.ballreplay #replaytag{display:flex}body.ballreplay #replayframe{display:block}',
  'body.ballreplay #banner,body.ballreplay #overcard,body.ballreplay .aimpanel,body.ballreplay #bowlpanel{opacity:0!important}'
].join(''); document.head.appendChild(st); }
export const _fwd = new THREE.Vector3();
// A throw inside a tick must never stop the loop: log it, show it once, keep drawing.
S.loopErrs = 0;
// If the ball stops moving for 2.5 s of real time while the game says it is in flight, say so on screen with the numbers needed to find why.
S.stallZ = NaN, S.stallAt = 0;
S.lastWall = performance.now(), S.simAcc = 0;
export const perfEl = document.getElementById('perf');
export const batRowsHTML = (log, d0 = 0.3) => log.batRows.map((r, n) =>
  `<tr class="${r.top ? 'top' : ''}" style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.out}</td><td class="r">${r.runs}<small> (${r.balls})</small></td></tr>`).join('');
export const bowlRowsHTML = (log, d0 = 0.4) => log.bowlRows.map((r, n) =>
  `<tr style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.overs} ov</td><td class="r">${r.wickets}-${r.runs}</td></tr>`).join('');
// ---- v8.19: series mode. A series match is an ordinary match with cfg.series set; only finished ones are added.
export const inSeries = () => !!(S.cfg && S.cfg.series && S.series && S.series.id === S.cfg.series);
const saveData = () => ({ record: S.record, progress: progressNow(), series: S.series, tournament: S.tournament });
// ---------------------------------------------------------------- input
export const menu = initMenu({
  onHelp: () => setHelp(true),
  sound,
  getRecord: () => S.record,
  onStart: startMatch,
  onChallenge: (id) => startChallenge(id),
  getProgress: () => progressNow(),
  getSeries: () => S.series,
  onSeriesNew: (d) => { S.series = newSeries({ ...d, id: Date.now().toString(36) }); saveSeries(store, S.series); },
  onSeriesPlay: startSeriesMatch,
  onSeriesEnd: () => { S.series = null; saveSeries(store, null); },
  getTournament: () => S.tournament,
  onTournamentNew: createTournament,
  onTournamentPlay: startTournamentMatch,
  onTournamentSim: simMyMatch,
  onTournamentSimRest: simRest,
  onTournamentEnd: endTournament,
  getSaveData: saveData,
  getSaveCode: () => makeSaveCode(saveData()),
  onImport: importSave,
  onPractice: (c, m) => startPractice(c, m),
  getCrowdDetail: () => S.crowdDetail,
  onCrowdDetail: setCrowdDetail,
  getCamera: () => S.camMode,
  onCamera: (v) => setCamera(v, { log: false }),
  getQuality: () => S.qualitySetting,
  onQuality: setQualitySetting,
  onPreview: (t) => { applyTime(t); updateButtons(); },
  onVenue: (id) => { if (id !== 'random') loadVenue(id); },
  onWeather: (id) => S.stadium.setWeather(id), // v8.1.2: the menu's backdrop shows the weather you pick
});
// ---- v8.20: sim the over or the innings (src/match/sim.js). Started only by a logged input, so bug-report replays follow it.
export const simReady = () => canSim({ inMatch: !!S.match && !S.practiceOn && !S.challenge && !S.queued, state: S.state, swung: humanBats() && S.swing.used, inningsOver: !!S.match && !!innings && S.match.inningsOver(liveState()) });
// ---- v8.6: first-run how-to-play cards
S.tutCache = null; // read once: the tick asks every frame
export const tutSeen = () => { if (!S.tutCache) { try { S.tutCache = parseSeen(window.localStorage.getItem(TUTORIAL_KEY)); } catch { S.tutCache = { bat: true, bowl: true }; } } return S.tutCache; };
// v8.12: the ball marker can be switched from the H panel, during play. Looks only: nothing in the sim reads it.
export const helpMarkerNow = () => normalizeMarker(S.cfg && S.state !== 'menu' ? S.cfg.marker : menu.config.marker);
S.replayDone = null;
