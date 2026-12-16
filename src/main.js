import { assistOf, SWING_CONTACT, contactTiming, gradeTiming, missCall, heldRecently, cueLayout, contactMs, withMs } from './batting/timing.js';
import { S } from './game/state.js';
import { suitedShots, suitedText } from './batting/suited.js';
import * as THREE from 'three';
import { Innings, BattingOrder } from './match/rules.js';
import { isLeft, sideSign, mirrorField } from './players/hand.js';
import { createBatter, createBowler, createFielder, setTurnEase } from './players/animation.js';
import { actionFor, roundTheWicket, reactionFor } from './bowling/bowlstyle.js';
import { chooseCover, coverSpot, coverSpeed, overrunSpot, chooseBackUp, OVER_ROLL, BACKUP_GATHER, BACKUP_RELEASE, BACKUP_SPEED } from './fielding/cover.js';
import { newSim, simReached, canSim } from './match/sim.js';
import { batterMood, walkStyle, fielderWicketMode, bowlerWicketStyle, groanCrew, cheerVariant, fielderBoundaryMode, groanKind, reactDelay, batterBoundaryReaction } from './players/reactions.js';
import { createStadium, TIMES } from './stadium/stadium.js';
import { SoundFX } from './audio/audio.js';
import { TUTORIAL, TUTORIAL_KEY, normalizeRole, parseSeen, tutorialDue, stepAfter } from './modes/tutorial.js';
import { currentTeamId, teamById, makeRoster, bowlerProfile, kitFor, flagDataURL, sponsorFor, patternFor } from './players/teams.js';
import { pickVariation, displayKmh, userSpinVariation, userPaceVariation, paceRisk, bowlerGifts, giftText, PACE_KINDS, PACE_BALL_LABEL, SPIN_KINDS, SPIN_AMOUNTS, SPIN_LABEL, AMOUNT_LABEL, FLIGHT_LABEL, stepList } from './bowling/bowling.js';
import { deliveryRating, batterHint } from './bowling/bowlfeedback.js';
import { NetCoach, hintsEnabled } from './modes/nethints.js';
import { classifyShot, poseOf, SHOT_LABEL } from './batting/shots.js';
import { resultTime, runupScale, CAMERA_SETTLE_MAX, CAMERA_SETTLE_DIST, normalizePace } from './match/pacing.js';
import { INTENT_LABEL, normalizeIntent, applyIntent } from './batting/intent.js';
import { gapReport, radarPoint, AIM_DEG, GAP_HALF_WIDTH } from './fielding/fieldmap.js';
import { hitsPad, lbwDecision, stumpingDecision } from './umpiring/umpire.js';
import { trackLbw, umpireLbw, trackEdge, umpireEdge, reviewResult, offerReview, aiReviews, edgeTrace, freshReviews, verdictText, normalizeDrs, FALSE_REACH } from './umpiring/drs.js'; // v8.4
import { showDrs, hideDrs, drawDrs, trackData, analyseLength, DRS_T } from './umpiring/drsview.js';
import {
  catchChance, spillBall, resolveRunning, FIELD_PRESETS, FIELD_LABEL, autoPreset, shouldSetOff, fieldSetting, interceptPoint, chooseInterceptor, MIN_CATCH_CHANCE, RUN_REACT, runTime, THROW_SPEED, THROW_RELEASE, throwAccuracy, overthrowChance,
} from './fielding/fielding.js';
import { initMenu } from './menu/ui.js';
import { canPause, togglePause } from './menu/screens.js';
import { VERSION_LABEL, BUILD_ID } from './core/version.js';
import { formatReport, noteError } from './core/bugreport.js';
import { EventLog, parseLog, Replayer, saveLog, loadLog, fingerprint, describeLog, LOG_KEY } from './core/eventlog.js';
import { QUALITY, TIER_LABEL, normalizeQuality, normalizeTier, pixelRatioFor, autoPick, autoStep, newAutoState } from './render/quality.js';
import { FrameStats, LatencyTracker, overlayLines } from './render/perf.js';
import { planSkyline, hashSeed } from './scenery/skyline.js';
import { normalizeVenue, resolveVenue, venueById, DEFAULT_VENUE } from './stadium/venues.js';
import { normalizeWeather, WEATHER } from './weather/weather.js';
import { wearRate, wearLevel, applyWear, wearWord, turnGainPct, normalizeWear } from './ball/wear.js';
import { conditionMuls, bounceFactors, applyConditions, conditionNote, conditionLine, conditionTags, NEUTRAL as NEUTRAL_CONDITIONS } from './ball/conditions.js';
import { tuneField } from './fielding/fieldplan.js';
import { Partnership, settleWindow, partnershipLine } from './match/partnership.js';
import { inPowerplay, powerplayLeft, powerplayOvers, enforceCircle, PP_OUTSIDE } from './match/powerplay.js';
import { ShotMemory, counterBall, learnUse } from './ai/learn.js';
import { SetupHistory, ballRecord as setupRecord, setupScore, setupFit, setupMeter, setupSaid, aiSetupPlan, AI_SETUP_USE, sideOf } from './ai/setup.js';
import { shapeFor } from './stadium/stadiumshape.js';
import { traitsFor, setBoldTraits } from './players/traits.js';
import { CrowdMood, DETAIL as CROWD_DETAIL, normalizeDetail, homeTeamFor, splitFor, pressureOf, idleAmount, noiseBase } from './stadium/crowd.js';
import { createPost, makeSkyEnv } from './render/post.js';
import { canChange } from './core/states.js';
import { createGlGuard, showNoWebGL } from './render/glguard.js';
import { makeGrass, makePitch } from './stadium/turf.js';
import { stripePlan, bandAt } from './stadium/stripes.js';
import { profileFor } from './stadium/groundprofile.js';
import { canFade, fadeAt, blendTimes, mixHex, normalizeFade } from './weather/daynight.js';
import { $, hud, css, lum, vivid, createHudControl } from './game/hud/hud.js';
import { createPitchMap } from './game/view/pitchmap.js';
import { createHudScore } from './game/hud/hudscore.js';
import { createKeys } from './game/input/keys.js';
import { CAMERAS, normalizeCamera, mirrorsKeys, windowFor, broadcastHome, broadcastShot, wideShot, BROADCAST_HFOV, WIDE_HFOV, broadcastHfov, lensFov, phaseFor, CUT_DELAY, sixShot, SIX_HFOV, RUNUP_HFOV } from './camera/broadcast.js';
import { FrameRing, BallRecorder, FLAG_RELEASE, FLAG_HIT, TAIL, replayStart, advance, bracket, blend, firstFlagTime, worthReplaying } from './camera/replay.js';
import { collectNodes, frameSize, capture as captureNodes, apply as applyNodes } from './camera/replayrig.js';
import { OVER_BREAK_SECONDS, lastOverEntries, overSummary, overBreakDue, breakLeft } from './hud/overbreak.js';
import { lookFor, SKINS, setBoldLooks } from './players/looks.js';
import { setCharacterDetail } from './players/humanoid.js';
import { challengeById, challengeState, challengeTarget, goalText, nextChallenge, loadProgress, recordAttempt, saveProgress, CHALLENGES } from './modes/challenges.js';
import { newSeries, addMatch, seriesState, scoreLine, loadSeries, saveSeries } from './modes/series.js';
import { makeSaveCode } from './modes/savecode.js';
import { rand, seedRandom, unseedRandom, randomSeed, forkRng, toSeed, getSeed, drawCount } from './core/rng.js';
import {
  Match, DIFFICULTIES, difficultyOf, resolveToss, aiTossDecision, chaseText, resultText, aiShotPlan, aiRunRisk,
  userDelivery, stepChoice, LINES, LENGTHS, LINE_X, LENGTH_RANGE, LINE_LABEL, LENGTH_LABEL, adaptField,
  applyResult, loadRecord, saveRecord, winPercent,
} from './match/match.js';
import { ritualTime, momentExtra, jitterOf } from './match/pacing.js';
import { PressureTracker, ballQuality, winProbability, momentumText } from './match/pressure.js';
import { AiCaptain, batterProfile, batterStyle, runChoice, awarenessOf, STYLE_LABEL } from './ai/ai.js';
import { strengthsFor, battingFit, explainShot, lengthBand, NEUTRAL_STRENGTHS } from './batting/batting.js';
import { aiMoveEdgeOf } from './ball/edges.js';
import { MatchStats, oversFromBalls, dismissalText } from './match/stats.js';
import { chartRecord, chartTiles } from './hud/charts.js';
import { boundaryLevel, wicketReaction, milestoneLevel, bowlerMilestoneLevel, noiseLevel, suspenseSeconds } from './audio/crowdaudio.js';
import { normalizeCommentary, ballLine, overLine } from './audio/commentary.js';
import { normalizeGfx, HatTrick, batMilestone, bowlMilestone, wicketCard, batMilestoneCard, bowlMilestoneCard, hatTrickCard, batterIntroCard, bowlerIntroCard, projectedScore } from './hud/gfx.js';
import { mountCharts, renderLive } from './hud/chartpanel.js';
import { paceWall } from './render/framepace.js';
import { fovForAspect, AIM_LOOK, hitCameraTarget } from './camera/framing.js';
import { connectTier, connectProfile, releaseProfile, bounceProfile, wicketProfile, scaleProfile, framesSlow, FxClock } from './render/connect.js';
import { markerEnabled, normalizeMarker, predictBounce, markerFade, timeToBounce, bowlSpread, aimPoint, pitchReport } from './ball/landing.js';
import { createFxRender, EllipseRing } from './render/fxrender.js';
import { MACHINE_OPTIONS, MACHINE_LABELS, normalizeMachine, resolveMachine, machineSpeed, machineVariation, machineBowlerType, MACHINE_ERR, ballsLabel, FORCE_SHOTS, normalizeForce } from './modes/practice.js';
import { PACES, PACE_LABEL, stepPace, meterOf, meterPos, meterLayout, resolveRelease, aiNoBallChance, releaseGrade, paceOf } from './bowling/bowlmeter.js';
import { bowlerOptions, aiPickBowler, canPick, maxOversPer } from './match/bowlers.js';
import { flawFor } from './batting/mistime.js';
import { gatherStyle, stopRadius, misfieldChance, gatherTime, catchMoveAdj, MISFIELD_DELAY } from './fielding/gather.js';
import { keeperStance, keeperZ, pullInSlip, stumpFactor, byeFactor } from './fielding/keeping.js';
import { settleDelivery, byeOutcome, legByeOutcome, legByeRuns, legByeDeflection, byeDeflection, extraText } from './match/extras.js';
import { menuOrbit } from './menu/matchday.js';
import { applySway } from './game/view/sway.js';
import { createVenueSplash } from './stadium/venuesplash.js';
import { flyoverCamera, landmarkTarget, FLY_SECONDS, INTRO_HOLD, SPLASH_START } from './camera/flyover.js';
import { fillIntroCards } from './game/hud/introfill.js';
import { outroCamera, outroShowFor, introStage, INTRO_DURATION, HOME_POS, HOME_LOOK } from './camera/cutscene.js';
import {
  BALL_R, BAT_Z, BOWL_Z, CONTACT_Z, CONTACT_HALF, BOUNDARY,
  STUMP_HALF_WIDTH, STUMP_HEIGHT, WIDE_LINE, STANCE_X,
  makeDelivery, stepBall, computeShot, predictLanding,
} from './ball/physics.js';

// ---------------------------------------------------------------- config
const WICKETS = 10;
const PHYS_DT = 1 / 240;
const SWING_TIME = 0.28, SWING_ACTIVE_FROM = 0.03, SWING_ACTIVE_TO = 0.25;
const RESULT_TIME = 2.3; // v6.6.2: now resultTimeNow() (pace setting); kept as the Quick value
const ADVANCE = 1.5; // metres a batter steps down the pitch
const FIELDER_SPEED = 8, FIELDER_REACTION = 0.25, CATCH_RADIUS = 1.2, FIELDER_ACCEL = 23;
// v7.1: a player's look (skin, hair, face, number) comes from `src/players/looks.js`.

// ---------------------------------------------------------------- renderer / scene
// v7.0 quality tier: ?quality=low|standard|high|auto, else the Settings choice, else auto. Antialiasing is fixed when the
// renderer is created, so it follows the tier chosen at startup; everything else changes live.
const qUrl = new URLSearchParams(location.search).get('quality');
S.qualitySetting = normalizeQuality(qUrl || (() => { try { return window.localStorage.getItem('cricket-quality'); } catch { return null; } })());
const gpuInfo = (() => {
  let renderer = '';
  try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch {}
  return { renderer, cores: navigator.hardwareConcurrency, memoryGB: navigator.deviceMemory, mobile: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) };
})();
S.tier = S.qualitySetting === 'auto' ? autoPick(gpuInfo) : normalizeTier(S.qualitySetting);
S.renderer = undefined;
try { S.renderer = new THREE.WebGLRenderer({ antialias: QUALITY[S.tier].antialias }); } catch (err) { showNoWebGL(); throw err; }
// A lost context pauses the game (tick checks `blocked`); what was rendered into textures has to be drawn again.
const glGuard = createGlGuard(S.renderer.domElement, { onRestored: () => { S.envRT = null; applyTimeMix(...S.lastMix); S.replayWarm = false; } });
S.renderer.setPixelRatio(pixelRatioFor(S.tier, window.devicePixelRatio));
S.renderer.setSize(window.innerWidth, window.innerHeight);
// v7.0 lighting pass: Khronos neutral tone mapping keeps kit and flag colours true while rolling off the bright sun on
// grass and sky, so highlights stop clipping to flat white. Exposure is nudged up a little to match the old brightness.
S.renderer.toneMapping = THREE.NeutralToneMapping;
S.renderer.toneMappingExposure = 1.08;
S.renderer.shadowMap.enabled = true;
S.renderer.shadowMap.type = /[?&]flat\b/.test(location.search) ? THREE.PCFShadowMap : THREE.VSMShadowMap; // v8.10: VSM gives soft edges (?flat keeps PCF); // three r187 removed PCFSoftShadowMap (it logged a warning and fell back to this)
document.body.prepend(S.renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec9f0);
scene.fog = new THREE.Fog(0x8ec9f0, 90, 220);

const camera = new THREE.PerspectiveCamera(fovForAspect(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.1, 400);
if (/[?&]oldplayers\b/.test(location.search)) { setBoldTraits(false); setBoldLooks(false); } // v8.29: the earlier players, to compare
const flatLook = /[?&]flat\b/.test(location.search); // v8.10: ?flat turns off every v8.10 look change (post, shadows, textures) for A/B
const post = createPost(S.renderer, scene, camera);
post.setOn(!flatLook && QUALITY[S.tier].post !== false);
// One place that draws a frame: through the post chain when it is on, straight to the canvas otherwise.
function drawScene() { const undo = applySway(camera, simNow(), visualCam() === 'broadcast' && S.cfg.motion !== 'reduced' && !dbg.noRender); if (post.on) post.render(); else S.renderer.render(scene, camera); undo(); } // v8.28: a tiny Broadcast sway, undone after the draw
const CAM_HOME = new THREE.Vector3(...HOME_POS);
camera.position.set(38, 13, 40);

const hemi = new THREE.HemisphereLight(0xffffff, 0x3a6b3a, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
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
const rim = new THREE.DirectionalLight(0xfff0d8, 0.4);
rim.position.set(8, 14, -46);
scene.add(rim);
rim.visible = QUALITY[S.tier].rimLight;
const RIM = { day: [0xfff0d8, 0.35], dusk: [0xffa060, 0.7], night: [0xb8d0ff, 0.55] };

// Ground, mowing stripes, pitch, boundary rope
// v8.10: grass tile (colour + normal map) mapped by world position, so every ring and the field share one scale; the stripes use the same
// blades turned a quarter, which catches the sun differently (the nap of a real mown stripe). ?flat keeps the plain colours.
const turf = flatLook ? null : makeGrass(THREE);
const GRASS_TILE = 3.2;
function worldUV(geo, swap) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / GRASS_TILE, b = p.getZ(i) / GRASS_TILE; uv.setXY(i, swap ? b : a, swap ? a : b); } return geo; }
const grassMat = (color, extra = {}) => new THREE.MeshLambertMaterial(turf ? { color, map: turf.map, normalMap: turf.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), ...extra } : { color, ...extra });
const ground = new THREE.Mesh(
  worldUV(new THREE.CircleGeometry(BOUNDARY + 50, 96).rotateX(-Math.PI / 2), false),
  grassMat(turf ? 0x4b9f50 : 0x3f8f45)
);
ground.receiveShadow = true;
scene.add(ground);
const farGround = new THREE.Mesh(
  new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0x24402a, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 })
);
farGround.position.y = -0.8; // well below the backdrop skirt (-0.2): at 300 m the depth buffer cannot separate surfaces 5 cm apart, which showed as flashing pixels
scene.add(farGround);

if (flatLook) for (let i = 0; i < 14; i++) { // the old bold concentric rings (?flat only)
  const r0 = 4 + i * 4.5;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r0, r0 + 2.25, 96).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x439548 })
  );
  ring.position.y = 0.005;
  ring.receiveShadow = true;
  scene.add(ring);
}
// v8.10 mowing stripes: one faint transparent overlay on the grass texture, drawn from the ground's own pattern (src/stadium/stripes.js), so every
// ground is striped differently and the stripes stay subtle (light and dark bands of a few percent). Redrawn when the ground changes.
const stripeMesh = (() => {
  if (flatLook) return null;
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((BOUNDARY + 3) * 2, (BOUNDARY + 3) * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 }));
  m.position.y = 0.004; m.receiveShadow = true; m.userData.canvas = c; m.userData.tex = tex;
  scene.add(m);
  return m;
})();
function drawStripes(venueId) {
  if (!stripeMesh) return;
  const c = stripeMesh.userData.canvas, S = c.width, g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const plan = stripePlan(venueId), half = BOUNDARY + 3, mpp = (half * 2) / S, a = 0.048 * plan.contrast; // alpha of one band (subtle)
  stripeMesh.userData.plan = plan;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const x = (px + 0.5) * mpp - half, z = (py + 0.5) * mpp - half, i = (py * S + px) * 4;
    if (Math.hypot(x, z) > BOUNDARY + 2.5) { d[i + 3] = 0; continue; }
    if (bandAt(plan, x, z)) { d[i] = 190; d[i + 1] = 235; d[i + 2] = 130; d[i + 3] = a * 255; } else { d[i] = 14; d[i + 1] = 50; d[i + 2] = 22; d[i + 3] = a * 255 * 0.9; }
  }
  g.putImageData(img, 0, 0); stripeMesh.userData.tex.needsUpdate = true;
}
drawStripes(DEFAULT_VENUE);

// v8.7.2 outfield wear: one soft transparent texture over the grass: faint light and dark mottling, and dusty worn ground around the square
// and the creases. Pure look (no sim); fixed seed, so every ground gets the same pattern.
if (!/[?&]plain\b/.test(location.search)) {
  const S = 1024, mpp = S / (BOUNDARY * 2), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  let sd = 11; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const blob = (x, y, rx, ry, rgb, a) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (let i = 0; i < 160; i++) { // mottling
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (BOUNDARY - 2) * mpp, light = r() < 0.5;
    blob(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, (10 + r() * 26) * mpp, (6 + r() * 18) * mpp, light ? '120,170,80' : '30,70,35', 0.07 + r() * 0.05);
  }
  if (!flatLook) { blob(S / 2, S / 2, 15 * mpp, 26 * mpp, '150,160,80', 0.2); blob(S / 2, S / 2, 12 * mpp, 21 * mpp, '160,150,85', 0.16); } // v8.10: dry, thinned grass in a wide patch around the square
  blob(S / 2, S / 2, 9 * mpp, 17 * mpp, '150,125,80', flatLook ? 0.34 : 0.4); // dusty square around the pitch
  for (const sgn of [-1, 1]) { blob(S / 2, S / 2 + sgn * 12 * mpp, 5 * mpp, 3.4 * mpp, '140,112,70', 0.42); blob(S / 2 + 1.4 * mpp, S / 2 + sgn * 15.5 * mpp, 2.6 * mpp, 2 * mpp, '120,95,60', 0.3); } // creases and bowlers' follow-through
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const wearOut = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDARY * 2, BOUNDARY * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  wearOut.position.y = 0.007; wearOut.receiveShadow = true;
  scene.add(wearOut);
}

const pitchTex = flatLook ? null : makePitch(THREE);
const pitch = new THREE.Mesh(
  new THREE.PlaneGeometry(3.05, 22).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial(pitchTex ? { color: 0xffffff, map: pitchTex.map, normalMap: pitchTex.normalMap, normalScale: new THREE.Vector2(0.7, 0.7) } : { color: 0xc9b27a })
);
pitch.position.set(0, 0.01, 0);
pitch.receiveShadow = true;
scene.add(pitch);

// v8.6 pitch wear: a dark, cracked overlay on the pitch whose opacity follows the wear level (src/ball/wear.js). Drawn once, symmetrical about the
// middle of the pitch (worn patches on a good length at both ends and the bowlers' footmarks), so it does not matter which way up it maps.
const wearMesh = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const patch = (cx, cy, rx, ry, a) => { // a dust-brown worn patch with a soft edge
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(96,66,40,${a})`); gr.addColorStop(0.6, `rgba(112,80,50,${a * 0.6})`); gr.addColorStop(1, 'rgba(120,90,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (const side of [0, 1]) {
    const y = (v) => (side ? 512 - v : v);
    patch(64, y(150), 58, 90, 0.8);   // good-length wear (about 3 to 6 m from the stumps)
    patch(52, y(60), 36, 40, 0.7); patch(80, y(70), 34, 36, 0.7); // the bowlers' footmarks, left and right of the middle
    patch(64, y(230), 40, 60, 0.45);  // lighter wear toward the middle
    g.strokeStyle = 'rgba(40,26,14,0.55)'; g.lineWidth = 1.2;
    for (let k = 0; k < 16; k++) { // cracks: short jagged lines in the worn patches
      let x = 30 + r() * 68, yy = y(40 + r() * 230); g.beginPath(); g.moveTo(x, yy);
      for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 16; yy += (side ? -1 : 1) * (4 + r() * 12); g.lineTo(x, yy); }
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 22).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.position.set(0, 0.013, 0); m.receiveShadow = true; m.visible = false;
  scene.add(m);
  return m;
})();

const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (const z of [BAT_Z - 1.22, BOWL_Z + 1.22]) {
  const crease = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.06).rotateX(-Math.PI / 2), lineMat);
  crease.position.set(0, 0.02, z);
  scene.add(crease);
}

const rope = new THREE.Mesh(
  new THREE.TorusGeometry(BOUNDARY, 0.15, 8, 128).rotateX(Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0xffffff })
);
rope.position.y = 0.15;
scene.add(rope);

// Stadium: stands, crowd, roof, towers, big screen, ad boards, sky
const skylineFor = (v) => planSkyline(v.skyline, hashSeed(v.id));
S.stadium = createStadium(scene, { boundary: BOUNDARY, sun, hemi, shape: shapeFor(venueById(DEFAULT_VENUE).stadium), skyline: skylineFor(venueById(DEFAULT_VENUE)), profile: profileFor(DEFAULT_VENUE), venueId: DEFAULT_VENUE });
S.loadedVenue = DEFAULT_VENUE;
// v7.2: swap the whole stadium for another city's. Cheap enough to do between matches (a few thousand instances).
// v8.8: the menu runs before any match config exists, so read the saved Motion setting (checked once a second)
S.menuRedAt = -1e9, S.menuRed = false;
function menuReduced(now) {
  if (now - S.menuRedAt > 1000) {
    S.menuRedAt = now;
    try { S.menuRed = (JSON.parse(localStorage.getItem('cricket-cfg') || '{}') || {}).motion === 'reduced'; } catch { S.menuRed = false; }
  }
  return S.menuRed;
}
function loadVenue(id) {
  const v = venueById(id);
  if (!v || id === S.loadedVenue) return;
  S.stadium.dispose();
  S.stadium = createStadium(scene, { boundary: BOUNDARY, sun, hemi, shape: shapeFor(v.stadium), skyline: skylineFor(v), profile: profileFor(id), venueId: id });
  S.loadedVenue = id;
  drawStripes(id); // v8.10: every ground has its own mowing pattern
  applyCrowdDetail();
  S.stadium.setWeather(S.cfg.weather || 'clear'); // v8.1.2: the new stadium keeps the weather
  applyTime(S.cfg.time);
}
// ---- v7.2 nets: a netted lane (side nets, a far net behind the bowler, a back net behind the batter and a roof)
const NET = { halfW: 3.4, zFar: BOWL_Z - 12, zNear: BAT_Z + 9, roof: 4.2 };
const netsCage = (() => {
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
const sound = new SoundFX();
// v7.5 crowd behaviour. The mood runs on the display clock with its own random stream, so it can never touch the sim or a replay.
S.crowdDetail = normalizeDetail((() => { try { return window.localStorage.getItem('cricket-crowddetail'); } catch { return null; } })());
const crowdRnd = (() => { let a = 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
const mood = new CrowdMood(crowdRnd);
S.crowdPressure = 0, S.lastNoise = -1;
function applyCrowdDetail() {
  const d = CROWD_DETAIL[S.crowdDetail];
  S.stadium.setCrowdDensity(QUALITY[S.tier].crowd * d.density);
  S.stadium.setFlags(d.flags);
}
function setCrowdDetail(v) {
  S.crowdDetail = normalizeDetail(v);
  try { window.localStorage.setItem('cricket-crowddetail', S.crowdDetail); } catch {}
  applyCrowdDetail();
}
function crowdPressureNow() {
  if (!S.match || S.practiceOn) return 0;
  return pressureOf({ chasing: S.match.isChase, target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets });
}
// Called once per drawn frame: advances reactions, starts the occasional wave, drives the crowd shader and the noise floor.
function updateCrowd(dt) {
  const d = CROWD_DETAIL[S.crowdDetail];
  S.crowdPressure += (crowdPressureNow() - S.crowdPressure) * (1 - Math.exp(-dt * 1.5));
  const w = mood.step(dt, { allowWave: d.wave, pressure: S.crowdPressure });
  if (w) S.stadium.wave(w);
  const c = (x) => Math.max(-1, Math.min(1, x * d.amp));
  S.stadium.setReaction(c(mood.v.bat), c(mood.v.field), c(mood.v.neutral));
  S.stadium.setIdle(d.idle * idleAmount(S.crowdPressure));
  const nb = Math.round(noiseBase(S.crowdPressure) * 50) / 50;
  if (nb !== S.lastNoise) { S.lastNoise = nb; sound.setPressure?.(nb); }
}
applyCrowdDetail();
setCharacterDetail(QUALITY[S.tier].detail);
// Apply a tier live (Settings, ?quality=, or the auto step-down). Antialiasing is not changed here.
function applyTier(t) {
  S.tier = normalizeTier(t);
  const q = QUALITY[S.tier];
  S.renderer.setPixelRatio(pixelRatioFor(S.tier, window.devicePixelRatio));
  S.renderer.setSize(window.innerWidth, window.innerHeight);
  post.setSize(window.innerWidth, window.innerHeight);
  post.setOn(!flatLook && q.post !== false);
  if (sun.shadow.mapSize.x !== q.shadowMap) { sun.shadow.mapSize.set(q.shadowMap, q.shadowMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  rim.visible = q.rimLight;
  applyCrowdDetail();
  setCharacterDetail(q.detail);
}
function setQualitySetting(v) {
  S.qualitySetting = normalizeQuality(v);
  try { window.localStorage.setItem('cricket-quality', S.qualitySetting); } catch {}
  S.autoState = newAutoState();
  applyTier(S.qualitySetting === 'auto' ? autoPick(gpuInfo) : S.qualitySetting);
}
S.autoState = newAutoState();
const perfStats = new FrameStats(240), lat = new LatencyTracker();
S.perfOn = false, S.perfAt = 0;
// v8.10: the sun's shadow box follows where the camera looks (snapped to 8 m so the shadow edges do not swim), so fielders near the rope
// have shadows too. The light keeps its direction; only the box moves.
const sunDir = new THREE.Vector3().copy(sun.position), shadowFocus = new THREE.Vector3(), tmpDir = new THREE.Vector3();
function followShadow() {
  if (flatLook) return;
  camera.getWorldDirection(tmpDir);
  let fx = 0, fz = 0;
  if (tmpDir.y < -0.04) { const t = Math.min(90, -camera.position.y / tmpDir.y); fx = camera.position.x + tmpDir.x * t; fz = camera.position.z + tmpDir.z * t; }
  const d = Math.hypot(fx, fz); if (d > 40) { fx *= 40 / d; fz *= 40 / d; }
  shadowFocus.set(Math.round(fx / 8) * 8, 0, Math.round(fz / 8) * 8);
  sun.target.position.copy(shadowFocus); sun.target.updateMatrixWorld();
  sun.position.copy(shadowFocus).add(sunDir);
}
S.envRT = null, S.lastMix = ['day', 'day', 0];
function applyEnv(T, k) {
  if (flatLook || QUALITY[S.tier].post === false) { scene.environment = null; return; }
  const rt = makeSkyEnv(S.renderer, { top: scene.userData.skyTop ?? T.skyTop, horizon: scene.background ? scene.background.getHex() : T.skyHorizon, ground: T.hemiGround });
  scene.environment = rt.texture; scene.environmentIntensity = k;
  if (S.envRT) S.envRT.dispose(); S.envRT = rt;
}
const ENV_K = { day: 0.55, dusk: 0.45, night: 0.35 };
// One look: a time name, or (v8.10, a 20-over match whose light changes) a blend of two names by t 0..1.
function applyTimeMix(a, b, t) {
  S.lastMix = [a, b, t];
  const A = TIMES[a] || TIMES.day, B = TIMES[b] || TIMES.day, mix = t > 0 && a !== b;
  const T = mix ? blendTimes(A, B, t) : A, near = mix && t >= 0.5 ? b : a;
  S.stadium.setTime(mix ? T : near, near);
  sunDir.copy(sun.position);
  const k = (n) => ENV_K[n] ?? 0.6;
  applyEnv(T, mix ? k(a) + (k(b) - k(a)) * t : k(a));
  S.renderer.toneMappingExposure = 1.08 * (T.exposure || 1); // v8.7: per-time exposure
  const ra = RIM[a] || RIM.day, rb = RIM[b] || RIM.day;
  rim.color.set(mix ? mixHex(ra[0], rb[0], t) : ra[0]); rim.intensity = mix ? ra[1] + (rb[1] - ra[1]) * t : ra[1];
  post.setLook(a, mix ? b : a, mix ? t : 0);
}
function applyTime(name) { fade.on = false; applyTimeMix(name, name, 0); }
// v8.10: the light changes during a 20-over match (Rules > Light changes; day to dusk to night, or dusk to night), by the share of balls bowled.
const fade = { on: false, start: 'day', last: -1 };
function startFade() {
  fade.on = !S.practiceOn && normalizeFade(S.cfg.fade) === 'on' && canFade(S.cfg.overs, S.cfg.time); fade.start = S.cfg.time; fade.last = -1;
  if (fade.on) updateFade(fadeProgress());
}
// How far through the match: the first innings is the first half (by balls or wickets, whichever is further on, so an all-out innings still
// reaches its half), the chase the second.
function fadeProgress() {
  const part = Math.min(1, Math.max(innings.legalBalls / (innings.maxOvers * innings.ballsPerOver || 1), innings.wickets / (innings.maxWickets || 1)));
  return (S.match && S.match.target ? 0.5 : 0) + 0.5 * part;
}
function updateFade(progress) {
  if (!fade.on) return;
  const q = Math.round(progress * 40) / 40; // re-light in 2.5% steps (each re-light rebuilds the sky reflection map)
  if (q === fade.last) return;
  fade.last = q;
  const f = fadeAt(fade.start, q);
  applyTimeMix(f.a, f.b, f.t);
}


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
const nearStumps = makeStumps(BAT_Z);
const farStumps = makeStumps(BOWL_Z);
const stumpSets = [nearStumps, farStumps];

function knockStumps(set, dir = 1) { // dir: +1 flies toward +z, -1 toward -z
  set.flying = true;
  sound.stumps();
  set.stumps.forEach((s, i) => {
    const bail = i >= 3; // bails fly higher and further
    set.flight[i].v.set((Math.random() - 0.5) * 3, (bail ? 4.5 : 3) + Math.random() * 2, dir * ((bail ? 4 : 3) + Math.random() * 3));
    set.flight[i].w.set(Math.random() * 8, 0, Math.random() * 8);
  });
}
function resetStumps() {
  for (const set of stumpSets) {
    set.flying = false;
    set.stumps.forEach((s, i) => { s.position.copy(set.home[i].pos); s.rotation.copy(set.home[i].rot); });
  }
}
function updateStumps(dt) {
  for (const set of stumpSets) {
    if (!set.flying) continue;
    set.stumps.forEach((s, i) => {
      const f = set.flight[i];
      f.v.y -= 9.8 * dt;
      s.position.addScaledVector(f.v, dt);
      s.rotation.x += f.w.x * dt;
      s.rotation.z += f.w.z * dt;
      if (s.position.y < 0.05) { s.position.y = 0.05; f.v.multiplyScalar(0); f.w.multiplyScalar(0); }
    });
  }
}

// ---------------------------------------------------------------- people
const SPOT_NEAR = new THREE.Vector3(STANCE_X, 0, 9.7);        // striker's stance
const SPOT_FAR = new THREE.Vector3(-1.55, 0, BOWL_Z + 1.1);   // non-striker's spot at the bowler's end
const batters = [createBatter(scene), createBatter(scene)];
S.strikerRig = batters[0], S.nonRig = batters[1];
const bowlerAnim = createBowler(scene);
const bowler = bowlerAnim.root;
const umpire = createFielder(scene, { shirt: 0xf2f2f2, pants: 0x2a2a2a, hat: 0x1b1b1b });
umpire.root.position.set(0, 0, BOWL_Z - 1.8); // v8.6: directly behind the bowler-end stumps; v8.7.3: the bowler's run-up passes to the side of him (RUN_WIDE_*)
umpire.setMode('stand');

const ballVec = new THREE.Vector3();
const batterLook = new THREE.Vector3(STANCE_X, 1.4, BAT_Z);
const farLook = new THREE.Vector3(SPOT_FAR.x, 1.4, SPOT_FAR.z);
S.releaseT = 0; // seconds since the bowler released the ball
const IN_HAND_SCALE = 0.7, RELEASE_BLEND = 0.12, relOff = new THREE.Vector3();
S.relOffPending = false;
S.runupTime = 1.1;
S.stepTimer = 0;
S.bowlerKind = 'pace';
S.bowlerAct = actionFor('x', 'pace', 50); // v7.12: this bowler's action (release shift is the one sim-affecting part)
const BOWLER_RELEASE = new THREE.Vector3(0.2, 0, BOWL_Z + 0.4);
const bowlerStart = new THREE.Vector3(0.6, 0, BOWL_Z - 7);
const RUN_WIDE_PACE = 3.6, RUN_WIDE_SPIN = 2.4; // v8.7.3: he runs in from off to the side (a slight diagonal) so the umpire can stand directly behind the stumps; the release point is unchanged

const fielders = Array.from({ length: 9 }, (_, i) => {
  const anim = createFielder(scene);
  anim.setKit({ skin: SKINS[i % SKINS.length] });
  return { mesh: anim.root, anim, home: new THREE.Vector3(), role: 'field', skill: 0.7 + 0.04 * (i % 4) };
});
const keeperAnim = createFielder(scene, { gloves: true, pads: true, helmet: 0x1b2a40 });
const keeper = { mesh: keeperAnim.root, anim: keeperAnim, home: new THREE.Vector3(), role: 'keeper', skill: 0.9 };
const allFielders = [...fielders, keeper];
for (const f of allFielders) f.baseSkill = f.skill;

// v7.7: the user's chosen field when bowling ('auto' follows the match); the AI always uses Auto.
S.fieldChoice = 'auto', S.fieldNow = 'balanced';
// v7.9: when the AI bowls, its captain reads the batter, the recent runs and the chase (see AiCaptain in src/ai/ai.js).
const aiCaptain = new AiCaptain();
S.aiFieldReason = '';
function presetNow() {
  if (!S.match || !innings) return 'attacking';
  if (!S.userBatting && S.fieldChoice !== 'auto') return S.fieldChoice;
  if (S.userBatting && !S.practiceOn && S.curBatter) {
    const c = aiCaptain.choose({
      difficulty: S.cfg.difficulty,
      situation: { chasing: S.match.isChase, target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets, ballsPerOver: innings.ballsPerOver },
      tracker: { dotStreak: S.tracker.dotStreak, sinceBoundary: S.tracker.sinceBoundary, faced: S.tracker.faced, recentBoundaries: S.tracker.recentBoundaries() },
      batter: S.curBatter, legacyPp: ppOff(),
    });
    S.aiFieldReason = c.reason;
    return c.preset;
  }
  return autoPreset({ legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, perOver: innings.ballsPerOver, wickets: innings.wickets, maxWickets: S.match.maxWickets, chasing: S.match.isChase, target: S.match.target, runs: innings.runs, legacyPp: ppOff() });
}
// v8.3: the powerplay (V8OFF=powerplay restores the old first-quarter behaviour and no fielding restriction)
const learnOn = () => !(dbg.v8off && dbg.v8off.learn);
const ppOff = () => !!(dbg.v8off && dbg.v8off.powerplay);
const ppState = () => ({ legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, perOver: innings.ballsPerOver });
const ppNow = () => !!(S.match && innings && !S.practiceOn && !ppOff() && inPowerplay(ppState()));
function applySetting(kind) {
  S.fieldNow = presetNow();
  let s = fieldSetting(kind, S.fieldNow);
  // v8.2: the AI captain tailors the field to this batter's weaknesses (leg slip, short cover, silly point); the start of an over
  if (S.match && S.userBatting && !S.practiceOn && S.curBatter && S.cfg.difficulty !== 'easy' && !(dbg.v8off && dbg.v8off.field)) {
    const t = tuneField(s, { preset: S.fieldNow, kind, strengths: S.batStrengths });
    s = t.setting;
    if (t.reason) S.aiFieldReason = S.aiFieldReason ? `${S.aiFieldReason} · ${t.reason}` : t.reason;
  }
  if (!(dbg.v8off && dbg.v8off.lefty)) s = mirrorField(s, S.curBatter); // v8.9: the presets are written for a right-hander; a left-hander gets the mirror image
  // Against a batter who keeps scoring in one area, the AI re-sets its field (harder levels adapt more).
  if (S.match && S.userBatting) s = adaptField(s, learnOn() && !S.practiceOn ? shotMem.recentShots(innings.legalBalls) : S.userShots, difficultyOf(S.cfg.difficulty).fieldAdapt); // v8.26: only recent shots count
  if (ppNow()) s = { ...s, fielders: enforceCircle(s.fielders) }; // v8.3: at most two outside the circle in the powerplay, for you as well
  // v8.2: the keeper stands up to spin and medium pace and back to the quicks (slips come in with him)
  const kOff = !!(dbg.v8off && dbg.v8off.keeper);
  const kSpeed = S.curBowler ? bowlerProfile(S.curBowler, () => 0.5).speed : 25;
  S.keeperStanceNow = kOff ? (kind === 'spin' ? 'up' : 'back') : keeperStance({ kind, speed: kSpeed, preset: S.fieldNow });
  const kz = kOff ? s.keeper[1] : keeperZ(S.keeperStanceNow, { speed: kSpeed, backZ: Math.max(s.keeper[1], BAT_Z + 5.5) });
  keeper.home.set(s.keeper[0], 0, kz);
  s.fielders.forEach(([x, z], i) => fielders[i].home.set(x, 0, kOff ? z : pullInSlip(z, S.keeperStanceNow)));
  for (const f of allFielders) f.behind = f.home.z > BAT_Z - 3;
}
// v8.2: a diving catch carries the fielder to the ball (he used to dive on the spot, up to 2.4 m short of it). He closes
// all but 0.35 m of the gap in 0.3 s. A held catch ends the ball, so it is stepped with the frame; a drop stays on sim time.
function startDiveSlide(f, nr, held) {
  const dx = ball.x - f.mesh.position.x, dz = ball.z - f.mesh.position.z, d = Math.hypot(dx, dz);
  if (d < 0.4) return;
  f.mesh.rotation.y = Math.atan2(dx, dz);
  const go = d - 0.35;
  f.slide = { vx: (dx / d) * go / 0.3, vz: (dz / d) * go / 0.3, t: 0, held };
}
function stepDiveSlide(f, dt) {
  const s = f.slide;
  if (!s) return;
  s.t += dt;
  if (s.t > 0.05 && s.t < 0.35) { f.mesh.position.x += s.vx * dt; f.mesh.position.z += s.vz * dt; }
  else if (s.t >= 0.35) f.slide = null;
}
S.keeperStanceNow = 'back';
function resetFielders() {
  for (const f of allFielders) {
    f.slide = null; f.anim.setCheer(null); f.anim.setStep(0);
    // v8.2: the keeper walks to a new spot (visual only: he is snapped there at the release, before the sim reads him)
    if (f === keeper && f.placed && !S.replaying && Math.abs(f.mesh.position.z - f.home.z) > 0.8 && S.state !== 'menu') { if (!f.walk) f.walkT = 0; f.walk = true; f.anim.setMode('run'); continue; }
    f.walk = false; f.placed = true;
    f.mesh.position.copy(f.home);
    f.mesh.rotation.y = Math.atan2(-f.home.x, BAT_Z - f.home.z);
    f.anim.setRest(f.behind ? 'crouch' : 'ready');
    f.anim.setMode(f.behind ? 'crouch' : 'ready');
  }
}
// v8.0.3: last picks, so the same reaction does not come twice running (visual randomness only; never the sim's rand)
const lastReact = { mood: null, field: null, bowl: null, cheer: null, fb: null, bowl2: null };
// Ball + shadow blob
const ballMesh = new THREE.Mesh(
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
const HOLD_BLEND = 0.12;
const holdPoint = new THREE.Vector3();
const holdBall = (f) => { S.ballHeld = { anim: f.anim, t: 0 }; };
const blob = new THREE.Mesh(
  new THREE.CircleGeometry(0.22, 16).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
);
scene.add(blob);

// Marker on the pitch showing where the user's delivery is aimed
const aimMarker = new THREE.Group();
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
const landMat = new THREE.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: 0, depthTest: false });
const landMarker = new THREE.Group();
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
const spreadRing = new EllipseRing({ color: 0xffe27a, opacity: 0.7, thickness: 0.07 });
scene.add(spreadRing.mesh);
const { showPitchMap, hidePitchMap } = createPitchMap(scene); // v8.25: src/game/view/pitchmap.js

const fx = new FxClock();
const fxr = createFxRender(scene, { flashEl: document.getElementById('fxflash') });
S.frameMs = 16.7;                        // smoothed frame time; effects halve when it creeps up
S.pitchLen = null, S.moveNow = 0;           // v6.3: where this delivery pitches (metres in front of the batter) and how much it moves (0..1)
S.bounceInfo = null;                     // predicted bounce { x, z, t } for the delivery in the air (batting aid)
S.relFx = null;                          // release effects to play when the ball leaves the hand (your bowling)
S.lastRating = null;
S.deliveryNote = null; // v8.1: what the last user delivery was (release grade, wide) for the rating line
S.arrNow = null;
S.aimTarget = null, S.aimProf = null;      // where your delivery is aimed; your bowler's profile for the spread ring
S.pitchReportNow = null;                 // how far the last ball pitched from the target
const spreadCur = { x: -1, z: -1 };

// ---------------------------------------------------------------- HUD
const { showBanner, tickBanner, showTiming, showLower, clearStrips, holdLower, dropLowerQueue, say } = createHudControl({ isSimming: () => !!S.simming, isTutOpen: () => S.tutOpen, resultTime: () => resultTimeNow() }); // v8.24: src/game/hud/hud.js
$('ver').textContent = VERSION_LABEL;
document.body.classList.add('in-menu');
const { renderScore, renderCards, chaseLine, renderDrsInfo, resetScoreBump } = createHudScore({ // v8.25: src/game/hud/hudscore.js (reads these at call time; never assigns them)
  get innings() { return innings; }, get stand() { return stand; }, get order() { return order; }, get stats() { return stats; }, get stadium() { return S.stadium; },
  get match() { return S.match; }, get challenge() { return S.challenge; }, get userBatting() { return S.userBatting; }, get tracker() { return S.tracker; },
  get battingTeam() { return S.battingTeam; }, get battingRoster() { return S.battingRoster; }, get curBowler() { return S.curBowler; }, get curBowlerIdx() { return S.curBowlerIdx; },
  get deliveriesBowled() { return S.deliveriesBowled; }, get practiceOn() { return S.practiceOn; }, get practiceMode() { return S.practiceMode; },
  get drsLeft() { return S.drsLeft; }, get cfg() { return S.cfg; }, get dbg() { return dbg; },
  liveState: () => liveState(), challengeNow: () => challengeNow(), gfxOn: () => gfxOn(), ppNow: () => ppNow(), standOff: () => standOff(), lefty: (p) => lefty(p), renderNets: () => renderNets(),
});
function liveState() { return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls }; }
function updateButtons() {
  hud.btnMute.textContent = sound.muted ? 'Sound off' : 'Sound on';
  hud.btnTime.textContent = S.stadium.mode[0].toUpperCase() + S.stadium.mode.slice(1);
}

// ---------------------------------------------------------------- game state
const innings = new Innings({ overs: 5, wickets: WICKETS });
const hatTrick = new HatTrick(); // v8.4
const gfxOn = () => !S.simming && !S.practiceOn && !!S.cfg && S.cfg.gfx !== 'off' && !(dbg.v8off && dbg.v8off.gfx);
const showCard = (c) => showLower(c.k, c.t, c.s, c);
// v8.7: the commentary ticker (display only: wall-clock timers are fine, nothing here reaches the sim)
const commentaryOn = () => !S.simming && !S.practiceOn && !!S.cfg && S.cfg.commentary !== 'off' && !(dbg.v8off && dbg.v8off.commentary);
const stand = new Partnership(); // v8.3: the current stand and the best of the innings
// v8.4: decision review. drsLeft: reviews left this innings for the batting side (against an out) and the fielding side (against a not-out)
S.drsLeft = freshReviews(), S.drsRun = null;
const trackPts = []; S.trackN = 0, S.trackBounce = null; // the ball's path this delivery, for the ball-tracking view
const drsOn = () => !S.practiceOn && !!S.match && S.cfg.drs !== 'off' && !(dbg.v8off && dbg.v8off.drs);
const standOff = () => !!(dbg.v8off && dbg.v8off.partnership);
S.tracker = new PressureTracker({}), S.lastQuality = 0.5; // v7.8: pressure on the batters this innings, and the last ball's quality
S.wearRateNow = 1, S.wearBalls = 0, S.wearNow = 0;    // v8.6 pitch wear: how fast this ground wears, the deliveries bowled on the pitch, and the level 0..1 (src/ball/wear.js)
const wearOn = () => !!S.cfg && S.cfg.wear === 'on' && !(dbg.v8off && dbg.v8off.wear); // v8.15: off unless chosen in the menu
S.condMul = { ...NEUTRAL_CONDITIONS };       // v8.1.1: this ground's and weather's effect on the ball (src/ball/conditions.js)
const setupHist = new Map();                   // v8.1.1: the balls each batter has faced this innings, by batting-order index (src/ai/setup.js)
S.setupNow = { score: 0, reasons: [] };      // v8.1.1: how far the ball in flight follows from what its batter has faced
const histOf = (idx) => { let h = setupHist.get(idx); if (!h) { h = new SetupHistory(); setupHist.set(idx, h); } return h; };
const order = new BattingOrder(11);
const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, bounces: 0, onPitch: true, ax: 0, turn: 0, pitchX: 0 };

S.state = 'menu'; // the states, and the changes allowed between them, are in src/core/states.js
// Every change goes through here. An unlisted one still happens, and is reported so the headless runs can fail on it.
const badChanges = [];
function setState(to) {
  if (!canChange(S.state, to, { userBatting: S.userBatting })) {
    badChanges.push({ from: S.state, to, userBatting: S.userBatting, tick: S.simTick });
    console.warn(`unlisted state change ${S.state} -> ${to} (userBatting ${S.userBatting}, tick ${S.simTick})`);
  }
  S.state = to;
}
S.stateTime = 0;
S.settleT = 0; // v6.6.2: time the run-up has waited for the camera to come home
S.ritualLeft = 0, S.resultExtra = 0; // v8.2: the pause at the mark before a run-up; extra hold after a wicket, a big hit or a milestone
const resultTimeNow = () => resultTime(S.cfg.pace) + S.resultExtra; // v7.3: the over break card now provides the end-of-over wait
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
const forcedShot = () => (S.practiceOn && S.userBatting && S.practiceForce !== 'auto' ? S.practiceForce : null);
S.battingTeam = null, S.fieldingTeam = null, S.battingRoster = null, S.bowlingRoster = null;
S.curBatter = null, S.curNon = null, S.curBowler = null, S.lastBatterName = null, S.lastOver = -1;
S.introduced = new Set(); // v8.6: batters who have had their card this innings (the old check compared the striker's name, so it fired on a single and missed a new batter who walked in at the non-striker's end)
S.powerMul = 1, S.windowMul = 1;
S.matchupNow = 0; const MATCHUP_WINDOW = 0.03; // v8.9: see prepareDelivery
const stats = new MatchStats();
// v8.4: wagon wheel and pitch map data for the innings in play (chart records, see charts.js); V8OFF=charts leaves the screens empty
S.chartBalls = [], S.pitchedAt = null;
const chartsOff = () => !!(dbg.v8off && dbg.v8off.charts);
S.liveCharts = (() => { try { return window.localStorage.getItem('cricket-livecharts') !== 'off'; } catch { return true; } })();
const chartNames = () => ({ batNames: S.battingRoster.players.map((p) => p.short), bowlNames: S.bowlingRoster.attack.map((p) => p.short) });
const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const legacyBest = () => { const o = {}; for (const n of [2, 5, 10]) { try { o[n] = Number(store.getItem(`cricket-best-${n}`) || 0); } catch { o[n] = 0; } } return o; };
S.record = loadRecord(store, legacyBest());
S.series = loadSeries(store); // v8.19: the series being played, or null
S.match = null, S.userBatting = true;
S.aimSel = { pace: 'medium', line: 'middle', length: 'good', spin: 'stock', amount: 'med', ball: 'stock' };  // the user's chosen pace, line and length when bowling
S.noBallNow = false, S.freeHitNow = false;       // v6: this delivery is a no-ball / a free hit
S.bowlerOvers = [0, 0, 0, 0, 0], S.lastBowlerIdx = -1; // overs started per bowler this innings; who bowled the last over
S.pickOpts = [], S.pickSel = 0, S.pendingOver = null;   // the bowler picker
S.ai = null, S.aiIntentNow = 0.5;                  // AI batter's plan for the current ball
S.aiProfileNow = null;                           // v7.9: the AI batter's style profile (src/ai/ai.js)
const shotMem = new ShotMemory();   // v8.26: which of your shots scored, fading with the balls (the AI bowler learns from it)
S.learnNoted = new Set();         // shot types he has already been said to notice this innings
S.userShots = [];                                // where the user has been scoring (drives the AI field)
S.queued = false;                                // a screen transition is already under way
S.toss = { stage: 'idle' }, S.tossTimers = [];
S.introTarget = undefined, S.venueSplash = undefined, S.introT = 0, S.outroT = 0, S.introStageNow = null, S.introSkipping = false, S.introResume = 'runup';
S.curBowlerIdx = 0, S.deliveriesBowled = 0, S.overRuns = 0;
S.outroKind = 'break', S.nextFirework = 0; // v8.0.3: which cutscene: 'break' | 'won' | 'lost' | 'tied'
const centreLook = new THREE.Vector3(0, 1.5, 0);
S.fadeTimer = null;
// Fade to black, run `mid` while the screen is dark, then fade back in.
function fadeThrough(mid) {
  hud.fade.classList.add('on');
  simCancel(S.fadeTimer);
  S.fadeTimer = simAfter(() => { mid(); requestAnimationFrame(() => hud.fade.classList.remove('on')); }, 460);
}

const keyRel = {};
const keys = { w: false, a: false, d: false, s: false, shift: false };
S.helpOpen = false;
S.tutOpen = false, S.tutRole = 'bat', S.tutStep = 0; // v8.6: the first-run how-to-play cards (src/modes/tutorial.js)
S.paused = false;                          // v6.4: P pauses during play (also when the tab is hidden)
const urlParams = new URLSearchParams(location.search);
// v8.6: the players are code-made (the Xbot model and its loader were removed, so a build has no third-party asset)
const dbg = { noRender: false, autoplay: false, log: [] };
// v6.1: effects (hit-stop, slow-mo, shake, particles, trail) are off in headless autoplay so tests and balance runs
// stay identical; `dbg.fx = true` forces them on (screenshots), `dbg.fx = false` forces them off.
// v7.0: switches that change the simulation are read through `replayEnv` while a log is replayed, so a replay does not
// depend on whether this run is rendered or headless. Outside a replay they follow `dbg` as before.
S.replayEnv = null;
// v8.20: while an over or an innings is being simulated the AI plays both sides (src/match/sim.js), with no effects, sound or drawing
S.simming = null;
const humanBats = () => S.userBatting && !S.simming;
const fxOn = () => !S.simming && (S.replayEnv ? !!S.replayEnv.fx : dbg.fx !== undefined ? !!dbg.fx : !dbg.noRender && !dbg.autoplay);
const envIntro = () => (S.replayEnv ? !!S.replayEnv.intro : !(dbg.noRender || dbg.skipIntro));
const envOutroSkip = () => (S.replayEnv ? !!S.replayEnv.outroSkip : !!(dbg.noRender || dbg.skipOutro));
const SIM_STEP = 1 / 60;                     // every match runs on this fixed step unless dbg.fixedDt overrides it (headless tests)
const simStep = () => dbg.fixedDt || SIM_STEP;
S.simTick = 0;                             // ticks since the current run began (match or nets); logs are stamped with it
const simNow = () => S.simTick * simStep();    // seconds of simulation time: used instead of the wall clock
S.simTimers = [];
const simAfter = (fn, ms) => { const h = { due: S.simTick + Math.max(1, Math.ceil(ms / 1000 / simStep())), fn, dead: false }; S.simTimers.push(h); return h; };
const simCancel = (h) => { if (h) h.dead = true; };
S.botRand = forkRng(1, 'bot');            // test bots draw from their own stream so they never disturb the match stream
// ---- the run log: seed + inputs + one record per ball
S.urlSeedUsed = false;
S.runLog = null, S.replayer = null, S.replaying = false;
const logStorage = (() => { try { return window.localStorage; } catch { return { setItem() { throw new Error('no storage'); }, getItem() { return null; } }; } })();
function beginRun(mode, c, extra = {}) {
  const sp = urlParams.get('seed');
  const seed = extra.seed != null ? extra.seed : sp != null && !S.urlSeedUsed ? (S.urlSeedUsed = true, toSeed(sp)) : randomSeed();
  seedRandom(seed);
  S.botRand = forkRng(seed, 'bot');
  S.simTick = 0; S.simTimers = []; S.acc = 0;
  for (const k of Object.keys(keyRel)) delete keyRel[k]; // release times are sim time, which has just restarted
  const r = rand(); // exactly one draw whether or not the venue is 'random', so a replay stays in step
  const cfgOut = { ...c, user: currentTeamId(c.user), opp: currentTeamId(c.opp), venue: resolveVenue(normalizeVenue(c.venue), () => r) };
  { const vv = venueById(cfgOut.venue); cfgOut.weather = normalizeWeather(c.weather, vv ? vv.weather : ['clear']); } // v8.1.1: only what the ground allows
  if (!S.replaying) S.simCam = S.camMode;
  const env = { cam: S.replaying ? S.simCam : S.camMode, step: simStep(), fx: !!fxOn(), intro: envIntro(), outroSkip: envOutroSkip(), machine: { ...S.practiceMachine }, force: S.practiceForce, carry: { aim: { ...S.aimSel }, field: S.fieldChoice } }; // carry: choices kept from the last match
  S.runLog = new EventLog({ seed, cfg: cfgOut, mode, build: VERSION_LABEL, env });
  S.lastRunLog = S.runLog;
  return cfgOut;
}
S.lastRunLog = null;
function saveRunLog(result) {
  if (!S.runLog) return;
  S.runLog.finish(result, S.simTick);
  if (!S.replaying) saveLog(logStorage, S.runLog);
}
function logInput(kind, value) { if (S.runLog && !S.replaying) S.runLog.input(S.simTick, kind, value); }
const endRun = () => { if (S.runLog) { saveRunLog(S.runLog.result); S.runLog = null; } };
function ballRecord(o) {
  try {
    return {
      inn: S.match ? S.match.innings.length : 0, bowler: S.curBowlerIdx, kmh: Math.round(S.ballSpeed * 3.6),
      runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, noBall: !!S.noBallNow, freeHit: !!S.freeHitNow,
      shot: S.swing && S.swing.used ? (S.lastShotType || null) : null, edge: !!(S.hitInfo && S.hitInfo.edge), ox: +ball.x.toFixed(2), oz: +ball.z.toFixed(2),
    };
  } catch { return { runs: o.runs }; }
}
S.lastShotType = null;
S.batStrengths = { ...NEUTRAL_STRENGTHS };   // v8.0: the striker's front/back foot, pace/spin, power, defence and consistency
// v6.6.2 batting intent (Q more defensive, E more attacking) adjusts the human's assist numbers
S.stance = 'balanced';
const batAssist = () => applyIntent(assistOf(S.cfg.difficulty), S.stance);
const markerOn = () => markerEnabled(S.cfg.marker); // every mark on the pitch: bounce ring, your target, spread ring and pitch map
function fxTrigger(profile, x, y, z, opts) {
  if (!fxOn() || !profile) return null;
  const p = scaleProfile(profile, { reduceMotion: S.cfg.motion === 'reduced', slowFrames: framesSlow(S.frameMs) || S.tier === 'low' });
  fx.trigger(p);
  fxr.burst(p, x, y, z, opts);
  return p;
}
function onPitchBounce() {
  S.pitchedAt = { x: ball.x, z: ball.z };
  if (fxOn()) fxr.bounce(bounceProfile({ speed: S.ballSpeed, length: BAT_Z - ball.z }), ball.x, ball.z);
  S.pitchReportNow = null;
  if (!S.userBatting && S.aimTarget && markerOn() && !dbg.noRender) {
    S.pitchReportNow = pitchReport({ target: { ...S.aimTarget, x: S.aimTarget.x * batSgn() }, pitched: { x: ball.x * batSgn(), z: ball.z } }); // v8.9: its words are on the batter's own off side
    showPitchMap(S.aimTarget, { x: ball.x, z: ball.z }, S.pitchReportNow.tone);
  }
}
applySetting('pace');
resetFielders();
const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function swapRigs() { [S.strikerRig, S.nonRig] = [S.nonRig, S.strikerRig]; }

// v8.9: +1 for a right-hander, -1 for a left-hander. Keys, the ball line and the world x of a shot are screen-relative; the shot
// logic (classify, fit, physics, AI) works from the batter's own off side (+), so it is mirrored at those boundaries.
const lefty = (p) => !!p && !(dbg.v8off && dbg.v8off.lefty) && isLeft(p); // plays left-handed in this match
const batSgn = () => (dbg.v8off && dbg.v8off.lefty ? 1 : sideSign(S.curBatter));

// Put both batters on their ends with the right kit and mode.
function placeRoles() {
  // v8.9: left-handers stand on the other side of the stumps and the rig is mirrored (`V8OFF=lefty` keeps everyone right-handed)
  SPOT_NEAR.x = STANCE_X * (lefty(S.curBatter) ? -1 : 1);
  S.strikerRig.setHand(lefty(S.curBatter));
  S.nonRig.setHand(lefty(S.curNon));
  S.strikerRig.setStance(SPOT_NEAR.x, SPOT_NEAR.z);
  S.strikerRig.reset('stance');
  S.nonRig.reset('rest');
  S.nonRig.root.position.copy(SPOT_FAR);
  S.nonRig.root.rotation.y = 0;
  S.nonRig.root.visible = !!S.curNon;
}

// Set up everything that depends on who bats this innings: rosters, kits, crowd, HUD, fielder skill.
function setupSides() {
  S.userBatting = S.match.userBatting;
  const batId = S.match.teamId(S.match.battingSide), fieldId = S.match.teamId(S.match.fieldingSide);
  S.battingTeam = teamById(batId);
  S.fieldingTeam = teamById(fieldId);
  S.battingRoster = makeRoster(batId);
  S.bowlingRoster = makeRoster(fieldId);

  for (const b of batters) b.setKit({ shirt: S.battingTeam.primary, helmet: S.battingTeam.secondary, trim: S.battingTeam.secondary, numColor: S.battingTeam.secondary, sponsor: sponsorFor(S.battingTeam.id), pattern: patternFor(S.battingTeam.id) });
  const fk = kitFor(S.fieldingTeam, S.battingTeam);
  const fkit = { shirt: fk.shirt, trim: S.fieldingTeam.secondary, numColor: S.fieldingTeam.secondary, sponsor: sponsorFor(S.fieldingTeam.id), pattern: patternFor(S.fieldingTeam.id) };
  bowlerAnim.setKit(fkit);
  const squad = S.bowlingRoster.players;
  const wk = squad.find((p) => p.role === 'keeper') || squad[10];
  const others = squad.filter((p) => p !== wk);
  fielders.forEach((f, i) => { const nm = others[i % others.length].name; f.anim.setKit({ ...fkit, ...lookFor(nm) }); f.anim.setTraits(traitsFor(nm)); });
  keeper.anim.setTraits(traitsFor(wk.name));
  keeper.anim.setKit({ ...fkit, helmet: S.fieldingTeam.secondary, ...lookFor(wk.name) });
  document.documentElement.style.setProperty('--team', vivid(S.battingTeam));

  // Against the user the AI fields at the difficulty's skill; the user's own fielders are unchanged.
  const mult = S.userBatting ? difficultyOf(S.cfg.difficulty).fieldSkill : 1;
  for (const f of allFielders) f.skill = Math.min(0.97, f.baseSkill * mult);

  const homeId = homeTeamFor(venueById(S.loadedVenue)?.country);
  S.stadium.setCrowdColors(S.battingTeam.primary, S.fieldingTeam.primary, {
    split: splitFor({ homeId, batId, fieldId }), flagA: S.battingTeam.secondary, flagB: S.fieldingTeam.secondary,
  });
  applyTime(S.cfg.time);
  startFade();
  S.stadium.setScreen({
    team: S.battingTeam.name,
    flagURL: flagDataURL(batId),
    ticker: S.challenge ? `ONE-OVER CHALLENGE  •  ${S.challenge.title.toUpperCase()}  •  ALL PLAYERS ARE FICTIONAL  •  ` : S.practiceOn ? `NET PRACTICE  •  NO SCORE, NO WICKETS  •  ALL PLAYERS ARE FICTIONAL  •  ESC TO LEAVE  •  ` : `${S.battingTeam.name} vs ${S.fieldingTeam.name}  •  ${S.match.inSuper ? 'SUPER OVER' : S.cfg.overs + ' OVERS'}  •  ALL PLAYERS ARE FICTIONAL  •  PRESS M TO MUTE  •  `,
  });
  hud.flag.src = flagDataURL(batId);
  hud.cardFlag.src = flagDataURL(batId);
  hud.teamcode.textContent = S.practiceOn ? `NETS · ${S.userBatting ? 'BATTING' : 'BOWLING'}` : `${S.battingTeam.id} · ${S.userBatting ? 'YOU BAT' : 'YOU BOWL'}${S.match.inSuper ? ' · SUPER OVER' : ''}`;
  document.body.classList.toggle('user-bowling', !S.userBatting);
  innings.maxOvers = S.match.maxOvers;
  innings.maxWickets = S.match.maxWickets;
  updateButtons();
}

function newMatch(c) {
  S.practiceOn = false;
  S.challenge = null; S.challengeResult = null;
  hideNets();
  S.cfg = { ...c, difficulty: DIFFICULTIES[c.difficulty] ? c.difficulty : 'medium', pace: normalizePace(c.pace), drs: normalizeDrs(c.drs), gfx: normalizeGfx(c.gfx), commentary: normalizeCommentary(c.commentary), wear: normalizeWear(c.wear) };
  loadVenue(resolveVenue(normalizeVenue(c.venue), () => 0)); // beginRun already made it concrete
  { const vv = venueById(resolveVenue(normalizeVenue(c.venue), () => 0)); S.cfg.weather = normalizeWeather(c.weather, vv ? vv.weather : ['clear']); S.condMul = conditionMuls(vv, S.cfg.weather); S.wearRateNow = wearRate(vv, S.cfg.weather); S.wearBalls = 0; updateWear(); S.stadium.setWeather(S.cfg.weather); }
  S.stance = 'balanced';
  S.match = new Match({ user: S.cfg.user, opp: S.cfg.opp, overs: S.cfg.overs, difficulty: S.cfg.difficulty, maxWickets: WICKETS, superOver: true });
}

function startMatch(c0, opts = {}) {
  recorder.reset(); S.replayWarm = false; S.autoReplayPending = false; if (S.ballReplay) endBallReplay();
  const c = beginRun('match', c0, opts);
  fadeThrough(() => { newMatch(c); enterToss(); });
}

// ---- v8.17: one-over challenges (src/modes/challenges.js). One innings of one over; a goal with a target gets a made-up first
// innings so the chase logic (AI intent, the target on the HUD) works as in a match. Nothing goes on the win/loss record.
S.challenge = null, S.challengeResult = null;
S.challengeProgress = null; // read after `store` exists, on first use
const progressNow = () => S.challengeProgress || (S.challengeProgress = loadProgress(store));
function overTally() {
  return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, fours: innings.fours, sixes: innings.sixes,
    dots: innings.history.filter((h) => h.legal && h.runs === 0).length, yorkers: innings.history.filter((h) => h.legal && h.yorker).length };
}
const challengeNow = () => challengeState(S.challenge, overTally());
function startChallenge(id, opts = {}) {
  const ch = challengeById(id);
  if (!ch) return false;
  recorder.reset(); S.replayWarm = false; S.autoReplayPending = false; if (S.ballReplay) endBallReplay();
  // your own display and pacing settings; the challenge fixes everything about the contest
  const conf = opts.cfg || { ...menu.config, user: ch.user, opp: ch.opp, venue: ch.venue, time: ch.time, weather: 'clear', difficulty: ch.difficulty, overs: 1, wear: 'off', challenge: ch.id };
  const c = beginRun('challenge', conf, { seed: opts.seed != null ? opts.seed : ch.seed });
  fadeThrough(() => {
    newMatch(c);
    S.challenge = ch; S.challengeResult = null;
    S.match = new Match({ user: c.user, opp: c.opp, overs: 1, difficulty: S.cfg.difficulty, maxWickets: ch.wickets, superOver: false });
    const target = challengeTarget(ch), bats = ch.role === 'bat';
    S.match.setToss({ winner: 'user', decision: bats !== (target !== null) ? 'bat' : 'bowl' });
    if (target !== null) S.match.completeInnings({ runs: target - 1, wickets: 0, legalBalls: 6, log: { teamId: S.match.teamId(S.match.battingSide), charts: [] } });
    setupSides();
    startInnings();
    if (!bats) showBanner(ch.title, '#ffd23f', goalText(ch));
  });
  return true;
}
function retryChallenge(id = S.challenge && S.challenge.id) {
  if (S.state !== 'finished' || !S.challenge || S.queued) return;
  S.queued = true;
  endRun();
  startChallenge(id);
}
function playNextChallenge() {
  const next = S.challenge && S.challengeResult && S.challengeResult.status === 'passed' ? nextChallenge(S.challenge.id) : null;
  if (next) retryChallenge(next.id);
}
function finishChallenge(res, log) {
  const passed = res.status === 'passed';
  S.challengeResult = res;
  if (!S.replaying) { S.challengeProgress = recordAttempt(progressNow(), S.challenge.id, passed); saveProgress(store, S.challengeProgress); }
  if (S.runLog) { saveRunLog({ challenge: S.challenge.id, passed, runs: innings.runs, wickets: innings.wickets, text: `${S.challenge.title}: ${passed ? 'passed' : 'failed'}` }); if (S.replaying) finishReplay(); }
  fillScorecard(log);
  $('liveChart').classList.remove('show'); // it would sit over the card
  const entry = progressNow()[S.challenge.id], passedCount = CHALLENGES.filter((x) => progressNow()[x.id] && progressNow()[x.id].passed).length;
  hud.title.textContent = passed ? 'Challenge passed' : 'Challenge failed';
  hud.msg.textContent = `${S.challenge.title} · ${goalText(S.challenge)}`;
  $('cardHi').innerHTML = [['Runs', `${innings.runs}/${innings.wickets}`], ['Fours', innings.fours], ['Sixes', innings.sixes], ['Tries', entry ? entry.tries : 0], ['Passed', `${passedCount} of ${CHALLENGES.length}`]]
    .map(([k, v], i) => `<div style="animation-delay:${0.7 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  hud.stats.textContent = passed ? (nextChallenge(S.challenge.id) ? 'Press N for the next one.' : 'That was the last one on the list.') : 'A retry starts from the same setup.';
  $('btn-again').innerHTML = 'Try again <kbd>Space</kbd>';
  $('btn-teams').innerHTML = 'Challenges <kbd>Esc</kbd>';
  $('btn-next').hidden = !(passed && nextChallenge(S.challenge.id));
  if (passed) sound.cheer(1); else sound.groan();
}

// ---- v6.2: practice (the nets). No toss, no innings limits, no score. Batting nets use a ball machine.
function startPractice(c0, mode = 'bat', opts = {}) {
  const c = beginRun(mode === 'bowl' ? 'practice-bowl' : 'practice-bat', c0, opts);
  fadeThrough(() => {
    newMatch({ ...c, overs: 100 });
    S.practiceOn = true; wearMesh.visible = false; S.wearBalls = 0; S.wearNow = 0;
    S.practiceMode = mode === 'bowl' ? 'bowl' : 'bat';
    S.practiceBall = null;
    S.match.setToss({ winner: 'user', decision: S.practiceMode === 'bat' ? 'bat' : 'bowl' });
    setupSides();
    startInnings({ intro: false });
    showNets();
  });
}
const netsEl = document.getElementById('nets');
// v8.6: nets hints (timing, footwork, aim, bowling), switchable, fewer once you get a topic right (src/modes/nethints.js)
const coach = new NetCoach({ enabled: hintsEnabled((() => { try { return window.localStorage.getItem('cricket-nethints'); } catch { return null; } })()) });
const tipOf = (h) => (S.practiceOn && coach.enabled && h ? `Tip: ${h.text}` : '');
const joinWhy = (a, b) => [a, b].filter(Boolean).join(' · ');
function showNets() {
  coach.reset();
  document.body.classList.add('practice'); renderNets();
  netsCage.visible = true;
  for (const f of allFielders) f.anim.rig.setVisible(false);
  umpire.rig.setVisible(false);
  const hint = document.getElementById('nethint');
  if (hint) hint.innerHTML = S.practiceMode === 'bat'
    ? '<b>Batting nets</b> <kbd>Space</kbd> swing · <kbd>A</kbd>/<kbd>D</kbd> aim · <kbd>W</kbd> loft · <kbd>S</kbd> defend · <kbd>Q</kbd>/<kbd>E</kbd> stance · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave'
    : '<b>Bowling nets</b> <kbd>1</kbd>-<kbd>5</kbd> bowler · <kbd>Q</kbd>/<kbd>E</kbd> pace · <kbd>A</kbd>/<kbd>D</kbd> line · <kbd>W</kbd>/<kbd>S</kbd> length · <kbd>Space</kbd> release · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave';
}
function hideNets() {
  document.body.classList.remove('practice'); S.netsHtml = ''; if (netsEl) netsEl.innerHTML = '';
  netsCage.visible = false;
  for (const f of allFielders) f.anim.rig.setVisible(true);
  umpire.rig.setVisible(true);
}
S.netsHtml = '';
function renderNets() {
  if (!S.practiceOn || !netsEl) return;
  const row = (k, title) => `<div class="nt-row"><span>${title}</span><div class="seg">${MACHINE_OPTIONS[k].map((v) => `<button data-m="${k}:${v}" class="${S.practiceMachine[k] === v ? 'on' : ''}">${MACHINE_LABELS[k][v]}</button>`).join('')}</div></div>`;
  const html =
    `<div class="nt-head"><b>Nets</b><small>${S.practiceMode === 'bat' ? 'batting' : 'bowling'} · no score, no wickets</small></div>` +
    (S.practiceMode === 'bat' ? row('pace', 'Pace') + row('line', 'Line') + row('length', 'Length') + row('type', 'Type')
      + `<div class="nt-row"><span>Shot</span><div class="seg">${FORCE_SHOTS.map((v) => `<button data-f="${v}" class="${S.practiceForce === v ? 'on' : ''}">${v === 'auto' ? 'Auto' : SHOT_LABEL[v]}</button>`).join('')}</div></div>`
      + `<div class="nt-row"><span>Hints</span><div class="seg"><button data-h="on" class="${coach.enabled ? 'on' : ''}">On</button><button data-h="off" class="${coach.enabled ? '' : 'on'}">Off</button></div></div>`
      + '<div class="nt-note">Takes effect from the next ball. Shot: Auto plays what your keys and the ball call for; pick one to force it.</div>'
      : `<div class="nt-row"><span>Hints</span><div class="seg"><button data-h="on" class="${coach.enabled ? 'on' : ''}">On</button><button data-h="off" class="${coach.enabled ? '' : 'on'}">Off</button></div></div><div class="nt-note">Spread ring and pitch map are always on. A new bowler can be chosen every 6 balls.</div>`) +
    `<button class="btn" id="ntExit">Leave nets <kbd>Esc</kbd></button>`;
  // v6.6: renderScore() calls this every frame in the nets; rebuilding identical HTML detached the buttons between
  // mouse-down and mouse-up, so clicks on the nets panel could be lost. Only touch the DOM when something changed.
  if (html === S.netsHtml && netsEl.firstChild) return;
  S.netsHtml = html;
  netsEl.innerHTML = html;
}

// ---- the toss: you call, the winner chooses to bat or bowl
const tossLater = (fn, ms) => { S.tossTimers.push(simAfter(fn, ms)); };
function clearToss() {
  S.tossTimers.forEach(simCancel);
  S.tossTimers = [];
  hud.toss.classList.remove('show');
  S.toss = { stage: 'idle' };
}
const tossBtn = (act, label, key) => `<button class="btn primary" data-act="${act}">${label} <kbd>${key}</kbd></button>`;
function setTossStage(stage) {
  S.toss.stage = stage;
  const btns = $('tossBtns');
  if (stage === 'call') {
    $('tossMsg').textContent = `${teamById(S.cfg.user).name}, call it`;
    $('coin').className = '';
    btns.innerHTML = tossBtn('heads', 'Heads', '1') + tossBtn('tails', 'Tails', '2');
  } else if (stage === 'choose') {
    btns.innerHTML = tossBtn('bat', 'Bat first', '1') + tossBtn('bowl', 'Bowl first', '2');
  } else if (stage === 'announce') {
    btns.innerHTML = tossBtn('go', 'Continue', 'Space');
  } else {
    btns.innerHTML = '';
  }
}
function enterToss() {
  menu.hide();
  clearToss();
  setState('toss');
  S.stateTime = 0;
  runners.active = false;
  document.body.classList.remove('cinematic', 'user-bowling', 'aiming');
  document.body.classList.add('in-menu');
  for (const el of [hud.overlay, hud.result, hud.intro, hud.banner, hud.lower]) el.classList.remove('show');
  aimMarker.visible = false;
  $('tossFlagA').src = flagDataURL(S.cfg.user);
  $('tossFlagB').src = flagDataURL(S.cfg.opp);
  $('tossNameA').textContent = teamById(S.cfg.user).name;
  $('tossNameB').textContent = teamById(S.cfg.opp).name;
  if (dbg.toss) { finishToss(dbg.toss.userWins === false ? 'opp' : 'user', dbg.toss.decision || 'bat', null, null); return; }
  setTossStage('call');
  hud.toss.classList.add('show');
}
function tossAct(act) {
  if (S.toss.stage === 'call' && (act === 'heads' || act === 'tails')) flipFor(act);
  else if (S.toss.stage === 'choose' && (act === 'bat' || act === 'bowl')) chooseToss(act);
  else if (S.toss.stage === 'announce' && act === 'go') proceedToss();
}
function flipFor(call) {
  const r = resolveToss({ call, rnd: dbg.tossRnd || rand });
  S.toss.call = call; S.toss.flip = r.flip; S.toss.userWon = r.userWon;
  setTossStage('flipping');
  $('tossMsg').textContent = `You called ${call}…`;
  const coin = $('coin');
  coin.className = '';
  void coin.offsetWidth;
  coin.className = `flip-${r.flip}`;
  sound.whoosh();
  tossLater(() => {
    const face = r.flip === 'heads' ? 'Heads' : 'Tails';
    if (r.userWon) {
      $('tossMsg').textContent = `It's ${face}. You won the toss. Bat or bowl?`;
      setTossStage('choose');
    } else {
      S.toss.decision = aiTossDecision({ time: S.cfg.time, rnd: dbg.tossRnd || rand });
      $('tossMsg').textContent = `It's ${face}. ${teamById(S.cfg.opp).name} won the toss and chose to ${S.toss.decision}.`;
      setTossStage('announce');
      tossLater(proceedToss, 2800);
    }
  }, 1900);
}
function chooseToss(decision) {
  S.toss.decision = decision;
  $('tossMsg').textContent = `You chose to ${decision}.`;
  setTossStage('announce');
  tossLater(proceedToss, 1300);
}
function proceedToss() {
  if (S.toss.stage !== 'announce') return;
  const { userWon, decision, call, flip } = S.toss;
  S.toss.stage = 'done';
  finishToss(userWon ? 'user' : 'opp', decision, call, flip);
}
function finishToss(winner, decision, call, flip) {
  S.match.setToss({ winner, decision, call, flip });
  clearToss();
  fadeThrough(() => { setupSides(); startInnings({ intro: true }); });
}
function tossLine() {
  const t = S.match.toss;
  const who = teamById(S.match.teamId(t.winner)).name;
  return `${who} won the toss and chose to ${t.decision}`;
}

function snapCamera() {
  camera.position.copy(CAM_HOME); shadowCam.copy(CAM_HOME); S.wideCut = false; S.hitCamT = 0;
  camLook.set(HOME_LOOK[0], HOME_LOOK[1], HOME_LOOK[2]);
}

function startInnings(opts = {}) {
  menu.hide();
  document.body.classList.remove('in-menu', 'cinematic');
  hud.overlay.classList.remove('show');
  hud.intro.classList.remove('show');
  hud.banner.classList.remove('show', 'hide');
  hud.result.classList.remove('show');
  innings.reset();
  S.tracker = new PressureTracker({ maxBalls: S.match ? S.match.maxBalls : 30, ballsPerOver: innings.ballsPerOver }); S.lastQuality = 0.5; stand.reset(); S.drsLeft = freshReviews(); S.drsRun = null; hideDrs(); renderDrsInfo();
  setupHist.clear(); S.setupNow = { score: 0, reasons: [] };
  order.reset();
  stats.reset(); hatTrick.reset(); S.chartBalls = []; S.pitchedAt = null; renderLive($('liveChart'), null);
  S.userShots = [];
  shotMem.reset(); S.learnNoted = new Set();
  aiCaptain.reset(); S.aiFieldReason = '';
  S.ai = null;
  S.queued = false;
  S.strikerRig = batters[0]; S.nonRig = batters[1];
  runners.active = false;
  S.lastBatterName = null; S.introduced = new Set();
  S.lastOver = -1;
  S.bowlerOvers = [0, 0, 0, 0, 0]; S.lastBowlerIdx = -1; S.curBowlerIdx = 0; S.pendingOver = null;
  S.freeHitNow = false; S.noBallNow = false;
  document.body.classList.remove('free-hit');
  S.deliveriesBowled = 0;
  S.overRuns = 0; S.overBreakShownFor = -1; S.overBreakOn = false; endReady();
  resetScoreBump();
  hud.controls.classList.remove('min');
  S.curBowler = null;
  nextDelivery();
  renderScore();
  snapCamera();
  if (opts.intro && envIntro()) beginIntro();
  else if (S.userBatting && !S.practiceOn && S.match && (S.challenge || S.match.isChase || S.match.inSuper)) beginReady();
}

function showMenu() {
  S.venueSplash?.hide();
  if (S.simming) { S.simming = null; sound.hush(false); document.body.classList.remove('simming'); }
  endCover();
  endRun(); endReady();
  setState('menu');
  S.ballHeld = null;
  const practiceWas = S.practiceOn;
  S.practiceOn = false; S.practiceBall = null; hideNets();
  hidePitchMap(); fxr.reset(); fx.reset(); landMarker.visible = false; spreadRing.mesh.visible = false;
  runners.active = false;
  S.introSkipping = false;
  clearToss();
  S.queued = false;
  aimMarker.visible = false;
  hud.result.classList.remove('show');
  document.body.classList.remove('cinematic', 'aiming', 'user-bowling');
  document.body.classList.add('in-menu');
  hud.overlay.classList.remove('show');
  hud.intro.classList.remove('show');
  hud.banner.classList.remove('show');
  hud.lower.classList.remove('show');
  const wasChallenge = !!S.challenge, wasSeries = !!(S.cfg && S.cfg.series && !practiceWas);
  $('splash2').classList.remove('show');
  S.challenge = null; S.challengeResult = null;
  menu.show();
  if (wasChallenge) menu.go('challenges');
  else if (wasSeries) menu.go('series');
}
function goMenu() { fadeThrough(showMenu); }

// ---- intro cutscene: stadium flyover, then the two team cards, then PLAY!
const fillIntro = () => {
  fillIntroCards({ cfg: S.cfg, battingTeam: S.battingTeam, fieldingTeam: S.fieldingTeam, battingRoster: S.battingRoster, bowlingRoster: S.bowlingRoster, loadedVenue: S.loadedVenue, curBatter: S.curBatter, curNon: S.curNon, curBowler: S.curBowler, toss: tossLine(), gfx: gfxOn(), lefty });
  (S.venueSplash ||= createVenueSplash(scene)).set(gfxOn() ? venueById(S.loadedVenue) : null, camera.aspect);
};
function beginIntro() {
  fillIntro();
  dropLowerQueue(); // the intro shows the opening cards itself, so the strips queued by the first delivery would only repeat them during ball 1
  // v7.7.5: remember what nextDelivery() set up (runup when you bat; pick/aim when you bowl) so the intro hands back to it.
  S.introResume = (S.state === 'pick' || S.state === 'aim' || S.state === 'runup') ? S.state : 'runup';
  setState('intro');
  S.introT = S.cfg.motion === 'reduced' || (dbg.v8off && dbg.v8off.flyover) ? FLY_SECONDS : 0; // v8.31: with no flyover, open on the play view
  S.introTarget = landmarkTarget(skylineFor(venueById(S.loadedVenue)));
  S.introStageNow = null;
  S.introSkipping = false;
  document.body.classList.add('cinematic');
  holdLower();
  hud.intro.className = ''; // the cards wait for the flyover
  sound.cheer(0.5);
}
function endIntro() {
  // v8.7.2: skipping the intro before its batters stage threw the opening cards away (beginIntro clears the strips), so Sego never saw any: show them as strips instead
  if (['title', 'cards', 'weather'].includes(introStage(S.introT - FLY_SECONDS)) && !S.practiceOn && gfxOn() && S.deliveriesBowled <= 1 && S.curBatter && S.curBowler) {
    for (const b of [S.curBatter, S.curNon]) if (b) showCard(batterIntroCard({ name: b.name, bat: b.bat, power: b.power, role: b.role, style: STYLE_LABEL[batterProfile(b).style] }));
    showCard(bowlerIntroCard({ name: S.curBowler.short, type: S.curBowler.type, bowl: S.curBowler.bowl, specialty: giftText(bowlerGifts(S.curBowler)) }));
  }
  hud.intro.className = '';
  document.body.classList.remove('cinematic');
  S.introSkipping = false;
  S.venueSplash?.hide();
  snapCamera();
  if (visualCam() === 'broadcast') { // v8.15: the intro ends on this view, so start there and not from the Classic home
    const h = broadcastHome(S.userBatting ? 'bat' : 'bowl', 'run');
    bcPos.set(...h.pos); bcLook.set(...h.look); S.bcPosInit = true; camera.position.copy(bcPos);
  }
  setState(S.introResume); // was always 'runup', which bowled a ball that was never prepared when you bowl first
  S.stateTime = 0;
  if (S.introResume === 'runup' && !(dbg.v8off && dbg.v8off.introhold)) S.ritualLeft = Math.max(S.ritualLeft, INTRO_HOLD); // v8.31: a beat to find the ball ring once the screen clears
  S.introResume = 'runup';
}
function skipIntro() {
  if (S.state !== 'intro' || S.introSkipping) return;
  S.introSkipping = true;
  fadeThrough(endIntro);
}

// v7.3: the break between overs. The game stays in 'result' (so camera and fielders carry on) while the card shows for
// about 4 s of simulation time; Space or a click skips it. Because it runs on sim time and its skip is a logged input, replays match.
S.overBreakOn = false, S.overBreakT = 0, S.overBreakShownFor = -1;
function beginOverBreak() {
  S.overBreakOn = true; S.overBreakT = 0; S.overBreakShownFor = innings.legalBalls;
  const sum = overSummary(lastOverEntries(innings.history, innings.ballsPerOver));
  const n = innings.legalBalls / innings.ballsPerOver;
  const bi = S.curBowlerIdx, bs = S.curBowler ? stats.bowler(bi) : null;
  const dots = sum.labels.map((l) => `<b class="${l === 'W' ? 'w' : l === '4' ? 'f' : l === '6' ? 's' : ''}">${l}</b>`).join('');
  const need = S.match.target ? Math.max(0, S.match.target - innings.runs) : 0;
  const chase = S.match.target ? `<div class="row">${need > 0 ? `${S.battingTeam.name} need ${need} from ${innings.maxOvers * innings.ballsPerOver - innings.legalBalls} balls` : 'Target reached'}</div>` : '';
  $('overcard').innerHTML =
    `<div class="k">END OF OVER ${n}</div>` +
    `<div class="big">${innings.runs}/${innings.wickets}<small>${innings.oversText} ov · RR ${innings.runRate.toFixed(2)}</small></div>` +
    `<div class="dots">${dots}</div>` +
    `<div class="row">${sum.maiden ? 'MAIDEN' : `${sum.runs} run${sum.runs === 1 ? '' : 's'}`}${sum.wickets ? ` · ${sum.wickets} wicket${sum.wickets > 1 ? 's' : ''}` : ''}</div>` +
    (bs && S.curBowler ? `<div class="row">${S.curBowler.short}  ${bs.wickets}-${bs.runs} (${oversFromBalls(bs.balls)})</div>` : '') + chase +
    `<div class="hint">Space to continue</div><div class="bar"><i id="obbar"></i></div>`;
  $('overcard').classList.add('show');
  if (commentaryOn()) say(overLine({ over: n, runs: sum.runs, wickets: sum.wickets, maiden: sum.maiden, score: { runs: innings.runs, wickets: innings.wickets }, need, balls: innings.maxOvers * innings.ballsPerOver - innings.legalBalls }));
  S.stadium.wave(4);
}
// v7.3: broadcast-style splash at the start of each innings. Purely visual (CSS animation, never blocks play).
function showInningsSplash() {
  if (S.challenge) return; // the ready card (batting) or the banner at the start (bowling) gives the goal
  const n = S.match.isChase ? 2 : 1;
  const sub = S.match.target ? `${S.battingTeam.name} need ${S.match.target} to win` : `${S.battingTeam.name} bat first · ${S.cfg.overs} overs`;
  $('sp2k').textContent = `${n === 2 ? '2ND' : '1ST'} INNINGS${S.match.inSuper ? ' · SUPER OVER' : ''}`;
  $('sp2t').textContent = `${S.battingTeam.name} vs ${S.fieldingTeam.name}`;
  const ppo = S.practiceOn || ppOff() ? 0 : powerplayOvers(S.match.maxOvers);
  $('sp2s').textContent = ppo && !S.match.inSuper ? `${sub} · powerplay ${ppo} over${ppo > 1 ? 's' : ''}` : sub;
  const el = $('splash2');
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
// v7.10.1: a "get ready" card before the first ball of an innings you bat after the first (the chase, a super over). It waits
// for you (Space or a click), then the bowler holds at his mark for a short beat before running in. Sim time, so replays match.
S.readyOn = false, S.readyT = 0, S.readyGo = -1; // readyGo: sim seconds left of the beat after you press start (-1 = still waiting)
const READY_BEAT = 1.5, READY_AUTO = 5; // v8.15: the card closes by itself after READY_AUTO sim seconds (V8OFF=autoready)
function beginReady() {
  S.readyOn = true; S.readyT = 0; S.readyGo = -1;
  const balls = innings.maxOvers * innings.ballsPerOver;
  const op = S.battingRoster.players;
  $('overcard').innerHTML = S.challenge
    ? `<div class="k">ONE-OVER CHALLENGE · GET READY</div>` +
      `<div class="row"><b>${S.challenge.title}</b></div><div class="row">${goalText(S.challenge)}</div>` +
      `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${S.curBowler ? S.curBowler.short : S.fieldingTeam.name}</div>` +
      `<div class="hint" id="readyhint">Press Space to start now</div>`
    : `<div class="k">${S.match.inSuper ? 'SUPER OVER' : '2ND INNINGS'} · GET READY</div>` +
    `<div class="big">${S.match.target}<small>to win</small></div>` +
    `<div class="row">${S.battingTeam.name} need ${S.match.target} from ${balls} balls</div>` +
    `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${S.curBowler ? S.curBowler.short : S.fieldingTeam.name}</div>` +
    `<div class="hint" id="readyhint">Press Space to start now</div>`;
  $('overcard').classList.add('show');
}
// Pressing start hides the card and gives READY_BEAT seconds with the bowler at his mark before he runs in.
function goReady() {
  if (!S.readyOn || S.readyGo >= 0) return;
  S.readyGo = READY_BEAT;
  $('overcard').classList.remove('show');
}
function endReady() {
  if (!S.readyOn) return;
  S.readyOn = false; S.readyGo = -1;
  $('overcard').classList.remove('show');
}
function endOverBreak() {
  S.overBreakOn = false;
  $('overcard').classList.remove('show');
}

function nextDelivery() {
  endOverBreak();
  resetStumps();
  hidePitchMap(); fxr.clearTrail(); S.bounceInfo = null; S.relFx = null;
  S.swing = { active: false, t: 0, hitDone: false, aim: 0, loft: false, used: false, defend: false, advance: false, advanceDist: 0, ai: false };
  endCover();
  S.hitInfo = null; S.passInfo = null; S.plan = null; S.padDone = false; S.settleT = 0; S.pitchedAt = null; $('liveChart').classList.remove('show');
  S.resultPending = null;
  runners.active = false;
  hud.delivery.classList.remove('show');

  // A new over changes the strike and the bowler (you choose when you bowl, the AI picks when it does).
  const overIdx = Math.floor(innings.legalBalls / innings.ballsPerOver);
  const newOver = overIdx !== S.lastOver;
  if (S.lastOver !== -1 && newOver) { order.endOver(); swapRigs(); }
  S.curBatter = S.battingRoster.players[order.striker];
  S.curNon = order.nonStriker === null ? null : S.battingRoster.players[order.nonStriker];
  if (S.practiceOn && S.userBatting) { // the machine bowls: a spinner's action for Spin, otherwise a seamer's
    S.practiceBall = resolveMachine(S.practiceMachine);
    const want = machineBowlerType(S.practiceBall.type);
    const at = S.bowlingRoster.attack;
    const idx = at.findIndex((p) => (p.type === 'spin' ? 'spin' : 'pace') === want);
    S.curBowlerIdx = idx < 0 ? 0 : idx;
    S.curBowler = at[S.curBowlerIdx];
    continueDelivery(null);
    return;
  }
  if (newOver) {
    S.pendingOver = { prevBowler: S.curBowler, prevBowlerIdx: S.curBowlerIdx };
    S.pickOpts = bowlerOptions({ attack: S.bowlingRoster.attack, oversBowled: S.practiceOn ? [] : S.bowlerOvers, last: S.practiceOn ? -1 : S.lastBowlerIdx, matchOvers: S.practiceOn ? 100 : S.match.maxOvers });
    if (!S.userBatting) { enterPick(); return; }
    chooseBowler(aiPickBowler({ attack: S.bowlingRoster.attack, options: S.pickOpts }));
    return;
  }
  continueDelivery(null);
}

// ---- choosing the bowler for an over (v6)
function enterPick() {
  setState('pick');
  S.stateTime = 0;
  S.pickSel = aiPickBowler({ attack: S.bowlingRoster.attack, options: S.pickOpts });
  renderPickPanel();
}
function renderPickPanel() {
  const at = S.bowlingRoster.attack;
  const max = maxOversPer(S.match.maxOvers);
  const overNo = Math.floor(innings.legalBalls / innings.ballsPerOver) + 1;
  const rows = S.pickOpts.map((o) => {
    const b = at[o.idx];
    return `<button class="bw${o.idx === S.pickSel ? ' on' : ''}" data-bowler="${o.idx}" ${o.available ? '' : 'disabled'}>` +
      `<kbd>${o.idx + 1}</kbd><b>${b.short}</b><small>${b.type} · BWL ${b.bowl}</small>` +
      (S.practiceOn ? '</button>' : `<i>${o.overs}/${o.max} ov${o.reason ? ' · ' + o.reason : ''}</i></button>`);
  }).join('');
  hud.bowlpanel.innerHTML =
    (S.practiceOn
      ? `<div class="bp-head"><b>Nets: choose your bowler</b><small>any bowler, as often as you like</small><span>${ballsLabel(S.deliveriesBowled, 'bowl')}</span></div>`
      : `<div class="bp-head"><b>Over ${overNo}: choose your bowler</b><small>max ${max} over${max === 1 ? '' : 's'} each, none twice running</small><span>${innings.runs}/${innings.wickets}</span></div>`) +
    `<div class="bwlist">${rows}</div>` +
    `<button class="btn primary" id="bpPick">Bowl ${at[S.pickSel].short} <kbd>Space</kbd></button>`;
}
function pickStep(dir) {
  const n = S.pickOpts.length;
  for (let k = 1; k <= n; k++) {
    const i = (S.pickSel + dir * k + n * 4) % n;
    if (S.pickOpts[i].available) { S.pickSel = i; break; }
  }
  sound.ui();
  renderPickPanel();
}
function pickSet(idx, confirm = false) {
  if (!canPick(S.pickOpts, idx)) return;
  S.pickSel = idx;
  if (confirm) { confirmPick(); return; }
  sound.ui();
  renderPickPanel();
}
function confirmPick() {
  if (S.state !== 'pick' || !canPick(S.pickOpts, S.pickSel)) return;
  sound.ui(true);
  chooseBowler(S.pickSel);
}
function chooseBowler(idx) {
  const o = S.pendingOver;
  S.pendingOver = null;
  S.curBowlerIdx = idx;
  S.curBowler = S.bowlingRoster.attack[idx];
  S.bowlerOvers[idx] = (S.bowlerOvers[idx] || 0) + 1;
  S.lastBowlerIdx = idx;
  continueDelivery(o || { prevBowler: null, prevBowlerIdx: 0 });
}

// The rest of getting a delivery ready, once the bowler is known. `o` is set at the start of an over.
function continueDelivery(o) {
  const overIdx = Math.floor(innings.legalBalls / innings.ballsPerOver);
  const prevBowler = o ? o.prevBowler : null, prevBowlerIdx = o ? o.prevBowlerIdx : 0;
  S.powerMul = 0.85 + 0.3 * (S.curBatter.power / 100);
  S.windowMul = (0.85 + 0.3 * (S.curBatter.bat / 100)) * (humanBats() ? difficultyOf(S.cfg.difficulty).userWindow * windowFor(S.simCam) : 1)
    * (S.practiceOn || standOff() ? 1 : settleWindow(stand.balls)); // v8.3: a settled pair reads the ball a little better, a fresh one a little worse
  S.batStrengths = strengthsFor(S.curBatter, batterStyle(S.curBatter));
  S.strikerRig.setKit(lookFor(S.curBatter.name));
  S.strikerRig.setTraits(traitsFor(S.curBatter.name));
  if (S.curNon) { S.nonRig.setKit(lookFor(S.curNon.name)); S.nonRig.setTraits(traitsFor(S.curNon.name)); }
  bowlerAnim.setKit(lookFor(S.curBowler.name));
  bowlerAnim.setTraits(traitsFor(S.curBowler.name));
  S.bowlerKind = S.curBowler.type === 'spin' ? 'spin' : 'pace';
  S.bowlerAct = actionFor(S.curBowler.name, S.bowlerKind, S.curBowler.bowl);
  const roundNow = roundTheWicket(S.curBowler.name, overIdx); // animation only: which side of the stumps he runs in from
  bowlerAnim.setAction(S.bowlerAct, roundNow);
  const sgn = S.bowlerAct.left ? -1 : 1, relX = (roundNow ? -0.25 : 0.2) * sgn;
  BOWLER_RELEASE.x = relX;
  bowlerStart.set(relX + (dbg.v8off && dbg.v8off.umpire ? (S.bowlerKind === 'pace' ? 0.4 : 0.2) : (S.bowlerKind === 'pace' ? RUN_WIDE_PACE : RUN_WIDE_SPIN)) * sgn, 0, BOWL_Z - (S.bowlerKind === 'pace' ? 7 : 3.4));
  applySetting(S.bowlerKind);
  resetFielders();
  placeRoles();
  umpire.setMode('stand');
  renderCards();
  if (o && S.lastOver !== -1 && prevBowler) S.overRuns = 0;
  if (S.lastBatterName !== null && S.lastBatterName !== S.curBatter.name) S.lastBatterChanged = true; // pacing only (a longer pre-ball ritual): unchanged from before, so ball gaps stay as you accepted them
  const batCard = (b) => batterIntroCard({ name: b.name, bat: b.bat, power: b.power, role: b.role, style: STYLE_LABEL[batterProfile(b).style] });
  for (const b of [S.curBatter, S.curNon]) { // a card for each batter the first time he is at the crease (openers at the start, a new batter after a wicket)
    if (!b || S.introduced.has(b.name)) continue;
    S.introduced.add(b.name);
    if (S.practiceOn) continue;
    if (gfxOn()) showCard(batCard(b));
    else if (S.deliveriesBowled > 0) showLower('New batter', b.name, `BAT ${b.bat} · PWR ${b.power}`);
  }
  if (gfxOn() && S.deliveriesBowled === 0) { // v8.6: the opening bowler gets a card at the start of an innings
    showCard(bowlerIntroCard({ name: S.curBowler.short, type: S.curBowler.type, bowl: S.curBowler.bowl, specialty: giftText(bowlerGifts(S.curBowler)) }));
  }
  if (gfxOn() && S.deliveriesBowled > 0 && S.lastOver !== -1 && S.curBowlerIdx !== prevBowlerIdx && (!stats.bowl.has(S.curBowlerIdx) || stats.bowl.get(S.curBowlerIdx).balls === 0)) { // v8.4: a bowler's first over
    const g = giftText(bowlerGifts(S.curBowler));
    showCard(bowlerIntroCard({ name: S.curBowler.short, type: S.curBowler.type, bowl: S.curBowler.bowl, specialty: g }));
  }
  if (S.deliveriesBowled === 0 && !S.practiceOn) showInningsSplash();
  if (o && !S.practiceOn && !ppOff() && innings.legalBalls > 0 && innings.legalBalls === powerplayOvers(S.match.maxOvers) * innings.ballsPerOver) showLower('Powerplay over', 'Fielders can go back', `the limit of ${PP_OUTSIDE} outside the circle is over`); // v8.3
  S.deliveriesBowled++;
  if (S.deliveriesBowled === 7) hud.controls.classList.add('min');
  S.lastBatterName = S.curBatter.name;
  S.lastOver = overIdx;

  S.ballHeld = null;
  ballMesh.visible = false;
  blob.visible = false;
  bowler.position.copy(bowlerStart);
  S.releaseT = 0;
  S.stepTimer = 0;
  S.ai = null;
  S.freeHitNow = innings.freeHit;
  S.noBallNow = false;
  document.body.classList.toggle('free-hit', S.freeHitNow);
  if (S.freeHitNow) showBanner('FREE HIT', '#ffd23f', 'only a run out can dismiss the batter');
  if (!S.userBatting) { enterAim(); return; } // the user picks pace, line and length, then releases on the meter
  prepareDelivery(null, null);
}

// ---- the user's bowling: choose line and length, then bowl
function enterAim() {
  setState('aim');
  S.stateTime = 0;
  S.aimProf = bowlerProfile(S.curBowler, () => 0.5);
  spreadCur.x = spreadCur.z = -1;
  renderBowlPanel();
  updateAimMarker();
}
function aimStep(kind, dir) {
  if (kind === 'pace') S.aimSel.pace = stepPace(S.aimSel.pace, dir);
  else if (kind === 'line') S.aimSel.line = stepChoice(LINES, S.aimSel.line, dir);
  else if (kind === 'field') { S.fieldChoice = stepList(FIELD_PRESETS, S.fieldChoice, dir); applySetting(S.bowlerKind); resetFielders(); }
  else if (kind === 'spin') S.aimSel.spin = stepList(SPIN_KINDS, S.aimSel.spin, dir);
  else if (kind === 'ball') S.aimSel.ball = stepList(PACE_KINDS, S.aimSel.ball, dir); // v8.1: a pace bowler chooses his delivery too
  else if (kind === 'amount') S.aimSel.amount = stepList(SPIN_AMOUNTS, S.aimSel.amount, dir);
  else S.aimSel.length = stepChoice(LENGTHS, S.aimSel.length, dir);
  sound.ui();
  renderBowlPanel();
  updateAimMarker();
}
function updateAimMarker() {
  const [lo, hi] = LENGTH_RANGE[S.aimSel.length];
  aimMarker.position.set(LINE_X[S.aimSel.line] * batSgn(), 0.04, BAT_Z - (lo + hi) / 2);
}
const meterEl = { dot: null };
S.batHint = null; // v8.1: a hint about the batter at the crease, shown while you choose
// v8.6: the wear level for the next delivery, and the overlay that shows it
function updateWear() {
  const total = (S.cfg && S.cfg.overs ? S.cfg.overs : 0) * 6 * 2;
  S.wearNow = wearOn() ? wearLevel(S.wearBalls, total, S.wearRateNow) : 0;
  wearMesh.material.opacity = Math.min(0.7, S.wearNow * 0.75);
  wearMesh.visible = S.wearNow > 0.03;
  updateFade(fadeProgress());
}
const wearText = (kind) => (S.practiceOn || !wearOn() || S.wearNow < 0.12 ? '' : `Pitch ${wearWord(S.wearNow)}${kind === 'spin' && turnGainPct(S.wearNow) >= 3 ? ` · turn +${turnGainPct(S.wearNow)}%` : ''}`);
function renderBowlPanel() {
  S.batHint = batterHint(S.batStrengths, { spin: S.bowlerKind === 'spin' });
  // v8.1.1: the set-up indicator (three pips: how much the best next ball would gain) and the ground's conditions
  const sm = S.practiceOn ? { pips: 0, text: '' } : setupMeter(histOf(order.striker), S.batStrengths, S.bowlerKind);
  const cl = S.practiceOn ? '' : [conditionLine(venueById(S.loadedVenue), S.cfg.weather, S.bowlerKind), wearText(S.bowlerKind)].filter(Boolean).join(' · ');
  const setupLine = !sm.text && !cl ? '' : `<div class="mlab sub">${cl ? `<span><i class="hint cond">${cl}</i></span>` : '<span></span>'}<span>${sm.text || sm.pips ? `<i class="hint setup" title="How much the best next ball would gain: change length, line or pace after a run of the same">Set-up ${'●'.repeat(sm.pips)}${'○'.repeat(3 - sm.pips)}${sm.text ? ' · ' + sm.text : ''}</i>` : ''}</span></div>`;
  const seg = (list, labels, cur, attr) => list.map((v) => `<button data-${attr}="${v}" class="${v === cur ? 'on' : ''}">${labels[v]}</button>`).join('');
  const grp = (label, keys, body) => `<div class="bp-g"><span>${label} ${keys}</span><div class="seg">${body}</div></div>`;
  hud.bowlpanel.innerHTML =
    `<div class="bp-bar"><div class="bp-grid">` +
    (S.bowlerKind === 'spin'
      ? grp('Flight', '<kbd>Q</kbd><kbd>E</kbd>', seg(PACES, FLIGHT_LABEL, S.aimSel.pace, 'pace')) +
        grp('Ball', '<kbd>Z</kbd>', seg(SPIN_KINDS, SPIN_LABEL, S.aimSel.spin, 'spin')) +
        grp('Spin', '<kbd>X</kbd>', seg(SPIN_AMOUNTS, AMOUNT_LABEL, S.aimSel.amount, 'amt'))
      : grp('Pace', '<kbd>Q</kbd><kbd>E</kbd>', seg(PACES, PACE_LABEL, S.aimSel.pace, 'pace')) +
        grp('Ball', '<kbd>Z</kbd>', seg(PACE_KINDS, PACE_BALL_LABEL, S.aimSel.ball, 'ball')) +
        (S.aimSel.ball === 'stock' ? '' : grp('Move', '<kbd>X</kbd>', seg(SPIN_AMOUNTS, AMOUNT_LABEL, S.aimSel.amount, 'amt')))) +
    grp('Field', '<kbd>F</kbd>', seg(FIELD_PRESETS, FIELD_LABEL, S.fieldChoice, 'field')) +
    grp('Line', '<kbd>A</kbd><kbd>D</kbd>', seg(mirrorsKeys(S.simCam) ? [...LINES].reverse() : LINES, LINE_LABEL, S.aimSel.line, 'line')) +
    grp('Length', '<kbd>S</kbd><kbd>W</kbd>', seg(LENGTHS, LENGTH_LABEL, S.aimSel.length, 'len')) +
    `</div></div>` +
    `<div class="bp-meter"><div class="mtrack"><div id="mGood"></div><div id="mPerfect"></div><div id="mDot"></div></div>` +
    `<div class="mlab"><span><b>${S.curBowler.short}</b> ${S.curBowler.type} · ${S.curBowler.bowl}${giftText(bowlerGifts(S.curBowler)) ? ` · ${giftText(bowlerGifts(S.curBowler))}` : ''} &nbsp;to&nbsp; ${S.curBatter.short}${lefty(S.curBatter) ? ' (LH)' : ''} · ${S.curBatter.bat}${S.batHint ? ` · <i class="hint ${S.batHint.kind}">${S.batHint.text}</i>` : ''}</span><span>press <kbd>Space</kbd> in the zone</span></div>${setupLine}</div>`;
  const L = meterLayout(S.cfg.difficulty);
  const setZone = (id, a, b) => { const el = $(id); el.style.left = `${a * 100}%`; el.style.width = `${(b - a) * 100}%`; };
  setZone('mGood', L.goodFrom, L.goodTo);
  setZone('mPerfect', L.perfectFrom, L.perfectTo);
  meterEl.dot = $('mDot');
}
// The release marker sweeps while you choose; where it is when you press decides your accuracy.
function updateMeter() {
  if (!meterEl.dot || !meterEl.dot.isConnected) meterEl.dot = $('mDot');
  if (!meterEl.dot) return;
  meterEl.dot.style.left = `${meterPos(S.stateTime, meterOf(S.cfg.difficulty).period) * 100}%`;
}
function launchDelivery(posOverride) {
  if (S.state !== 'aim') return;
  const pos = posOverride !== undefined ? posOverride : meterPos(S.stateTime, meterOf(S.cfg.difficulty).period);
  const rel = resolveRelease({ pace: S.aimSel.pace, pos, difficulty: S.cfg.difficulty, rnd: dbg.noBallRnd || rand, legacy: !!(dbg.v8off && dbg.v8off.relcost) });
  const bowlTip = S.practiceOn && coach.enabled ? tipOf(coach.bowl({ grade: rel.grade, length: S.aimSel.length, line: S.aimSel.line, weak: S.batHint })) : '';
  showTiming(rel.label, rel.grade === 'perfect' || rel.grade === 'good' ? 'good' : rel.grade === 'poor' ? 'bad' : '', bowlTip);
  sound.ui(true);
  prepareDelivery({ ...S.aimSel }, rel);
}

// A yorker or bouncer is named for the length the user chose; other balls keep their variation's name.
function nameForChoice(v, len, kind) {
  const special = v.name === 'Yorker' || v.name === 'Bouncer';
  if (len === 'yorker') return special || v.name === 'Good length' ? 'Yorker' : `${v.name} yorker`;
  if (len === 'short' && kind === 'pace') return special || v.name === 'Good length' ? 'Bouncer' : `${v.name} (short)`;
  return special ? 'Good length' : v.name;
}

// Seconds from release until the ball first reaches z (used to time the AI batter's swing).
function timeToZ(z) {
  const b = { ...ball };
  let t = 0;
  for (let i = 0; i < 2400 && b.z < z; i++) { stepBall(b, 1 / 240); t += 1 / 240; }
  return t;
}

// Decide how the AI batter plays this ball and when to start the swing.
S.aiCtx = null;
function planAI() {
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
    quality: S.lastQuality, pressure: S.tracker.value(situation), tune: dbg.aiTune || null,
    profile: S.aiProfileNow = batterProfile(S.curBatter, dbg.noSpread ? null : S.cfg.difficulty), faced: S.tracker.faced,
    field: S.practiceOn || dbg.noGapAI ? null : fielders.map((f) => [f.home.x * batSgn(), f.home.z]),
  });
  S.aiIntentNow = plan.intent;
  S.aiCtx = { left: S.match.maxBalls - innings.legalBalls, need: S.match.isChase ? S.match.target - innings.runs : null, wk: innings.wickets, swing: plan.swing, loft: !!plan.loft, defend: !!plan.defend, intent: +plan.intent.toFixed(2) }; // v8.4 measurement
  const half = CONTACT_HALF * S.windowMul;
  const swingAt = plan.swing ? Math.max(0, timeToZ(CONTACT_Z + Math.min(plan.t, 1) * half) - 0.12) : 0;
  return { plan, swingAt };
}

const base_ = (o) => ({ name: 'Good length', swing: 0, turn: 0, speedMul: 1, length: null, ...o });
// Build the delivery. choice = { line, length } from the user, or null for the AI bowler.
S.lastBatterChanged = false;
const simCamKey = () => (S.simCam === 'broadcast' ? 1 : 0);
// a last over, or a chase that is still close in its closing stages
function isTenseNow() {
  if (!S.match || S.practiceOn) return false;
  const left = S.match.maxBalls - innings.legalBalls;
  if (S.challenge) return left <= 2; // the whole challenge is a last over: hold only its end
  if (left <= innings.ballsPerOver) return true;
  if (!S.match.isChase || left > S.match.maxBalls * 0.3) return false;
  const pr = winProbability({ target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets });
  return pr > 0.3 && pr < 0.7;
}
function prepareDelivery(choice, rel) {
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
    const [lo, hi] = S.variation.length || [prof.lengthMin, prof.lengthMax];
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

function startSwing(p = null) {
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

// ---------------------------------------------------------------- running between the wickets
const runners = { active: false, mode: 'go', tau: 0, n: 3, t: 0, frozen: false, start: [new THREE.Vector3(), new THREE.Vector3()] };
const _p = new THREE.Vector3();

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
const _rs = { pos: new THREE.Vector3(), heading: 0, moving: false };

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

// ---------------------------------------------------------------- results
function finishDelivery(o0) {
  // o: { runs, wicket, extra, text, color, where, how, runOutWho }. v6: a no-ball or free hit cancels any
  // dismissal except a run out, and a no-ball is always an extra.
  const oShown = settleDelivery(o0, { noBall: S.noBallNow, freeHit: S.freeHitNow });
  // In the nets a dismissal is shown and celebrated, but the batter stays and nothing is scored.
  const o = S.practiceOn && oShown.wicket ? { ...oShown, wicket: false, runs: 0, how: null, runOutWho: null, saved: false } : oShown;
  if (oShown.wicket) { const w = oShown.where || { x: ball.x, z: ball.z }; fxTrigger(wicketProfile(oShown.how), w.x, 0.8, w.z); }
  fxr.stopTrail();
  if (S.runLog) { S.runLog.ball(ballRecord(o)); if (!S.replaying) saveRunLog(null); }
  S.resultPending = o;
  S.autoReplayPending = !S.practiceOn && !S.simming && !S.replaying && !dbg.noRender && worthReplaying(o);
  setState('result');
  S.stateTime = 0;

  // scorecard bookkeeping (before the batting order changes)
  const strikerIdx = order.striker;
  let dismissedIdx = strikerIdx;
  if (o.wicket && o.runOutWho) dismissedIdx = order[o.runOutWho];
  stats.record({ batter: strikerIdx, bowler: S.curBowlerIdx, runs: o.runs, extra: o.extra, wicket: !!o.wicket, how: o.how || null, dismissed: dismissedIdx });
  const standBefore = { runs: stand.runs + o.runs, balls: stand.balls + (o.extra === 'wide' || o.extra === 'noball' ? 0 : 1) }, batBefore = stats.batter(strikerIdx).runs - (!o.extra || o.extra === 'noball' ? o.runs : 0); // v8.4: for the broadcast cards
  if (!S.practiceOn && !chartsOff()) { // v8.4: one chart record per ball; the live card shows it while the result is on screen
    S.chartBalls.push(chartRecord({ hand: batSgn() < 0 ? 'L' : 'R', bat: strikerIdx, bowl: S.curBowlerIdx, runs: o.runs, wicket: !!o.wicket, extra: o.extra, hit: !!S.hitInfo && !S.hitInfo.extra, x: ball.x, z: ball.z, px: S.pitchedAt ? S.pitchedAt.x : null, pz: S.pitchedAt ? S.pitchedAt.z : null }));
    if (S.liveCharts && !dbg.noRender) renderLive($('liveChart'), S.chartBalls);
  }
  { // v8.2: a wicket, a big hit, a milestone or a tense moment hold the result a little longer
    const batRuns = !o.extra || o.extra === 'noball' ? o.runs : 0, sc = o.wicket || S.practiceOn ? 0 : stats.batter(strikerIdx).runs;
    const milestone = batRuns > 0 && [50, 100, 150, 200].some((m) => sc - batRuns < m && sc >= m);
    S.resultExtra = S.practiceOn || (dbg.v8off && dbg.v8off.ritual) ? 0 : momentExtra(S.cfg.pace, { wicket: !!o.wicket, runs: o.runs, milestone, tense: isTenseNow() });
  }
  S.overRuns += o.runs + (o.extra === 'wide' || o.extra === 'noball' ? 1 : 0);
  if (S.userBatting && !o.wicket && (!o.extra || o.extra === 'noball') && o.runs >= 2 && o.where) S.userShots.push({ x: o.where.x, z: o.where.z });
  if (S.userBatting && !S.practiceOn && !o.wicket && (!o.extra || o.extra === 'noball') && S.hitInfo && S.hitInfo.shot) shotMem.add(S.hitInfo.shot.type, o.runs, innings.legalBalls, o.where); // v8.26
  let sub = '';
  if (o.saved) {
    sub = `Would have been ${o.savedHow} · ${S.noBallNow ? 'no ball' : 'free hit'}`;
  } else if (o.wicket) {
    const so = stats.batter(dismissedIdx);
    sub = `${S.battingRoster.players[dismissedIdx].short}  ${dismissalText(so.out, S.curBowler.short)}  ·  ${so.runs} (${so.balls})`;
  } else if (!o.extra && o.runs >= 4) {
    const sb = stats.batter(strikerIdx);
    sub = `${S.battingRoster.players[strikerIdx].short}  ${sb.runs} off ${sb.balls}`;
  }
  if (S.practiceOn && oShown.wicket) { showBanner(oShown.text, oShown.color, `${oShown.how || 'out'} · nets, play on`); }
  else showBanner(o.text, o.color, sub);

  // v8.1: when you bowl, a verdict on the ball and why (the landing map already shows where it pitched)
  if (!S.userBatting && !S.practiceOn && !o.saved && S.deliveryNote && S.arrNow) {
    const dr = deliveryRating({ quality: S.lastQuality, len: S.pitchLen, x: S.arrNow.x * batSgn(), move: S.moveNow, grade: S.deliveryNote.grade, landing: S.pitchReportNow, wide: o.extra === 'wide', noBall: S.noBallNow,
      notes: [setupSaid(S.setupNow), (conditionNote(S.condMul, { kind: S.bowlerKind, swing: S.variation.swing, turn: S.variation.turn, move: S.moveNow }) || {}).text] });
    S.lastRating = dr;
    if (o.extra !== 'bye') showTiming(dr.label, dr.tone, dr.why);
  }
  // v7.12: the bowler reacts to how the ball ended (wicket, boundary against him, beaten, dropped catch)
  const bowlReact = reactionFor({ wicket: !!oShown.wicket, runs: o.runs, extra: o.extra, swung: !!S.swing.used, hit: !!S.hitInfo && !S.hitInfo.extra });
  let bowlStyle = null;
  if (bowlReact === 'wicket') { bowlStyle = bowlerWicketStyle({ celebration: traitsFor(S.curBowler.name).celebration, how: oShown.how, last: lastReact.bowl }); lastReact.bowl = [bowlStyle, (lastReact.bowl || [])[0] || null]; }
  bowlerAnim.react(bowlReact, bowlStyle);
  // v8.0.3: a batter beaten or a catch put down: the keeper and the nearest fielders groan
  if (!S.practiceOn && !o.wicket) { const nl = noiseLevel({ beaten: bowlReact === 'miss', edge: !!(S.hitInfo && S.hitInfo.edge) }); if (nl > 0) sound.ooh(nl); } // v8.7
  if ((bowlReact === 'miss' || bowlReact === 'drop') && !S.practiceOn) {
    const dist = allFielders.map((f) => (f.anim.mode === 'ready' || f.anim.mode === 'crouch' ? Math.hypot(f.mesh.position.x, f.mesh.position.z - BAT_Z) : 99));
    for (const i of groanCrew(dist, { chance: bowlReact === 'drop' ? 0.8 : 0.5 })) { const k = groanKind(), fi = allFielders[i]; fi.anim.setMode(k); }
  }

  // v7.11: the batter who was dismissed reacts and walks off; one who passes 50 or 100 salutes the stands
  const scorerRig = S.strikerRig;
  const dismissedRig = o.wicket ? (o.runOutWho === 'nonStriker' ? S.nonRig : S.strikerRig) : null;
  if (dismissedRig && !S.practiceOn) {
    const r = dismissedRig.root;
    r.rotation.y = r.position.z > 0 ? Math.PI : 0;
    const sb = stats.batter(dismissedIdx);
    const rr = S.match.isChase ? S.match.chase({ runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls }).reqRate : 0;
    const bMood = batterMood({ how: o.how, runs: sb.runs, balls: sb.balls, chasing: S.match.isChase, rr: Number.isFinite(rr) ? rr : 0, last: lastReact.mood });
    lastReact.mood = bMood;
    dismissedRig.startOut(o.how, { x: -1, z: 0 }, { mood: bMood, walk: walkStyle(bMood, sb.runs) });
  } else if (!o.wicket && !S.practiceOn) {
    const batRuns = !o.extra || o.extra === 'noball' ? o.runs : 0;
    const sc = stats.batter(strikerIdx).runs;
    if (batRuns > 0 && [50, 100, 150, 200].some((m) => sc - batRuns < m && sc >= m)) {
      scorerRig.root.rotation.y = 0;
      scorerRig.setMode('milestone');
    }
  }

  // batting-order bookkeeping
  if (o.wicket) {
    if (o.runOutWho) {
      const idx = order[o.runOutWho];
      order.runs(o.runs);
      if (o.runs % 2 === 1) swapRigs();
      order.wicket(order.striker === idx ? 'striker' : 'nonStriker');
    } else {
      order.wicket('striker');
    }
  } else if (!o.extra || o.extra === 'noball' || o.extra === 'bye' || o.extra === 'legbye') {
    order.runs(o.runs);
    if (o.runs % 2 === 1) swapRigs();
  }
  const r0 = innings.runs, lb0 = innings.legalBalls, w0 = innings.wickets;
  const entry = innings.recordBall({ runs: o.runs, wicket: o.wicket, extra: o.extra, how: o.how || null });
  entry.yorker = lengthBand(S.pitchLen) === 'yorker'; // v8.17: for the yorker challenge (only legal balls are counted)
  if (!S.practiceOn) { // v8.3: the stand (the pair at the crease for this ball; curBatter and curNon are not changed until the next ball)
    const ms = stand.ball({ runs: innings.runs - r0, legal: innings.legalBalls > lb0, wicket: innings.wickets > w0, pair: [S.curBatter ? S.curBatter.name : '', S.curNon ? S.curNon.name : ''] });
    if (ms && !standOff()) showLower('Partnership', `${ms} stand`, `${S.curBatter ? S.curBatter.name : ''} and ${S.curNon ? S.curNon.name : ''}`);
  }
  if (gfxOn()) { // v8.4: wicket, milestone and hat-trick cards (between balls; the strip queues them)
    const legal = o.extra !== 'wide' && o.extra !== 'noball';
    const credit = !!o.wicket && o.how !== 'run out';
    const htRun = hatTrick.ball({ bowler: S.curBowlerIdx, legal, credit });
    const bst = stats.bowler(S.curBowlerIdx);
    if (o.wicket) {
      const so = stats.batter(dismissedIdx);
      showCard(wicketCard({ score: innings.runs, wickets: innings.wickets, name: S.battingRoster.players[dismissedIdx].short, runs: so.runs, balls: so.balls, fours: so.fours, sixes: so.sixes,
        how: dismissalText(so.out, S.curBowler.short), stand: standBefore, overs: innings.oversText }));
    } else if (batMilestone(batBefore, stats.batter(strikerIdx).runs)) {
      const sb = stats.batter(strikerIdx);
      showCard(batMilestoneCard({ m: batMilestone(batBefore, sb.runs), name: S.battingRoster.players[strikerIdx].short, runs: sb.runs, balls: sb.balls, fours: sb.fours, sixes: sb.sixes, team: S.battingTeam.id }));
    }
    if (credit && htRun >= 3) showCard(hatTrickCard({ name: S.curBowler.short }));
    else if (credit && bowlMilestone(bst.wickets - 1, bst.wickets)) showCard(bowlMilestoneCard({ m: bowlMilestone(bst.wickets - 1, bst.wickets), name: S.curBowler.short, wickets: bst.wickets, runs: bst.runs, balls: bst.balls, overs: oversFromBalls(bst.balls) }));
  }
  if (commentaryOn()) { // v8.7: one line for the moments worth it
    const bst2 = stats.bowler(S.curBowlerIdx), credit2 = !!o.wicket && o.how !== 'run out';
    const bm = credit2 ? bowlMilestone(bst2.wickets - 1, bst2.wickets) : 0, sbat = stats.batter(strikerIdx);
    say(ballLine({ runs: o.runs, wicket: !!o.wicket, how: o.how, extra: o.extra, saved: !!o.saved, noBall: S.noBallNow, batter: S.battingRoster.players[o.wicket ? dismissedIdx : strikerIdx].short, bowler: S.curBowler.short,
      seed: innings.legalBalls + innings.runs, milestone: !o.wicket ? batMilestone(batBefore, sbat.runs) : 0, bowlMilestone: bm, hatTrick: credit2 && hatTrick.run.get(S.curBowlerIdx) >= 3,
      score: { runs: innings.runs, wickets: innings.wickets } }));
  }
  if (!S.practiceOn) { // v8.7: milestones: applause for a fifty or hundred, a swell for a hat-trick or a wicket haul
    const ours = S.userBatting, bb = !o.wicket ? batMilestone(batBefore, stats.batter(strikerIdx).runs) : 0;
    const bst3 = stats.bowler(S.curBowlerIdx), cr3 = !!o.wicket && o.how !== 'run out';
    const lv = Math.max(milestoneLevel(bb, ours), bowlerMilestoneLevel({ m: cr3 ? bowlMilestone(bst3.wickets - 1, bst3.wickets) : 0, hatTrick: cr3 && hatTrick.run.get(S.curBowlerIdx) >= 3 }, !ours));
    if (lv > 0) setTimeout(() => { sound.cheer(lv); sound.clap?.(24, 3); }, 700);
  }
  S.tracker.record({ runs: o.runs, wicket: o.wicket, extra: o.extra, quality: S.lastQuality });
  if (o.extra !== 'wide' && S.setupNow.rec && !S.practiceOn) histOf(strikerIdx).push(S.setupNow.rec); // v8.1.1: he has now faced it
  dbg.log.push({ ctx: !S.userBatting && !S.practiceOn ? S.aiCtx : null, text: o.text, runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, variation: S.variation && S.variation.name,
    shot: S.hitInfo && S.hitInfo.shot ? S.hitInfo.shot.type : null, went: S.hitInfo ? S.hitInfo.went : null, ft: S.hitInfo ? +S.hitInfo.time.toFixed(2) : null,
    res: S.plan ? { a: S.plan.res.attempted, s: S.plan.res.safe, ro: S.plan.res.runOut, tb: !!S.plan.res.turned, arr: +(S.plan.res.arrive || 0).toFixed(2) } : null });
  renderScore();
  if (!(runners.active && runners.mode === 'plan' && !o.wicket)) abortRunners();
  else runners.active = false; // completed runs: nothing to walk back
  if (S.hitInfo && S.hitInfo.chaser.anim.mode === 'run') S.hitInfo.chaser.anim.setMode('ready');
  react(oShown);
  if (simReached(S.simming, innings.legalBalls)) stopSim();
}

// v8.2: fielders (and sometimes the batter) react to a boundary, each in his own way and a moment apart (visual only)
function boundaryReactions(runs) {
  if (S.practiceOn) return;
  for (const f of allFielders) {
    if (f.anim.mode === 'catch' || f.anim.mode === 'dive') continue;
    const close = Math.hypot(f.mesh.position.x, f.mesh.position.z - BAT_Z) < 9;
    const m = fielderBoundaryMode({ runs, close, role: f.role, last: lastReact.fb });
    if (!m) continue;
    lastReact.fb = m;
    simAfter(() => { if (S.state === 'result' && ['ready', 'crouch', 'run'].includes(f.anim.mode)) f.anim.setMode(m); }, reactDelay(close) * 1000 + 250);
  }
  if (batterBoundaryReaction({ runs }) && !S.strikerRig.mode.startsWith('out')) { S.strikerRig.root.rotation.y = 0; S.strikerRig.setMode('milestone'); }
}

function react(o) {
  const where = o.where || { x: ball.x, z: ball.z };
  if (o.wicket) {
    { const wr = wicketReaction(S.userBatting); if (wr.groan) sound.groan(); else { sound.gasp(); setTimeout(() => sound.cheer(wr.roar), 350); } } // v8.7: the crowd is on the user's side
    mood.hit('wicket');
    S.stadium.celebrate('wicket', where);
    umpire.setMode('out');
    // v8.0.3: not everyone does the same thing: the appeal first for lbw and stumpings, then a mix of cheers, fist pumps and
    // applause; close fielders and the keeper are livelier
    const appealed = o.how === 'lbw' || o.how === 'stumped';
    for (const f of allFielders) {
      if (f.anim.mode === 'catch' || f.anim.mode === 'keeperTake' || f.anim.mode === 'bails') continue;
      const close = Math.hypot(f.mesh.position.x, f.mesh.position.z - BAT_Z) < 9;
      const m = fielderWicketMode({ how: o.how, role: f.role, close, appealed, last: lastReact.field });
      lastReact.field = m === 'appeal' ? lastReact.field : m;
      // v8.2: each celebrates his own way this time, and not all at the same instant
      f.anim.setCheer(cheerVariant({ own: f.anim.ownCheer(), last: lastReact.cheer }));
      lastReact.cheer = f.anim.cheerNow ? f.anim.cheerNow() : null;
      const delay = appealed ? 0 : reactDelay(close);
      if (delay < 0.12) f.anim.setMode(m); else simAfter(() => { if (S.state === 'result' || S.state === 'outro' || S.state === 'finished') f.anim.setMode(m); }, delay * 1000);
    }
    if (o.how === 'caught behind' || o.how === 'lbw') keeper.anim.setMode('appeal');
  } else if (o.runs === 6 || o.runs === 4) {
    boundaryReactions(o.runs);
    if (o.runs === 6) {
    sound.cheer(boundaryLevel(6, S.userBatting));
    mood.hit('six');
    S.stadium.celebrate('six', where);
    umpire.setMode('six');
    } else {
    sound.cheer(boundaryLevel(4, S.userBatting));
    mood.hit('four');
    S.stadium.celebrate('four', where);
    umpire.setMode('four');
    }
  } else if (o.runs > 0) {
    sound.clap(5 + o.runs * 3, 0.8);
    S.stadium.excite(0.25, 1.5);
    mood.hit('runs');
  }
  if (innings.isComplete) { S.stadium.excite(0.8, 3); mood.hit('innings'); }
}

function describeRuns(r) {
  if (r === 0) return { text: 'DOT BALL', color: '#cfd8dc' };
  if (r === 4) return { text: 'FOUR!', color: '#5ff0a0' };
  if (r === 6) return { text: 'SIX!', color: '#ffd23f' };
  return { text: r === 1 ? '1 RUN' : `${r} RUNS`, color: '#fff' };
}

// ---------------------------------------------------------------- per-step logic
const PAD_Z = BAT_Z - 0.4;
const RED = '#ff6b5e';

const HUD_LENGTH = { yorker: 'Yorker', full: 'Full', good: 'Good length', length: 'Back of a length', short: 'Short' };
function onFirstBounce() {
  // a stock ball is named 'Good length' by default: say where it really pitched (v8.7.1)
  // (same bands as the batting hints, so the label never disagrees with the advice)
  const dName = S.variation.name === 'Good length' && lengthBand(S.pitchLen) ? HUD_LENGTH[lengthBand(S.pitchLen)] : S.variation.name;
  hud.delivery.textContent = `${dName} · ${displayKmh(S.ballSpeed)} km/h${S.pitchReportNow ? ` · ${S.pitchReportNow.label}` : ''}`;
  hud.delivery.classList.add('show');
}

function physicsStep(dt) {
  const prev = { x: ball.x, y: ball.y, z: ball.z };
  const wasOnPitch = ball.onPitch;
  if (S.state === 'bowling' && ++S.trackN % 5 === 0) trackPts.push([ball.x, ball.y, ball.z]);
  if (stepBall(ball, dt)) {
    if (S.state === 'bowling' && ball.bounces === 1) S.trackBounce = [ball.x, Math.max(0.03, ball.y), ball.z];
    sound.bounce(Math.min(1, 0.35 + Math.abs(ball.vy) / 8));
    if (wasOnPitch && S.state === 'bowling') onPitchBounce();
    if (ball.bounces === 1 && S.state === 'bowling') onFirstBounce();
  }

  if (S.state === 'bowling') {
    // AI batter: the shot is planned with a timing error; contact happens when the ball reaches that point.
    if (S.swing.ai && !S.swing.hitDone && S.ai && S.ai.plan.swing && S.ai.plan.t <= 1 && S.swing.t >= 0.02) {
      const half = CONTACT_HALF * S.windowMul;
      const cz = CONTACT_Z - S.swing.advanceDist;
      if (ball.z >= cz + Math.max(-1, S.ai.plan.t) * half && ball.z < cz + half + 0.5
        && ball.y > 0.12 && ball.y < 2.0 && Math.abs(ball.x) < 1.4) {
        S.swing.hitDone = true;
        registerHit(Math.max(-1, S.ai.plan.t));
        return;
      }
    }
    // Swing contact test (better batters have a wider hitting window; stepping out moves it forward).
    // v6.5: judged once, when the swing reaches its impact pose (SWING_CONTACT), so timing error is symmetric.
    if (S.swing.active && !S.swing.hitDone && !S.swing.ai && !S.swing.judged) {
      S.swing.pt += dt;
      if (S.swing.pt >= SWING_CONTACT) {
        S.swing.judged = true;
        const half = CONTACT_HALF * S.windowMul;
        const contactZ = CONTACT_Z - S.swing.advanceDist;
        const as = batAssist();
        const ct = contactTiming({ dz: ball.z - contactZ, half, accept: as.accept, forgive: as.forgive, grade: as.grade });
        if (!ct.hit && !(dbg.v8off && dbg.v8off.mistime)) S.strikerRig.setFlaw(flawFor({ t: Math.sign(ct.x || 0.001), miss: true })); // v8.2: beaten: off balance, a look round at the keeper
        if (ct.hit && ball.y > 0.12 && ball.y < 2.0 && Math.abs(ball.x) < 1.4) {
          S.swing.hitDone = true;
          registerHit(ct.t, contactMs(ball.z - contactZ, ball.vz));
          return;
        }
      }
    }

    // Pad strike: the ball reaches the batter's legs before the stumps
    if (!S.padDone && prev.z < PAD_Z && ball.z >= PAD_Z) {
      S.padDone = true;
      const f = (PAD_Z - prev.z) / (ball.z - prev.z);
      const px = prev.x + (ball.x - prev.x) * f;
      const py = prev.y + (ball.y - prev.y) * f;
      if (hitsPad(px, py)) {
        const dz = (BAT_Z - PAD_Z) / Math.max(1, ball.vz);
        const proj = { pitchX: ball.bounces > 0 ? ball.pitchX : px, projX: px + ball.vx * dz, projY: py + ball.vy * dz };
        const d = lbwDecision(proj);
        sound.bounce(0.9);
        ball.vz *= 0.1; ball.vx = -0.5; ball.vy = 1;
        const where = { x: 0, z: BAT_Z };
        const padOut = () => finishDelivery({ runs: 0, wicket: true, how: 'lbw', text: 'OUT! LBW', color: RED, where });
        const padNotOut = () => {
          showTiming(`Not out · ${d.reason}`);
          if (byeRunning()) { // v8.18
            if (legByeRuns({ swung: S.swing.used, noBall: S.noBallNow })) startExtra('legbye', legByeDeflection({ hand: batSgn(), rnd: dbg.byeRnd || rand }));
            else finishDelivery({ runs: 0, wicket: false, extra: null, text: 'PAD! NOT OUT', color: '#cfd8dc', where });
            return;
          }
          const lb = legByeOutcome({ swung: S.swing.used, noBall: S.noBallNow, rnd: dbg.byeRnd || rand });
          if (lb.runs > 0) finishDelivery({ runs: lb.runs, wicket: false, extra: 'legbye', text: extraText('legbye', lb.runs), color: '#ffd23f', where });
          else finishDelivery({ runs: 0, wicket: false, extra: null, text: 'PAD! NOT OUT', color: '#cfd8dc', where });
        };
        if (drsOn()) { // v8.4: a fallible umpire (he sees the ball through noise), and a review can overturn him
          const track = trackLbw(proj), onField = umpireLbw(proj, rand);
          const impactPt = [px, py, PAD_Z];
          beginReview({ kind: 'lbw', onFieldOut: onField, track, data: trackData({ pts: trackPts.slice(), bounce: S.trackBounce, impactPt, projX: proj.projX, projY: proj.projY }), done: (out) => (out ? padOut() : padNotOut()) });
        } else if (d.out) padOut();
        else padNotOut();
        return;
      }
    }

    // Ball has passed the batter's stump plane without being hit
    if (prev.z < BAT_Z && ball.z >= BAT_Z) {
      const f = (BAT_Z - prev.z) / (ball.z - prev.z);
      const cx = prev.x + (ball.x - prev.x) * f;
      const cy = prev.y + (ball.y - prev.y) * f;
      const where = { x: 0, z: BAT_Z };
      if (S.swing.used && !S.swing.hitDone && S.swing.ai && !(dbg.v8off && dbg.v8off.mistime)) S.strikerRig.setFlaw(flawFor({ t: S.ai && S.ai.plan.t < 0 ? -0.5 : 0.5, miss: true })); // v8.2
      if (S.swing.used && !S.swing.hitDone && !S.swing.ai && S.userBatting) showMiss(cx, cy);
      if (Math.abs(cx) < STUMP_HALF_WIDTH + BALL_R * 0.6 && cy < STUMP_HEIGHT) {
        knockStumps(nearStumps, 1);
        finishDelivery({ runs: 0, wicket: true, extra: null, how: 'bowled', text: 'BOWLED!', color: RED, where });
      } else {
        // the keeper collects it (and may stump a batter who has stepped out)
        S.passInfo = { wide: Math.abs(cx) > WIDE_LINE, where, cx };
        setState('pass');
        S.stateTime = 0;
      }
    }
  } else if (S.state === 'pass') {
    stepPass(dt);
  } else if (S.state === 'hit') {
    stepFielding(dt);
  }
}

// v8.18: a bye or leg bye is a ball in play: fielders chase it and the batters run, with no catches to be had.
const byeRunning = () => !S.practiceOn && !(dbg.v8off && dbg.v8off.byerun);
function startExtra(kind, vel) {
  [ball.vx, ball.vy, ball.vz] = vel;
  ball.bounces = Math.max(1, ball.bounces); ball.onPitch = false; ball.ax = 0; ball.turn = 0; // nothing more off the pitch
  S.passInfo = null;
  fxr.clearTrail();
  const skip = kind === 'bye' ? keeper : null; // he has just missed it
  const pool = allFielders.filter((f) => f !== skip);
  for (const f of allFielders) f.vNow = 0;
  const meet = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces }, pool.map((f) => [f.mesh.position.x, f.mesh.position.z]));
  const far = (f) => Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
  const land = predictLanding(ball);
  S.hitInfo = {
    time: 0, chaser: meet ? pool[meet.index] : [...pool].sort((a, b) => far(a) - far(b))[0], meet: null, landing: meet ? { x: meet.x, z: meet.z } : land, mishit: false, edge: false, shot: null,
    rolled: new Set(), near: new Map(), dived: false, dive: null, went: false, six: false, behind: ball.vz > 0, extra: kind, skip,
  };
  setState('hit');
  S.stateTime = 0;
}
// What a fielded ball scored: off the bat, or as byes or leg byes.
function runResult(runs) {
  const extra = (S.hitInfo && S.hitInfo.extra) || null;
  if (!extra) return { runs, extra, ...describeRuns(runs) };
  if (runs <= 0) return { runs: 0, extra: null, text: extra === 'legbye' ? 'PAD! NOT OUT' : 'DOT BALL', color: '#cfd8dc' };
  return { runs, extra, text: extraText(extra, runs), color: '#ffd23f' };
}

// A swing that found nothing: how early or late, and what suited the ball. cx / cy: the ball as it passes the stumps.
function showMiss(cx, cy) {
  const hand = batSgn(), relX = (cx - S.strikerRig.root.position.x) * hand, spin = S.bowlerKind === 'spin';
  const mc = missCall({ zAtStart: S.swing.zStart, vz: S.swing.vzStart, contactZ: CONTACT_Z - S.swing.advanceDist });
  const mw = explainShot({ band: S.swing.band, foot: S.swing.foot, fit: S.swing.fit, skill: S.swing.skill, timingKind: mc.side < 0 ? 'early' : 'late' });
  const tip = S.practiceOn && coach.enabled ? tipOf(coach.bat({ missSide: mc.side, pitchLen: S.pitchLen, aim: S.swing.aim * hand, ballX: relX, fit: S.swing.fit, spin, defend: S.swing.defend, loft: S.swing.loft })) : '';
  showTiming(`Missed · ${mc.label}`, 'bad', joinWhy(mw && mw.tone === 'bad' ? mw.text : '', tip), suitedText(suitedShots({ pitchLen: S.pitchLen, ballY: cy, ballX: relX, spin }), hand));
}

function updateCue() {
  const show = S.userBatting && S.state === 'bowling' && !S.swing.hitDone && ball.z < BAT_Z;
  hud.cue.classList.toggle('show', !!show);
  if (!show) return;
  const half = CONTACT_HALF * S.windowMul;
  const as = batAssist();
  // v6.6.2: the dot shows where the ball will be when the bat reaches it (the swing takes SWING_CONTACT), so pressing
  // as the dot reaches the gold is the right moment; before it showed the ball now, which made that press late.
  const c = cueLayout({ ballZ: ball.z + ball.vz * SWING_CONTACT, contactZ: CONTACT_Z - S.swing.advanceDist, half, accept: as.accept });
  hud.cueZone.style.left = `${c.zoneFrom * 100}%`;
  hud.cueZone.style.width = `${(c.zoneTo - c.zoneFrom) * 100}%`;
  hud.cuePerfect.style.left = `${c.perfectFrom * 100}%`;
  hud.cuePerfect.style.width = `${(c.perfectTo - c.perfectFrom) * 100}%`;
  hud.cueDot.style.left = `${c.dot * 100}%`;
  hud.cue.classList.toggle('inzone', c.dot >= c.zoneFrom && c.dot <= c.zoneTo);
}

// v8.18: he used to slide sideways in his crouch after the ball. Now he reaches for a near one, takes one long step to a wider
// one and dives for the widest (looks only: the sim reads his z, not his x).
function keeperTakePlan(kz) {
  const time = Math.max(0, kz - 0.5 - ball.z) / Math.max(1, ball.vz);
  const atX = ball.x + ball.vx * time;
  const gap = atX - keeper.mesh.position.x, wide = Math.abs(gap);
  const kind = wide <= 0.6 ? 'reach' : wide <= 1.6 ? 'step' : 'dive';
  const move = kind === 'reach' ? 0 : Math.sign(gap) * (wide - (kind === 'step' ? 0.5 : 0.9));
  return { kind, atX, from: keeper.mesh.position.x, move, t: 0, time: Math.max(kind === 'dive' ? 0.25 : 0.18, time) };
}
function stepPass(dt) {
  const kz = keeper.mesh.position.z;
  const take = S.passInfo.take || (S.passInfo.take = keeperTakePlan(kz));
  take.t += dt;
  const u = smooth01(take.t / take.time), side = latOf(keeper, take.atX, kz);
  keeper.mesh.position.x = take.from + take.move * u;
  if (take.kind === 'dive') {
    if (keeper.anim.mode !== 'dive') { keeper.anim.setDive(ball.y, side, false, (Math.abs(take.atX - take.from) - 1) / 1.2); keeper.anim.setMode('dive'); }
  } else if (take.kind === 'step' || ball.z > kz - 4) { // v7.10: the take follows the ball's height and side
    keeper.anim.setStep(take.kind === 'step' ? Math.sign(side) * u : 0);
    keeper.anim.setCatch(ball.y, latOf(keeper, ball.x, ball.z));
    if (keeper.anim.mode !== 'keeperTake') keeper.anim.setMode('keeperTake');
  }
  if (ball.z >= kz - 0.5 || ball.z > BAT_Z + 30) {
    const arriving = [ball.vx, ball.vy, ball.vz];
    ball.vx = ball.vy = ball.vz = 0;
    keeper.mesh.position.x = take.from + take.move;
    ball.x = keeper.mesh.position.x + Math.max(-0.5, Math.min(0.5, take.atX - keeper.mesh.position.x)); ball.y = 0.95; ball.z = kz - 0.5;
    sound.bounce(0.5);
    holdBall(keeper);
    const close = drsOn() && S.swing.used && !S.swing.hitDone && !S.passInfo.wide && Math.abs(S.passInfo.cx - S.strikerRig.root.position.x) <= FALSE_REACH;
    if (close && umpireEdge({ edge: false, close: true }, rand)) { // v8.4: a close miss the umpire mistakes for a nick; the batter can review
      if (take.kind !== 'dive') keeper.anim.setMode('keeperTake');
      beginReview({ kind: 'edge', onFieldOut: true, track: trackEdge({ edge: false }), done: (out) => (out
        ? finishDelivery({ runs: 0, wicket: true, extra: null, how: 'caught behind', text: 'CAUGHT BEHIND!', color: RED, where: S.passInfo.where })
        : finishDelivery({ runs: 0, wicket: false, extra: null, text: 'MISSED!', color: '#cfd8dc', where: S.passInfo.where })) });
      return;
    }
    const sd = stumpingDecision({ batterZ: S.strikerRig.root.position.z, keeperSkill: keeper.skill, rnd: rand, factor: dbg.v8off && dbg.v8off.keeper ? 1 : stumpFactor(S.keeperStanceNow) });
    if (sd.out) {
      keeper.anim.setMode('bails');
      knockStumps(nearStumps, 1);
      finishDelivery({ runs: 0, wicket: true, extra: S.passInfo.wide ? 'wide' : null, how: 'stumped', text: 'STUMPED!', color: RED, where: S.passInfo.where });
    } else if (S.passInfo.wide) {
      finishDelivery({ runs: 0, wicket: false, extra: 'wide', text: 'WIDE', color: '#ffd23f', where: S.passInfo.where });
    } else {
      const bye = byeOutcome({ cx: S.passInfo.cx, speed: S.ballSpeed, keeperSkill: keeper.skill, noBall: S.noBallNow, rnd: dbg.byeRnd || rand, factor: dbg.v8off && dbg.v8off.keeper ? 1 : byeFactor(S.keeperStanceNow) });
      if (bye.runs > 0) {
        showTiming('Keeper misses it', 'bad');
        S.ballHeld = null;
        if (byeRunning()) { // v8.18: it goes on behind him and is chased
          const vel = byeDeflection({ vel: arriving, cx: S.passInfo.cx, rnd: dbg.byeRnd || rand });
          ball.z = kz + 0.4; ball.y = 0.6;
          keeper.anim.setMode('fumble');
          startExtra('bye', vel);
        } else finishDelivery({ runs: bye.runs, wicket: false, extra: 'bye', text: extraText('bye', bye.runs), color: '#ffd23f', where: S.passInfo.where });
      } else {
        const o = describeRuns(0);
        finishDelivery({ runs: 0, wicket: false, extra: null, text: S.swing.used ? 'MISSED!' : o.text, color: o.color, where: S.passInfo.where });
      }
    }
  }
}

// ---------------------------------------------------------------- v8.4: decision review (DRS)
// beginReview({ kind: 'lbw' | 'edge', onFieldOut, track, data, done(out) }) is called where an lbw or edge decision is made. It either finishes
// at once (no review available or wanted) or holds the ball in the 'review' state: the on-field call, the user's window to press R (or
// the AI's choice), the tracking or edge trace, the verdict, and then done(finalOut) commits the outcome as before.
function drsWho(side) { return side === 'bat' ? (S.userBatting ? 'You' : S.battingTeam.name) : (S.userBatting ? S.fieldingTeam.name : 'You'); }
function beginReview(r) {
  sound.ooh(noiseLevel({ review: true })); // v8.7
  const side = r.onFieldOut ? 'bat' : 'field';
  const userSide = (side === 'bat') === S.userBatting;
  const left = S.drsLeft[side];
  const left_ = S.match.maxBalls - innings.legalBalls;
  const urgency = Math.max(innings.wickets >= S.match.maxWickets - 2 ? 0.6 : 0, left_ <= innings.ballsPerOver * 2 ? 1 : 0, S.match.isChase && S.match.target - innings.runs > left_ * 1.5 ? 0.6 : 0);
  let wants = false;
  if (left > 0) wants = userSide && !S.simming ? offerReview({ onFieldOut: r.onFieldOut, track: r.track }) : aiReviews({ onFieldOut: r.onFieldOut, track: r.track, left, difficulty: S.cfg.difficulty, urgency }, rand);
  if (!wants) { r.done(r.onFieldOut); return; }
  if (S.simming) { // v8.20: no review screen; the decision is settled at once
    const res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
    if (!res.keeps) S.drsLeft[side] = Math.max(0, S.drsLeft[side] - 1);
    renderDrsInfo(); r.done(res.out); return;
  }
  const trace = r.kind === 'edge' ? edgeTrace(!!r.track.edge, 1 + innings.legalBalls * 7 + innings.runs) : null;
  S.drsRun = { ...r, side, userSide, who: drsWho(side), phase: 'call', t: 0, promptLeft: DRS_T.prompt, trace, trackData: r.data, res: null, verdict: null, reduced: S.cfg.motion === 'reduced' };
  setState('review'); S.stateTime = 0;
  showDrs(); drawDrs({ ...S.drsRun, userCan: userSide }, 0);
  logDrs('begin');
}
function logDrs(what, extra) { (dbg.drsLog = dbg.drsLog || []).push({ what, kind: S.drsRun && S.drsRun.kind, side: S.drsRun && S.drsRun.side, onField: S.drsRun && S.drsRun.onFieldOut, truth: S.drsRun && S.drsRun.track.truthOut, ...extra }); }
function drsFinish(out) {
  const r = S.drsRun; S.drsRun = null; hideDrs();
  setState('bowling'); // finishDelivery sets 'result'; this only needs to be a state that is not 'review'
  renderDrsInfo();
  r.done(out);
}
function drsStartAnalyse() {
  const r = S.drsRun;
  r.res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
  r.verdict = verdictText({ onFieldOut: r.onFieldOut, res: r.res, kind: r.kind });
  if (!r.res.keeps) S.drsLeft[r.side] = Math.max(0, S.drsLeft[r.side] - 1);
  r.phase = 'analyse'; r.t = 0; S.stateTime = 0;
  renderDrsInfo(); logDrs('review', { result: r.res.result, umpiresCall: r.res.umpiresCall });
}
function stepReview(dt) {
  const r = S.drsRun; if (!r) { setState('result'); return; }
  r.t += dt;
  if (r.phase === 'call') {
    if (r.t >= DRS_T.call * (r.reduced ? 0.5 : 1)) { if (r.userSide) { r.phase = 'prompt'; r.t = 0; r.promptLeft = DRS_T.prompt; } else drsStartAnalyse(); }
  } else if (r.phase === 'prompt') {
    r.promptLeft = DRS_T.prompt - r.t;
    if (r.promptLeft <= 0) { logDrs('accept'); drsFinish(r.onFieldOut); return; }
  } else if (r.phase === 'analyse') {
    const k = r.reduced ? 0.55 : 1, end = DRS_T[r.kind === 'edge' ? 'edge' : 'lbw'].end * k;
    if (r.t >= end) { drsFinish(r.res.out); return; }
  }
  drawDrs({ ...r, userCan: r.userSide }, r.phase === 'analyse' ? r.t / (r.reduced ? 0.55 : 1) : r.t);
}
// R in the prompt asks for a review; Space accepts the call, or skips ahead in the replay
function drsKey(k) {
  const r = S.drsRun; if (!r || S.state !== 'review') return false;
  if (r.phase === 'prompt' && k === 'r') { drsStartAnalyse(); return true; }
  return false;
}
function drsPress() {
  const r = S.drsRun; if (!r) return;
  if (r.phase === 'prompt') { logDrs('accept'); drsFinish(r.onFieldOut); }
  else if (r.phase === 'analyse') { r.t = Math.max(r.t, DRS_T[r.kind === 'edge' ? 'edge' : 'lbw'].end * (r.reduced ? 0.55 : 1) - 1.2); }
}

const AI_PLACE_SD = { easy: 9, medium: 7, hard: 5 }; // v8.23: degrees of placement error for AI shots (see computeShot)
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

// v7.10: sideways offset (m, + = the fielder's left) of a world point from where he stands and faces; animation only
const latOf = (f, x, z) => { const h = f.mesh.rotation.y; return (x - f.mesh.position.x) * Math.cos(h) - (z - f.mesh.position.z) * Math.sin(h); };

// v7.2: a sharper fielder gets going sooner (0.2 s for the best, 0.3 s for the worst); no randomness, so replays hold
const fielderReaction = (f) => FIELDER_REACTION + 0.05 - 0.1 * Math.min(1, Math.max(0, f.skill || 0.5));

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

// The ball is fielded: decide what the batters do and whether a throw beats them.
const gatherOff = () => !!(dbg.v8off && dbg.v8off.gather);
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

// v8.20: somebody takes the throw at the stumps (src/fielding/cover.js). Visual only: they set off after the ball is fielded, when
// the run is already decided. If they are late the ball reaches the stumps as before and they gather it on arrival.
S.cover = null;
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
const shadowCam = new THREE.Vector3(38, 13, 40);
S.hitCamT = 0, S.wideCut = false, S.wideCutWas = false, S.camHfov = 72, S.wantHfov = 72, S.bcPosInit = false;
const bcPos = new THREE.Vector3(), bcLook = new THREE.Vector3();
const visualCam = () => (S.replaying ? 'broadcast' : S.camMode);
function setCamera(m, { log = true } = {}) {
  S.camMode = normalizeCamera(m);
  try { window.localStorage.setItem('cricket-camera', S.camMode); } catch {}
  if (!S.replaying) { S.simCam = S.camMode; if (log) logInput('cam', S.camMode); }
  try { updateButtons(); } catch {}
}
const camTarget = new THREE.Vector3(38, 13, 40);
const camLook = new THREE.Vector3(0, 1, 0);
S.sixLift = 0; // v8.14: 0..1, how far the drawn Classic camera has risen into its six shot
const sixPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();

S.botOff = null;
function autoPlay() {
  if (S.state === 'pick') { // test bot choosing a bowler
    const av = S.pickOpts.filter((x) => x.available);
    pickSet(av[Math.floor(S.botRand() * av.length)].idx, true);
    return;
  }
  if (S.state === 'aim') { // test bot bowling for the user
    S.aimSel.pace = PACES[Math.floor(S.botRand() * 3)];
    S.aimSel.spin = SPIN_KINDS[Math.floor(S.botRand() * 3)]; S.aimSel.amount = SPIN_AMOUNTS[Math.floor(S.botRand() * 3)];
    S.aimSel.line = LINES[Math.floor(S.botRand() * 3)];
    S.aimSel.length = LENGTHS[Math.floor(S.botRand() * 4)];
    S.aimSel.ball = PACE_KINDS[Math.floor(S.botRand() * PACE_KINDS.length)];
    if (dbg.bowlPlan) { // v7.8 balance tool: a fixed plan (tight = off stump, good length, clean release)
      const bp = dbg.bowlPlan;
      if (bp.line) S.aimSel.line = bp.line; if (bp.length) S.aimSel.length = bp.length; if (bp.pace) S.aimSel.pace = bp.pace; if (bp.ball) S.aimSel.ball = bp.ball;
    }
    launchDelivery(dbg.meterPos !== undefined ? dbg.meterPos : S.botRand());
    return;
  }
  if (S.state === 'finished' && S.match && !S.challenge && !S.match.isOver && !dbg.holdBreak) { startSecondInnings(); return; }
  if (S.userBatting && (S.state === 'runup' || S.state === 'bowling')) {
    if (dbg.botSigma !== undefined) { // human-like bot: swing time ~ N(bias, sigma) seconds around ideal
      if (S.state === 'runup') S.botOff = null;
      if (S.botOff === null) {
        const g = Math.sqrt(-2 * Math.log(1 - S.botRand())) * Math.cos(2 * Math.PI * S.botRand());
        S.botOff = (dbg.botBias || 0) + g * dbg.botSigma;
      }
    }
    const trig = dbg.botSigma !== undefined ? CONTACT_Z - S.ballSpeed * (SWING_CONTACT - (S.botOff || 0)) : CONTACT_Z - S.ballSpeed * (SWING_CONTACT + (S.botRand() - 0.5) * 0.1);
    if (!S.swing.used && ball.z > trig && S.state === 'bowling') {
      keys.w = S.botRand() < 0.3; keys.d = S.botRand() < 0.3; keys.a = S.botRand() < 0.3;
      keys.s = S.botRand() < (dbg.pDefend ?? 0.15); keys.shift = S.botRand() < 0.12;
      if (S.botRand() < 0.9) startSwing();
      else S.swing.used = true; // leave it
    }
  }
}

// One simulation/render step. `frame` below schedules it (several per timeout in the no-render test mode).
// ---- v6.6.2: stance chip and field radar
const stanceEl = document.getElementById('stance');
S.stanceShown = '';
function updateStance() {
  if (!stanceEl) return;
  const show = S.userBatting && S.state !== 'menu' && S.state !== 'toss' && S.state !== 'intro';
  const text = `${INTENT_LABEL[S.stance]} <small>Q / E</small>`;
  stanceEl.classList.toggle('show', show);
  stanceEl.dataset.s = S.stance;
  if (text !== S.stanceShown) { S.stanceShown = text; stanceEl.innerHTML = text; }
}
const radarEl = document.getElementById('radar');
const radarCtx = radarEl ? radarEl.getContext('2d') : null;
S.radarOn = (() => { try { return window.localStorage.getItem('cricket-radar') !== '0'; } catch { return true; } })();
S.radarAt = 0;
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
const kf = (k) => 1 - Math.exp(-k * Math.min(0.1, S.tickDt || 1 / 60)); // frame-rate independent lerp factor (k per second)
S.tickDt = 1 / 60;
S.pendingVisDt = 0, S.pendingRawDt = 0;
// ---------------------------------------------------------------- v7.7: last-ball replay (visual only)
// A recorder samples the final pose of every actor every other tick; playback re-poses the scene from those frames in the
// Broadcast view and never touches the simulation (the sim is simply not stepped meanwhile). It is named `ballReplay` because
// `replaying` already means the event-log replay.
const recorder = new BallRecorder((size) => new FrameRing(480, size));
S.recNodes = null, S.recAcc = 0, S.autoReplayPending = false, S.ballReplay = null, S.swallowClick = false;
function replayNodes() {
  // v8.6: the code-made figures keep their arms, legs, shoes and joint balls in the scene (not under the root), so they are listed too;
  // without them the limbs froze in the replay (the Xbot skeleton hid this, its bones sit under the root)
  if (!S.recNodes) S.recNodes = collectNodes([bowler, batters[0].root, batters[1].root, umpire.root, ...allFielders.map((f) => f.mesh), ...[bowlerAnim, batters[0], batters[1], umpire, ...allFielders.map((f) => f.anim)].flatMap((a) => (a.rig && a.rig.sceneMeshes) || []), ballMesh, blob, ...nearStumps.stumps, ...farStumps.stumps]);
  return S.recNodes;
}
// The first replay used to hitch: the replay cameras see parts of the ground (back stands, sky, far scenery) that the play
// camera never draws, so their buffers and shaders were first uploaded mid-replay. Draw them once, unseen, before the first ball.
S.replayWarm = false;
function prewarmReplayCameras() {
  if (S.replayWarm || dbg.noRender) return;
  S.replayWarm = true;
  const sp = camera.position.clone(), sq = camera.quaternion.clone(), sf = camera.fov;
  const poses = [broadcastHome('bat', 'ball'), { pos: wideShot({ ballX: 30, ballZ: -30 }).pos, look: [30, 1, -30] }, { pos: wideShot({ ballX: -30, ballZ: -30 }).pos, look: [-30, 1, -30] }, { pos: wideShot({ ballX: 0, ballZ: -60 }).pos, look: [0, 1, -60] }];
  for (const p of poses) { camera.position.set(...p.pos); camera.lookAt(...p.look); camera.updateMatrixWorld(); drawScene(); }
  camera.position.copy(sp); camera.quaternion.copy(sq); camera.fov = sf; camera.updateProjectionMatrix();
  fxr.warm(S.renderer, camera); // v8.0.2: compile the contact effects before the first hit (it hitched at contact)
}
// The replay is a visual extra: if anything in it ever throws, switch it off for the session and keep the match going.
S.replayBroken = new URLSearchParams(location.search).has('noballreplay'); // v7.7.5: last-ball replay is ON again (the freeze was the intro, not the replay); ?noballreplay turns it off
function replayFail(err) {
  S.replayBroken = true; recorder.reset(); S.autoReplayPending = false;
  try { if (S.ballReplay) endBallReplay(); } catch (e) { S.ballReplay = null; document.body.classList.remove('ballreplay'); }
  console.error('Replay disabled after an error:', err);
  noteError(errorLog, `replay disabled: ${err && err.message || err}`);
}
function startRecording() {
  if (dbg.noRender || S.replaying || S.practiceOn || S.replayBroken) return;
  try {
    prewarmReplayCameras();
    recorder.begin(frameSize(replayNodes()));
    S.recAcc = 0;
  } catch (err) { replayFail(err); }
}
function captureBall(dt) {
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
const errorLog = []; // the last few errors, for the bug report
// Any uncaught error shows a small red note, so a freeze can be reported with a screenshot instead of a guess.
{ const t = document.createElement('div'); t.id = 'errtoast'; t.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;max-width:60vw;padding:6px 10px;background:#7a1018;color:#fff;font:12px/1.3 monospace;border-radius:4px;display:none;white-space:pre-wrap';
  document.body.appendChild(t);
  const show = (m) => { noteError(errorLog, m); t.textContent = 'Error (please screenshot): ' + String(m).slice(0, 220); t.style.display = 'block'; };
  window.addEventListener('error', (e) => show(e.message + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', (e) => show(e.reason && e.reason.message || e.reason)); }
const replayTag = document.createElement('div');
replayTag.id = 'replaytag';
replayTag.innerHTML = '<span class="rt-dot"></span><b>REPLAY</b><small>last ball · Space to skip</small>';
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
function lastRing() {
  if (recorder.recording && S.state === 'result') recorder.end();
  const r = !recorder.recording && recorder.cur && recorder.cur.length > 1 ? recorder.cur : recorder.last;
  return r && r.length > 1 && r.size === frameSize(replayNodes()) ? r : null;
}
function startBallReplay() {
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
const _fwd = new THREE.Vector3();
function squareUp(o) { if (Math.abs(o.rotation.x) < 0.01 && Math.abs(o.rotation.z) < 0.01) return; _fwd.set(0, 0, 1).applyQuaternion(o.quaternion); o.rotation.set(0, Math.atan2(_fwd.x, _fwd.z), 0); }
function endBallReplay() {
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
function stepBallReplay(rdt, draw) {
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
  camera.fov = h < 60 ? lensFov(camera.aspect, h) : fovForAspect(camera.aspect, h);
  camera.updateProjectionMatrix();
  camera.position.copy(br.pos); camera.lookAt(br.look);
  S.stadium.update(rdt, camera, S.cfg.motion === 'reduced');
  drawScene();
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
// A throw inside a tick must never stop the loop: log it, show it once, keep drawing.
S.loopErrs = 0;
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
// If the ball stops moving for 2.5 s of real time while the game says it is in flight, say so on screen with the numbers needed to find why.
S.stallZ = NaN, S.stallAt = 0;
function stallWatch(now) {
  if (S.state !== 'bowling' || glGuard.blocked || S.paused || dbg.paused || S.helpOpen || S.tutOpen || S.ballReplay || document.hidden) { S.stallAt = now; S.stallZ = NaN; return; }
  if (ball.z !== S.stallZ) { S.stallZ = ball.z; S.stallAt = now; return; }
  if (now - S.stallAt > 2500) {
    const t = document.getElementById('errtoast');
    if (t) { t.textContent = 'STALL (please screenshot): state=' + S.state + ' tick=' + S.simTick + ' z=' + ball.z.toFixed(2) + ' y=' + ball.y.toFixed(2) + ' vz=' + ball.vz.toFixed(2) + ' stateTime=' + S.stateTime.toFixed(2) + ' acc=' + S.acc + ' swing=' + JSON.stringify({ a: S.swing.active, u: S.swing.used, ai: S.swing.ai }) + ' frameMs=' + S.frameMs.toFixed(0); t.style.display = 'block'; noteError(errorLog, t.textContent); }
    S.stallAt = now + 1e9;
  }
}
S.lastWall = performance.now(), S.simAcc = 0;
const perfEl = document.getElementById('perf');
function selectorOf(el) {
  const b = el.closest('button, [data-act], [data-m], [data-f]') || el;
  const parts = [];
  for (let n = b; n && n !== document.body; n = n.parentElement) {
    if (n.id) { parts.unshift(`#${n.id}`); break; }
    const par = n.parentElement;
    if (!par) break;
    parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${Array.prototype.indexOf.call(par.children, n) + 1})`);
  }
  return parts.join(' > ');
}
function deliverReplay() {
  for (const [, kind, v] of S.replayer.due(S.simTick)) {
    if (kind === 'kd' || kind === 'ku') window.dispatchEvent(new KeyboardEvent(kind === 'kd' ? 'keydown' : 'keyup', { key: v }));
    else if (kind === 'pd') press();
    else if (kind === 'cam') S.simCam = normalizeCamera(v);
    else if (kind === 'ck') { const el = document.querySelector(v); if (el) el.click(); }
  }
  if (S.replayer.done && !S.replayer.finishedAt) S.replayer.finishedAt = S.simTick;
}

// Everything the scorecards need from the innings that just finished, captured before stats reset.
function snapshotInnings() {
  const top = stats.topScorer();
  const bb = stats.bestBowler();
  const batRows = [];
  for (let i = 0; i < Math.min(order.next, S.battingRoster.players.length); i++) {
    const p = S.battingRoster.players[i];
    const st = stats.batter(i);
    const out = st.out ? dismissalText(st.out, S.bowlingRoster.attack[st.out.bowler] ? S.bowlingRoster.attack[st.out.bowler].short : '') : 'not out';
    batRows.push({ name: p.short, out, runs: st.runs, balls: st.balls, top: !!top && top.idx === i });
  }
  const bowlRows = [...stats.bowl.keys()].sort((a, b) => a - b).map((i) => {
    const st = stats.bowler(i);
    return { name: S.bowlingRoster.attack[i].short, overs: oversFromBalls(st.balls), wickets: st.wickets, runs: st.runs };
  });
  return {
    teamId: S.battingTeam.id, teamName: S.battingTeam.name, bowlingTeamName: S.fieldingTeam.name,
    runs: innings.runs, wickets: innings.wickets, oversText: innings.oversText, extras: innings.extras,
    fours: innings.fours, sixes: innings.sixes, runRate: innings.runRate, allOut: innings.wickets >= innings.maxWickets,
    batRows, bowlRows, charts: S.chartBalls.slice(), ...chartNames(),
    topScorer: top ? { name: S.battingRoster.players[top.idx].short, runs: top.runs, balls: top.balls } : null,
    bestBowler: bb ? { name: S.bowlingRoster.attack[bb.idx].short, wickets: bb.wickets, runs: bb.runs } : null,
  };
}

function endInnings() {
  stopSim();
  const log = snapshotInnings();
  const res = S.challenge ? challengeNow() : null;
  if (!res) S.match.completeInnings({ runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, log });
  const allOut = log.allOut;
  setState('outro');
  S.outroT = 0; S.nextFirework = 1.2;
  S.outroKind = res ? (res.status === 'passed' ? 'won' : 'lost') : S.match.isOver ? S.match.result().outcome : 'break'; // v8.0.3
  document.body.classList.add('cinematic');
  holdLower();
  document.body.classList.remove('aiming');
  aimMarker.visible = false;
  hidePitchMap(); fxr.clearTrail();
  hud.banner.classList.remove('show');
  hud.delivery.classList.remove('show');
  ballMesh.visible = false;
  blob.visible = false;
  runners.active = false;
  if (S.outroKind !== 'lost') { sound.cheer(S.outroKind === 'break' ? 0.45 : 0.6); S.stadium.celebrate('innings', { x: 0, z: -1 }); }
  umpire.setMode('stand');

  // players gather in the middle of the ground
  const face = (m, x, z) => { m.rotation.y = Math.atan2(-x, -z); };
  allFielders.forEach((f, i) => {
    const a = 0.35 + (i / allFielders.length) * Math.PI * 2;
    f.mesh.position.set(Math.sin(a) * 8, 0, Math.cos(a) * 8);
    face(f.mesh, f.mesh.position.x, f.mesh.position.z);
    // v8.0.3: the innings break is a quiet walk-off (the fielding side pleased with an all out, otherwise polite applause);
    // a win is a pile of fists, a loss is hands on hips, a tie is applause all round
    const pickOf = (list) => list[Math.floor(Math.random() * list.length)];
    f.anim.setMode(S.outroKind === 'won' ? pickOf(['pump', 'cheer', 'pump', 'clap']) : S.outroKind === 'lost' ? 'dejected' : S.outroKind === 'tied' ? 'clap' : allOut ? pickOf(['cheer', 'pump', 'clap']) : pickOf(['clap', 'stand', 'stand']));
  });
  bowler.position.set(-2.6, 0, 3.2);
  bowler.rotation.y = Math.atan2(2.6, -3.2);
  const slots = [[-1.3, 0.8], [1.3, 0.8]];
  [S.strikerRig, S.nonRig].forEach((r, i) => {
    r.root.visible = true;
    r.root.position.set(slots[i][0], 0, slots[i][1]);
    r.root.rotation.y = Math.atan2(-slots[i][0], -slots[i][1]);
    r.setMode(S.outroKind === 'won' ? 'salute' : S.outroKind === 'lost' || S.outroKind === 'tied' ? 'rest' : allOut ? 'rest' : 'salute');
  });
  if (res) finishChallenge(res, log); else if (S.match.isOver) finalizeMatch(); else fillScorecard(log);
  // v8.6 (Sego): no cutscene at the innings break, straight to the break card (V8OFF=breakscene brings the shot back)
  if (envOutroSkip() || (S.outroKind === 'break' && !(dbg.v8off && dbg.v8off.breakscene))) showScorecard();
}

// Innings break card: the first innings scorecard plus the target.
function fillScorecard(log) {
  const total = log.runs;
  const kind = S.challenge ? null : S.match.breakKind;
  $('btn-teams').innerHTML = 'Main menu <kbd>Esc</kbd>';
  $('btn-next').hidden = true;
  hud.title.textContent = log.allOut ? `${log.teamName} all out!` : `${log.teamName} innings complete`;
  hud.msg.textContent = `${total}/${log.wickets} off ${log.oversText} overs vs ${log.bowlingTeamName}`;
  if (kind === 'super') { hud.title.textContent = 'Match tied!'; hud.msg.textContent = `${log.teamName} ${total}/${log.wickets} · scores level. Super over: one over each, two wickets.`; }
  else if (kind === 'superAgain') { hud.title.textContent = 'Super over tied!'; hud.msg.textContent = `${log.teamName} ${total}/${log.wickets} · level again. Go again with the batting order reversed.`; }
  else if (kind === 'superChase') { hud.title.textContent = `${log.teamName} set a target`; hud.msg.textContent = `${total}/${log.wickets} from the super over`; }
  $('cardWk').textContent = log.wickets;
  const runsEl = $('cardRuns');
  if (dbg.noRender) runsEl.textContent = total;
  else {
    const t0 = performance.now();
    const tick = (n) => {
      const k = Math.min(1, (n - t0) / 1100);
      runsEl.textContent = Math.round(total * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    runsEl.textContent = 0;
    requestAnimationFrame(tick);
  }
  $('cardBat').innerHTML = batRowsHTML(log, 0.3);
  $('cardBowl').innerHTML = bowlRowsHTML(log, 0.4);
  mountCharts($('cardCharts'), [{ label: log.teamName, balls: log.charts, batNames: log.batNames, bowlNames: log.bowlNames }]);
  const tiles = [
    ['Top scorer', log.topScorer ? `${log.topScorer.name} ${log.topScorer.runs}` : '-'],
    ['Best bowler', log.bestBowler ? `${log.bestBowler.name} <span class="nw">${log.bestBowler.wickets}-${log.bestBowler.runs}</span>` : '-'],
    ['Fours', log.fours], ['Sixes', log.sixes], ['Extras', log.extras],
    ['Target', S.match.target || '-'],
  ];
  $('cardHi').innerHTML = tiles.map(([k, v], i) => `<div style="animation-delay:${0.7 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  const nextBat = S.match.battingSide === 'user' ? 'you bat next' : 'you bowl next';
  hud.stats.textContent = (kind === 'super' || kind === 'superAgain')
    ? `${nextBat} first · one over, two wickets`
    : `${S.match.target ? `${S.match.breakKind === 'chase' ? S.fieldingTeam.name : S.fieldingTeam.name} need ${S.match.target} to win from ${S.match.maxOvers} over${S.match.maxOvers === 1 ? '' : 's'}` : ''} · ${nextBat} · run rate ${log.runRate.toFixed(2)}${wearText('pace') ? ` · ${wearText('pace')}` : ''}`;
  $('btn-again').innerHTML = (kind === 'chase' ? 'Start 2nd innings' : kind === 'superChase' ? 'Start super over chase' : 'Start super over') + ' <kbd>Space</kbd>';
}
const batRowsHTML = (log, d0 = 0.3) => log.batRows.map((r, n) =>
  `<tr class="${r.top ? 'top' : ''}" style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.out}</td><td class="r">${r.runs}<small> (${r.balls})</small></td></tr>`).join('');
const bowlRowsHTML = (log, d0 = 0.4) => log.bowlRows.map((r, n) =>
  `<tr style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.overs} ov</td><td class="r">${r.wickets}-${r.runs}</td></tr>`).join('');

// ---- v8.19: series mode. A series match is an ordinary match with cfg.series set; only finished ones are added.
const inSeries = () => !!(S.cfg && S.cfg.series && S.series && S.series.id === S.cfg.series);
function startSeriesMatch(conf) {
  if (!S.series || seriesState(S.series).over) return;
  startMatch({ ...conf, user: S.series.user, opp: S.series.opp, series: S.series.id });
}
const saveData = () => ({ record: S.record, progress: progressNow(), series: S.series });
function importSave(data) {
  S.record = data.record; S.challengeProgress = data.progress; S.series = data.series;
  saveRecord(store, S.record); saveProgress(store, S.challengeProgress); saveSeries(store, S.series);
}

// Full time: record the result, then fill the result card.
function finalizeMatch() {
  const res = S.match.result();
  const mine = S.match.innings.find((i) => i.side === 'user');
  const theirs = S.match.innings.find((i) => i.side === 'opp');
  S.record = applyResult(S.record, {
    outcome: res.outcome, overs: S.cfg.overs, userBest: mine.runs, userRuns: mine.runs, oppRuns: theirs.runs,
    opp: S.cfg.opp, difficulty: S.cfg.difficulty, when: new Date().toISOString(), venue: S.loadedVenue,
  });
  saveRecord(store, S.record);
  if (!S.replaying && inSeries()) {
    S.series = addMatch(S.series, { outcome: res.outcome, userRuns: mine.runs, userWickets: mine.wickets, oppRuns: theirs.runs, oppWickets: theirs.wickets, overs: S.cfg.overs, difficulty: S.cfg.difficulty, venue: S.loadedVenue });
    saveSeries(store, S.series);
  }
  if (S.runLog) { saveRunLog({ ...res, user: mine.runs, opp: theirs.runs, text: `${res.outcome} ${mine.runs}-${theirs.runs}` }); if (S.replaying) finishReplay(); }
  fillResult(res);
  if (res.outcome === 'lost') sound.groan(); else sound.cheer(1);
}

function fillResult(res) {
  const names = { user: teamById(S.cfg.user).name, opp: teamById(S.cfg.opp).name };
  const diff = difficultyOf(S.cfg.difficulty);
  const card = $('rcard');
  card.className = res.outcome;
  $('rKick').textContent = res.outcome === 'won' ? 'VICTORY' : res.outcome === 'lost' ? 'DEFEAT' : 'TIED';
  $('rHead').textContent = resultText(res, names);
  $('rSub').textContent = `${res.outcome === 'won' ? 'You won' : res.outcome === 'lost' ? 'You lost' : 'Honours even'} · ${diff.label} · ${S.cfg.overs} overs`;
  // v8.19: the series score under the result, and the way back to the series screen (which picks the next ground)
  const forSeries = inSeries();
  if (forSeries) {
    const st = seriesState(S.series);
    if (st.over) $('rKick').textContent = st.winner === 'user' ? 'SERIES WON' : st.winner === 'opp' ? 'SERIES LOST' : 'SERIES DRAWN';
    $('rSub').textContent += ` · ${scoreLine(S.series, names)}`;
  }
  $('btn-rematch').innerHTML = (!forSeries ? 'Rematch' : seriesState(S.series).over ? 'Series result' : 'Next match') + ' <kbd>Space</kbd>';
  $('btn-teams2').innerHTML = (S.cfg.series ? 'Back to series' : 'Main menu') + ' <kbd>Esc</kbd>';
  $('rInn').innerHTML = S.match.innings.map((inn, i) => {
    const winner = res.winner === inn.side;
    const label = i === 0 ? 'Batted first' : `Chased ${S.match.target}`;
    return `<div class="rinn ${winner ? 'win' : ''}"><img src="${flagDataURL(inn.log.teamId)}" alt="" />` +
      `<div class="who"><b>${inn.log.teamName}</b><small>${label}${inn.side === 'user' ? ' · you' : ''}</small></div>` +
      `<div class="sc">${inn.runs}<small>/${inn.wickets}</small><i>${inn.log.oversText} ov</i></div></div>`;
  }).join('');
  const tiles = [];
  for (const inn of S.match.innings) {
    const l = inn.log;
    tiles.push([`${l.teamId} top scorer`, l.topScorer ? `${l.topScorer.name} ${l.topScorer.runs} (${l.topScorer.balls})` : '-']);
    tiles.push([`Best bowler vs ${l.teamId}`, l.bestBowler ? `${l.bestBowler.name} ${l.bestBowler.wickets}-${l.bestBowler.runs}` : '-']);
  }
  if (S.match.supers.length) {
    const rows = [];
    for (let i = 0; i + 1 < S.match.supers.length; i += 2) {
      const a = S.match.supers[i], b = S.match.supers[i + 1];
      rows.push(`<div class="rinn super${b.runs > a.runs ? '' : ''}"><div class="who"><b>Super over${S.match.supers.length > 2 ? ` ${i / 2 + 1}` : ''}</b><small>one over, two wickets</small></div>` +
        `<div class="sc">${a.log.teamId} ${a.runs}/${a.wickets}<small> · </small>${b.log.teamId} ${b.runs}/${b.wickets}</div></div>`);
    }
    $('rInn').insertAdjacentHTML('beforeend', rows.join(''));
  }
  $('rTiles').innerHTML = tiles.map(([k, v], i) => `<div style="animation-delay:${0.5 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  const st = S.record.streak;
  const streak = st > 0 ? `W${st}` : st < 0 ? `L${-st}` : '-';
  const best = S.record.best[String(S.cfg.overs)] || 0;
  $('rRec').innerHTML = `<span>Record</span> <b>P${S.record.played} W${S.record.won} L${S.record.lost} T${S.record.tied}</b> · ${winPercent(S.record)}% · streak ${streak}` +
    ` · best (${S.cfg.overs} ov) <b>${best}</b>${S.record.newBest ? ' <em>new best!</em>' : ''}`;
  mountCharts($('rCharts'), S.match.innings.map((inn) => ({ label: inn.log.teamId, balls: inn.log.charts || [], batNames: inn.log.batNames || [], bowlNames: inn.log.bowlNames || [] })));
  $('rChartSum').innerHTML = S.match.innings.flatMap((inn) => chartTiles(inn.log.charts || [], { batName: (i) => (inn.log.batNames || [])[i] || '', bowlName: (i) => (inn.log.bowlNames || [])[i] || '' }).map(([k, v]) => `<div><b>${inn.log.teamId}</b> · ${k}: ${v}</div>`)).join('');
  $('rCards').innerHTML = S.match.innings.map((inn) =>
    `<details><summary>${inn.log.teamName} scorecard · ${inn.runs}/${inn.wickets}</summary>` +
    `<div class="rcols"><table>${batRowsHTML(inn.log, 0)}</table><table>${bowlRowsHTML(inn.log, 0)}</table></div></details>`).join('');
}

function showScorecard() {
  if (S.state !== 'outro') return;
  setState('finished');
  document.body.classList.remove('cinematic');
  (S.match.isOver && !S.challenge ? hud.result : hud.overlay).classList.add('show');
}

function startSecondInnings() {
  if (S.state !== 'finished' || S.match.isOver || S.queued) return;
  S.queued = true;
  fadeThrough(() => {
    hud.overlay.classList.remove('show');
    setupSides();
    startInnings();
    if (S.match.inSuper && !S.match.isChase) showBanner('SUPER OVER', '#ffd23f', `${S.battingTeam.name} bat first · one over, two wickets`);
    else if (S.match.inSuper) showBanner(`SUPER OVER · TARGET ${S.match.target}`, '#ffd23f', `${S.battingTeam.name} need ${S.match.target} from 1 over`);
    else showBanner(`TARGET ${S.match.target}`, '#ffd23f', `${S.battingTeam.name} need ${S.match.target} from ${S.cfg.overs} overs`);
  });
}

function rematch() {
  if (S.state !== 'finished' || !S.match.isOver || S.queued) return;
  if (S.cfg.series) { S.queued = true; goMenu(); return; } // v8.19: the series screen picks the next ground
  S.queued = true;
  endRun();
  const c = beginRun('match', S.cfg); // a rematch is a new run with its own seed and log
  fadeThrough(() => { hud.result.classList.remove('show'); S.queued = false; newMatch(c); enterToss(); });
}

// ---------------------------------------------------------------- input
const menu = initMenu({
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

function toggleMute() { sound.toggleMute(); updateButtons(); menu.refresh(); }
function cycleTime() {
  const order3 = ['day', 'dusk', 'night'];
  const next = order3[(order3.indexOf(S.stadium.mode) + 1) % order3.length];
  applyTime(next); // (a hand change of the light ends the match's light change)
  menu.setTime(next);
  updateButtons();
}

function press() {
  if (S.helpOpen || S.paused || S.tutOpen) return;
  if (S.state === 'menu') return;
  if (S.simming) { haltSim(); return; }
  if (S.state === 'review') { drsPress(); return; }
  if (S.state === 'toss') { tossAct('go'); return; }
  if (S.state === 'aim') { launchDelivery(); return; }
  if (S.state === 'pick') { confirmPick(); return; }
  if (S.state === 'intro') { if (S.introT < FLY_SECONDS) S.introT = FLY_SECONDS; else skipIntro(); return; } // v8.31: the first press skips only the flyover
  if (S.state === 'outro') { showScorecard(); return; }
  if (S.state === 'finished') { if (S.challenge) retryChallenge(); else if (S.match.isOver) rematch(); else startSecondInnings(); return; }
  if (S.readyOn) { goReady(); return; }
  if (S.overBreakOn) { nextDelivery(); return; }
  startSwing();
}

// ---- v8.20: sim the over or the innings (src/match/sim.js). Started only by a logged input, so bug-report replays follow it.
const simReady = () => canSim({ inMatch: !!S.match && !S.practiceOn && !S.challenge && !S.queued, state: S.state, swung: humanBats() && S.swing.used, inningsOver: !!S.match && !!innings && S.match.inningsOver(liveState()) });
function requestSim(mode) {
  if (S.simming || S.paused || S.helpOpen || S.tutOpen || !simReady()) return;
  const coming = S.state === 'runup' && S.userBatting; // your ball has not left the hand: the AI takes it over
  if (coming) S.windowMul /= difficultyOf(S.cfg.difficulty).userWindow * windowFor(S.simCam);
  S.simming = newSim(mode, innings.legalBalls, innings.ballsPerOver);
  if (!S.simming) return;
  S.simming.from = { runs: innings.runs, wickets: innings.wickets };
  sound.hush(true);
  S.autoReplayPending = false;
  endReady();
  document.body.classList.add('simming');
  if (S.state === 'runup') { S.ritualLeft = 0; if (coming) { S.bounceInfo = null; S.ai = planAI(); } }
  renderSim();
}
// you asked it to stop: after the ball being played
function haltSim() { if (S.simming) S.simming.until = innings.legalBalls; }
function stopSim() {
  if (!S.simming) return;
  const runs = innings.runs - S.simming.from.runs, wk = innings.wickets - S.simming.from.wickets;
  S.simming = null;
  sound.hush(false);
  document.body.classList.remove('simming');
  clearStrips();
  renderScore();
  showLower('Simulated', `${runs} run${runs === 1 ? '' : 's'}, ${wk} wicket${wk === 1 ? '' : 's'}`, `${innings.runs}/${innings.wickets} after ${innings.oversText} overs`);
}
function stepSim() {
  const bar = $('simbar'), on = !S.simming && simReady();
  if (bar.classList.contains('show') !== on) bar.classList.toggle('show', on);
  if (!S.simming) return;
  if (S.state === 'pick') confirmPick(); // the AI's choice is already selected
  else if (S.state === 'aim') { S.deliveryNote = null; prepareDelivery(null, null); }
}
function renderSim() {
  if (!S.simming) return;
  $('simscore').textContent = `${S.battingTeam.name} ${innings.runs}/${innings.wickets} · ${innings.oversText} ov`;
}

// ---- v8.6: first-run how-to-play cards
S.tutCache = null; // read once: the tick asks every frame
const tutSeen = () => { if (!S.tutCache) { try { S.tutCache = parseSeen(window.localStorage.getItem(TUTORIAL_KEY)); } catch { S.tutCache = { bat: true, bowl: true }; } } return S.tutCache; };
function tutMark(role) { const v = { ...tutSeen(), [role]: true }; S.tutCache = v; try { window.localStorage.setItem(TUTORIAL_KEY, JSON.stringify(v)); } catch {} }
function tutRender() {
  const steps = TUTORIAL[S.tutRole], st = steps[S.tutStep];
  $('tutK').textContent = `How to play · ${S.tutRole === 'bat' ? 'batting' : 'bowling'} · ${S.tutStep + 1} of ${steps.length}`;
  $('tutT').textContent = st.title; $('tutB').innerHTML = st.body;
  $('tutDots').innerHTML = steps.map((_, i) => `<i class="${i <= S.tutStep ? 'on' : ''}"></i>`).join('');
  $('tutBack').hidden = S.tutStep === 0;
  $('tutNext').innerHTML = S.tutStep === steps.length - 1 ? 'Got it <kbd>Space</kbd>' : 'Next <kbd>Space</kbd>';
}
function openTutorial(role) {
  S.tutRole = normalizeRole(role); S.tutStep = 0; S.tutOpen = true; tutMark(S.tutRole);
  for (const k of Object.keys(keys)) keys[k] = false;
  holdLower(); $('tut').classList.add('open'); tutRender();
}
function closeTutorial() { S.tutOpen = false; $('tut').classList.remove('open'); S.last = performance.now(); }
function tutGo(i) { if (i < 0) closeTutorial(); else { S.tutStep = i; tutRender(); } }
function tutKey(key) { tutGo(stepAfter(key, S.tutStep, TUTORIAL[S.tutRole].length)); }
$('tut').addEventListener('pointerdown', (e) => e.stopPropagation());
$('tutNext').addEventListener('click', () => { sound.ui(); tutGo(stepAfter(' ', S.tutStep, TUTORIAL[S.tutRole].length)); });
$('tutBack').addEventListener('click', () => { sound.ui(); tutGo(stepAfter('arrowleft', S.tutStep, TUTORIAL[S.tutRole].length)); });
$('tutSkip').addEventListener('click', () => { sound.ui(); closeTutorial(); });
$('helpTut').addEventListener('click', () => { // from the controls panel: show the cards for what you are doing now, or batting if you are in a menu
  sound.ui(); setHelp(false);
  if (S.state === 'menu') { S.tutCache = { bat: false, bowl: false }; try { window.localStorage.removeItem(TUTORIAL_KEY); } catch {} return; } // next real match shows them again
  openTutorial(S.userBatting ? 'bat' : 'bowl');
});
function helpTab(t) {
  document.querySelectorAll('#help .htabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('#help .pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === t));
}
document.querySelectorAll('#help .htabs button').forEach((b) => { b.onclick = () => helpTab(b.dataset.tab); });
function setHelp(on) {
  S.helpOpen = on;
  if (on) { syncHelpMarker(); $('helpReportNote').textContent = 'Something wrong? Press this while it is on screen.'; $('helpReportText').hidden = true; }
  $('help').classList.toggle('open', on);
  // open on the tab that matches what you are doing: nets, bowling, or batting
  if (on) helpTab(S.state === 'menu' ? 'bat' : S.practiceOn ? (S.practiceMode === 'bowl' ? 'bowl' : 'bat') : S.state === 'aim' || S.state === 'pick' || !S.userBatting ? 'bowl' : 'bat');
}
function toggleHelp() { setHelp(!S.helpOpen); }
// v8.12: the ball marker can be switched from the H panel, during play. Looks only: nothing in the sim reads it.
const helpMarkerNow = () => normalizeMarker(S.cfg && S.state !== 'menu' ? S.cfg.marker : menu.config.marker);
function syncHelpMarker() { document.querySelectorAll('#helpMarker button').forEach((b) => { const on = b.dataset.v === helpMarkerNow(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
document.querySelectorAll('#helpMarker button').forEach((b) => {
  b.addEventListener('click', () => {
    b.blur(); sound.ui();
    menu.setMarker(b.dataset.v);
    if (S.cfg) S.cfg.marker = b.dataset.v;
    if (S.cfg && !markerOn()) hidePitchMap();
    syncHelpMarker();
  });
});
// "Copy bug report" in the H panel. The sim is stopped while the panel is open, so the report is of the moment H was pressed.
function reportText() {
  const log = S.runLog ? { ...S.runLog.toJSON(), ticks: S.simTick } : S.lastRunLog ? S.lastRunLog.toJSON() : null;
  const errors = [...errorLog, ...badChanges.slice(-3).map((c) => `unlisted state change ${c.from} -> ${c.to} at tick ${c.tick}`)];
  return formatReport({
    version: VERSION_LABEL, build: BUILD_ID, when: new Date().toISOString(), browser: navigator.userAgent,
    screen: `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}`, graphics: `${S.qualitySetting} (${S.tier})`,
    query: location.search, state: S.state, tick: S.simTick, camera: S.camMode, errors,
  }, log);
}
async function copyReport() {
  const note = $('helpReportNote'), box = $('helpReportText');
  box.hidden = true; note.textContent = 'Copying...';
  const text = reportText();
  try {
    // Safari only allows a clipboard write started by the click itself, so it is handed the text as a promise.
    if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((s) => new Blob([s], { type: 'text/plain' })) })]);
    else await navigator.clipboard.writeText(await text);
    note.textContent = 'Copied. Paste it into a message and say what went wrong.';
  } catch {
    box.value = await text; box.hidden = false; box.focus(); box.select(); box.scrollTop = 0;
    note.textContent = 'The browser would not copy it. Copy the text below by hand.';
  }
}
$('helpReportBtn').addEventListener('click', (e) => { e.currentTarget.blur(); sound.ui(); copyReport(); });
for (const type of ['keydown', 'keyup']) $('helpReportText').addEventListener(type, (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // Cmd+C here must not change the camera
function pauseCharts() { // v8.4: this innings so far, plus the innings already played
  const done = S.match && !S.challenge ? S.match.innings.map((inn) => ({ label: inn.log.teamId, balls: inn.log.charts || [], batNames: inn.log.batNames || [], bowlNames: inn.log.bowlNames || [] })) : [];
  const now = (S.match && S.battingTeam && S.chartBalls.length) ? [{ label: `${S.battingTeam.id} now`, balls: S.chartBalls, ...chartNames() }] : [];
  mountCharts($('pCharts'), [...done, ...now], { keep: false });
}
function setPaused(on) {
  S.paused = on;
  $('pause').classList.toggle('open', on);
  if (on && !S.practiceOn && S.state !== 'menu') pauseCharts(); else $('pCharts').innerHTML = '';
  if (on) { for (const k of Object.keys(keys)) keys[k] = false; }
}
function togglePauseKey() { setPaused(togglePause(S.paused, S.state)); }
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
function setPerf(on) { S.perfOn = on; if (perfEl) perfEl.classList.toggle('show', on); if (on) perfStats.reset(); }
function finishReplay() { S.replayDone = { seed: S.runLog.seed, ticks: S.simTick, balls: S.runLog.balls.length, fingerprint: fingerprint(S.runLog.toJSON()), log: S.runLog.toJSON() }; S.replaying = false; S.replayer = null; S.replayEnv = null; }
S.replayDone = null;
// Replay a saved log from nothing: same seed, same config, same inputs on the same ticks.
function startReplay(log) {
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
