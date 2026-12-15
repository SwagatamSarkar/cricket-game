import { assistOf, SWING_CONTACT, contactTiming, gradeTiming, missCall, heldRecently, cueLayout, contactMs, withMs } from './timing.js';
import { suitedShots, suitedText } from './suited.js';
import * as THREE from 'three';
import { Innings, BattingOrder } from './rules.js';
import { isLeft, sideSign, mirrorField } from './hand.js';
import { createBatter, createBowler, createFielder, setTurnEase } from './animation.js';
import { actionFor, roundTheWicket, reactionFor } from './bowlstyle.js';
import { chooseCover, coverSpot, coverSpeed, overrunSpot, chooseBackUp, OVER_ROLL, BACKUP_GATHER, BACKUP_RELEASE, BACKUP_SPEED } from './cover.js';
import { newSim, simReached, canSim } from './sim.js';
import { batterMood, walkStyle, fielderWicketMode, bowlerWicketStyle, groanCrew, cheerVariant, fielderBoundaryMode, groanKind, reactDelay, batterBoundaryReaction } from './reactions.js';
import { createStadium, TIMES } from './stadium.js';
import { SoundFX } from './audio.js';
import { TUTORIAL, TUTORIAL_KEY, normalizeRole, parseSeen, tutorialDue, stepAfter } from './tutorial.js';
import { currentTeamId, teamById, makeRoster, bowlerProfile, kitFor, flagDataURL, sponsorFor, patternFor } from './teams.js';
import { pickVariation, displayKmh, userSpinVariation, userPaceVariation, paceRisk, bowlerGifts, giftText, PACE_KINDS, PACE_BALL_LABEL, SPIN_KINDS, SPIN_AMOUNTS, SPIN_LABEL, AMOUNT_LABEL, FLIGHT_LABEL, stepList } from './bowling.js';
import { deliveryRating, batterHint } from './bowlfeedback.js';
import { NetCoach, hintsEnabled } from './nethints.js';
import { classifyShot, poseOf, SHOT_LABEL } from './shots.js';
import { resultTime, runupScale, CAMERA_SETTLE_MAX, CAMERA_SETTLE_DIST, normalizePace } from './pacing.js';
import { INTENT_LABEL, normalizeIntent, stepIntent, applyIntent } from './intent.js';
import { gapReport, radarPoint, AIM_DEG, GAP_HALF_WIDTH } from './fieldmap.js';
import { hitsPad, lbwDecision, stumpingDecision } from './umpire.js';
import { trackLbw, umpireLbw, trackEdge, umpireEdge, reviewResult, offerReview, aiReviews, edgeTrace, freshReviews, verdictText, normalizeDrs, FALSE_REACH } from './drs.js'; // v8.4
import { showDrs, hideDrs, drawDrs, trackData, analyseLength, DRS_T } from './drsview.js';
import {
  catchChance, spillBall, resolveRunning, FIELD_PRESETS, FIELD_LABEL, autoPreset, shouldSetOff, fieldSetting, interceptPoint, chooseInterceptor, MIN_CATCH_CHANCE, RUN_REACT, runTime, THROW_SPEED, THROW_RELEASE, throwAccuracy, overthrowChance,
} from './fielding.js';
import { initMenu } from './ui.js';
import { canPause, togglePause } from './screens.js';
import { VERSION_LABEL, BUILD_ID } from './version.js';
import { formatReport, noteError } from './bugreport.js';
import { EventLog, parseLog, Replayer, saveLog, loadLog, fingerprint, describeLog, LOG_KEY } from './eventlog.js';
import { QUALITY, TIER_LABEL, normalizeQuality, normalizeTier, pixelRatioFor, autoPick, autoStep, newAutoState } from './quality.js';
import { FrameStats, LatencyTracker, overlayLines } from './perf.js';
import { planSkyline, hashSeed } from './skyline.js';
import { normalizeVenue, resolveVenue, venueById, DEFAULT_VENUE } from './venues.js';
import { normalizeWeather, WEATHER } from './weather.js';
import { wearRate, wearLevel, applyWear, wearWord, turnGainPct, normalizeWear } from './wear.js';
import { conditionMuls, bounceFactors, applyConditions, conditionNote, conditionLine, conditionTags, NEUTRAL as NEUTRAL_CONDITIONS } from './conditions.js';
import { tuneField } from './fieldplan.js';
import { Partnership, settleWindow, partnershipLine } from './partnership.js';
import { inPowerplay, powerplayLeft, powerplayOvers, enforceCircle, PP_OUTSIDE } from './powerplay.js';
import { SetupHistory, ballRecord as setupRecord, setupScore, setupFit, setupMeter, setupSaid, aiSetupPlan, AI_SETUP_USE, sideOf } from './setup.js';
import { shapeFor } from './stadiumshape.js';
import { traitsFor } from './traits.js';
import { CrowdMood, DETAIL as CROWD_DETAIL, normalizeDetail, homeTeamFor, splitFor, pressureOf, idleAmount, noiseBase } from './crowd.js';
import { createPost, makeSkyEnv } from './post.js';
import { canChange } from './states.js';
import { createGlGuard, showNoWebGL } from './glguard.js';
import { makeGrass, makePitch } from './turf.js';
import { stripePlan, bandAt } from './stripes.js';
import { profileFor } from './groundprofile.js';
import { canFade, fadeAt, blendTimes, mixHex, normalizeFade } from './daynight.js';
import { CAMERAS, normalizeCamera, nextCamera, mirrorsKeys, windowFor, broadcastHome, broadcastShot, wideShot, BROADCAST_HFOV, WIDE_HFOV, broadcastHfov, lensFov, phaseFor, CUT_DELAY, sixShot, SIX_HFOV, RUNUP_HFOV } from './broadcast.js';
import { FrameRing, BallRecorder, FLAG_RELEASE, FLAG_HIT, TAIL, replayStart, advance, bracket, blend, firstFlagTime, worthReplaying } from './replay.js';
import { collectNodes, frameSize, capture as captureNodes, apply as applyNodes } from './replayrig.js';
import { OVER_BREAK_SECONDS, lastOverEntries, overSummary, overBreakDue, breakLeft } from './overbreak.js';
import { lookFor, SKINS } from './looks.js';
import { setCharacterDetail } from './humanoid.js';
import { challengeById, challengeState, challengeTarget, goalText, nextChallenge, loadProgress, recordAttempt, saveProgress, CHALLENGES } from './challenges.js';
import { newSeries, addMatch, seriesState, scoreLine, loadSeries, saveSeries } from './series.js';
import { makeSaveCode } from './savecode.js';
import { rand, seedRandom, unseedRandom, randomSeed, forkRng, toSeed, getSeed, drawCount } from './rng.js';
import {
  Match, DIFFICULTIES, difficultyOf, resolveToss, aiTossDecision, chaseText, resultText, aiShotPlan, aiRunRisk,
  userDelivery, stepChoice, LINES, LENGTHS, LINE_X, LENGTH_RANGE, LINE_LABEL, LENGTH_LABEL, adaptField,
  applyResult, loadRecord, saveRecord, winPercent,
} from './match.js';
import { ritualTime, momentExtra, jitterOf } from './pacing.js';
import { PressureTracker, ballQuality, winProbability, momentumText } from './pressure.js';
import { AiCaptain, batterProfile, batterStyle, runChoice, awarenessOf, STYLE_LABEL } from './ai.js';
import { strengthsFor, battingFit, explainShot, lengthBand, NEUTRAL_STRENGTHS } from './batting.js';
import { aiMoveEdgeOf } from './edges.js';
import { MatchStats, oversFromBalls, dismissalText } from './stats.js';
import { chartRecord, chartTiles } from './charts.js';
import { boundaryLevel, wicketReaction, milestoneLevel, bowlerMilestoneLevel, noiseLevel, suspenseSeconds } from './crowdaudio.js';
import { normalizeCommentary, ballLine, overLine } from './commentary.js';
import { normalizeGfx, HatTrick, batMilestone, bowlMilestone, wicketCard, batMilestoneCard, bowlMilestoneCard, hatTrickCard, batterIntroCard, bowlerIntroCard, projectedScore } from './gfx.js';
import { mountCharts, renderLive } from './chartpanel.js';
import { paceWall } from './framepace.js';
import { fovForAspect, AIM_LOOK, hitCameraTarget } from './framing.js';
import { connectTier, connectProfile, releaseProfile, bounceProfile, wicketProfile, scaleProfile, framesSlow, FxClock } from './connect.js';
import { markerEnabled, normalizeMarker, predictBounce, markerFade, timeToBounce, bowlSpread, aimPoint, pitchReport } from './landing.js';
import { createFxRender, EllipseRing } from './fxrender.js';
import { MACHINE_OPTIONS, MACHINE_LABELS, normalizeMachine, resolveMachine, machineSpeed, machineVariation, machineBowlerType, MACHINE_ERR, ballsLabel, FORCE_SHOTS, normalizeForce } from './practice.js';
import { PACES, PACE_LABEL, stepPace, meterOf, meterPos, meterLayout, resolveRelease, aiNoBallChance, releaseGrade, paceOf } from './bowlmeter.js';
import { bowlerOptions, aiPickBowler, canPick, maxOversPer } from './bowlers.js';
import { flawFor } from './mistime.js';
import { gatherStyle, stopRadius, misfieldChance, gatherTime, catchMoveAdj, MISFIELD_DELAY } from './gather.js';
import { keeperStance, keeperZ, pullInSlip, stumpFactor, byeFactor } from './keeping.js';
import { settleDelivery, byeOutcome, legByeOutcome, legByeRuns, legByeDeflection, byeDeflection, extraText } from './extras.js';
import { weatherReport } from './weatherreport.js';
import { menuOrbit } from './matchday.js';
import { introCamera, outroCamera, outroShowFor, introStage, INTRO_DURATION, HOME_POS, HOME_LOOK } from './cutscene.js';
import {
  BALL_R, BAT_Z, BOWL_Z, CONTACT_Z, CONTACT_HALF, BOUNDARY,
  STUMP_HALF_WIDTH, STUMP_HEIGHT, WIDE_LINE, STANCE_X,
  makeDelivery, stepBall, computeShot, predictLanding,
} from './physics.js';

// ---------------------------------------------------------------- config
const WICKETS = 10;
const PHYS_DT = 1 / 240;
const SWING_TIME = 0.28, SWING_ACTIVE_FROM = 0.03, SWING_ACTIVE_TO = 0.25;
const RESULT_TIME = 2.3; // v6.6.2: now resultTimeNow() (pace setting); kept as the Quick value
const ADVANCE = 1.5; // metres a batter steps down the pitch
const FIELDER_SPEED = 8, FIELDER_REACTION = 0.25, CATCH_RADIUS = 1.2, FIELDER_ACCEL = 23;
// v7.1: a player's look (skin, hair, face, number) comes from `src/looks.js`.

// ---------------------------------------------------------------- renderer / scene
// v7.0 quality tier: ?quality=low|standard|high|auto, else the Settings choice, else auto. Antialiasing is fixed when the
// renderer is created, so it follows the tier chosen at startup; everything else changes live.
const qUrl = new URLSearchParams(location.search).get('quality');
let qualitySetting = normalizeQuality(qUrl || (() => { try { return window.localStorage.getItem('cricket-quality'); } catch { return null; } })());
const gpuInfo = (() => {
  let renderer = '';
  try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch {}
  return { renderer, cores: navigator.hardwareConcurrency, memoryGB: navigator.deviceMemory, mobile: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) };
})();
let tier = qualitySetting === 'auto' ? autoPick(gpuInfo) : normalizeTier(qualitySetting);
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: QUALITY[tier].antialias }); } catch (err) { showNoWebGL(); throw err; }
// A lost context pauses the game (tick checks `blocked`); what was rendered into textures has to be drawn again.
const glGuard = createGlGuard(renderer.domElement, { onRestored: () => { envRT = null; applyTimeMix(...lastMix); replayWarm = false; } });
renderer.setPixelRatio(pixelRatioFor(tier, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
// v7.0 lighting pass: Khronos neutral tone mapping keeps kit and flag colours true while rolling off the bright sun on
// grass and sky, so highlights stop clipping to flat white. Exposure is nudged up a little to match the old brightness.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = /[?&]flat\b/.test(location.search) ? THREE.PCFShadowMap : THREE.VSMShadowMap; // v8.10: VSM gives soft edges (?flat keeps PCF); // three r187 removed PCFSoftShadowMap (it logged a warning and fell back to this)
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec9f0);
scene.fog = new THREE.Fog(0x8ec9f0, 90, 220);

const camera = new THREE.PerspectiveCamera(fovForAspect(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.1, 400);
const flatLook = /[?&]flat\b/.test(location.search); // v8.10: ?flat turns off every v8.10 look change (post, shadows, textures) for A/B
const post = createPost(renderer, scene, camera);
post.setOn(!flatLook && QUALITY[tier].post !== false);
// One place that draws a frame: through the post chain when it is on, straight to the canvas otherwise.
function drawScene() { if (post.on) post.render(); else renderer.render(scene, camera); }
const CAM_HOME = new THREE.Vector3(...HOME_POS);
camera.position.set(38, 13, 40);

const hemi = new THREE.HemisphereLight(0xffffff, 0x3a6b3a, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(30, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(QUALITY[tier].shadowMap, QUALITY[tier].shadowMap);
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
rim.visible = QUALITY[tier].rimLight;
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
// v8.10 mowing stripes: one faint transparent overlay on the grass texture, drawn from the ground's own pattern (src/stripes.js), so every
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

// v8.6 pitch wear: a dark, cracked overlay on the pitch whose opacity follows the wear level (src/wear.js). Drawn once, symmetrical about the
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
let stadium = createStadium(scene, { boundary: BOUNDARY, sun, hemi, shape: shapeFor(venueById(DEFAULT_VENUE).stadium), skyline: skylineFor(venueById(DEFAULT_VENUE)), profile: profileFor(DEFAULT_VENUE), venueId: DEFAULT_VENUE });
let loadedVenue = DEFAULT_VENUE;
// v7.2: swap the whole stadium for another city's. Cheap enough to do between matches (a few thousand instances).
// v8.8: the menu runs before any match config exists, so read the saved Motion setting (checked once a second)
let menuRedAt = -1e9, menuRed = false;
function menuReduced(now) {
  if (now - menuRedAt > 1000) {
    menuRedAt = now;
    try { menuRed = (JSON.parse(localStorage.getItem('cricket-cfg') || '{}') || {}).motion === 'reduced'; } catch { menuRed = false; }
  }
  return menuRed;
}
function loadVenue(id) {
  const v = venueById(id);
  if (!v || id === loadedVenue) return;
  stadium.dispose();
  stadium = createStadium(scene, { boundary: BOUNDARY, sun, hemi, shape: shapeFor(v.stadium), skyline: skylineFor(v), profile: profileFor(id), venueId: id });
  loadedVenue = id;
  drawStripes(id); // v8.10: every ground has its own mowing pattern
  applyCrowdDetail();
  stadium.setWeather(cfg.weather || 'clear'); // v8.1.2: the new stadium keeps the weather
  applyTime(cfg.time);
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
let crowdDetail = normalizeDetail((() => { try { return window.localStorage.getItem('cricket-crowddetail'); } catch { return null; } })());
const crowdRnd = (() => { let a = 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
const mood = new CrowdMood(crowdRnd);
let crowdPressure = 0, lastNoise = -1;
function applyCrowdDetail() {
  const d = CROWD_DETAIL[crowdDetail];
  stadium.setCrowdDensity(QUALITY[tier].crowd * d.density);
  stadium.setFlags(d.flags);
}
function setCrowdDetail(v) {
  crowdDetail = normalizeDetail(v);
  try { window.localStorage.setItem('cricket-crowddetail', crowdDetail); } catch {}
  applyCrowdDetail();
}
function crowdPressureNow() {
  if (!match || practiceOn) return 0;
  return pressureOf({ chasing: match.isChase, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets });
}
// Called once per drawn frame: advances reactions, starts the occasional wave, drives the crowd shader and the noise floor.
function updateCrowd(dt) {
  const d = CROWD_DETAIL[crowdDetail];
  crowdPressure += (crowdPressureNow() - crowdPressure) * (1 - Math.exp(-dt * 1.5));
  const w = mood.step(dt, { allowWave: d.wave, pressure: crowdPressure });
  if (w) stadium.wave(w);
  const c = (x) => Math.max(-1, Math.min(1, x * d.amp));
  stadium.setReaction(c(mood.v.bat), c(mood.v.field), c(mood.v.neutral));
  stadium.setIdle(d.idle * idleAmount(crowdPressure));
  const nb = Math.round(noiseBase(crowdPressure) * 50) / 50;
  if (nb !== lastNoise) { lastNoise = nb; sound.setPressure?.(nb); }
}
applyCrowdDetail();
setCharacterDetail(QUALITY[tier].detail);
// Apply a tier live (Settings, ?quality=, or the auto step-down). Antialiasing is not changed here.
function applyTier(t) {
  tier = normalizeTier(t);
  const q = QUALITY[tier];
  renderer.setPixelRatio(pixelRatioFor(tier, window.devicePixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  post.setSize(window.innerWidth, window.innerHeight);
  post.setOn(!flatLook && q.post !== false);
  if (sun.shadow.mapSize.x !== q.shadowMap) { sun.shadow.mapSize.set(q.shadowMap, q.shadowMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  rim.visible = q.rimLight;
  applyCrowdDetail();
  setCharacterDetail(q.detail);
}
function setQualitySetting(v) {
  qualitySetting = normalizeQuality(v);
  try { window.localStorage.setItem('cricket-quality', qualitySetting); } catch {}
  autoState = newAutoState();
  applyTier(qualitySetting === 'auto' ? autoPick(gpuInfo) : qualitySetting);
}
let autoState = newAutoState();
const perfStats = new FrameStats(240), lat = new LatencyTracker();
let perfOn = false, perfAt = 0;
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
let envRT = null, lastMix = ['day', 'day', 0];
function applyEnv(T, k) {
  if (flatLook || QUALITY[tier].post === false) { scene.environment = null; return; }
  const rt = makeSkyEnv(renderer, { top: scene.userData.skyTop ?? T.skyTop, horizon: scene.background ? scene.background.getHex() : T.skyHorizon, ground: T.hemiGround });
  scene.environment = rt.texture; scene.environmentIntensity = k;
  if (envRT) envRT.dispose(); envRT = rt;
}
const ENV_K = { day: 0.55, dusk: 0.45, night: 0.35 };
// One look: a time name, or (v8.10, a 20-over match whose light changes) a blend of two names by t 0..1.
function applyTimeMix(a, b, t) {
  lastMix = [a, b, t];
  const A = TIMES[a] || TIMES.day, B = TIMES[b] || TIMES.day, mix = t > 0 && a !== b;
  const T = mix ? blendTimes(A, B, t) : A, near = mix && t >= 0.5 ? b : a;
  stadium.setTime(mix ? T : near, near);
  sunDir.copy(sun.position);
  const k = (n) => ENV_K[n] ?? 0.6;
  applyEnv(T, mix ? k(a) + (k(b) - k(a)) * t : k(a));
  renderer.toneMappingExposure = 1.08 * (T.exposure || 1); // v8.7: per-time exposure
  const ra = RIM[a] || RIM.day, rb = RIM[b] || RIM.day;
  rim.color.set(mix ? mixHex(ra[0], rb[0], t) : ra[0]); rim.intensity = mix ? ra[1] + (rb[1] - ra[1]) * t : ra[1];
  post.setLook(a, mix ? b : a, mix ? t : 0);
}
function applyTime(name) { fade.on = false; applyTimeMix(name, name, 0); }
// v8.10: the light changes during a 20-over match (Rules > Light changes; day to dusk to night, or dusk to night), by the share of balls bowled.
const fade = { on: false, start: 'day', last: -1 };
function startFade() {
  fade.on = !practiceOn && normalizeFade(cfg.fade) === 'on' && canFade(cfg.overs, cfg.time); fade.start = cfg.time; fade.last = -1;
  if (fade.on) updateFade(fadeProgress());
}
// How far through the match: the first innings is the first half (by balls or wickets, whichever is further on, so an all-out innings still
// reaches its half), the chase the second.
function fadeProgress() {
  const part = Math.min(1, Math.max(innings.legalBalls / (innings.maxOvers * innings.ballsPerOver || 1), innings.wickets / (innings.maxWickets || 1)));
  return (match && match.target ? 0.5 : 0) + 0.5 * part;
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
let strikerRig = batters[0], nonRig = batters[1];
const bowlerAnim = createBowler(scene);
const bowler = bowlerAnim.root;
const umpire = createFielder(scene, { shirt: 0xf2f2f2, pants: 0x2a2a2a, hat: 0x1b1b1b });
umpire.root.position.set(0, 0, BOWL_Z - 1.8); // v8.6: directly behind the bowler-end stumps; v8.7.3: the bowler's run-up passes to the side of him (RUN_WIDE_*)
umpire.setMode('stand');

const ballVec = new THREE.Vector3();
const batterLook = new THREE.Vector3(STANCE_X, 1.4, BAT_Z);
const farLook = new THREE.Vector3(SPOT_FAR.x, 1.4, SPOT_FAR.z);
let releaseT = 0; // seconds since the bowler released the ball
const IN_HAND_SCALE = 0.7, RELEASE_BLEND = 0.12, relOff = new THREE.Vector3();
let relOffPending = false;
let runupTime = 1.1;
let stepTimer = 0;
let bowlerKind = 'pace';
let bowlerAct = actionFor('x', 'pace', 50); // v7.12: this bowler's action (release shift is the one sim-affecting part)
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
let fieldChoice = 'auto', fieldNow = 'balanced';
// v7.9: when the AI bowls, its captain reads the batter, the recent runs and the chase (see AiCaptain in src/ai.js).
const aiCaptain = new AiCaptain();
let aiFieldReason = '';
function presetNow() {
  if (!match || !innings) return 'attacking';
  if (!userBatting && fieldChoice !== 'auto') return fieldChoice;
  if (userBatting && !practiceOn && curBatter) {
    const c = aiCaptain.choose({
      difficulty: cfg.difficulty,
      situation: { chasing: match.isChase, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets, ballsPerOver: innings.ballsPerOver },
      tracker: { dotStreak: tracker.dotStreak, sinceBoundary: tracker.sinceBoundary, faced: tracker.faced, recentBoundaries: tracker.recentBoundaries() },
      batter: curBatter, legacyPp: ppOff(),
    });
    aiFieldReason = c.reason;
    return c.preset;
  }
  return autoPreset({ legalBalls: innings.legalBalls, maxBalls: match.maxBalls, perOver: innings.ballsPerOver, wickets: innings.wickets, maxWickets: match.maxWickets, chasing: match.isChase, target: match.target, runs: innings.runs, legacyPp: ppOff() });
}
// v8.3: the powerplay (V8OFF=powerplay restores the old first-quarter behaviour and no fielding restriction)
const ppOff = () => !!(dbg.v8off && dbg.v8off.powerplay);
const ppState = () => ({ legalBalls: innings.legalBalls, maxBalls: match.maxBalls, perOver: innings.ballsPerOver });
const ppNow = () => !!(match && innings && !practiceOn && !ppOff() && inPowerplay(ppState()));
function applySetting(kind) {
  fieldNow = presetNow();
  let s = fieldSetting(kind, fieldNow);
  // v8.2: the AI captain tailors the field to this batter's weaknesses (leg slip, short cover, silly point); the start of an over
  if (match && userBatting && !practiceOn && curBatter && cfg.difficulty !== 'easy' && !(dbg.v8off && dbg.v8off.field)) {
    const t = tuneField(s, { preset: fieldNow, kind, strengths: batStrengths });
    s = t.setting;
    if (t.reason) aiFieldReason = aiFieldReason ? `${aiFieldReason} · ${t.reason}` : t.reason;
  }
  if (!(dbg.v8off && dbg.v8off.lefty)) s = mirrorField(s, curBatter); // v8.9: the presets are written for a right-hander; a left-hander gets the mirror image
  // Against a batter who keeps scoring in one area, the AI re-sets its field (harder levels adapt more).
  if (match && userBatting) s = adaptField(s, userShots, difficultyOf(cfg.difficulty).fieldAdapt);
  if (ppNow()) s = { ...s, fielders: enforceCircle(s.fielders) }; // v8.3: at most two outside the circle in the powerplay, for you as well
  // v8.2: the keeper stands up to spin and medium pace and back to the quicks (slips come in with him)
  const kOff = !!(dbg.v8off && dbg.v8off.keeper);
  const kSpeed = curBowler ? bowlerProfile(curBowler, () => 0.5).speed : 25;
  keeperStanceNow = kOff ? (kind === 'spin' ? 'up' : 'back') : keeperStance({ kind, speed: kSpeed, preset: fieldNow });
  const kz = kOff ? s.keeper[1] : keeperZ(keeperStanceNow, { speed: kSpeed, backZ: Math.max(s.keeper[1], BAT_Z + 5.5) });
  keeper.home.set(s.keeper[0], 0, kz);
  s.fielders.forEach(([x, z], i) => fielders[i].home.set(x, 0, kOff ? z : pullInSlip(z, keeperStanceNow)));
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
let keeperStanceNow = 'back';
function resetFielders() {
  for (const f of allFielders) {
    f.slide = null; f.anim.setCheer(null); f.anim.setStep(0);
    // v8.2: the keeper walks to a new spot (visual only: he is snapped there at the release, before the sim reads him)
    if (f === keeper && f.placed && !replaying && Math.abs(f.mesh.position.z - f.home.z) > 0.8 && state !== 'menu') { if (!f.walk) f.walkT = 0; f.walk = true; f.anim.setMode('run'); continue; }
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
let ballHeld = null; // { anim, t }
const HOLD_BLEND = 0.12;
const holdPoint = new THREE.Vector3();
const holdBall = (f) => { ballHeld = { anim: f.anim, t: 0 }; };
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
const pmMat = { target: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }), dot: new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.95, depthTest: false }) };
const pitchMap = {
  target: new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2), pmMat.target),
  dot: new THREE.Mesh(new THREE.CircleGeometry(0.17, 20).rotateX(-Math.PI / 2), pmMat.dot),
  line: new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05).rotateX(-Math.PI / 2), pmMat.dot),
};
for (const m of Object.values(pitchMap)) { m.visible = false; m.renderOrder = 6; scene.add(m); }
const PM_TONE = { great: 0x7dffa8, good: 0xd6ff7d, '': 0xffe27a, bad: 0xff8a80 };
function showPitchMap(target, pitched, tone) {
  const dx = pitched.x - target.x, dz = pitched.z - target.z, L = Math.hypot(dx, dz);
  pitchMap.target.position.set(target.x, 0.05, target.z);
  pitchMap.dot.position.set(pitched.x, 0.055, pitched.z);
  pitchMap.line.position.set(target.x + dx / 2, 0.052, target.z + dz / 2);
  pitchMap.line.rotation.y = -Math.atan2(dz, dx);
  pitchMap.line.scale.x = Math.max(0.001, L);
  pmMat.dot.color.setHex(PM_TONE[tone] ?? PM_TONE['']);
  for (const m of Object.values(pitchMap)) m.visible = true;
  pitchMap.line.visible = L > 0.3;
}
function hidePitchMap() { for (const m of Object.values(pitchMap)) m.visible = false; }

const fx = new FxClock();
const fxr = createFxRender(scene, { flashEl: document.getElementById('fxflash') });
let frameMs = 16.7;                        // smoothed frame time; effects halve when it creeps up
let pitchLen = null, moveNow = 0;           // v6.3: where this delivery pitches (metres in front of the batter) and how much it moves (0..1)
let bounceInfo = null;                     // predicted bounce { x, z, t } for the delivery in the air (batting aid)
let relFx = null;                          // release effects to play when the ball leaves the hand (your bowling)
let lastRating = null;
let deliveryNote = null; // v8.1: what the last user delivery was (release grade, wide) for the rating line
let arrNow = null;
let aimTarget = null, aimProf = null;      // where your delivery is aimed; your bowler's profile for the spread ring
let pitchReportNow = null;                 // how far the last ball pitched from the target
const spreadCur = { x: -1, z: -1 };

// ---------------------------------------------------------------- HUD
const $ = (id) => document.getElementById(id);
const hud = {
  runs: $('runs'), overs: $('overs'), stand: $('stand'), over: $('over'), banner: $('banner'), bannerT: $('bannerT'), bannerS: $('bannerS'),
  flag: $('flag'), teamcode: $('teamcode'), timing: $('timing'), overlay: $('overlay'), title: $('title'), msg: $('msg'),
  stats: $('stats'), cardFlag: $('cardFlag'), btnTime: $('btn-time'), btnMute: $('btn-mute'), delivery: $('delivery'),
  bat1: $('bat1'), bat2: $('bat2'), bowl1: $('bowl1'), lower: $('lower'), lowerC: $('lowerC'), lowerK: $('lowerK'), lowerT: $('lowerT'),
  lowerS: $('lowerS'), controls: $('controls'), cue: $('cue'), cueZone: $('cueZone'), cuePerfect: $('cuePerfect'), cueDot: $('cueDot'), intro: $('intro'), fade: $('fade'),
  chase: $('chase'), bowlpanel: $('bowlpanel'), toss: $('toss'), result: $('result'),
};
$('ver').textContent = VERSION_LABEL;
document.body.classList.add('in-menu');
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11);
const vivid = (t) => css(lum(t.primary) < 55 ? t.secondary : t.primary);
let bannerTimer = 0;
function showBanner(text, color = '#fff', sub = '') {
  hud.bannerT.textContent = text;
  hud.bannerS.textContent = sub;
  hud.banner.style.color = color;
  hud.banner.classList.remove('show', 'hide');
  void hud.banner.offsetWidth; // restart the pop animation
  hud.banner.classList.add('show');
  bannerTimer = resultTimeNow() - 0.3;
}
function showTiming(text, tone = '', why = '', suited = '') {
  hud.timing.textContent = text;
  for (const line of [why, suited]) if (line) { const w = document.createElement('small'); w.textContent = line; hud.timing.appendChild(w); }
  hud.timing.dataset.tone = tone;
  hud.timing.classList.add('show');
  clearTimeout(showTiming.h);
  showTiming.h = setTimeout(() => hud.timing.classList.remove('show'), suited ? 2600 : 1800);
}
// Lower-third strips (new batter, end of over); queued so two in a row both get seen.
const lowerQueue = [];
let lowerBusy = false;
function showLower(k, t, sub = '', extra = null) {
  if (simming) return; // v8.20: nothing from a simulated ball waits to be shown
  lowerQueue.push([k, t, sub, extra]);
  if (!lowerBusy) nextLower();
}
function nextLower() {
  // v8.6: a cutscene or the menu hides the strip, so a card shown then would expire unseen (the opening cards were queued before the intro): hold it until the screen is back
  if (lowerQueue.length && (document.body.classList.contains('cinematic') || document.body.classList.contains('in-menu') || tutOpen)) { lowerBusy = true; setTimeout(nextLower, 300); return; }
  const item = lowerQueue.shift();
  if (!item) { lowerBusy = false; return; }
  lowerBusy = true;
  [hud.lowerK.textContent, hud.lowerT.textContent, hud.lowerS.textContent] = item;
  const ex = item[3]; // v8.4: a broadcast card has a colour class and stat chips
  hud.lower.className = ex && ex.cls ? ex.cls : '';
  hud.lowerC.innerHTML = ex && ex.chips ? ex.chips.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('') : '';
  hud.lower.classList.add('show');
  lowerCurrent = item;
  lowerTimer = setTimeout(() => { lowerCurrent = null; hud.lower.classList.remove('show'); lowerTimer = setTimeout(nextLower, 600); }, 2600);
}
let lowerCurrent = null, lowerTimer = 0;
// v8.20: cards that were up, or waiting, when a sim started belong to balls long gone
function clearStrips() {
  lowerQueue.length = 0; clearTimeout(lowerTimer); lowerCurrent = null; lowerBusy = false; hud.lower.classList.remove('show');
  hud.timing.classList.remove('show'); $('splash2').classList.remove('show');
}
/** A cutscene is starting: put the card on screen back at the head of the queue so it is shown again afterwards. */
function holdLower() {
  clearTimeout(lowerTimer);
  if (lowerCurrent) { lowerQueue.unshift(lowerCurrent); lowerCurrent = null; }
  hud.lower.classList.remove('show');
  lowerBusy = false;
  if (lowerQueue.length) nextLower();
}
let lastRuns = -1;
function renderScore() {
  renderDrsInfo();
  if (practiceOn) { // the nets keep no score: just a ball counter
    hud.runs.textContent = String(deliveriesBowled);
    hud.overs.textContent = ballsLabel(deliveriesBowled, practiceMode);
    hud.over.innerHTML = '';
    hud.chase.style.display = 'none';
    stadium.setScreen({ runs: 0, wickets: 0, overs: '0.0', maxOvers: '-', over: [], chase: '' });
    renderCards();
    renderNets();
    return;
  }
  const txt = `${innings.runs}/${innings.wickets}`;
  if (hud.runs.textContent !== txt) {
    hud.runs.textContent = txt;
    if (lastRuns !== innings.runs) { hud.runs.classList.remove('bump'); void hud.runs.offsetWidth; hud.runs.classList.add('bump'); }
  }
  lastRuns = innings.runs;
  const proj = gfxOn() && match && !match.isChase && !challenge ? projectedScore(innings.runs, innings.legalBalls, innings.maxOvers * innings.ballsPerOver) : 0; // v8.4: a projected total in the first innings
  hud.overs.textContent = `Overs ${innings.oversText} / ${innings.maxOvers} · RR ${innings.runRate.toFixed(2)}${ppNow() ? ' · PP' : ''}${proj ? ` · Proj ${proj}` : ''} · ${difficultyOf(cfg.difficulty).label}`;
  hud.stand.textContent = practiceOn || standOff() ? '' : partnershipLine(stand.current);
  hud.over.innerHTML = '';
  for (const label of innings.thisOver) {
    const sp = document.createElement('span');
    sp.textContent = label;
    if (label === 'W') sp.className = 'w';
    else if (label === '4') sp.className = 'b';
    else if (label === '6') sp.className = 's';
    hud.over.appendChild(sp);
  }
  const chase = chaseLine();
  hud.chase.textContent = chase;
  hud.chase.style.display = chase ? '' : 'none';
  stadium.setScreen({ runs: innings.runs, wickets: innings.wickets, overs: innings.oversText, maxOvers: innings.maxOvers, over: innings.thisOver, chase: chase.toUpperCase() });
  renderCards();
}
function liveState() { return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls }; }
// "Target 134 · Need 20 from 12 balls · RRR 10.00" during the chase, empty otherwise.
function chaseLine() {
  if (challenge && match) return challengeNow().text;
  if (!match || !match.isChase) return '';
  const base = `Target ${match.target} · ${chaseText(match.chase(liveState()))}`;
  if (practiceOn || match.chase(liveState()).state !== 'live') return base;
  // v7.8: broadcast-style odds for the chasing side, plus a momentum note when the AI batters are being squeezed
  const prob = winProbability({ target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets });
  const sit = { chasing: true, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets };
  const m = momentumText({ chasingName: battingTeam.name, prob, pressure: tracker.value(sit), prevPressure: tracker.prev, bowling: !userBatting });
  return `${base} · ${m.odds}${m.note ? ' · ' + m.note : ''}`;
}
function renderCards() {
  if (!battingRoster) return;
  const mk = (el, idx, on) => {
    if (idx === null || idx === undefined || idx >= battingRoster.players.length) { el.style.display = 'none'; return; }
    el.style.display = '';
    const p = battingRoster.players[idx];
    const st = stats.batter(idx);
    el.className = 'pcard' + (on ? ' on' : '');
    const sty = STYLE_LABEL[batterProfile(p).style]; // v7.9: scouting note on the AI side's batters; a tooltip on your own
    el.title = sty;
    el.innerHTML = `<span class="nm">${p.short}${on ? '*' : ''}<small>${(lefty(p) ? 'LHB ' : '') + (p.role === 'keeper' ? 'WK ' : '') + (userBatting ? '' : sty)}</small></span>` +
      `<span class="sc">${st.runs}<small> (${st.balls})</small></span>`;
  };
  mk(hud.bat1, order.striker, true);
  mk(hud.bat2, order.nonStriker, false);
  if (curBowler) {
    const st = stats.bowler(curBowlerIdx);
    hud.bowl1.innerHTML = `<span class="nm">${curBowler.short}<small>${curBowler.type}</small></span>` +
      `<span class="sc">${st.wickets}-${st.runs}<small> (${oversFromBalls(st.balls)})</small></span>`;
  }
}
function updateButtons() {
  hud.btnMute.textContent = sound.muted ? 'Sound off' : 'Sound on';
  hud.btnTime.textContent = stadium.mode[0].toUpperCase() + stadium.mode.slice(1);
}

// ---------------------------------------------------------------- game state
const innings = new Innings({ overs: 5, wickets: WICKETS });
const hatTrick = new HatTrick(); // v8.4
const gfxOn = () => !simming && !practiceOn && !!cfg && cfg.gfx !== 'off' && !(dbg.v8off && dbg.v8off.gfx);
const showCard = (c) => showLower(c.k, c.t, c.s, c);
// v8.7: the commentary ticker (display only: wall-clock timers are fine, nothing here reaches the sim)
const commentaryOn = () => !simming && !practiceOn && !!cfg && cfg.commentary !== 'off' && !(dbg.v8off && dbg.v8off.commentary);
let tickerTimer = 0;
function say(text) {
  const el = $('ticker');
  if (!el || !text) return;
  el.textContent = text; el.classList.add('show');
  clearTimeout(tickerTimer);
  tickerTimer = setTimeout(() => el.classList.remove('show'), 6500);
}
const stand = new Partnership(); // v8.3: the current stand and the best of the innings
// v8.4: decision review. drsLeft: reviews left this innings for the batting side (against an out) and the fielding side (against a not-out)
let drsLeft = freshReviews(), drsRun = null;
const trackPts = []; let trackN = 0, trackBounce = null; // the ball's path this delivery, for the ball-tracking view
const drsOn = () => !practiceOn && !!match && cfg.drs !== 'off' && !(dbg.v8off && dbg.v8off.drs);
const standOff = () => !!(dbg.v8off && dbg.v8off.partnership);
let tracker = new PressureTracker({}), lastQuality = 0.5; // v7.8: pressure on the batters this innings, and the last ball's quality
let wearRateNow = 1, wearBalls = 0, wearNow = 0;    // v8.6 pitch wear: how fast this ground wears, the deliveries bowled on the pitch, and the level 0..1 (src/wear.js)
const wearOn = () => !!cfg && cfg.wear === 'on' && !(dbg.v8off && dbg.v8off.wear); // v8.15: off unless chosen in the menu
let condMul = { ...NEUTRAL_CONDITIONS };       // v8.1.1: this ground's and weather's effect on the ball (src/conditions.js)
const setupHist = new Map();                   // v8.1.1: the balls each batter has faced this innings, by batting-order index (src/setup.js)
let setupNow = { score: 0, reasons: [] };      // v8.1.1: how far the ball in flight follows from what its batter has faced
const histOf = (idx) => { let h = setupHist.get(idx); if (!h) { h = new SetupHistory(); setupHist.set(idx, h); } return h; };
const order = new BattingOrder(11);
const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, bounces: 0, onPitch: true, ax: 0, turn: 0, pitchX: 0 };

let state = 'menu'; // the states, and the changes allowed between them, are in src/states.js
// Every change goes through here. An unlisted one still happens, and is reported so the headless runs can fail on it.
const badChanges = [];
function setState(to) {
  if (!canChange(state, to, { userBatting })) {
    badChanges.push({ from: state, to, userBatting, tick: simTick });
    console.warn(`unlisted state change ${state} -> ${to} (userBatting ${userBatting}, tick ${simTick})`);
  }
  state = to;
}
let stateTime = 0;
let settleT = 0; // v6.6.2: time the run-up has waited for the camera to come home
let ritualLeft = 0, resultExtra = 0; // v8.2: the pause at the mark before a run-up; extra hold after a wicket, a big hit or a milestone
const resultTimeNow = () => resultTime(cfg.pace) + resultExtra; // v7.3: the over break card now provides the end-of-over wait
let delivery = null;
let variation = null;
let swing = { active: false, t: 0, hitDone: false, aim: 0, loft: false, used: false, defend: false, advance: false, advanceDist: 0, ai: false };
let hitInfo = null;
let passInfo = null;
let plan = null;
let padDone = false;
let resultPending = null;
let ballSpeed = 24;
let cfg = { user: 'IND', opp: 'AUS', overs: 5, time: 'day', difficulty: 'medium' };
// v6.2 practice (the nets): no score, overs or wickets. 'bat' = a ball machine you set up; 'bowl' = your bowling controls.
let practiceOn = false, practiceMode = 'bat', practiceBall = null;
let practiceMachine = normalizeMachine((() => { try { return JSON.parse(window.localStorage.getItem('cricket-machine')); } catch { return null; } })());
let practiceForce = normalizeForce((() => { try { return window.localStorage.getItem('cricket-force'); } catch { return null; } })());
const forcedShot = () => (practiceOn && userBatting && practiceForce !== 'auto' ? practiceForce : null);
let battingTeam = null, fieldingTeam = null, battingRoster = null, bowlingRoster = null;
let curBatter = null, curNon = null, curBowler = null, lastBatterName = null, lastOver = -1;
let introduced = new Set(); // v8.6: batters who have had their card this innings (the old check compared the striker's name, so it fired on a single and missed a new batter who walked in at the non-striker's end)
let powerMul = 1, windowMul = 1;
let matchupNow = 0; const MATCHUP_WINDOW = 0.03; // v8.9: see prepareDelivery
const stats = new MatchStats();
// v8.4: wagon wheel and pitch map data for the innings in play (chart records, see charts.js); V8OFF=charts leaves the screens empty
let chartBalls = [], pitchedAt = null;
const chartsOff = () => !!(dbg.v8off && dbg.v8off.charts);
let liveCharts = (() => { try { return window.localStorage.getItem('cricket-livecharts') !== 'off'; } catch { return true; } })();
const chartNames = () => ({ batNames: battingRoster.players.map((p) => p.short), bowlNames: bowlingRoster.attack.map((p) => p.short) });
const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const legacyBest = () => { const o = {}; for (const n of [2, 5, 10]) { try { o[n] = Number(store.getItem(`cricket-best-${n}`) || 0); } catch { o[n] = 0; } } return o; };
let record = loadRecord(store, legacyBest());
let series = loadSeries(store); // v8.19: the series being played, or null
let match = null, userBatting = true;
let aimSel = { pace: 'medium', line: 'middle', length: 'good', spin: 'stock', amount: 'med', ball: 'stock' };  // the user's chosen pace, line and length when bowling
let noBallNow = false, freeHitNow = false;       // v6: this delivery is a no-ball / a free hit
let bowlerOvers = [0, 0, 0, 0, 0], lastBowlerIdx = -1; // overs started per bowler this innings; who bowled the last over
let pickOpts = [], pickSel = 0, pendingOver = null;   // the bowler picker
let ai = null, aiIntentNow = 0.5;                  // AI batter's plan for the current ball
let aiProfileNow = null;                           // v7.9: the AI batter's style profile (src/ai.js)
let userShots = [];                                // where the user has been scoring (drives the AI field)
let queued = false;                                // a screen transition is already under way
let toss = { stage: 'idle' }, tossTimers = [];
let introT = 0, outroT = 0, introStageNow = null, introSkipping = false, introResume = 'runup';
let curBowlerIdx = 0, deliveriesBowled = 0, overRuns = 0;
let outroKind = 'break', nextFirework = 0; // v8.0.3: which cutscene: 'break' | 'won' | 'lost' | 'tied'
const centreLook = new THREE.Vector3(0, 1.5, 0);
let fadeTimer = null;
// Fade to black, run `mid` while the screen is dark, then fade back in.
function fadeThrough(mid) {
  hud.fade.classList.add('on');
  simCancel(fadeTimer);
  fadeTimer = simAfter(() => { mid(); requestAnimationFrame(() => hud.fade.classList.remove('on')); }, 460);
}

const keyRel = {};
const keys = { w: false, a: false, d: false, s: false, shift: false };
let helpOpen = false;
let tutOpen = false, tutRole = 'bat', tutStep = 0; // v8.6: the first-run how-to-play cards (src/tutorial.js)
let paused = false;                          // v6.4: P pauses during play (also when the tab is hidden)
const urlParams = new URLSearchParams(location.search);
// v8.6: the players are code-made (the Xbot model and its loader were removed, so a build has no third-party asset)
const dbg = { noRender: false, autoplay: false, log: [] };
// v6.1: effects (hit-stop, slow-mo, shake, particles, trail) are off in headless autoplay so tests and balance runs
// stay identical; `dbg.fx = true` forces them on (screenshots), `dbg.fx = false` forces them off.
// v7.0: switches that change the simulation are read through `replayEnv` while a log is replayed, so a replay does not
// depend on whether this run is rendered or headless. Outside a replay they follow `dbg` as before.
let replayEnv = null;
// v8.20: while an over or an innings is being simulated the AI plays both sides (src/sim.js), with no effects, sound or drawing
let simming = null;
const humanBats = () => userBatting && !simming;
const fxOn = () => !simming && (replayEnv ? !!replayEnv.fx : dbg.fx !== undefined ? !!dbg.fx : !dbg.noRender && !dbg.autoplay);
const envIntro = () => (replayEnv ? !!replayEnv.intro : !(dbg.noRender || dbg.skipIntro));
const envOutroSkip = () => (replayEnv ? !!replayEnv.outroSkip : !!(dbg.noRender || dbg.skipOutro));
const SIM_STEP = 1 / 60;                     // every match runs on this fixed step unless dbg.fixedDt overrides it (headless tests)
const simStep = () => dbg.fixedDt || SIM_STEP;
let simTick = 0;                             // ticks since the current run began (match or nets); logs are stamped with it
const simNow = () => simTick * simStep();    // seconds of simulation time: used instead of the wall clock
let simTimers = [];
const simAfter = (fn, ms) => { const h = { due: simTick + Math.max(1, Math.ceil(ms / 1000 / simStep())), fn, dead: false }; simTimers.push(h); return h; };
const simCancel = (h) => { if (h) h.dead = true; };
let botRand = forkRng(1, 'bot');            // test bots draw from their own stream so they never disturb the match stream
// ---- the run log: seed + inputs + one record per ball
let urlSeedUsed = false;
let runLog = null, replayer = null, replaying = false;
const logStorage = (() => { try { return window.localStorage; } catch { return { setItem() { throw new Error('no storage'); }, getItem() { return null; } }; } })();
function beginRun(mode, c, extra = {}) {
  const sp = urlParams.get('seed');
  const seed = extra.seed != null ? extra.seed : sp != null && !urlSeedUsed ? (urlSeedUsed = true, toSeed(sp)) : randomSeed();
  seedRandom(seed);
  botRand = forkRng(seed, 'bot');
  simTick = 0; simTimers = []; acc = 0;
  for (const k of Object.keys(keyRel)) delete keyRel[k]; // release times are sim time, which has just restarted
  const r = rand(); // exactly one draw whether or not the venue is 'random', so a replay stays in step
  const cfgOut = { ...c, user: currentTeamId(c.user), opp: currentTeamId(c.opp), venue: resolveVenue(normalizeVenue(c.venue), () => r) };
  { const vv = venueById(cfgOut.venue); cfgOut.weather = normalizeWeather(c.weather, vv ? vv.weather : ['clear']); } // v8.1.1: only what the ground allows
  if (!replaying) simCam = camMode;
  const env = { cam: replaying ? simCam : camMode, step: simStep(), fx: !!fxOn(), intro: envIntro(), outroSkip: envOutroSkip(), machine: { ...practiceMachine }, force: practiceForce, carry: { aim: { ...aimSel }, field: fieldChoice } }; // carry: choices kept from the last match
  runLog = new EventLog({ seed, cfg: cfgOut, mode, build: VERSION_LABEL, env });
  lastRunLog = runLog;
  return cfgOut;
}
let lastRunLog = null;
function saveRunLog(result) {
  if (!runLog) return;
  runLog.finish(result, simTick);
  if (!replaying) saveLog(logStorage, runLog);
}
function logInput(kind, value) { if (runLog && !replaying) runLog.input(simTick, kind, value); }
const endRun = () => { if (runLog) { saveRunLog(runLog.result); runLog = null; } };
function ballRecord(o) {
  try {
    return {
      inn: match ? match.innings.length : 0, bowler: curBowlerIdx, kmh: Math.round(ballSpeed * 3.6),
      runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, noBall: !!noBallNow, freeHit: !!freeHitNow,
      shot: swing && swing.used ? (lastShotType || null) : null, edge: !!(hitInfo && hitInfo.edge), ox: +ball.x.toFixed(2), oz: +ball.z.toFixed(2),
    };
  } catch { return { runs: o.runs }; }
}
let lastShotType = null;
let batStrengths = { ...NEUTRAL_STRENGTHS };   // v8.0: the striker's front/back foot, pace/spin, power, defence and consistency
// v6.6.2 batting intent (Q more defensive, E more attacking) adjusts the human's assist numbers
let stance = 'balanced';
const batAssist = () => applyIntent(assistOf(cfg.difficulty), stance);
const markerOn = () => markerEnabled(cfg.marker); // every mark on the pitch: bounce ring, your target, spread ring and pitch map
function fxTrigger(profile, x, y, z, opts) {
  if (!fxOn() || !profile) return null;
  const p = scaleProfile(profile, { reduceMotion: cfg.motion === 'reduced', slowFrames: framesSlow(frameMs) || tier === 'low' });
  fx.trigger(p);
  fxr.burst(p, x, y, z, opts);
  return p;
}
function onPitchBounce() {
  pitchedAt = { x: ball.x, z: ball.z };
  if (fxOn()) fxr.bounce(bounceProfile({ speed: ballSpeed, length: BAT_Z - ball.z }), ball.x, ball.z);
  pitchReportNow = null;
  if (!userBatting && aimTarget && markerOn() && !dbg.noRender) {
    pitchReportNow = pitchReport({ target: { ...aimTarget, x: aimTarget.x * batSgn() }, pitched: { x: ball.x * batSgn(), z: ball.z } }); // v8.9: its words are on the batter's own off side
    showPitchMap(aimTarget, { x: ball.x, z: ball.z }, pitchReportNow.tone);
  }
}
applySetting('pace');
resetFielders();
const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function swapRigs() { [strikerRig, nonRig] = [nonRig, strikerRig]; }

// v8.9: +1 for a right-hander, -1 for a left-hander. Keys, the ball line and the world x of a shot are screen-relative; the shot
// logic (classify, fit, physics, AI) works from the batter's own off side (+), so it is mirrored at those boundaries.
const lefty = (p) => !!p && !(dbg.v8off && dbg.v8off.lefty) && isLeft(p); // plays left-handed in this match
const batSgn = () => (dbg.v8off && dbg.v8off.lefty ? 1 : sideSign(curBatter));

// Put both batters on their ends with the right kit and mode.
function placeRoles() {
  // v8.9: left-handers stand on the other side of the stumps and the rig is mirrored (`V8OFF=lefty` keeps everyone right-handed)
  SPOT_NEAR.x = STANCE_X * (lefty(curBatter) ? -1 : 1);
  strikerRig.setHand(lefty(curBatter));
  nonRig.setHand(lefty(curNon));
  strikerRig.setStance(SPOT_NEAR.x, SPOT_NEAR.z);
  strikerRig.reset('stance');
  nonRig.reset('rest');
  nonRig.root.position.copy(SPOT_FAR);
  nonRig.root.rotation.y = 0;
  nonRig.root.visible = !!curNon;
}

// Set up everything that depends on who bats this innings: rosters, kits, crowd, HUD, fielder skill.
function setupSides() {
  userBatting = match.userBatting;
  const batId = match.teamId(match.battingSide), fieldId = match.teamId(match.fieldingSide);
  battingTeam = teamById(batId);
  fieldingTeam = teamById(fieldId);
  battingRoster = makeRoster(batId);
  bowlingRoster = makeRoster(fieldId);

  for (const b of batters) b.setKit({ shirt: battingTeam.primary, helmet: battingTeam.secondary, trim: battingTeam.secondary, numColor: battingTeam.secondary, sponsor: sponsorFor(battingTeam.id), pattern: patternFor(battingTeam.id) });
  const fk = kitFor(fieldingTeam, battingTeam);
  const fkit = { shirt: fk.shirt, trim: fieldingTeam.secondary, numColor: fieldingTeam.secondary, sponsor: sponsorFor(fieldingTeam.id), pattern: patternFor(fieldingTeam.id) };
  bowlerAnim.setKit(fkit);
  const squad = bowlingRoster.players;
  const wk = squad.find((p) => p.role === 'keeper') || squad[10];
  const others = squad.filter((p) => p !== wk);
  fielders.forEach((f, i) => { const nm = others[i % others.length].name; f.anim.setKit({ ...fkit, ...lookFor(nm) }); f.anim.setTraits(traitsFor(nm)); });
  keeper.anim.setTraits(traitsFor(wk.name));
  keeper.anim.setKit({ ...fkit, helmet: fieldingTeam.secondary, ...lookFor(wk.name) });
  document.documentElement.style.setProperty('--team', vivid(battingTeam));

  // Against the user the AI fields at the difficulty's skill; the user's own fielders are unchanged.
  const mult = userBatting ? difficultyOf(cfg.difficulty).fieldSkill : 1;
  for (const f of allFielders) f.skill = Math.min(0.97, f.baseSkill * mult);

  const homeId = homeTeamFor(venueById(loadedVenue)?.country);
  stadium.setCrowdColors(battingTeam.primary, fieldingTeam.primary, {
    split: splitFor({ homeId, batId, fieldId }), flagA: battingTeam.secondary, flagB: fieldingTeam.secondary,
  });
  applyTime(cfg.time);
  startFade();
  stadium.setScreen({
    team: battingTeam.name,
    flagURL: flagDataURL(batId),
    ticker: challenge ? `ONE-OVER CHALLENGE  •  ${challenge.title.toUpperCase()}  •  ALL PLAYERS ARE FICTIONAL  •  ` : practiceOn ? `NET PRACTICE  •  NO SCORE, NO WICKETS  •  ALL PLAYERS ARE FICTIONAL  •  ESC TO LEAVE  •  ` : `${battingTeam.name} vs ${fieldingTeam.name}  •  ${match.inSuper ? 'SUPER OVER' : cfg.overs + ' OVERS'}  •  ALL PLAYERS ARE FICTIONAL  •  PRESS M TO MUTE  •  `,
  });
  hud.flag.src = flagDataURL(batId);
  hud.cardFlag.src = flagDataURL(batId);
  hud.teamcode.textContent = practiceOn ? `NETS · ${userBatting ? 'BATTING' : 'BOWLING'}` : `${battingTeam.id} · ${userBatting ? 'YOU BAT' : 'YOU BOWL'}${match.inSuper ? ' · SUPER OVER' : ''}`;
  document.body.classList.toggle('user-bowling', !userBatting);
  innings.maxOvers = match.maxOvers;
  innings.maxWickets = match.maxWickets;
  updateButtons();
}

function newMatch(c) {
  practiceOn = false;
  challenge = null; challengeResult = null;
  hideNets();
  cfg = { ...c, difficulty: DIFFICULTIES[c.difficulty] ? c.difficulty : 'medium', pace: normalizePace(c.pace), drs: normalizeDrs(c.drs), gfx: normalizeGfx(c.gfx), commentary: normalizeCommentary(c.commentary), wear: normalizeWear(c.wear) };
  loadVenue(resolveVenue(normalizeVenue(c.venue), () => 0)); // beginRun already made it concrete
  { const vv = venueById(resolveVenue(normalizeVenue(c.venue), () => 0)); cfg.weather = normalizeWeather(c.weather, vv ? vv.weather : ['clear']); condMul = conditionMuls(vv, cfg.weather); wearRateNow = wearRate(vv, cfg.weather); wearBalls = 0; updateWear(); stadium.setWeather(cfg.weather); }
  stance = 'balanced';
  match = new Match({ user: cfg.user, opp: cfg.opp, overs: cfg.overs, difficulty: cfg.difficulty, maxWickets: WICKETS, superOver: true });
}

function startMatch(c0, opts = {}) {
  recorder.reset(); replayWarm = false; autoReplayPending = false; if (ballReplay) endBallReplay();
  const c = beginRun('match', c0, opts);
  fadeThrough(() => { newMatch(c); enterToss(); });
}

// ---- v8.17: one-over challenges (src/challenges.js). One innings of one over; a goal with a target gets a made-up first
// innings so the chase logic (AI intent, the target on the HUD) works as in a match. Nothing goes on the win/loss record.
let challenge = null, challengeResult = null;
let challengeProgress = null; // read after `store` exists, on first use
const progressNow = () => challengeProgress || (challengeProgress = loadProgress(store));
function overTally() {
  return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, fours: innings.fours, sixes: innings.sixes,
    dots: innings.history.filter((h) => h.legal && h.runs === 0).length, yorkers: innings.history.filter((h) => h.legal && h.yorker).length };
}
const challengeNow = () => challengeState(challenge, overTally());
function startChallenge(id, opts = {}) {
  const ch = challengeById(id);
  if (!ch) return false;
  recorder.reset(); replayWarm = false; autoReplayPending = false; if (ballReplay) endBallReplay();
  // your own display and pacing settings; the challenge fixes everything about the contest
  const conf = opts.cfg || { ...menu.config, user: ch.user, opp: ch.opp, venue: ch.venue, time: ch.time, weather: 'clear', difficulty: ch.difficulty, overs: 1, wear: 'off', challenge: ch.id };
  const c = beginRun('challenge', conf, { seed: opts.seed != null ? opts.seed : ch.seed });
  fadeThrough(() => {
    newMatch(c);
    challenge = ch; challengeResult = null;
    match = new Match({ user: c.user, opp: c.opp, overs: 1, difficulty: cfg.difficulty, maxWickets: ch.wickets, superOver: false });
    const target = challengeTarget(ch), bats = ch.role === 'bat';
    match.setToss({ winner: 'user', decision: bats !== (target !== null) ? 'bat' : 'bowl' });
    if (target !== null) match.completeInnings({ runs: target - 1, wickets: 0, legalBalls: 6, log: { teamId: match.teamId(match.battingSide), charts: [] } });
    setupSides();
    startInnings();
    if (!bats) showBanner(ch.title, '#ffd23f', goalText(ch));
  });
  return true;
}
function retryChallenge(id = challenge && challenge.id) {
  if (state !== 'finished' || !challenge || queued) return;
  queued = true;
  endRun();
  startChallenge(id);
}
function playNextChallenge() {
  const next = challenge && challengeResult && challengeResult.status === 'passed' ? nextChallenge(challenge.id) : null;
  if (next) retryChallenge(next.id);
}
function finishChallenge(res, log) {
  const passed = res.status === 'passed';
  challengeResult = res;
  if (!replaying) { challengeProgress = recordAttempt(progressNow(), challenge.id, passed); saveProgress(store, challengeProgress); }
  if (runLog) { saveRunLog({ challenge: challenge.id, passed, runs: innings.runs, wickets: innings.wickets, text: `${challenge.title}: ${passed ? 'passed' : 'failed'}` }); if (replaying) finishReplay(); }
  fillScorecard(log);
  $('liveChart').classList.remove('show'); // it would sit over the card
  const entry = progressNow()[challenge.id], passedCount = CHALLENGES.filter((x) => progressNow()[x.id] && progressNow()[x.id].passed).length;
  hud.title.textContent = passed ? 'Challenge passed' : 'Challenge failed';
  hud.msg.textContent = `${challenge.title} · ${goalText(challenge)}`;
  $('cardHi').innerHTML = [['Runs', `${innings.runs}/${innings.wickets}`], ['Fours', innings.fours], ['Sixes', innings.sixes], ['Tries', entry ? entry.tries : 0], ['Passed', `${passedCount} of ${CHALLENGES.length}`]]
    .map(([k, v], i) => `<div style="animation-delay:${0.7 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  hud.stats.textContent = passed ? (nextChallenge(challenge.id) ? 'Press N for the next one.' : 'That was the last one on the list.') : 'A retry starts from the same setup.';
  $('btn-again').innerHTML = 'Try again <kbd>Space</kbd>';
  $('btn-teams').innerHTML = 'Challenges <kbd>Esc</kbd>';
  $('btn-next').hidden = !(passed && nextChallenge(challenge.id));
  if (passed) sound.cheer(1); else sound.groan();
}

// ---- v6.2: practice (the nets). No toss, no innings limits, no score. Batting nets use a ball machine.
function startPractice(c0, mode = 'bat', opts = {}) {
  const c = beginRun(mode === 'bowl' ? 'practice-bowl' : 'practice-bat', c0, opts);
  fadeThrough(() => {
    newMatch({ ...c, overs: 100 });
    practiceOn = true; wearMesh.visible = false; wearBalls = 0; wearNow = 0;
    practiceMode = mode === 'bowl' ? 'bowl' : 'bat';
    practiceBall = null;
    match.setToss({ winner: 'user', decision: practiceMode === 'bat' ? 'bat' : 'bowl' });
    setupSides();
    startInnings({ intro: false });
    showNets();
  });
}
const netsEl = document.getElementById('nets');
// v8.6: nets hints (timing, footwork, aim, bowling), switchable, fewer once you get a topic right (src/nethints.js)
const coach = new NetCoach({ enabled: hintsEnabled((() => { try { return window.localStorage.getItem('cricket-nethints'); } catch { return null; } })()) });
const tipOf = (h) => (practiceOn && coach.enabled && h ? `Tip: ${h.text}` : '');
const joinWhy = (a, b) => [a, b].filter(Boolean).join(' · ');
function showNets() {
  coach.reset();
  document.body.classList.add('practice'); renderNets();
  netsCage.visible = true;
  for (const f of allFielders) f.anim.rig.setVisible(false);
  umpire.rig.setVisible(false);
  const hint = document.getElementById('nethint');
  if (hint) hint.innerHTML = practiceMode === 'bat'
    ? '<b>Batting nets</b> <kbd>Space</kbd> swing · <kbd>A</kbd>/<kbd>D</kbd> aim · <kbd>W</kbd> loft · <kbd>S</kbd> defend · <kbd>Q</kbd>/<kbd>E</kbd> stance · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave'
    : '<b>Bowling nets</b> <kbd>1</kbd>-<kbd>5</kbd> bowler · <kbd>Q</kbd>/<kbd>E</kbd> pace · <kbd>A</kbd>/<kbd>D</kbd> line · <kbd>W</kbd>/<kbd>S</kbd> length · <kbd>Space</kbd> release · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave';
}
function hideNets() {
  document.body.classList.remove('practice'); netsHtml = ''; if (netsEl) netsEl.innerHTML = '';
  netsCage.visible = false;
  for (const f of allFielders) f.anim.rig.setVisible(true);
  umpire.rig.setVisible(true);
}
let netsHtml = '';
function renderNets() {
  if (!practiceOn || !netsEl) return;
  const row = (k, title) => `<div class="nt-row"><span>${title}</span><div class="seg">${MACHINE_OPTIONS[k].map((v) => `<button data-m="${k}:${v}" class="${practiceMachine[k] === v ? 'on' : ''}">${MACHINE_LABELS[k][v]}</button>`).join('')}</div></div>`;
  const html =
    `<div class="nt-head"><b>Nets</b><small>${practiceMode === 'bat' ? 'batting' : 'bowling'} · no score, no wickets</small></div>` +
    (practiceMode === 'bat' ? row('pace', 'Pace') + row('line', 'Line') + row('length', 'Length') + row('type', 'Type')
      + `<div class="nt-row"><span>Shot</span><div class="seg">${FORCE_SHOTS.map((v) => `<button data-f="${v}" class="${practiceForce === v ? 'on' : ''}">${v === 'auto' ? 'Auto' : SHOT_LABEL[v]}</button>`).join('')}</div></div>`
      + `<div class="nt-row"><span>Hints</span><div class="seg"><button data-h="on" class="${coach.enabled ? 'on' : ''}">On</button><button data-h="off" class="${coach.enabled ? '' : 'on'}">Off</button></div></div>`
      + '<div class="nt-note">Takes effect from the next ball. Shot: Auto plays what your keys and the ball call for; pick one to force it.</div>'
      : `<div class="nt-row"><span>Hints</span><div class="seg"><button data-h="on" class="${coach.enabled ? 'on' : ''}">On</button><button data-h="off" class="${coach.enabled ? '' : 'on'}">Off</button></div></div><div class="nt-note">Spread ring and pitch map are always on. A new bowler can be chosen every 6 balls.</div>`) +
    `<button class="btn" id="ntExit">Leave nets <kbd>Esc</kbd></button>`;
  // v6.6: renderScore() calls this every frame in the nets; rebuilding identical HTML detached the buttons between
  // mouse-down and mouse-up, so clicks on the nets panel could be lost. Only touch the DOM when something changed.
  if (html === netsHtml && netsEl.firstChild) return;
  netsHtml = html;
  netsEl.innerHTML = html;
}

// ---- the toss: you call, the winner chooses to bat or bowl
const tossLater = (fn, ms) => { tossTimers.push(simAfter(fn, ms)); };
function clearToss() {
  tossTimers.forEach(simCancel);
  tossTimers = [];
  hud.toss.classList.remove('show');
  toss = { stage: 'idle' };
}
const tossBtn = (act, label, key) => `<button class="btn primary" data-act="${act}">${label} <kbd>${key}</kbd></button>`;
function setTossStage(stage) {
  toss.stage = stage;
  const btns = $('tossBtns');
  if (stage === 'call') {
    $('tossMsg').textContent = `${teamById(cfg.user).name}, call it`;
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
  stateTime = 0;
  runners.active = false;
  document.body.classList.remove('cinematic', 'user-bowling', 'aiming');
  document.body.classList.add('in-menu');
  for (const el of [hud.overlay, hud.result, hud.intro, hud.banner, hud.lower]) el.classList.remove('show');
  aimMarker.visible = false;
  $('tossFlagA').src = flagDataURL(cfg.user);
  $('tossFlagB').src = flagDataURL(cfg.opp);
  $('tossNameA').textContent = teamById(cfg.user).name;
  $('tossNameB').textContent = teamById(cfg.opp).name;
  if (dbg.toss) { finishToss(dbg.toss.userWins === false ? 'opp' : 'user', dbg.toss.decision || 'bat', null, null); return; }
  setTossStage('call');
  hud.toss.classList.add('show');
}
function tossAct(act) {
  if (toss.stage === 'call' && (act === 'heads' || act === 'tails')) flipFor(act);
  else if (toss.stage === 'choose' && (act === 'bat' || act === 'bowl')) chooseToss(act);
  else if (toss.stage === 'announce' && act === 'go') proceedToss();
}
function flipFor(call) {
  const r = resolveToss({ call, rnd: dbg.tossRnd || rand });
  toss.call = call; toss.flip = r.flip; toss.userWon = r.userWon;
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
      toss.decision = aiTossDecision({ time: cfg.time, rnd: dbg.tossRnd || rand });
      $('tossMsg').textContent = `It's ${face}. ${teamById(cfg.opp).name} won the toss and chose to ${toss.decision}.`;
      setTossStage('announce');
      tossLater(proceedToss, 2800);
    }
  }, 1900);
}
function chooseToss(decision) {
  toss.decision = decision;
  $('tossMsg').textContent = `You chose to ${decision}.`;
  setTossStage('announce');
  tossLater(proceedToss, 1300);
}
function proceedToss() {
  if (toss.stage !== 'announce') return;
  const { userWon, decision, call, flip } = toss;
  toss.stage = 'done';
  finishToss(userWon ? 'user' : 'opp', decision, call, flip);
}
function finishToss(winner, decision, call, flip) {
  match.setToss({ winner, decision, call, flip });
  clearToss();
  fadeThrough(() => { setupSides(); startInnings({ intro: true }); });
}
function tossLine() {
  const t = match.toss;
  const who = teamById(match.teamId(t.winner)).name;
  return `${who} won the toss and chose to ${t.decision}`;
}

function snapCamera() {
  camera.position.copy(CAM_HOME); shadowCam.copy(CAM_HOME); wideCut = false; hitCamT = 0;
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
  tracker = new PressureTracker({ maxBalls: match ? match.maxBalls : 30, ballsPerOver: innings.ballsPerOver }); lastQuality = 0.5; stand.reset(); drsLeft = freshReviews(); drsRun = null; hideDrs(); renderDrsInfo();
  setupHist.clear(); setupNow = { score: 0, reasons: [] };
  order.reset();
  stats.reset(); hatTrick.reset(); chartBalls = []; pitchedAt = null; renderLive($('liveChart'), null);
  userShots = [];
  aiCaptain.reset(); aiFieldReason = '';
  ai = null;
  queued = false;
  strikerRig = batters[0]; nonRig = batters[1];
  runners.active = false;
  lastBatterName = null; introduced = new Set();
  lastOver = -1;
  bowlerOvers = [0, 0, 0, 0, 0]; lastBowlerIdx = -1; curBowlerIdx = 0; pendingOver = null;
  freeHitNow = false; noBallNow = false;
  document.body.classList.remove('free-hit');
  deliveriesBowled = 0;
  overRuns = 0; overBreakShownFor = -1; overBreakOn = false; endReady();
  lastRuns = -1;
  hud.controls.classList.remove('min');
  curBowler = null;
  nextDelivery();
  renderScore();
  snapCamera();
  if (opts.intro && envIntro()) beginIntro();
  else if (userBatting && !practiceOn && match && (challenge || match.isChase || match.inSuper)) beginReady();
}

function showMenu() {
  if (simming) { simming = null; sound.hush(false); document.body.classList.remove('simming'); }
  endCover();
  endRun(); endReady();
  setState('menu');
  ballHeld = null;
  const practiceWas = practiceOn;
  practiceOn = false; practiceBall = null; hideNets();
  hidePitchMap(); fxr.reset(); fx.reset(); landMarker.visible = false; spreadRing.mesh.visible = false;
  runners.active = false;
  introSkipping = false;
  clearToss();
  queued = false;
  aimMarker.visible = false;
  hud.result.classList.remove('show');
  document.body.classList.remove('cinematic', 'aiming', 'user-bowling');
  document.body.classList.add('in-menu');
  hud.overlay.classList.remove('show');
  hud.intro.classList.remove('show');
  hud.banner.classList.remove('show');
  hud.lower.classList.remove('show');
  const wasChallenge = !!challenge, wasSeries = !!(cfg && cfg.series && !practiceWas);
  $('splash2').classList.remove('show');
  challenge = null; challengeResult = null;
  menu.show();
  if (wasChallenge) menu.go('challenges');
  else if (wasSeries) menu.go('series');
}
function goMenu() { fadeThrough(showMenu); }

// ---- intro cutscene: stadium flyover, then the two team cards, then PLAY!
function starsFor(t) {
  const n = Math.max(1, Math.min(5, Math.round((t.strength - 0.55) / 0.06)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}
function fillIntro() {
  $('introFlagA').src = flagDataURL(battingTeam.id);
  $('introFlagB').src = flagDataURL(fieldingTeam.id);
  $('introNameA').textContent = battingTeam.name.toUpperCase();
  $('introNameB').textContent = fieldingTeam.name.toUpperCase();
  $('introSub').textContent = `${cfg.overs} overs · ${cfg.time}${cfg.weather && cfg.weather !== 'clear' && WEATHER[cfg.weather] ? ' · ' + WEATHER[cfg.weather].label.toLowerCase() : ''} · ${tossLine()}`;
  { // v8.6: the weather report card (shown as its own stage after the team cards)
    const wr = weatherReport({ venueId: loadedVenue, weatherId: cfg.weather, time: cfg.time });
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    $('wcard').innerHTML = `<div class="wk">WEATHER AND PITCH REPORT</div><div class="wt">${esc(wr.title)}</div>` +
      `<div class="wrows">${wr.rows.map(([k, v]) => `<div class="wrow"><span>${esc(k)}</span>${esc(v)}</div>`).join('')}</div>` +
      `<div class="wln"><b>PITCH</b>${esc(wr.pitch)}</div>` +
      (wr.tags.length ? `<div class="wtags">${wr.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</div>` : '') +
      `<div class="wln"><b>TOSS</b>${esc(wr.toss.line)}</div><div class="wln"><b>FORECAST</b>${esc(wr.forecast)}</div>`;
  }
  { // v8.6: the opening batters and the opening bowler, shown in the intro so they are seen before the first ball
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const one = (c, tag) => `<div class="tcard pcard" style="--c:${c.cls === 'bowl' ? '#ff9f6b' : '#4fb3ff'}"><div class="pr">${esc(tag)}</div><div class="pn">${esc(c.t)}</div><div class="ln">${esc(c.s)}</div><div class="pcs">${c.chips.map(([a, b]) => `<span>${esc(a)}<b>${esc(b)}</b></span>`).join('')}</div></div>`;
    const cards = [];
    if (curBatter) cards.push(one(batterIntroCard({ name: curBatter.name, bat: curBatter.bat, power: curBatter.power, role: curBatter.role, left: lefty(curBatter), style: STYLE_LABEL[batterProfile(curBatter).style] }), 'On strike'));
    if (curNon) cards.push(one(batterIntroCard({ name: curNon.name, bat: curNon.bat, power: curNon.power, role: curNon.role, left: lefty(curNon), style: STYLE_LABEL[batterProfile(curNon).style] }), 'Non-striker'));
    if (curBowler) cards.push(one(bowlerIntroCard({ name: curBowler.short, type: curBowler.type, bowl: curBowler.bowl, specialty: giftText(bowlerGifts(curBowler)) }), 'Opening bowler'));
    $('bcards').innerHTML = cards.join('');
  }
  const bp = battingRoster.players;
  const star = bp.reduce((m, p) => (p.bat > m.bat ? p : m), bp[0]);
  const atk = bowlingRoster.attack;
  const head = (team, role) => `<div class="h"><img src="${flagDataURL(team.id)}" alt="" /><div><div class="role">${role}</div><b>${team.name}</b></div></div><div class="st">${starsFor(team)}</div>`;
  const A = $('tcardA'), B = $('tcardB');
  A.style.setProperty('--c', vivid(battingTeam));
  B.style.setProperty('--c', vivid(fieldingTeam));
  A.innerHTML = head(battingTeam, 'BATTING') +
    `<div class="ln"><span>Star batter</span> ${star.name} · BAT ${star.bat}</div>` +
    `<div class="ln"><span>Openers</span> ${bp[0].short} &amp; ${bp[1].short}</div>`;
  B.innerHTML = head(fieldingTeam, 'BOWLING') +
    `<div class="ln"><span>Spearhead</span> ${atk[0].name} · BWL ${atk[0].bowl}</div>` +
    `<div class="ln"><span>Attack</span> ${atk.slice(1, 4).map((p) => p.short).join(', ')}</div>`;
}
function beginIntro() {
  fillIntro();
  lowerQueue.length = 0; lowerCurrent = null; // the intro shows the opening cards itself, so the strips queued by the first delivery would only repeat them during ball 1
  // v7.7.5: remember what nextDelivery() set up (runup when you bat; pick/aim when you bowl) so the intro hands back to it.
  introResume = (state === 'pick' || state === 'aim' || state === 'runup') ? state : 'runup';
  setState('intro');
  introT = 0;
  introStageNow = null;
  introSkipping = false;
  document.body.classList.add('cinematic');
  holdLower();
  hud.intro.className = 'show';
  void hud.intro.offsetWidth;
  sound.cheer(0.5);
}
function endIntro() {
  // v8.7.2: skipping the intro before its batters stage threw the opening cards away (beginIntro clears the strips), so Sego never saw any: show them as strips instead
  if (['title', 'cards', 'weather'].includes(introStage(introT)) && !practiceOn && gfxOn() && deliveriesBowled <= 1 && curBatter && curBowler) {
    for (const b of [curBatter, curNon]) if (b) showCard(batterIntroCard({ name: b.name, bat: b.bat, power: b.power, role: b.role, style: STYLE_LABEL[batterProfile(b).style] }));
    showCard(bowlerIntroCard({ name: curBowler.short, type: curBowler.type, bowl: curBowler.bowl, specialty: giftText(bowlerGifts(curBowler)) }));
  }
  hud.intro.className = '';
  document.body.classList.remove('cinematic');
  introSkipping = false;
  snapCamera();
  if (visualCam() === 'broadcast') { // v8.15: the intro ends on this view, so start there and not from the Classic home
    const h = broadcastHome(userBatting ? 'bat' : 'bowl', 'run');
    bcPos.set(...h.pos); bcLook.set(...h.look); bcPosInit = true; camera.position.copy(bcPos);
  }
  setState(introResume); // was always 'runup', which bowled a ball that was never prepared when you bowl first
  stateTime = 0;
  introResume = 'runup';
}
function skipIntro() {
  if (state !== 'intro' || introSkipping) return;
  introSkipping = true;
  fadeThrough(endIntro);
}

// v7.3: the break between overs. The game stays in 'result' (so camera and fielders carry on) while the card shows for
// about 4 s of simulation time; Space or a click skips it. Because it runs on sim time and its skip is a logged input, replays match.
let overBreakOn = false, overBreakT = 0, overBreakShownFor = -1;
function beginOverBreak() {
  overBreakOn = true; overBreakT = 0; overBreakShownFor = innings.legalBalls;
  const sum = overSummary(lastOverEntries(innings.history, innings.ballsPerOver));
  const n = innings.legalBalls / innings.ballsPerOver;
  const bi = curBowlerIdx, bs = curBowler ? stats.bowler(bi) : null;
  const dots = sum.labels.map((l) => `<b class="${l === 'W' ? 'w' : l === '4' ? 'f' : l === '6' ? 's' : ''}">${l}</b>`).join('');
  const need = match.target ? Math.max(0, match.target - innings.runs) : 0;
  const chase = match.target ? `<div class="row">${need > 0 ? `${battingTeam.name} need ${need} from ${innings.maxOvers * innings.ballsPerOver - innings.legalBalls} balls` : 'Target reached'}</div>` : '';
  $('overcard').innerHTML =
    `<div class="k">END OF OVER ${n}</div>` +
    `<div class="big">${innings.runs}/${innings.wickets}<small>${innings.oversText} ov · RR ${innings.runRate.toFixed(2)}</small></div>` +
    `<div class="dots">${dots}</div>` +
    `<div class="row">${sum.maiden ? 'MAIDEN' : `${sum.runs} run${sum.runs === 1 ? '' : 's'}`}${sum.wickets ? ` · ${sum.wickets} wicket${sum.wickets > 1 ? 's' : ''}` : ''}</div>` +
    (bs && curBowler ? `<div class="row">${curBowler.short}  ${bs.wickets}-${bs.runs} (${oversFromBalls(bs.balls)})</div>` : '') + chase +
    `<div class="hint">Space to continue</div><div class="bar"><i id="obbar"></i></div>`;
  $('overcard').classList.add('show');
  if (commentaryOn()) say(overLine({ over: n, runs: sum.runs, wickets: sum.wickets, maiden: sum.maiden, score: { runs: innings.runs, wickets: innings.wickets }, need, balls: innings.maxOvers * innings.ballsPerOver - innings.legalBalls }));
  stadium.wave(4);
}
// v7.3: broadcast-style splash at the start of each innings. Purely visual (CSS animation, never blocks play).
function showInningsSplash() {
  if (challenge) return; // the ready card (batting) or the banner at the start (bowling) gives the goal
  const n = match.isChase ? 2 : 1;
  const sub = match.target ? `${battingTeam.name} need ${match.target} to win` : `${battingTeam.name} bat first · ${cfg.overs} overs`;
  $('sp2k').textContent = `${n === 2 ? '2ND' : '1ST'} INNINGS${match.inSuper ? ' · SUPER OVER' : ''}`;
  $('sp2t').textContent = `${battingTeam.name} vs ${fieldingTeam.name}`;
  const ppo = practiceOn || ppOff() ? 0 : powerplayOvers(match.maxOvers);
  $('sp2s').textContent = ppo && !match.inSuper ? `${sub} · powerplay ${ppo} over${ppo > 1 ? 's' : ''}` : sub;
  const el = $('splash2');
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
// v7.10.1: a "get ready" card before the first ball of an innings you bat after the first (the chase, a super over). It waits
// for you (Space or a click), then the bowler holds at his mark for a short beat before running in. Sim time, so replays match.
let readyOn = false, readyT = 0, readyGo = -1; // readyGo: sim seconds left of the beat after you press start (-1 = still waiting)
const READY_BEAT = 1.5, READY_AUTO = 5; // v8.15: the card closes by itself after READY_AUTO sim seconds (V8OFF=autoready)
function beginReady() {
  readyOn = true; readyT = 0; readyGo = -1;
  const balls = innings.maxOvers * innings.ballsPerOver;
  const op = battingRoster.players;
  $('overcard').innerHTML = challenge
    ? `<div class="k">ONE-OVER CHALLENGE · GET READY</div>` +
      `<div class="row"><b>${challenge.title}</b></div><div class="row">${goalText(challenge)}</div>` +
      `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${curBowler ? curBowler.short : fieldingTeam.name}</div>` +
      `<div class="hint" id="readyhint">Press Space to start now</div>`
    : `<div class="k">${match.inSuper ? 'SUPER OVER' : '2ND INNINGS'} · GET READY</div>` +
    `<div class="big">${match.target}<small>to win</small></div>` +
    `<div class="row">${battingTeam.name} need ${match.target} from ${balls} balls</div>` +
    `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${curBowler ? curBowler.short : fieldingTeam.name}</div>` +
    `<div class="hint" id="readyhint">Press Space to start now</div>`;
  $('overcard').classList.add('show');
}
// Pressing start hides the card and gives READY_BEAT seconds with the bowler at his mark before he runs in.
function goReady() {
  if (!readyOn || readyGo >= 0) return;
  readyGo = READY_BEAT;
  $('overcard').classList.remove('show');
}
function endReady() {
  if (!readyOn) return;
  readyOn = false; readyGo = -1;
  $('overcard').classList.remove('show');
}
function endOverBreak() {
  overBreakOn = false;
  $('overcard').classList.remove('show');
}

function nextDelivery() {
  endOverBreak();
  resetStumps();
  hidePitchMap(); fxr.clearTrail(); bounceInfo = null; relFx = null;
  swing = { active: false, t: 0, hitDone: false, aim: 0, loft: false, used: false, defend: false, advance: false, advanceDist: 0, ai: false };
  endCover();
  hitInfo = null; passInfo = null; plan = null; padDone = false; settleT = 0; pitchedAt = null; $('liveChart').classList.remove('show');
  resultPending = null;
  runners.active = false;
  hud.delivery.classList.remove('show');

  // A new over changes the strike and the bowler (you choose when you bowl, the AI picks when it does).
  const overIdx = Math.floor(innings.legalBalls / innings.ballsPerOver);
  const newOver = overIdx !== lastOver;
  if (lastOver !== -1 && newOver) { order.endOver(); swapRigs(); }
  curBatter = battingRoster.players[order.striker];
  curNon = order.nonStriker === null ? null : battingRoster.players[order.nonStriker];
  if (practiceOn && userBatting) { // the machine bowls: a spinner's action for Spin, otherwise a seamer's
    practiceBall = resolveMachine(practiceMachine);
    const want = machineBowlerType(practiceBall.type);
    const at = bowlingRoster.attack;
    const idx = at.findIndex((p) => (p.type === 'spin' ? 'spin' : 'pace') === want);
    curBowlerIdx = idx < 0 ? 0 : idx;
    curBowler = at[curBowlerIdx];
    continueDelivery(null);
    return;
  }
  if (newOver) {
    pendingOver = { prevBowler: curBowler, prevBowlerIdx: curBowlerIdx };
    pickOpts = bowlerOptions({ attack: bowlingRoster.attack, oversBowled: practiceOn ? [] : bowlerOvers, last: practiceOn ? -1 : lastBowlerIdx, matchOvers: practiceOn ? 100 : match.maxOvers });
    if (!userBatting) { enterPick(); return; }
    chooseBowler(aiPickBowler({ attack: bowlingRoster.attack, options: pickOpts }));
    return;
  }
  continueDelivery(null);
}

// ---- choosing the bowler for an over (v6)
function enterPick() {
  setState('pick');
  stateTime = 0;
  pickSel = aiPickBowler({ attack: bowlingRoster.attack, options: pickOpts });
  renderPickPanel();
}
function renderPickPanel() {
  const at = bowlingRoster.attack;
  const max = maxOversPer(match.maxOvers);
  const overNo = Math.floor(innings.legalBalls / innings.ballsPerOver) + 1;
  const rows = pickOpts.map((o) => {
    const b = at[o.idx];
    return `<button class="bw${o.idx === pickSel ? ' on' : ''}" data-bowler="${o.idx}" ${o.available ? '' : 'disabled'}>` +
      `<kbd>${o.idx + 1}</kbd><b>${b.short}</b><small>${b.type} · BWL ${b.bowl}</small>` +
      (practiceOn ? '</button>' : `<i>${o.overs}/${o.max} ov${o.reason ? ' · ' + o.reason : ''}</i></button>`);
  }).join('');
  hud.bowlpanel.innerHTML =
    (practiceOn
      ? `<div class="bp-head"><b>Nets: choose your bowler</b><small>any bowler, as often as you like</small><span>${ballsLabel(deliveriesBowled, 'bowl')}</span></div>`
      : `<div class="bp-head"><b>Over ${overNo}: choose your bowler</b><small>max ${max} over${max === 1 ? '' : 's'} each, none twice running</small><span>${innings.runs}/${innings.wickets}</span></div>`) +
    `<div class="bwlist">${rows}</div>` +
    `<button class="btn primary" id="bpPick">Bowl ${at[pickSel].short} <kbd>Space</kbd></button>`;
}
function pickStep(dir) {
  const n = pickOpts.length;
  for (let k = 1; k <= n; k++) {
    const i = (pickSel + dir * k + n * 4) % n;
    if (pickOpts[i].available) { pickSel = i; break; }
  }
  sound.ui();
  renderPickPanel();
}
function pickSet(idx, confirm = false) {
  if (!canPick(pickOpts, idx)) return;
  pickSel = idx;
  if (confirm) { confirmPick(); return; }
  sound.ui();
  renderPickPanel();
}
function confirmPick() {
  if (state !== 'pick' || !canPick(pickOpts, pickSel)) return;
  sound.ui(true);
  chooseBowler(pickSel);
}
function chooseBowler(idx) {
  const o = pendingOver;
  pendingOver = null;
  curBowlerIdx = idx;
  curBowler = bowlingRoster.attack[idx];
  bowlerOvers[idx] = (bowlerOvers[idx] || 0) + 1;
  lastBowlerIdx = idx;
  continueDelivery(o || { prevBowler: null, prevBowlerIdx: 0 });
}

// The rest of getting a delivery ready, once the bowler is known. `o` is set at the start of an over.
function continueDelivery(o) {
  const overIdx = Math.floor(innings.legalBalls / innings.ballsPerOver);
  const prevBowler = o ? o.prevBowler : null, prevBowlerIdx = o ? o.prevBowlerIdx : 0;
  powerMul = 0.85 + 0.3 * (curBatter.power / 100);
  windowMul = (0.85 + 0.3 * (curBatter.bat / 100)) * (humanBats() ? difficultyOf(cfg.difficulty).userWindow * windowFor(simCam) : 1)
    * (practiceOn || standOff() ? 1 : settleWindow(stand.balls)); // v8.3: a settled pair reads the ball a little better, a fresh one a little worse
  batStrengths = strengthsFor(curBatter, batterStyle(curBatter));
  strikerRig.setKit(lookFor(curBatter.name));
  strikerRig.setTraits(traitsFor(curBatter.name));
  if (curNon) { nonRig.setKit(lookFor(curNon.name)); nonRig.setTraits(traitsFor(curNon.name)); }
  bowlerAnim.setKit(lookFor(curBowler.name));
  bowlerAnim.setTraits(traitsFor(curBowler.name));
  bowlerKind = curBowler.type === 'spin' ? 'spin' : 'pace';
  bowlerAct = actionFor(curBowler.name, bowlerKind, curBowler.bowl);
  const roundNow = roundTheWicket(curBowler.name, overIdx); // animation only: which side of the stumps he runs in from
  bowlerAnim.setAction(bowlerAct, roundNow);
  const sgn = bowlerAct.left ? -1 : 1, relX = (roundNow ? -0.25 : 0.2) * sgn;
  BOWLER_RELEASE.x = relX;
  bowlerStart.set(relX + (dbg.v8off && dbg.v8off.umpire ? (bowlerKind === 'pace' ? 0.4 : 0.2) : (bowlerKind === 'pace' ? RUN_WIDE_PACE : RUN_WIDE_SPIN)) * sgn, 0, BOWL_Z - (bowlerKind === 'pace' ? 7 : 3.4));
  applySetting(bowlerKind);
  resetFielders();
  placeRoles();
  umpire.setMode('stand');
  renderCards();
  if (o && lastOver !== -1 && prevBowler) overRuns = 0;
  if (lastBatterName !== null && lastBatterName !== curBatter.name) lastBatterChanged = true; // pacing only (a longer pre-ball ritual): unchanged from before, so ball gaps stay as you accepted them
  const batCard = (b) => batterIntroCard({ name: b.name, bat: b.bat, power: b.power, role: b.role, style: STYLE_LABEL[batterProfile(b).style] });
  for (const b of [curBatter, curNon]) { // a card for each batter the first time he is at the crease (openers at the start, a new batter after a wicket)
    if (!b || introduced.has(b.name)) continue;
    introduced.add(b.name);
    if (practiceOn) continue;
    if (gfxOn()) showCard(batCard(b));
    else if (deliveriesBowled > 0) showLower('New batter', b.name, `BAT ${b.bat} · PWR ${b.power}`);
  }
  if (gfxOn() && deliveriesBowled === 0) { // v8.6: the opening bowler gets a card at the start of an innings
    showCard(bowlerIntroCard({ name: curBowler.short, type: curBowler.type, bowl: curBowler.bowl, specialty: giftText(bowlerGifts(curBowler)) }));
  }
  if (gfxOn() && deliveriesBowled > 0 && lastOver !== -1 && curBowlerIdx !== prevBowlerIdx && (!stats.bowl.has(curBowlerIdx) || stats.bowl.get(curBowlerIdx).balls === 0)) { // v8.4: a bowler's first over
    const g = giftText(bowlerGifts(curBowler));
    showCard(bowlerIntroCard({ name: curBowler.short, type: curBowler.type, bowl: curBowler.bowl, specialty: g }));
  }
  if (deliveriesBowled === 0 && !practiceOn) showInningsSplash();
  if (o && !practiceOn && !ppOff() && innings.legalBalls > 0 && innings.legalBalls === powerplayOvers(match.maxOvers) * innings.ballsPerOver) showLower('Powerplay over', 'Fielders can go back', `the limit of ${PP_OUTSIDE} outside the circle is over`); // v8.3
  deliveriesBowled++;
  if (deliveriesBowled === 7) hud.controls.classList.add('min');
  lastBatterName = curBatter.name;
  lastOver = overIdx;

  ballHeld = null;
  ballMesh.visible = false;
  blob.visible = false;
  bowler.position.copy(bowlerStart);
  releaseT = 0;
  stepTimer = 0;
  ai = null;
  freeHitNow = innings.freeHit;
  noBallNow = false;
  document.body.classList.toggle('free-hit', freeHitNow);
  if (freeHitNow) showBanner('FREE HIT', '#ffd23f', 'only a run out can dismiss the batter');
  if (!userBatting) { enterAim(); return; } // the user picks pace, line and length, then releases on the meter
  prepareDelivery(null, null);
}

// ---- the user's bowling: choose line and length, then bowl
function enterAim() {
  setState('aim');
  stateTime = 0;
  aimProf = bowlerProfile(curBowler, () => 0.5);
  spreadCur.x = spreadCur.z = -1;
  renderBowlPanel();
  updateAimMarker();
}
function aimStep(kind, dir) {
  if (kind === 'pace') aimSel.pace = stepPace(aimSel.pace, dir);
  else if (kind === 'line') aimSel.line = stepChoice(LINES, aimSel.line, dir);
  else if (kind === 'field') { fieldChoice = stepList(FIELD_PRESETS, fieldChoice, dir); applySetting(bowlerKind); resetFielders(); }
  else if (kind === 'spin') aimSel.spin = stepList(SPIN_KINDS, aimSel.spin, dir);
  else if (kind === 'ball') aimSel.ball = stepList(PACE_KINDS, aimSel.ball, dir); // v8.1: a pace bowler chooses his delivery too
  else if (kind === 'amount') aimSel.amount = stepList(SPIN_AMOUNTS, aimSel.amount, dir);
  else aimSel.length = stepChoice(LENGTHS, aimSel.length, dir);
  sound.ui();
  renderBowlPanel();
  updateAimMarker();
}
function updateAimMarker() {
  const [lo, hi] = LENGTH_RANGE[aimSel.length];
  aimMarker.position.set(LINE_X[aimSel.line] * batSgn(), 0.04, BAT_Z - (lo + hi) / 2);
}
const meterEl = { dot: null };
let batHint = null; // v8.1: a hint about the batter at the crease, shown while you choose
// v8.6: the wear level for the next delivery, and the overlay that shows it
function updateWear() {
  const total = (cfg && cfg.overs ? cfg.overs : 0) * 6 * 2;
  wearNow = wearOn() ? wearLevel(wearBalls, total, wearRateNow) : 0;
  wearMesh.material.opacity = Math.min(0.7, wearNow * 0.75);
  wearMesh.visible = wearNow > 0.03;
  updateFade(fadeProgress());
}
const wearText = (kind) => (practiceOn || !wearOn() || wearNow < 0.12 ? '' : `Pitch ${wearWord(wearNow)}${kind === 'spin' && turnGainPct(wearNow) >= 3 ? ` · turn +${turnGainPct(wearNow)}%` : ''}`);
function renderBowlPanel() {
  batHint = batterHint(batStrengths, { spin: bowlerKind === 'spin' });
  // v8.1.1: the set-up indicator (three pips: how much the best next ball would gain) and the ground's conditions
  const sm = practiceOn ? { pips: 0, text: '' } : setupMeter(histOf(order.striker), batStrengths, bowlerKind);
  const cl = practiceOn ? '' : [conditionLine(venueById(loadedVenue), cfg.weather, bowlerKind), wearText(bowlerKind)].filter(Boolean).join(' · ');
  const setupLine = !sm.text && !cl ? '' : `<div class="mlab sub">${cl ? `<span><i class="hint cond">${cl}</i></span>` : '<span></span>'}<span>${sm.text || sm.pips ? `<i class="hint setup" title="How much the best next ball would gain: change length, line or pace after a run of the same">Set-up ${'●'.repeat(sm.pips)}${'○'.repeat(3 - sm.pips)}${sm.text ? ' · ' + sm.text : ''}</i>` : ''}</span></div>`;
  const seg = (list, labels, cur, attr) => list.map((v) => `<button data-${attr}="${v}" class="${v === cur ? 'on' : ''}">${labels[v]}</button>`).join('');
  const grp = (label, keys, body) => `<div class="bp-g"><span>${label} ${keys}</span><div class="seg">${body}</div></div>`;
  hud.bowlpanel.innerHTML =
    `<div class="bp-bar"><div class="bp-grid">` +
    (bowlerKind === 'spin'
      ? grp('Flight', '<kbd>Q</kbd><kbd>E</kbd>', seg(PACES, FLIGHT_LABEL, aimSel.pace, 'pace')) +
        grp('Ball', '<kbd>Z</kbd>', seg(SPIN_KINDS, SPIN_LABEL, aimSel.spin, 'spin')) +
        grp('Spin', '<kbd>X</kbd>', seg(SPIN_AMOUNTS, AMOUNT_LABEL, aimSel.amount, 'amt'))
      : grp('Pace', '<kbd>Q</kbd><kbd>E</kbd>', seg(PACES, PACE_LABEL, aimSel.pace, 'pace')) +
        grp('Ball', '<kbd>Z</kbd>', seg(PACE_KINDS, PACE_BALL_LABEL, aimSel.ball, 'ball')) +
        (aimSel.ball === 'stock' ? '' : grp('Move', '<kbd>X</kbd>', seg(SPIN_AMOUNTS, AMOUNT_LABEL, aimSel.amount, 'amt')))) +
    grp('Field', '<kbd>F</kbd>', seg(FIELD_PRESETS, FIELD_LABEL, fieldChoice, 'field')) +
    grp('Line', '<kbd>A</kbd><kbd>D</kbd>', seg(mirrorsKeys(simCam) ? [...LINES].reverse() : LINES, LINE_LABEL, aimSel.line, 'line')) +
    grp('Length', '<kbd>S</kbd><kbd>W</kbd>', seg(LENGTHS, LENGTH_LABEL, aimSel.length, 'len')) +
    `</div></div>` +
    `<div class="bp-meter"><div class="mtrack"><div id="mGood"></div><div id="mPerfect"></div><div id="mDot"></div></div>` +
    `<div class="mlab"><span><b>${curBowler.short}</b> ${curBowler.type} · ${curBowler.bowl}${giftText(bowlerGifts(curBowler)) ? ` · ${giftText(bowlerGifts(curBowler))}` : ''} &nbsp;to&nbsp; ${curBatter.short}${lefty(curBatter) ? ' (LH)' : ''} · ${curBatter.bat}${batHint ? ` · <i class="hint ${batHint.kind}">${batHint.text}</i>` : ''}</span><span>press <kbd>Space</kbd> in the zone</span></div>${setupLine}</div>`;
  const L = meterLayout(cfg.difficulty);
  const setZone = (id, a, b) => { const el = $(id); el.style.left = `${a * 100}%`; el.style.width = `${(b - a) * 100}%`; };
  setZone('mGood', L.goodFrom, L.goodTo);
  setZone('mPerfect', L.perfectFrom, L.perfectTo);
  meterEl.dot = $('mDot');
}
// The release marker sweeps while you choose; where it is when you press decides your accuracy.
function updateMeter() {
  if (!meterEl.dot || !meterEl.dot.isConnected) meterEl.dot = $('mDot');
  if (!meterEl.dot) return;
  meterEl.dot.style.left = `${meterPos(stateTime, meterOf(cfg.difficulty).period) * 100}%`;
}
function launchDelivery(posOverride) {
  if (state !== 'aim') return;
  const pos = posOverride !== undefined ? posOverride : meterPos(stateTime, meterOf(cfg.difficulty).period);
  const rel = resolveRelease({ pace: aimSel.pace, pos, difficulty: cfg.difficulty, rnd: dbg.noBallRnd || rand, legacy: !!(dbg.v8off && dbg.v8off.relcost) });
  const bowlTip = practiceOn && coach.enabled ? tipOf(coach.bowl({ grade: rel.grade, length: aimSel.length, line: aimSel.line, weak: batHint })) : '';
  showTiming(rel.label, rel.grade === 'perfect' || rel.grade === 'good' ? 'good' : rel.grade === 'poor' ? 'bad' : '', bowlTip);
  sound.ui(true);
  prepareDelivery({ ...aimSel }, rel);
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
let aiCtx = null;
function planAI() {
  const arr = predictArrival();
  arrNow = arr;
  lastQuality = ballQuality({ x: arr.x, y: arr.y, pitchLen, speed: ballSpeed, move: moveNow, slower: variation.speedMul < 0.8, spin: bowlerKind === 'spin' });
  if (!(dbg.v8off && dbg.v8off.setup)) lastQuality = Math.max(0, Math.min(1, lastQuality + 0.1 * setupNow.score)); // v8.1.1: a set-up ball is harder to read
  const situation = {
    chasing: match.isChase, target: match.target,
    runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls,
    maxBalls: match.maxBalls, maxWickets: match.maxWickets,
    ...(ppOff() ? {} : { pp: ppNow() }), // v8.3: the real powerplay drives his powerplay intent
  };
  const plan = aiShotPlan({
    batter: curBatter,
    ball: {
      x: arr.x * batSgn(), y: arr.y, speed: ballSpeed, spin: bowlerKind === 'spin',
      move: Math.min(1, (Math.abs(variation.swing) + Math.abs(variation.turn)) / 3),
      slower: variation.speedMul < 0.8, len: pitchLen,
    },
    strengths: batStrengths,
    situation, difficulty: cfg.difficulty, rnd: dbg.aiRnd || rand,
    quality: lastQuality, pressure: tracker.value(situation), tune: dbg.aiTune || null,
    profile: aiProfileNow = batterProfile(curBatter, dbg.noSpread ? null : cfg.difficulty), faced: tracker.faced,
    field: practiceOn || dbg.noGapAI ? null : fielders.map((f) => [f.home.x * batSgn(), f.home.z]),
  });
  aiIntentNow = plan.intent;
  aiCtx = { left: match.maxBalls - innings.legalBalls, need: match.isChase ? match.target - innings.runs : null, wk: innings.wickets, swing: plan.swing, loft: !!plan.loft, defend: !!plan.defend, intent: +plan.intent.toFixed(2) }; // v8.4 measurement
  const half = CONTACT_HALF * windowMul;
  const swingAt = plan.swing ? Math.max(0, timeToZ(CONTACT_Z + Math.min(plan.t, 1) * half) - 0.12) : 0;
  return { plan, swingAt };
}

const base_ = (o) => ({ name: 'Good length', swing: 0, turn: 0, speedMul: 1, length: null, ...o });
// Build the delivery. choice = { line, length } from the user, or null for the AI bowler.
let lastBatterChanged = false;
const simCamKey = () => (simCam === 'broadcast' ? 1 : 0);
// a last over, or a chase that is still close in its closing stages
function isTenseNow() {
  if (!match || practiceOn) return false;
  const left = match.maxBalls - innings.legalBalls;
  if (challenge) return left <= 2; // the whole challenge is a last over: hold only its end
  if (left <= innings.ballsPerOver) return true;
  if (!match.isChase || left > match.maxBalls * 0.3) return false;
  const pr = winProbability({ target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets });
  return pr > 0.3 && pr < 0.7;
}
function prepareDelivery(choice, rel) {
  // The bowler's rating shapes speed, accuracy and wides; the variation shapes the movement.
  const prof = bowlerProfile(curBowler);
  const gifts = bowlerGifts(curBowler);
  prof.lineSpread /= gifts.control; // v8.1: a steady bowler strays less (a loose one more); averages out
  variation = pickVariation(curBowler);
  if (choice && !practiceOn && bowlerKind === 'spin') variation = userSpinVariation(curBowler, { kind: choice.spin, amount: choice.amount, pace: choice.pace }, dbg.bowlRnd || rand); // v7.7
  let line, length;
  const machineOn = practiceOn && userBatting && !!practiceBall;
  if (machineOn) {
    // the ball machine: your settings, a small fixed error and never a wide
    const pb = practiceBall;
    const mv = machineVariation(pb.type, dbg.bowlRnd || rand);
    const ud = userDelivery({ profile: { ...prof, wideChance: 0 }, line: pb.line, length: pb.length, difficulty: 'medium', errMul: MACHINE_ERR, rnd: dbg.bowlRnd || rand });
    variation = { ...mv, name: nameForChoice({ ...mv, name: mv.name === 'Straight' ? 'Good length' : mv.name }, pb.length, bowlerKind) };
    line = ud.line; length = ud.length;
  } else if (choice) {
    // v8.1: a pace bowler chooses the delivery too; trying more costs accuracy, and it only works at the right length
    let risk = { errMul: 1 };
    if (!practiceOn && bowlerKind === 'pace') {
      variation = userPaceVariation(curBowler, { kind: choice.ball, amount: choice.amount, length: choice.length }, dbg.bowlRnd || rand);
      risk = paceRisk({ kind: choice.ball, amount: choice.amount, length: choice.length, gifts });
    }
    const ud = userDelivery({ profile: prof, line: choice.line, length: choice.length, difficulty: cfg.difficulty, errMul: (rel ? rel.errMul : 1) * risk.errMul, wideAdd: rel ? rel.wideAdd || 0 : 0, rnd: dbg.bowlRnd || rand });
    variation = { ...variation, length: null, name: nameForChoice(variation, choice.length, bowlerKind) };
    deliveryNote = { grade: rel ? rel.grade : null, wide: !!ud.wide };
    line = ud.line; length = ud.length;
  } else {
    const wide = rand() < prof.wideChance;
    line = wide
      ? (rand() < 0.5 ? -1 : 1) * (1.3 + rand() * 0.5)
      : (rand() - 0.5) * prof.lineSpread * 1.1;
    const [lo, hi] = variation.length || [prof.lengthMin, prof.lengthMax];
    length = lo + rand() * (hi - lo);
    // v8.1.1: with some probability he follows the plan that sets this batter up (src/setup.js), instead of a random ball
    const sp = practiceOn ? null : aiSetupPlan(histOf(order.striker), batStrengths, bowlerKind, { rnd: rand, use: AI_SETUP_USE[cfg.difficulty] ?? 0.4 });
    if (sp) {
      length = sp.len + (rand() - 0.5) * 0.6;
      line = wide ? line : sp.x + (rand() - 0.5) * prof.lineSpread * 0.8;
      if (bowlerKind === 'pace' && sp.speed === 'slow') variation = base_({ name: 'Slower ball', speedMul: 0.76 });
      else if (variation.speedMul < 0.85 || /^(Yorker|Bouncer)$/.test(variation.name)) variation = base_({});
      variation = { ...variation, length: null, name: nameForChoice(variation, sp.band === 'length' ? 'good' : sp.band, bowlerKind) };
    }
  }
  ballSpeed = machineOn ? machineSpeed(practiceBall) : prof.speed * variation.speedMul * (rel ? rel.speedMul : 1);
  noBallNow = machineOn ? false : rel ? rel.noBall : (dbg.noBallRnd || rand)() < aiNoBallChance(prof);
  // v8.1.1: the ground and the weather change the movement, the bounce and the pace off the pitch (not in the nets)
  // v8.6 pitch wear: the more that has been bowled on it, the more it turns and the less it bounces (V8OFF=wear)
  const cm = practiceOn ? null : wearOn() ? applyWear(condMul, wearNow, wearBalls) : condMul;
  if (!practiceOn) { wearBalls++; updateWear(); }
  variation = applyConditions(variation, bowlerKind, cm);
  const bf = bounceFactors(cm);
  // v8.9: lines are chosen on the batter's own off side (the user's Off / Leg, the AI's set-up plan); a left-hander mirrors them.
  // Swing and turn from the bowler himself keep their world direction (the natural matchup); the user's Away / In pick follows the batter.
  const hs = batSgn();
  if (hs < 0 && choice && !practiceOn && bowlerKind === 'pace') variation = { ...variation, swing: variation.swing * hs };
  delivery = makeDelivery({ speed: ballSpeed, length, line: line * hs, swing: variation.swing, turn: variation.turn, bvy: bf.bvy, bvz: bf.bvz });
  // v8.1.1: how far this ball follows from what the batter has faced
  { const rec = practiceOn ? null : setupRecord({ len: length, x: line, kind: bowlerKind, speedMul: variation.speedMul });
    setupNow = rec ? { ...setupScore(histOf(order.striker), rec, batStrengths), rec } : { score: 0, reasons: [], rec: null }; }
  pitchLen = length;
  moveNow = Math.min(1, Math.max(Math.abs(variation.swing || 0) / 2.6, Math.abs(variation.turn || 0) / 3));
  // v8.9 matchup (V8OFF=lefty): movement away from the batter's bat (+) is harder to read than movement into him (-). It is signed
  // and centred, so a right-hander sees the mirror of what a left-hander sees from the same bowler; at most +-3% of the hitting window.
  matchupNow = dbg.v8off && dbg.v8off.lefty || practiceOn ? 0 : Math.max(-1, Math.min(1, Math.sign((variation.swing || 0) + (variation.turn || 0)) * hs * moveNow));
  windowMul *= 1 - MATCHUP_WINDOW * matchupNow;
  bounceInfo = userBatting ? predictBounce(delivery) : null; // drawn only while the marker is on, which can change mid-ball
  relFx = rel ? releaseProfile({ grade: rel.grade, pace: rel.pace }) : null;
  aimTarget = choice ? (() => { const a = aimPoint(choice.line, choice.length); return { ...a, x: a.x * hs }; })() : null;
  pitchReportNow = null;
  hidePitchMap();
  fxr.clearTrail();
  runupTime = (bowlerKind === 'pace' ? 1.1 : 0.85) * runupScale(cfg.pace) + bowlerAct.release; // v7.12: +-0.05 s by action

  const [x, y, z] = delivery.pos;
  const [vx, vy, vz] = delivery.vel;
  ballHeld = null;
  Object.assign(ball, { x, y, z, vx, vy, vz, bounces: 0, onPitch: true, ax: delivery.ax, turn: delivery.turn, pitchX: delivery.pitchX, bvy: delivery.bvy, bvz: delivery.bvz });
  trackPts.length = 0; trackN = 0; trackBounce = null;
  ballHeld = null;
  ballMesh.visible = false;
  blob.visible = false;
  bowler.position.copy(bowlerStart);
  releaseT = 0;
  stepTimer = 0;
  setState('runup');
  stateTime = 0;
  // v8.2: the bowler stands at his mark and the batter settles before the run-up (not in the nets); the length is derived from
  // the ball number, never from a random source, so a replay keeps the same timeline
  const nb = lastBatterChanged;
  lastBatterChanged = false;
  ritualLeft = practiceOn || simming || dbg.v8off && dbg.v8off.ritual ? 0 : ritualTime(cfg.pace, { newOver: innings.legalBalls % innings.ballsPerOver === 0, newBatter: nb, tense: isTenseNow(), jitter: jitterOf(innings.legalBalls, innings.runs, innings.wickets, simCamKey()) });
  if (!practiceOn && !simming) { const ss = suspenseSeconds(isTenseNow(), ritualLeft); if (ss > 0) sound.suspense(ss); } // v8.7
  startRecording();
  ai = humanBats() ? null : planAI();
}

// Where the ball will be (x, height) when it reaches the bat, used to choose the shot animation.
function predictArrival() {
  const b = { ...ball };
  for (let i = 0; i < 600 && b.z < CONTACT_Z; i++) stepBall(b, 1 / 120);
  return { x: b.x, y: b.y };
}

function startSwing(p = null) {
  if (state !== 'runup' && state !== 'bowling') return;
  if (swing.used) return;
  if (!humanBats() && !p) return; // the user only bats when their side does
  if (ritualLeft > 0 && !p) return; // v8.2: the bowler has not started his run-up yet
  const nowS = simNow();
  const held = (k) => heldRecently({ down: keys[k], releasedAt: keyRel[k], now: nowS, grace: assistOf(cfg.difficulty).grace });
  const o = p || { aim: (held('d') ? 1 : 0) - (held('a') ? 1 : 0), loft: held('w'), defend: held('s'), advance: held('shift') && !held('s') };
  swing.zStart = ball.z; swing.vzStart = Math.max(1, ball.vz);
  swing.used = true;
  swing.active = true;
  swing.t = 0; swing.pt = 0; swing.judged = false;
  swing.aim = p ? o.aim * batSgn() : o.aim; // the AI plans on the batter's own off side; swing.aim is screen-relative (D = +1)
  swing.loft = o.loft;
  swing.defend = o.defend;
  swing.advance = !!o.advance && !o.defend;
  swing.ai = !!p;
  const arr = predictArrival();
  const type = forcedShot() || classifyShot({
    thetaDeg: swing.aim * batSgn() * 25, loft: swing.loft, defend: swing.defend,
    ballY: arr.y, ballX: (arr.x - strikerRig.root.position.x) * batSgn(), spin: bowlerKind === 'spin',
    pitchLen, aim: swing.aim * batSgn(), ballSpeed, t: 0, legacy: !!(dbg.v8off && dbg.v8off.newshots),
  });
  lastShotType = type;
  const bf = battingFit({ type, advance: swing.advance, pitchLen, spin: bowlerKind === 'spin', strengths: batStrengths, defend: swing.defend, loft: swing.loft, legacy: !!(dbg.v8off && dbg.v8off.newshots) });
  swing.foot = bf.foot; swing.band = bf.band; swing.fit = bf.fit; swing.skill = bf.skill;
  strikerRig.startSwing({ type: poseOf(type), foot: bf.foot });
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
  runners.start[0].copy(strikerRig.root.position);
  runners.start[1].copy(nonRig.root.position);
  runners.rigs = [strikerRig, nonRig];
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
  [[strikerRig, true], [nonRig, false]].forEach(([rig, isStriker]) => {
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
  const oShown = settleDelivery(o0, { noBall: noBallNow, freeHit: freeHitNow });
  // In the nets a dismissal is shown and celebrated, but the batter stays and nothing is scored.
  const o = practiceOn && oShown.wicket ? { ...oShown, wicket: false, runs: 0, how: null, runOutWho: null, saved: false } : oShown;
  if (oShown.wicket) { const w = oShown.where || { x: ball.x, z: ball.z }; fxTrigger(wicketProfile(oShown.how), w.x, 0.8, w.z); }
  fxr.stopTrail();
  if (runLog) { runLog.ball(ballRecord(o)); if (!replaying) saveRunLog(null); }
  resultPending = o;
  autoReplayPending = !practiceOn && !simming && !replaying && !dbg.noRender && worthReplaying(o);
  setState('result');
  stateTime = 0;

  // scorecard bookkeeping (before the batting order changes)
  const strikerIdx = order.striker;
  let dismissedIdx = strikerIdx;
  if (o.wicket && o.runOutWho) dismissedIdx = order[o.runOutWho];
  stats.record({ batter: strikerIdx, bowler: curBowlerIdx, runs: o.runs, extra: o.extra, wicket: !!o.wicket, how: o.how || null, dismissed: dismissedIdx });
  const standBefore = { runs: stand.runs + o.runs, balls: stand.balls + (o.extra === 'wide' || o.extra === 'noball' ? 0 : 1) }, batBefore = stats.batter(strikerIdx).runs - (!o.extra || o.extra === 'noball' ? o.runs : 0); // v8.4: for the broadcast cards
  if (!practiceOn && !chartsOff()) { // v8.4: one chart record per ball; the live card shows it while the result is on screen
    chartBalls.push(chartRecord({ hand: batSgn() < 0 ? 'L' : 'R', bat: strikerIdx, bowl: curBowlerIdx, runs: o.runs, wicket: !!o.wicket, extra: o.extra, hit: !!hitInfo && !hitInfo.extra, x: ball.x, z: ball.z, px: pitchedAt ? pitchedAt.x : null, pz: pitchedAt ? pitchedAt.z : null }));
    if (liveCharts && !dbg.noRender) renderLive($('liveChart'), chartBalls);
  }
  { // v8.2: a wicket, a big hit, a milestone or a tense moment hold the result a little longer
    const batRuns = !o.extra || o.extra === 'noball' ? o.runs : 0, sc = o.wicket || practiceOn ? 0 : stats.batter(strikerIdx).runs;
    const milestone = batRuns > 0 && [50, 100, 150, 200].some((m) => sc - batRuns < m && sc >= m);
    resultExtra = practiceOn || (dbg.v8off && dbg.v8off.ritual) ? 0 : momentExtra(cfg.pace, { wicket: !!o.wicket, runs: o.runs, milestone, tense: isTenseNow() });
  }
  overRuns += o.runs + (o.extra === 'wide' || o.extra === 'noball' ? 1 : 0);
  if (userBatting && !o.wicket && (!o.extra || o.extra === 'noball') && o.runs >= 2 && o.where) userShots.push({ x: o.where.x, z: o.where.z });
  let sub = '';
  if (o.saved) {
    sub = `Would have been ${o.savedHow} · ${noBallNow ? 'no ball' : 'free hit'}`;
  } else if (o.wicket) {
    const so = stats.batter(dismissedIdx);
    sub = `${battingRoster.players[dismissedIdx].short}  ${dismissalText(so.out, curBowler.short)}  ·  ${so.runs} (${so.balls})`;
  } else if (!o.extra && o.runs >= 4) {
    const sb = stats.batter(strikerIdx);
    sub = `${battingRoster.players[strikerIdx].short}  ${sb.runs} off ${sb.balls}`;
  }
  if (practiceOn && oShown.wicket) { showBanner(oShown.text, oShown.color, `${oShown.how || 'out'} · nets, play on`); }
  else showBanner(o.text, o.color, sub);

  // v8.1: when you bowl, a verdict on the ball and why (the landing map already shows where it pitched)
  if (!userBatting && !practiceOn && !o.saved && deliveryNote && arrNow) {
    const dr = deliveryRating({ quality: lastQuality, len: pitchLen, x: arrNow.x * batSgn(), move: moveNow, grade: deliveryNote.grade, landing: pitchReportNow, wide: o.extra === 'wide', noBall: noBallNow,
      notes: [setupSaid(setupNow), (conditionNote(condMul, { kind: bowlerKind, swing: variation.swing, turn: variation.turn, move: moveNow }) || {}).text] });
    lastRating = dr;
    if (o.extra !== 'bye') showTiming(dr.label, dr.tone, dr.why);
  }
  // v7.12: the bowler reacts to how the ball ended (wicket, boundary against him, beaten, dropped catch)
  const bowlReact = reactionFor({ wicket: !!oShown.wicket, runs: o.runs, extra: o.extra, swung: !!swing.used, hit: !!hitInfo && !hitInfo.extra });
  let bowlStyle = null;
  if (bowlReact === 'wicket') { bowlStyle = bowlerWicketStyle({ celebration: traitsFor(curBowler.name).celebration, how: oShown.how, last: lastReact.bowl }); lastReact.bowl = [bowlStyle, (lastReact.bowl || [])[0] || null]; }
  bowlerAnim.react(bowlReact, bowlStyle);
  // v8.0.3: a batter beaten or a catch put down: the keeper and the nearest fielders groan
  if (!practiceOn && !o.wicket) { const nl = noiseLevel({ beaten: bowlReact === 'miss', edge: !!(hitInfo && hitInfo.edge) }); if (nl > 0) sound.ooh(nl); } // v8.7
  if ((bowlReact === 'miss' || bowlReact === 'drop') && !practiceOn) {
    const dist = allFielders.map((f) => (f.anim.mode === 'ready' || f.anim.mode === 'crouch' ? Math.hypot(f.mesh.position.x, f.mesh.position.z - BAT_Z) : 99));
    for (const i of groanCrew(dist, { chance: bowlReact === 'drop' ? 0.8 : 0.5 })) { const k = groanKind(), fi = allFielders[i]; fi.anim.setMode(k); }
  }

  // v7.11: the batter who was dismissed reacts and walks off; one who passes 50 or 100 salutes the stands
  const scorerRig = strikerRig;
  const dismissedRig = o.wicket ? (o.runOutWho === 'nonStriker' ? nonRig : strikerRig) : null;
  if (dismissedRig && !practiceOn) {
    const r = dismissedRig.root;
    r.rotation.y = r.position.z > 0 ? Math.PI : 0;
    const sb = stats.batter(dismissedIdx);
    const rr = match.isChase ? match.chase({ runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls }).reqRate : 0;
    const bMood = batterMood({ how: o.how, runs: sb.runs, balls: sb.balls, chasing: match.isChase, rr: Number.isFinite(rr) ? rr : 0, last: lastReact.mood });
    lastReact.mood = bMood;
    dismissedRig.startOut(o.how, { x: -1, z: 0 }, { mood: bMood, walk: walkStyle(bMood, sb.runs) });
  } else if (!o.wicket && !practiceOn) {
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
  entry.yorker = lengthBand(pitchLen) === 'yorker'; // v8.17: for the yorker challenge (only legal balls are counted)
  if (!practiceOn) { // v8.3: the stand (the pair at the crease for this ball; curBatter and curNon are not changed until the next ball)
    const ms = stand.ball({ runs: innings.runs - r0, legal: innings.legalBalls > lb0, wicket: innings.wickets > w0, pair: [curBatter ? curBatter.name : '', curNon ? curNon.name : ''] });
    if (ms && !standOff()) showLower('Partnership', `${ms} stand`, `${curBatter ? curBatter.name : ''} and ${curNon ? curNon.name : ''}`);
  }
  if (gfxOn()) { // v8.4: wicket, milestone and hat-trick cards (between balls; the strip queues them)
    const legal = o.extra !== 'wide' && o.extra !== 'noball';
    const credit = !!o.wicket && o.how !== 'run out';
    const htRun = hatTrick.ball({ bowler: curBowlerIdx, legal, credit });
    const bst = stats.bowler(curBowlerIdx);
    if (o.wicket) {
      const so = stats.batter(dismissedIdx);
      showCard(wicketCard({ score: innings.runs, wickets: innings.wickets, name: battingRoster.players[dismissedIdx].short, runs: so.runs, balls: so.balls, fours: so.fours, sixes: so.sixes,
        how: dismissalText(so.out, curBowler.short), stand: standBefore, overs: innings.oversText }));
    } else if (batMilestone(batBefore, stats.batter(strikerIdx).runs)) {
      const sb = stats.batter(strikerIdx);
      showCard(batMilestoneCard({ m: batMilestone(batBefore, sb.runs), name: battingRoster.players[strikerIdx].short, runs: sb.runs, balls: sb.balls, fours: sb.fours, sixes: sb.sixes, team: battingTeam.id }));
    }
    if (credit && htRun >= 3) showCard(hatTrickCard({ name: curBowler.short }));
    else if (credit && bowlMilestone(bst.wickets - 1, bst.wickets)) showCard(bowlMilestoneCard({ m: bowlMilestone(bst.wickets - 1, bst.wickets), name: curBowler.short, wickets: bst.wickets, runs: bst.runs, balls: bst.balls, overs: oversFromBalls(bst.balls) }));
  }
  if (commentaryOn()) { // v8.7: one line for the moments worth it
    const bst2 = stats.bowler(curBowlerIdx), credit2 = !!o.wicket && o.how !== 'run out';
    const bm = credit2 ? bowlMilestone(bst2.wickets - 1, bst2.wickets) : 0, sbat = stats.batter(strikerIdx);
    say(ballLine({ runs: o.runs, wicket: !!o.wicket, how: o.how, extra: o.extra, saved: !!o.saved, noBall: noBallNow, batter: battingRoster.players[o.wicket ? dismissedIdx : strikerIdx].short, bowler: curBowler.short,
      seed: innings.legalBalls + innings.runs, milestone: !o.wicket ? batMilestone(batBefore, sbat.runs) : 0, bowlMilestone: bm, hatTrick: credit2 && hatTrick.run.get(curBowlerIdx) >= 3,
      score: { runs: innings.runs, wickets: innings.wickets } }));
  }
  if (!practiceOn) { // v8.7: milestones: applause for a fifty or hundred, a swell for a hat-trick or a wicket haul
    const ours = userBatting, bb = !o.wicket ? batMilestone(batBefore, stats.batter(strikerIdx).runs) : 0;
    const bst3 = stats.bowler(curBowlerIdx), cr3 = !!o.wicket && o.how !== 'run out';
    const lv = Math.max(milestoneLevel(bb, ours), bowlerMilestoneLevel({ m: cr3 ? bowlMilestone(bst3.wickets - 1, bst3.wickets) : 0, hatTrick: cr3 && hatTrick.run.get(curBowlerIdx) >= 3 }, !ours));
    if (lv > 0) setTimeout(() => { sound.cheer(lv); sound.clap?.(24, 3); }, 700);
  }
  tracker.record({ runs: o.runs, wicket: o.wicket, extra: o.extra, quality: lastQuality });
  if (o.extra !== 'wide' && setupNow.rec && !practiceOn) histOf(strikerIdx).push(setupNow.rec); // v8.1.1: he has now faced it
  dbg.log.push({ ctx: !userBatting && !practiceOn ? aiCtx : null, text: o.text, runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, variation: variation && variation.name,
    shot: hitInfo && hitInfo.shot ? hitInfo.shot.type : null, went: hitInfo ? hitInfo.went : null, ft: hitInfo ? +hitInfo.time.toFixed(2) : null,
    res: plan ? { a: plan.res.attempted, s: plan.res.safe, ro: plan.res.runOut, tb: !!plan.res.turned, arr: +(plan.res.arrive || 0).toFixed(2) } : null });
  renderScore();
  if (!(runners.active && runners.mode === 'plan' && !o.wicket)) abortRunners();
  else runners.active = false; // completed runs: nothing to walk back
  if (hitInfo && hitInfo.chaser.anim.mode === 'run') hitInfo.chaser.anim.setMode('ready');
  react(oShown);
  if (simReached(simming, innings.legalBalls)) stopSim();
}

// v8.2: fielders (and sometimes the batter) react to a boundary, each in his own way and a moment apart (visual only)
function boundaryReactions(runs) {
  if (practiceOn) return;
  for (const f of allFielders) {
    if (f.anim.mode === 'catch' || f.anim.mode === 'dive') continue;
    const close = Math.hypot(f.mesh.position.x, f.mesh.position.z - BAT_Z) < 9;
    const m = fielderBoundaryMode({ runs, close, role: f.role, last: lastReact.fb });
    if (!m) continue;
    lastReact.fb = m;
    simAfter(() => { if (state === 'result' && ['ready', 'crouch', 'run'].includes(f.anim.mode)) f.anim.setMode(m); }, reactDelay(close) * 1000 + 250);
  }
  if (batterBoundaryReaction({ runs }) && !strikerRig.mode.startsWith('out')) { strikerRig.root.rotation.y = 0; strikerRig.setMode('milestone'); }
}

function react(o) {
  const where = o.where || { x: ball.x, z: ball.z };
  if (o.wicket) {
    { const wr = wicketReaction(userBatting); if (wr.groan) sound.groan(); else { sound.gasp(); setTimeout(() => sound.cheer(wr.roar), 350); } } // v8.7: the crowd is on the user's side
    mood.hit('wicket');
    stadium.celebrate('wicket', where);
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
      if (delay < 0.12) f.anim.setMode(m); else simAfter(() => { if (state === 'result' || state === 'outro' || state === 'finished') f.anim.setMode(m); }, delay * 1000);
    }
    if (o.how === 'caught behind' || o.how === 'lbw') keeper.anim.setMode('appeal');
  } else if (o.runs === 6 || o.runs === 4) {
    boundaryReactions(o.runs);
    if (o.runs === 6) {
    sound.cheer(boundaryLevel(6, userBatting));
    mood.hit('six');
    stadium.celebrate('six', where);
    umpire.setMode('six');
    } else {
    sound.cheer(boundaryLevel(4, userBatting));
    mood.hit('four');
    stadium.celebrate('four', where);
    umpire.setMode('four');
    }
  } else if (o.runs > 0) {
    sound.clap(5 + o.runs * 3, 0.8);
    stadium.excite(0.25, 1.5);
    mood.hit('runs');
  }
  if (innings.isComplete) { stadium.excite(0.8, 3); mood.hit('innings'); }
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
  const dName = variation.name === 'Good length' && lengthBand(pitchLen) ? HUD_LENGTH[lengthBand(pitchLen)] : variation.name;
  hud.delivery.textContent = `${dName} · ${displayKmh(ballSpeed)} km/h${pitchReportNow ? ` · ${pitchReportNow.label}` : ''}`;
  hud.delivery.classList.add('show');
}

function physicsStep(dt) {
  const prev = { x: ball.x, y: ball.y, z: ball.z };
  const wasOnPitch = ball.onPitch;
  if (state === 'bowling' && ++trackN % 5 === 0) trackPts.push([ball.x, ball.y, ball.z]);
  if (stepBall(ball, dt)) {
    if (state === 'bowling' && ball.bounces === 1) trackBounce = [ball.x, Math.max(0.03, ball.y), ball.z];
    sound.bounce(Math.min(1, 0.35 + Math.abs(ball.vy) / 8));
    if (wasOnPitch && state === 'bowling') onPitchBounce();
    if (ball.bounces === 1 && state === 'bowling') onFirstBounce();
  }

  if (state === 'bowling') {
    // AI batter: the shot is planned with a timing error; contact happens when the ball reaches that point.
    if (swing.ai && !swing.hitDone && ai && ai.plan.swing && ai.plan.t <= 1 && swing.t >= 0.02) {
      const half = CONTACT_HALF * windowMul;
      const cz = CONTACT_Z - swing.advanceDist;
      if (ball.z >= cz + Math.max(-1, ai.plan.t) * half && ball.z < cz + half + 0.5
        && ball.y > 0.12 && ball.y < 2.0 && Math.abs(ball.x) < 1.4) {
        swing.hitDone = true;
        registerHit(Math.max(-1, ai.plan.t));
        return;
      }
    }
    // Swing contact test (better batters have a wider hitting window; stepping out moves it forward).
    // v6.5: judged once, when the swing reaches its impact pose (SWING_CONTACT), so timing error is symmetric.
    if (swing.active && !swing.hitDone && !swing.ai && !swing.judged) {
      swing.pt += dt;
      if (swing.pt >= SWING_CONTACT) {
        swing.judged = true;
        const half = CONTACT_HALF * windowMul;
        const contactZ = CONTACT_Z - swing.advanceDist;
        const as = batAssist();
        const ct = contactTiming({ dz: ball.z - contactZ, half, accept: as.accept, forgive: as.forgive, grade: as.grade });
        if (!ct.hit && !(dbg.v8off && dbg.v8off.mistime)) strikerRig.setFlaw(flawFor({ t: Math.sign(ct.x || 0.001), miss: true })); // v8.2: beaten: off balance, a look round at the keeper
        if (ct.hit && ball.y > 0.12 && ball.y < 2.0 && Math.abs(ball.x) < 1.4) {
          swing.hitDone = true;
          registerHit(ct.t, contactMs(ball.z - contactZ, ball.vz));
          return;
        }
      }
    }

    // Pad strike: the ball reaches the batter's legs before the stumps
    if (!padDone && prev.z < PAD_Z && ball.z >= PAD_Z) {
      padDone = true;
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
            if (legByeRuns({ swung: swing.used, noBall: noBallNow })) startExtra('legbye', legByeDeflection({ hand: batSgn(), rnd: dbg.byeRnd || rand }));
            else finishDelivery({ runs: 0, wicket: false, extra: null, text: 'PAD! NOT OUT', color: '#cfd8dc', where });
            return;
          }
          const lb = legByeOutcome({ swung: swing.used, noBall: noBallNow, rnd: dbg.byeRnd || rand });
          if (lb.runs > 0) finishDelivery({ runs: lb.runs, wicket: false, extra: 'legbye', text: extraText('legbye', lb.runs), color: '#ffd23f', where });
          else finishDelivery({ runs: 0, wicket: false, extra: null, text: 'PAD! NOT OUT', color: '#cfd8dc', where });
        };
        if (drsOn()) { // v8.4: a fallible umpire (he sees the ball through noise), and a review can overturn him
          const track = trackLbw(proj), onField = umpireLbw(proj, rand);
          const impactPt = [px, py, PAD_Z];
          beginReview({ kind: 'lbw', onFieldOut: onField, track, data: trackData({ pts: trackPts.slice(), bounce: trackBounce, impactPt, projX: proj.projX, projY: proj.projY }), done: (out) => (out ? padOut() : padNotOut()) });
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
      if (swing.used && !swing.hitDone && swing.ai && !(dbg.v8off && dbg.v8off.mistime)) strikerRig.setFlaw(flawFor({ t: ai && ai.plan.t < 0 ? -0.5 : 0.5, miss: true })); // v8.2
      if (swing.used && !swing.hitDone && !swing.ai && userBatting) showMiss(cx, cy);
      if (Math.abs(cx) < STUMP_HALF_WIDTH + BALL_R * 0.6 && cy < STUMP_HEIGHT) {
        knockStumps(nearStumps, 1);
        finishDelivery({ runs: 0, wicket: true, extra: null, how: 'bowled', text: 'BOWLED!', color: RED, where });
      } else {
        // the keeper collects it (and may stump a batter who has stepped out)
        passInfo = { wide: Math.abs(cx) > WIDE_LINE, where, cx };
        setState('pass');
        stateTime = 0;
      }
    }
  } else if (state === 'pass') {
    stepPass(dt);
  } else if (state === 'hit') {
    stepFielding(dt);
  }
}

// v8.18: a bye or leg bye is a ball in play: fielders chase it and the batters run, with no catches to be had.
const byeRunning = () => !practiceOn && !(dbg.v8off && dbg.v8off.byerun);
function startExtra(kind, vel) {
  [ball.vx, ball.vy, ball.vz] = vel;
  ball.bounces = Math.max(1, ball.bounces); ball.onPitch = false; ball.ax = 0; ball.turn = 0; // nothing more off the pitch
  passInfo = null;
  fxr.clearTrail();
  const skip = kind === 'bye' ? keeper : null; // he has just missed it
  const pool = allFielders.filter((f) => f !== skip);
  for (const f of allFielders) f.vNow = 0;
  const meet = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces }, pool.map((f) => [f.mesh.position.x, f.mesh.position.z]));
  const far = (f) => Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
  const land = predictLanding(ball);
  hitInfo = {
    time: 0, chaser: meet ? pool[meet.index] : [...pool].sort((a, b) => far(a) - far(b))[0], meet: null, landing: meet ? { x: meet.x, z: meet.z } : land, mishit: false, edge: false, shot: null,
    rolled: new Set(), near: new Map(), dived: false, dive: null, went: false, six: false, behind: ball.vz > 0, extra: kind, skip,
  };
  setState('hit');
  stateTime = 0;
}
// What a fielded ball scored: off the bat, or as byes or leg byes.
function runResult(runs) {
  const extra = (hitInfo && hitInfo.extra) || null;
  if (!extra) return { runs, extra, ...describeRuns(runs) };
  if (runs <= 0) return { runs: 0, extra: null, text: extra === 'legbye' ? 'PAD! NOT OUT' : 'DOT BALL', color: '#cfd8dc' };
  return { runs, extra, text: extraText(extra, runs), color: '#ffd23f' };
}

// A swing that found nothing: how early or late, and what suited the ball. cx / cy: the ball as it passes the stumps.
function showMiss(cx, cy) {
  const hand = batSgn(), relX = (cx - strikerRig.root.position.x) * hand, spin = bowlerKind === 'spin';
  const mc = missCall({ zAtStart: swing.zStart, vz: swing.vzStart, contactZ: CONTACT_Z - swing.advanceDist });
  const mw = explainShot({ band: swing.band, foot: swing.foot, fit: swing.fit, skill: swing.skill, timingKind: mc.side < 0 ? 'early' : 'late' });
  const tip = practiceOn && coach.enabled ? tipOf(coach.bat({ missSide: mc.side, pitchLen, aim: swing.aim * hand, ballX: relX, fit: swing.fit, spin, defend: swing.defend, loft: swing.loft })) : '';
  showTiming(`Missed · ${mc.label}`, 'bad', joinWhy(mw && mw.tone === 'bad' ? mw.text : '', tip), suitedText(suitedShots({ pitchLen, ballY: cy, ballX: relX, spin }), hand));
}

function updateCue() {
  const show = userBatting && state === 'bowling' && !swing.hitDone && ball.z < BAT_Z;
  hud.cue.classList.toggle('show', !!show);
  if (!show) return;
  const half = CONTACT_HALF * windowMul;
  const as = batAssist();
  // v6.6.2: the dot shows where the ball will be when the bat reaches it (the swing takes SWING_CONTACT), so pressing
  // as the dot reaches the gold is the right moment; before it showed the ball now, which made that press late.
  const c = cueLayout({ ballZ: ball.z + ball.vz * SWING_CONTACT, contactZ: CONTACT_Z - swing.advanceDist, half, accept: as.accept });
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
  const take = passInfo.take || (passInfo.take = keeperTakePlan(kz));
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
    const close = drsOn() && swing.used && !swing.hitDone && !passInfo.wide && Math.abs(passInfo.cx - strikerRig.root.position.x) <= FALSE_REACH;
    if (close && umpireEdge({ edge: false, close: true }, rand)) { // v8.4: a close miss the umpire mistakes for a nick; the batter can review
      if (take.kind !== 'dive') keeper.anim.setMode('keeperTake');
      beginReview({ kind: 'edge', onFieldOut: true, track: trackEdge({ edge: false }), done: (out) => (out
        ? finishDelivery({ runs: 0, wicket: true, extra: null, how: 'caught behind', text: 'CAUGHT BEHIND!', color: RED, where: passInfo.where })
        : finishDelivery({ runs: 0, wicket: false, extra: null, text: 'MISSED!', color: '#cfd8dc', where: passInfo.where })) });
      return;
    }
    const sd = stumpingDecision({ batterZ: strikerRig.root.position.z, keeperSkill: keeper.skill, rnd: rand, factor: dbg.v8off && dbg.v8off.keeper ? 1 : stumpFactor(keeperStanceNow) });
    if (sd.out) {
      keeper.anim.setMode('bails');
      knockStumps(nearStumps, 1);
      finishDelivery({ runs: 0, wicket: true, extra: passInfo.wide ? 'wide' : null, how: 'stumped', text: 'STUMPED!', color: RED, where: passInfo.where });
    } else if (passInfo.wide) {
      finishDelivery({ runs: 0, wicket: false, extra: 'wide', text: 'WIDE', color: '#ffd23f', where: passInfo.where });
    } else {
      const bye = byeOutcome({ cx: passInfo.cx, speed: ballSpeed, keeperSkill: keeper.skill, noBall: noBallNow, rnd: dbg.byeRnd || rand, factor: dbg.v8off && dbg.v8off.keeper ? 1 : byeFactor(keeperStanceNow) });
      if (bye.runs > 0) {
        showTiming('Keeper misses it', 'bad');
        ballHeld = null;
        if (byeRunning()) { // v8.18: it goes on behind him and is chased
          const vel = byeDeflection({ vel: arriving, cx: passInfo.cx, rnd: dbg.byeRnd || rand });
          ball.z = kz + 0.4; ball.y = 0.6;
          keeper.anim.setMode('fumble');
          startExtra('bye', vel);
        } else finishDelivery({ runs: bye.runs, wicket: false, extra: 'bye', text: extraText('bye', bye.runs), color: '#ffd23f', where: passInfo.where });
      } else {
        const o = describeRuns(0);
        finishDelivery({ runs: 0, wicket: false, extra: null, text: swing.used ? 'MISSED!' : o.text, color: o.color, where: passInfo.where });
      }
    }
  }
}

// ---------------------------------------------------------------- v8.4: decision review (DRS)
// beginReview({ kind: 'lbw' | 'edge', onFieldOut, track, data, done(out) }) is called where an lbw or edge decision is made. It either finishes
// at once (no review available or wanted) or holds the ball in the 'review' state: the on-field call, the user's window to press R (or
// the AI's choice), the tracking or edge trace, the verdict, and then done(finalOut) commits the outcome as before.
function drsWho(side) { return side === 'bat' ? (userBatting ? 'You' : battingTeam.name) : (userBatting ? fieldingTeam.name : 'You'); }
function beginReview(r) {
  sound.ooh(noiseLevel({ review: true })); // v8.7
  const side = r.onFieldOut ? 'bat' : 'field';
  const userSide = (side === 'bat') === userBatting;
  const left = drsLeft[side];
  const left_ = match.maxBalls - innings.legalBalls;
  const urgency = Math.max(innings.wickets >= match.maxWickets - 2 ? 0.6 : 0, left_ <= innings.ballsPerOver * 2 ? 1 : 0, match.isChase && match.target - innings.runs > left_ * 1.5 ? 0.6 : 0);
  let wants = false;
  if (left > 0) wants = userSide && !simming ? offerReview({ onFieldOut: r.onFieldOut, track: r.track }) : aiReviews({ onFieldOut: r.onFieldOut, track: r.track, left, difficulty: cfg.difficulty, urgency }, rand);
  if (!wants) { r.done(r.onFieldOut); return; }
  if (simming) { // v8.20: no review screen; the decision is settled at once
    const res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
    if (!res.keeps) drsLeft[side] = Math.max(0, drsLeft[side] - 1);
    renderDrsInfo(); r.done(res.out); return;
  }
  const trace = r.kind === 'edge' ? edgeTrace(!!r.track.edge, 1 + innings.legalBalls * 7 + innings.runs) : null;
  drsRun = { ...r, side, userSide, who: drsWho(side), phase: 'call', t: 0, promptLeft: DRS_T.prompt, trace, trackData: r.data, res: null, verdict: null, reduced: cfg.motion === 'reduced' };
  setState('review'); stateTime = 0;
  showDrs(); drawDrs({ ...drsRun, userCan: userSide }, 0);
  logDrs('begin');
}
function logDrs(what, extra) { (dbg.drsLog = dbg.drsLog || []).push({ what, kind: drsRun && drsRun.kind, side: drsRun && drsRun.side, onField: drsRun && drsRun.onFieldOut, truth: drsRun && drsRun.track.truthOut, ...extra }); }
function drsFinish(out) {
  const r = drsRun; drsRun = null; hideDrs();
  setState('bowling'); // finishDelivery sets 'result'; this only needs to be a state that is not 'review'
  renderDrsInfo();
  r.done(out);
}
function drsStartAnalyse() {
  const r = drsRun;
  r.res = reviewResult({ onFieldOut: r.onFieldOut, track: r.track });
  r.verdict = verdictText({ onFieldOut: r.onFieldOut, res: r.res, kind: r.kind });
  if (!r.res.keeps) drsLeft[r.side] = Math.max(0, drsLeft[r.side] - 1);
  r.phase = 'analyse'; r.t = 0; stateTime = 0;
  renderDrsInfo(); logDrs('review', { result: r.res.result, umpiresCall: r.res.umpiresCall });
}
function stepReview(dt) {
  const r = drsRun; if (!r) { setState('result'); return; }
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
  const r = drsRun; if (!r || state !== 'review') return false;
  if (r.phase === 'prompt' && k === 'r') { drsStartAnalyse(); return true; }
  return false;
}
function drsPress() {
  const r = drsRun; if (!r) return;
  if (r.phase === 'prompt') { logDrs('accept'); drsFinish(r.onFieldOut); }
  else if (r.phase === 'analyse') { r.t = Math.max(r.t, DRS_T[r.kind === 'edge' ? 'edge' : 'lbw'].end * (r.reduced ? 0.55 : 1) - 1.2); }
}
function renderDrsInfo() {
  const e = document.getElementById('drsinfo'); if (!e) return;
  if (practiceOn || !match || cfg.drs === 'off' || (dbg.v8off && dbg.v8off.drs)) { e.textContent = ''; return; }
  const dots = (n) => (n > 0 ? '●' : '○');
  e.textContent = `Review ${dots(drsLeft.bat)} bat · ${dots(drsLeft.field)} field`;
}

const AI_PLACE_SD = { easy: 9, medium: 7, hard: 5 }; // v8.23: degrees of placement error for AI shots (see computeShot)
function registerHit(t, ms = null) { // ms: your own timing, shown in the readout
  if (typeof dbg.hitT === 'number') t = dbg.hitT; // debugging aid: force the timing of the next hits
  const hsg = batSgn();
  const relX = (ball.x - strikerRig.root.position.x) * hsg; // batter-relative: + = his off side
  const shot = computeShot({
    t, aim: swing.aim * hsg, loft: swing.loft, ballSpeed, power: swing.ai ? powerMul * (ai && ai.plan.power != null ? ai.plan.power : 1) : powerMul * batAssist().power,
    defend: swing.defend, ballY: ball.y, ballX: relX, spin: bowlerKind === 'spin',
    pitchLen, move: moveNow, force: swing.ai ? null : forcedShot(),
    advance: swing.advance ? 1 : 0, rnd: dbg.shotRnd || rand, strengths: batStrengths, v8off: dbg.v8off || null, setup: dbg.v8off && dbg.v8off.setup ? 0 : setupFit(setupNow.score),
    ...(swing.ai ? { moveEdge: aiMoveEdgeOf(cfg.difficulty), placeSd: AI_PLACE_SD[cfg.difficulty] ?? AI_PLACE_SD.medium } : { edgeFrom: batAssist().edgeFrom, edgeMax: batAssist().edgeMax, moveEdge: batAssist().moveEdge }),
    moveDir: Math.sign((variation.swing || 0) + (variation.turn || 0)) * hsg, moveEdgeMul: 1 + MATCHUP_WINDOW * matchupNow, // v7.9.1: movement edges follow the movement (away = outside edge)
  });
  if (hsg < 0) shot.vel[0] = -shot.vel[0]; // back to world x (the physics ran on the batter's own off side)
  strikerRig.setContact({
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
  hitInfo = {
    time: 0, chaser: meetIc ? candidates[meetIc.index] : sorted[0], meet: meetIc ? { x: meetIc.x, z: meetIc.z } : null, landing: land, mishit: shot.mishit, edge: shot.edge, shot,
    rolled: new Set(), near: new Map(), dived: false, dive: null, went: false,
    six: !shot.edge && Math.hypot(land.x, land.z) > BOUNDARY + 1 && !(dbg.v8off && dbg.v8off.sixcam), // v8.7.2: flight carries the rope (sixes camera)
  };
  // v6.3: a ball hit behind the batter (an edge, a late cut) goes to whoever stands where it flies: the slips, gully or keeper
  if (shot.edge || land.z > BAT_Z - 1) {
    const bf = allFielders.filter((f) => f.behind);
    const ic = interceptPoint(ball, bf.map((f) => [f.mesh.position.x, f.mesh.position.z]));
    if (ic) { hitInfo.chaser = bf[ic.index]; hitInfo.landing = { x: ic.x, z: ic.z }; hitInfo.meet = null; }
    hitInfo.behind = true;
  }
  if (shot.edge && fxOn()) fx.trigger({ hitStop: 0.05, slowScale: 0.45, slowDur: 0.6, shake: 0.03, shakeDur: 0.15 });
  setState('hit');
  stateTime = 0;

  dbg.hits = dbg.hits || [];
  dbg.hits.push({ type: shot.type, vx: +shot.vel[0].toFixed(1), left: hsg < 0, edge: shot.edge, six: hitInfo.six, t: +t.toFixed(2), sp: +Math.hypot(...shot.vel).toFixed(1), y: +ball.y.toFixed(2) });
  const g = gradeTiming(t, { mishit: shot.mishit, edge: shot.edge });
  const moveWhy = bowlerKind === 'spin' ? 'turn' : Math.abs(variation.swing || 0) > 0 ? 'swing' : 'seam';
  const why = explainShot(shot); // v8.0: why it worked or failed (footwork, length, strengths, the kind of mishit)
  const head = shot.edge ? `Edge! · ${shot.edgeKind === 'movement' ? withMs(`beaten by ${moveWhy}`, ms) : withMs(g.label, ms)}` : shot.mishit && shot.mishitKind ? `${shot.label} · ${withMs(shot.mishitKind, ms)}` : `${shot.label} · ${withMs(g.label, ms)}`;
  const poor = !swing.ai && (shot.edge || shot.mishit || g.tone === 'ok' || (why && why.tone === 'bad'));
  const suited = poor ? suitedText(suitedShots({ pitchLen, ballY: ball.y, ballX: relX, spin: bowlerKind === 'spin' }), hsg) : '';
  const tip = practiceOn && coach.enabled && !swing.ai ? tipOf(coach.bat({ t, pitchLen, aim: swing.aim * batSgn(), ballX: relX, fit: shot.fit, spin: bowlerKind === 'spin', defend: swing.defend, loft: swing.loft })) : '';
  showTiming(head, why && why.tone === 'bad' && g.tone === 'ok' ? 'bad' : g.tone, joinWhy(why ? why.text : '', tip), suited);
}

// v7.10: sideways offset (m, + = the fielder's left) of a world point from where he stands and faces; animation only
const latOf = (f, x, z) => { const h = f.mesh.rotation.y; return (x - f.mesh.position.x) * Math.cos(h) - (z - f.mesh.position.z) * Math.sin(h); };

// v7.2: a sharper fielder gets going sooner (0.2 s for the best, 0.3 s for the worst); no randomness, so replays hold
const fielderReaction = (f) => FIELDER_REACTION + 0.05 - 0.1 * Math.min(1, Math.max(0, f.skill || 0.5));

function stepFielding(dt) {
  if (practiceOn) return stepNetBall(dt);
  hitInfo.time += dt;
  const chaser = hitInfo.chaser;
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);

  // v6.5: once the ball is on the ground, hand the chase to whoever can reach it soonest (checked twice a second),
  // so a fielder who has dived, or was simply sent the wrong way, does not leave the ball with nobody chasing it.
  if (ball.bounces > 0 && !hitInfo.dive && hitInfo.time - (hitInfo.lastPick || 0) > 0.5) {
    hitInfo.lastPick = hitInfo.time;
    const pos = allFielders.map((f) => [f.mesh.position.x, f.mesh.position.z]);
    const ic = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces }, pos);
    const cur = ic ? ic.all[allFielders.indexOf(chaser)] : null;
    let best = chaser;
    if (ic && (!cur || ic.t < cur.t - 0.3)) best = allFielders[ic.index];
    if (best !== chaser) {
      if (chaser.anim.mode === 'run') chaser.anim.setMode(chaser.behind ? 'crouch' : 'ready');
      hitInfo.chaser = best;
      return stepFielding(0);
    }
  }

  for (const f of allFielders) if (f.slide && !f.slide.held) stepDiveSlide(f, dt);
  // Chaser moves toward the landing spot, then toward the ball once it has bounced.
  if (hitInfo.dive) {
    const d = hitInfo.dive;
    d.t += dt;
    if (d.t < 0.25) { chaser.mesh.position.x += d.dx * dt; chaser.mesh.position.z += d.dz * dt; }
    else if (d.t > 0.75) hitInfo.dive = null; // v6.5: back on his feet, chase resumes (it used to stop here for good)
  } else if (hitInfo.time > fielderReaction(chaser)) {
    const tgt = hitInfo.meet || hitInfo.landing;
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
  if (!hitInfo.went && hitInfo.time > (hitInfo.extra ? 0.2 : 0.5)) { // (shouldSetOff applies the longer edge delay)
    const nearest = Math.min(...allFielders.map((f) => Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z)));
    const sixBound = ball.bounces === 0 && Math.hypot(hitInfo.landing.x, hitInfo.landing.z) > BOUNDARY + 1;
    if (shouldSetOff({ time: hitInfo.time, nearest, sixBound, edge: !!hitInfo.edge, extra: !!hitInfo.extra })) { hitInfo.went = true; startRunners(); }
  }

  const dist0 = Math.hypot(ball.x, ball.z);

  // Boundary
  if (dist0 >= BOUNDARY) {
    const six = ball.bounces === 0;
    const r = six && !hitInfo.extra ? 6 : 4;
    finishDelivery({ wicket: false, ...runResult(r), where: { x: ball.x, z: ball.z } });
    return;
  }

  // Catches: each fielder gets one chance per ball, and chances can be dropped.
  // v6.6.2: the chance is rolled at the ball's closest approach (not the moment it first enters his reach, which was its
  // farthest point and inflated the stretch penalty), and a hopeless dive is just a ball that beat him, not a "Dropped!".
  const inBand = !hitInfo.extra && ball.bounces === 0 && ball.y < 2.6 && ball.y > 0.3;
  if (inBand) {
    for (const f of allFielders) {
      if (hitInfo.rolled.has(f)) continue;
      const dist = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
      const diving = f === chaser && dist >= CATCH_RADIUS && dist < 2.4 && ball.y < 1.4;
      if (dist < CATCH_RADIUS || diving) {
        const nr = hitInfo.near.get(f);
        if (!nr || dist < nr.dist) hitInfo.near.set(f, { dist, speed, h: ball.y, diving, lat: latOf(f, ball.x, ball.z), mv: f.vNow || 0 });
      }
    }
  }
  for (const [f, nr] of hitInfo.near) {
    if (hitInfo.rolled.has(f)) continue;
    const dNow = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
    const leaving = !inBand || dNow > nr.dist + 0.04 || ball.y <= 0.45;
    if (!leaving) continue;
    hitInfo.rolled.add(f);
    const p = catchChance({ dist: nr.dist, speed: nr.speed, height: nr.h, skill: f.skill, dive: nr.diving, edge: hitInfo.edge, move: gatherOff() || (dbg.v8off && dbg.v8off.catchmove) ? 0 : catchMoveAdj(nr.mv) });
    if (p < MIN_CATCH_CHANCE) continue; // beaten: no roll, nothing dropped
    const roll = rand();
    (dbg.catchLog = dbg.catchLog || []).push({ p: +p.toFixed(2), dist: +nr.dist.toFixed(2), speed: +nr.speed.toFixed(1), h: +nr.h.toFixed(2), dive: nr.diving, edge: !!hitInfo.edge, role: f.role, held: roll < p });
    if (roll < p) {
      if (nr.diving) f.anim.setDive(nr.h, nr.lat, true, (nr.dist - CATCH_RADIUS) / 1.2); else f.anim.setCatch(nr.h, nr.lat);
      f.anim.setMode(nr.diving ? 'dive' : f.role === 'keeper' ? 'keeperTake' : 'catch');
      holdBall(f);
      if (nr.diving) startDiveSlide(f, nr, true);
      const behindStumps = f.behind;
      const how = hitInfo.edge && f.role === 'keeper' ? 'caught behind' : 'caught';
      const text = how === 'caught behind' ? 'CAUGHT BEHIND!' : hitInfo.edge && behindStumps ? 'CAUGHT IN THE SLIPS!' : nr.diving ? 'DIVING CATCH!' : 'CAUGHT!';
      const caughtO = { runs: 0, wicket: true, extra: null, how, text, color: RED, where: { x: ball.x, z: ball.z } };
      if (drsOn() && hitInfo.edge && (how === 'caught behind' || behindStumps)) { // v8.4: a nick: the umpire may not hear it, and the bowling side can review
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
  if (!hitInfo.dived && ball.bounces > 0 && ball.y < 0.8 && speed > 7) {
    const dx = ball.x - chaser.mesh.position.x, dz = ball.z - chaser.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.0 && d < 2.6) {
      hitInfo.dived = true;
      chaser.mesh.rotation.y = Math.atan2(dx, dz);
      chaser.anim.setDive(0.2, 0, false);
      chaser.anim.setMode('dive');
      hitInfo.dive = { dx: (dx / d) * 9, dz: (dz / d) * 9, t: 0 };
    }
  }

  // Pick-up after the ball has touched the ground
  if (ball.bounces > 0 && ball.y < 1.0) {
    for (const f of allFielders) {
      if (f === hitInfo.skip && hitInfo.time < 0.9) continue; // the keeper has to turn round first
      const radius = hitInfo.dived ? (gatherOff() ? 1.4 : stopRadius(chaser.skill, f === chaser)) : 0.9;
      if (Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z) < radius) {
        pickUp(f);
        return;
      }
    }
  }

  // v6.5: a ball that has all but stopped is collected by the nearest fielder instead of waiting for the timeout
  if (ball.bounces > 0 && ball.y < 0.3 && speed < 0.6) {
    hitInfo.still = (hitInfo.still || 0) + dt;
    if (hitInfo.still > 0.6) {
      let near = allFielders[0], nd = Infinity;
      for (const f of allFielders) { const d = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z); if (d < nd) { nd = d; near = f; } }
      pickUp(near);
      return;
    }
  } else hitInfo.still = 0;

  // Safety timeout
  if (hitInfo.time > 14) {
    dbg.stallTimeouts = (dbg.stallTimeouts || 0) + 1;
    finishDelivery({ wicket: false, ...runResult(1), where: { x: ball.x, z: ball.z } });
  }
}

// v7.2 nets: no fielders. The ball runs until it meets the netting, drops, and the delivery ends.
function stepNetBall(dt) {
  hitInfo.time += dt;
  const out = Math.abs(ball.x) > NET.halfW || ball.z < NET.zFar || ball.z > NET.zNear || ball.y > NET.roof;
  if (out && !hitInfo.netT) {
    hitInfo.netT = hitInfo.time;
    ball.x = Math.max(-NET.halfW, Math.min(NET.halfW, ball.x));
    ball.z = Math.max(NET.zFar, Math.min(NET.zNear, ball.z));
    if (ball.y > NET.roof) { ball.y = NET.roof; ball.vy = -Math.abs(ball.vy) * 0.2; }
    ball.vx *= -0.08; ball.vz *= -0.08;
    sound.bounce(0.5);
  }
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  const rest = ball.bounces > 0 && ball.y < 0.3 && speed < 0.6;
  if (rest) hitInfo.still = (hitInfo.still || 0) + dt; else hitInfo.still = 0;
  if ((hitInfo.netT && hitInfo.time - hitInfo.netT > 0.8) || hitInfo.still > 0.6 || hitInfo.time > 10) {
    finishDelivery({ runs: 0, wicket: false, extra: null, text: hitInfo.netT ? 'INTO THE NET' : 'STOPPED', color: '#cfd8dc', where: { x: ball.x, z: ball.z } });
  }
}

// The ball is fielded: decide what the batters do and whether a throw beats them.
const gatherOff = () => !!(dbg.v8off && dbg.v8off.gather);
function pickUp(f) {
  const bs = Math.hypot(ball.vx, ball.vy, ball.vz), arrive = f.vNow || 0, nearRope = Math.hypot(ball.x, ball.z) > BOUNDARY - 9;
  (dbg.pickTimes = dbg.pickTimes || []).push(+hitInfo.time.toFixed(2));
  const dived = f.anim.mode === 'dive';
  if (!dived) f.anim.setMode('pick');
  ball.vx = ball.vy = ball.vz = 0;
  setState('run');
  stateTime = 0;
  const fp = f.mesh.position;
  const o0 = { x: ball.x, z: ball.z };

  if (!hitInfo.went) { // batters never set off: dot ball
    const o = runResult(0);
    plan = { n: 0, f, t: 0, res: { runs: 0, runOut: false, attempted: 0 }, endAt: 0.5, fp: fp.clone(), where: o0, text: o.text, color: o.color };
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
  const aiSit = humanBats() ? null : { chasing: match.isChase, target: match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: match.maxBalls, maxWickets: match.maxWickets, ballsPerOver: innings.ballsPerOver };
  const res = resolveRunning({
    fieldTime: tauRun, throwDist: dTarget, rnd: rand,
    accuracy: dbg.accuracy ?? (dbg.v8off && dbg.v8off.throw ? 0.6 : throwAccuracy({ skill: f.skill, dist: dTarget, offBalance: dived })), overthrows: !(dbg.v8off && dbg.v8off.throw), overP: dbg.overP ?? overthrowChance(dTarget, f.skill),
    turnBack: dbg.turnBack ?? (practiceOn || (dbg.v8off && dbg.v8off.turnback) ? 0 : humanBats() ? 0.7 : awarenessOf(cfg.difficulty)), // v8.3: turn back from a run that would be late
    risk: dbg.risk ?? (humanBats() ? 0.3 : aiRunRisk(aiIntentNow, { profile: aiProfileNow, difficulty: cfg.difficulty, situation: aiSit })),
    decide: humanBats() || practiceOn ? null : (safe) => runChoice({ safe, striker: curBatter, non: curNon, difficulty: cfg.difficulty, profile: aiProfileNow, situation: aiSit, rnd: rand }), // v7.9 strike rotation
  });
  const k = runInProgress(res.arrive);
  const who = targetFar === (k % 2 === 1) ? 'striker' : 'nonStriker';
  if (res.attempted === 0 && runners.active && runners.tau > RUN_REACT) abortRunners(); // already out of the crease: walk back
  if (runners.mode !== 'return') runners.mode = 'plan'; // v8.18: 'plan' used to overwrite the walk back, so they jumped to the crease
  runners.n = Math.max(res.attempted, 0);
  runners.turn = !!res.turned;
  if (res.turned) showTiming('Turned back', '', 'the fielder was too quick for the extra run');
  plan = {
    n: res.attempted, f, t: 0, res, targetFar, who, fp: fp.clone(), where: o0,
    dist: dTarget, mis, throwAt: THROW_RELEASE + (dived ? 0.35 : 0) + Math.max(0, gTime), flightT: dTarget / THROW_SPEED,
    arrived: false, thrown: false,
  };
  if (res.attempted === 0) { plan.endAt = 0.5; plan.n = 0; }
  else startCover(plan);
}

// v8.20: somebody takes the throw at the stumps (src/cover.js). Visual only: they set off after the ball is fielded, when
// the run is already decided. If they are late the ball reaches the stumps as before and they gather it on arrival.
let cover = null;
function startCover(pl) {
  const stumpsZ = pl.targetFar ? BOWL_Z : BAT_Z;
  const people = allFielders.map((f) => ({ x: f.mesh.position.x, z: f.mesh.position.z, keeper: f === keeper })), thrower = allFielders.indexOf(pl.f);
  const who = chooseCover({ far: pl.targetFar, stumpsZ, thrower, people });
  if (!who) return;
  const f = who.bowler ? null : allFielders[who.index];
  if (f) f.walk = false;
  cover = { pl, mesh: f ? f.mesh : bowler, anim: f ? f.anim : bowlerAnim, bowler: !f, spot: coverSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ }), t: 0, due: pl.throwAt + pl.flightT, set: false, took: false, take: 0, back: null, loose: null };
  if (pl.res.over) {
    const spot = overrunSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ });
    const i = chooseBackUp({ spot, people, exclude: [thrower, who.bowler ? -1 : who.index] });
    if (i >= 0) { allFielders[i].walk = false; cover.back = { f: allFielders[i], spot, stumpsZ, there: false, got: -1 }; }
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
  if (!b.from) { b.from = ballMesh.position.clone(); ballHeld = null; }
  const u = Math.min(1, (s - BACKUP_RELEASE) / Math.max(0.2, Math.hypot(b.from.x, b.from.z - b.stumpsZ) / BACKUP_SPEED));
  c.loose = c.loose || new THREE.Vector3();
  c.loose.set(b.from.x * (1 - u), b.from.y + (0.6 - b.from.y) * u + 1.4 * Math.sin(Math.PI * u), b.from.z + (b.stumpsZ - b.from.z) * u);
  if (s > BACKUP_RELEASE + 0.4 && f.anim.mode === 'throw') f.anim.setMode('ready');
  if (u >= 1 && c.set) { c.loose = null; holdBall(c); c.back = null; c.took = true; }
}
function stepCover(dt) {
  const c = cover;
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
  if (cover && cover.bowler) bowler.rotation.y = 0;
  cover = null;
}

function stepRun(dt) {
  const pl = plan;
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
          runs: pl.res.runs, wicket: true, extra: (hitInfo && hitInfo.extra) || null, how: 'run out', runOutWho: pl.who,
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
let acc = 0;
let last = performance.now();
// v7.4: camera setting. `camMode` is what the player chose. `simCam` is the mode the SIMULATION uses (it mirrors A/D and widens the
// timing window), changed only through setCamera() so it is logged; a replay re-creates it from the log. What is drawn in a replay is
// always Broadcast (see visualCam). `shadowCam` runs the Classic camera's easing in the background so the sim's "wait for the camera
// to settle" check never depends on which camera is drawn.
// v8.12: Broadcast until you choose otherwise (C or Settings); your choice is saved.
let camMode = normalizeCamera((() => { try { return window.localStorage.getItem('cricket-camera'); } catch { return null; } })() ?? 'broadcast');
let simCam = camMode;
const shadowCam = new THREE.Vector3(38, 13, 40);
let hitCamT = 0, wideCut = false, wideCutWas = false, camHfov = 72, wantHfov = 72, bcPosInit = false;
const bcPos = new THREE.Vector3(), bcLook = new THREE.Vector3();
const visualCam = () => (replaying ? 'broadcast' : camMode);
function setCamera(m, { log = true } = {}) {
  camMode = normalizeCamera(m);
  try { window.localStorage.setItem('cricket-camera', camMode); } catch {}
  if (!replaying) { simCam = camMode; if (log) logInput('cam', camMode); }
  try { updateButtons(); } catch {}
}
const camTarget = new THREE.Vector3(38, 13, 40);
const camLook = new THREE.Vector3(0, 1, 0);
let sixLift = 0; // v8.14: 0..1, how far the drawn Classic camera has risen into its six shot
const sixPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();

let botOff = null;
function autoPlay() {
  if (state === 'pick') { // test bot choosing a bowler
    const av = pickOpts.filter((x) => x.available);
    pickSet(av[Math.floor(botRand() * av.length)].idx, true);
    return;
  }
  if (state === 'aim') { // test bot bowling for the user
    aimSel.pace = PACES[Math.floor(botRand() * 3)];
    aimSel.spin = SPIN_KINDS[Math.floor(botRand() * 3)]; aimSel.amount = SPIN_AMOUNTS[Math.floor(botRand() * 3)];
    aimSel.line = LINES[Math.floor(botRand() * 3)];
    aimSel.length = LENGTHS[Math.floor(botRand() * 4)];
    aimSel.ball = PACE_KINDS[Math.floor(botRand() * PACE_KINDS.length)];
    if (dbg.bowlPlan) { // v7.8 balance tool: a fixed plan (tight = off stump, good length, clean release)
      const bp = dbg.bowlPlan;
      if (bp.line) aimSel.line = bp.line; if (bp.length) aimSel.length = bp.length; if (bp.pace) aimSel.pace = bp.pace; if (bp.ball) aimSel.ball = bp.ball;
    }
    launchDelivery(dbg.meterPos !== undefined ? dbg.meterPos : botRand());
    return;
  }
  if (state === 'finished' && match && !challenge && !match.isOver && !dbg.holdBreak) { startSecondInnings(); return; }
  if (userBatting && (state === 'runup' || state === 'bowling')) {
    if (dbg.botSigma !== undefined) { // human-like bot: swing time ~ N(bias, sigma) seconds around ideal
      if (state === 'runup') botOff = null;
      if (botOff === null) {
        const g = Math.sqrt(-2 * Math.log(1 - botRand())) * Math.cos(2 * Math.PI * botRand());
        botOff = (dbg.botBias || 0) + g * dbg.botSigma;
      }
    }
    const trig = dbg.botSigma !== undefined ? CONTACT_Z - ballSpeed * (SWING_CONTACT - (botOff || 0)) : CONTACT_Z - ballSpeed * (SWING_CONTACT + (botRand() - 0.5) * 0.1);
    if (!swing.used && ball.z > trig && state === 'bowling') {
      keys.w = botRand() < 0.3; keys.d = botRand() < 0.3; keys.a = botRand() < 0.3;
      keys.s = botRand() < (dbg.pDefend ?? 0.15); keys.shift = botRand() < 0.12;
      if (botRand() < 0.9) startSwing();
      else swing.used = true; // leave it
    }
  }
}

// One simulation/render step. `frame` below schedules it (several per timeout in the no-render test mode).
// ---- v6.6.2: stance chip and field radar
const stanceEl = document.getElementById('stance');
let stanceShown = '';
function updateStance() {
  if (!stanceEl) return;
  const show = userBatting && state !== 'menu' && state !== 'toss' && state !== 'intro';
  const text = `${INTENT_LABEL[stance]} <small>Q / E</small>`;
  stanceEl.classList.toggle('show', show);
  stanceEl.dataset.s = stance;
  if (text !== stanceShown) { stanceShown = text; stanceEl.innerHTML = text; }
}
const radarEl = document.getElementById('radar');
const radarCtx = radarEl ? radarEl.getContext('2d') : null;
let radarOn = (() => { try { return window.localStorage.getItem('cricket-radar') !== '0'; } catch { return true; } })();
let radarAt = 0;
function drawRadar(now) {
  if (!radarEl || !radarCtx) return;
  const show = radarOn && userBatting && (state === 'runup' || state === 'bowling') && !swing.hitDone;
  radarEl.classList.toggle('show', !!show);
  if (!show || now - radarAt < 60) return;
  radarAt = now;
  const S = radarEl.width, c = radarCtx, R = 70, mid = S / 2, sc = S / 2 / R;
  c.clearRect(0, 0, S, S);
  c.save();
  if (visualCam() === 'broadcast') { c.translate(mid, mid); c.rotate(Math.PI); c.translate(-mid, -mid); } // the Broadcast camera looks the other way
  c.fillStyle = 'rgba(12,30,18,0.72)'; c.beginPath(); c.arc(mid, mid, mid - 1, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(mid, mid, BOUNDARY * sc, 0, 7); c.stroke();
  c.fillStyle = 'rgba(214,190,130,0.7)'; c.fillRect(mid - 1.5, mid - 11 * sc, 3, 22 * sc); // pitch
  const pts = allFielders.map((f) => [f.mesh.position.x, f.mesh.position.z]);
  const aim = swing.used ? swing.aim : (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  const g = gapReport({ aim, fielders: pts, fromZ: BAT_Z });
  // the aim wedge from the batter: green = a gap, amber = a fielder covers the line
  const bx = mid, by = mid + BAT_Z * sc;
  const th = aim * AIM_DEG * Math.PI / 180, hw = GAP_HALF_WIDTH * Math.PI / 180;
  c.fillStyle = g.open ? 'rgba(125,255,168,0.35)' : 'rgba(255,190,60,0.30)';
  c.beginPath(); c.moveTo(bx, by);
  c.arc(bx, by, (BOUNDARY + 4) * sc, -Math.PI / 2 + th - hw, -Math.PI / 2 + th + hw); c.closePath(); c.fill();
  pts.forEach(([x, z], i) => {
    const p = radarPoint(x, z, S, R);
    c.fillStyle = i === g.by ? '#ffbe3c' : '#ffffff';
    c.beginPath(); c.arc(p.px, p.py, 3, 0, 7); c.fill();
  });
  c.fillStyle = '#7ec8ff'; c.beginPath(); c.arc(bx, by, 3.5, 0, 7); c.fill(); // batter
  c.restore();
}
const kf = (k) => 1 - Math.exp(-k * Math.min(0.1, tickDt || 1 / 60)); // frame-rate independent lerp factor (k per second)
let tickDt = 1 / 60;
let pendingVisDt = 0, pendingRawDt = 0;
// ---------------------------------------------------------------- v7.7: last-ball replay (visual only)
// A recorder samples the final pose of every actor every other tick; playback re-poses the scene from those frames in the
// Broadcast view and never touches the simulation (the sim is simply not stepped meanwhile). It is named `ballReplay` because
// `replaying` already means the event-log replay.
const recorder = new BallRecorder((size) => new FrameRing(480, size));
let recNodes = null, recAcc = 0, autoReplayPending = false, ballReplay = null, ignoreKu = null, swallowClick = false;
function replayNodes() {
  // v8.6: the code-made figures keep their arms, legs, shoes and joint balls in the scene (not under the root), so they are listed too;
  // without them the limbs froze in the replay (the Xbot skeleton hid this, its bones sit under the root)
  if (!recNodes) recNodes = collectNodes([bowler, batters[0].root, batters[1].root, umpire.root, ...allFielders.map((f) => f.mesh), ...[bowlerAnim, batters[0], batters[1], umpire, ...allFielders.map((f) => f.anim)].flatMap((a) => (a.rig && a.rig.sceneMeshes) || []), ballMesh, blob, ...nearStumps.stumps, ...farStumps.stumps]);
  return recNodes;
}
// The first replay used to hitch: the replay cameras see parts of the ground (back stands, sky, far scenery) that the play
// camera never draws, so their buffers and shaders were first uploaded mid-replay. Draw them once, unseen, before the first ball.
let replayWarm = false;
function prewarmReplayCameras() {
  if (replayWarm || dbg.noRender) return;
  replayWarm = true;
  const sp = camera.position.clone(), sq = camera.quaternion.clone(), sf = camera.fov;
  const poses = [broadcastHome('bat', 'ball'), { pos: wideShot({ ballX: 30, ballZ: -30 }).pos, look: [30, 1, -30] }, { pos: wideShot({ ballX: -30, ballZ: -30 }).pos, look: [-30, 1, -30] }, { pos: wideShot({ ballX: 0, ballZ: -60 }).pos, look: [0, 1, -60] }];
  for (const p of poses) { camera.position.set(...p.pos); camera.lookAt(...p.look); camera.updateMatrixWorld(); drawScene(); }
  camera.position.copy(sp); camera.quaternion.copy(sq); camera.fov = sf; camera.updateProjectionMatrix();
  fxr.warm(renderer, camera); // v8.0.2: compile the contact effects before the first hit (it hitched at contact)
}
// The replay is a visual extra: if anything in it ever throws, switch it off for the session and keep the match going.
let replayBroken = new URLSearchParams(location.search).has('noballreplay'); // v7.7.5: last-ball replay is ON again (the freeze was the intro, not the replay); ?noballreplay turns it off
function replayFail(err) {
  replayBroken = true; recorder.reset(); autoReplayPending = false;
  try { if (ballReplay) endBallReplay(); } catch (e) { ballReplay = null; document.body.classList.remove('ballreplay'); }
  console.error('Replay disabled after an error:', err);
  noteError(errorLog, `replay disabled: ${err && err.message || err}`);
}
function startRecording() {
  if (dbg.noRender || replaying || practiceOn || replayBroken) return;
  try {
    prewarmReplayCameras();
    recorder.begin(frameSize(replayNodes()));
    recAcc = 0;
  } catch (err) { replayFail(err); }
}
function captureBall(dt) {
  if (!recorder.recording || replayBroken) return;
  try { captureBallInner(dt); } catch (err) { replayFail(err); }
}
function captureBallInner(dt) {
  // v8.6: the DRS review freezes the scene for about 12 s; recording it filled the ring (the release fell out of it) and made the
  // slow-motion replay of a ball with no bat contact (lbw) run for 25 s or more. The review is not part of the replay.
  if (state === 'review') return;
  // v8.17: the intro plays after the first ball of an innings is prepared, and its frames counted as "after the release",
  // so a replay of that ball sat through the whole intro in slow motion (29 s against about 3 s). It is not recorded.
  if (state === 'intro') return;
  recAcc += dt;
  if (simTick & 1) return;
  const hit = state === 'hit' || state === 'run' || (state === 'result' && !!hitInfo);
  const slot = recorder.frame(recAcc, (state !== 'runup' ? FLAG_RELEASE : 0) | (hit ? FLAG_HIT : 0));
  recAcc = 0;
  if (slot) captureNodes(replayNodes(), slot);
  if (state === 'result' && stateTime > TAIL) recorder.end();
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
  if (recorder.recording && state === 'result') recorder.end();
  const r = !recorder.recording && recorder.cur && recorder.cur.length > 1 ? recorder.cur : recorder.last;
  return r && r.length > 1 && r.size === frameSize(replayNodes()) ? r : null;
}
function startBallReplay() {
  if (ballReplay || replaying || simming || dbg.noRender || practiceOn || replayBroken) return false;
  try { return startBallReplayInner(); } catch (err) { replayFail(err); return false; }
}
function startBallReplayInner() {
  const ring = lastRing();
  if (!ring) return false;
  const nodes = replayNodes();
  const restore = new Float32Array(ring.size); captureNodes(nodes, restore);
  ballReplay = {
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
  if (!ballReplay) return;
  applyNodes(ballReplay.nodes, ballReplay.restore);
  // v8.7.4: restoring a pose writes a quaternion, and three.js turns that back into Euler angles as (pi, y, pi) for any heading past 90 degrees; the game then sets
  // `rotation.y` alone, so the keeper and slips (facing the bowler, 180 degrees) faced the wrong way after every replay or review. Put the figures back to a plain yaw.
  for (const o of [...allFielders.map((f) => f.mesh), bowler, umpire.root, batters[0].root, batters[1].root]) squareUp(o);
  camera.position.copy(ballReplay.camPos); camera.quaternion.copy(ballReplay.camQuat); camera.fov = ballReplay.camFov; camera.updateProjectionMatrix();
  ballReplay = null;
  document.body.classList.remove('ballreplay');
}
// One simulation-rate step of the replay; draws only when `draw` is set.
function stepBallReplay(rdt, draw) {
  const br = ballReplay, ring = br.ring;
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
  stadium.update(rdt, camera);
  drawScene();
}

function tick(now, forcedDt = 0, doRender = true) {
  if (glGuard.blocked) { last = now; return; }
  // v7.0: replayed inputs arrive before anything else, so a replay can un-pause itself
  if (replayer) deliverReplay();
  if (!tutOpen) { // v8.6: the first-run cards open at the start of your first batting or bowling ball (never in the nets, a replay or a headless run)
    const role = tutorialDue({ practice: practiceOn, replaying: !!(replaying || replayer), headless: !!(dbg.autoplay || dbg.noRender || dbg.skipIntro || simming), off: urlParams.has('notutorial'), userBatting, state, seen: tutSeen() });
    if (role) openTutorial(role);
  }
  if (dbg.paused || helpOpen || paused || tutOpen) { last = now; return; }
  if (ballReplay) { const rdt = forcedDt || Math.min(0.05, (now - last) / 1000); last = now; try { stepBallReplay(rdt, doRender); } catch (err) { replayFail(err); } return; }
  const rawDt = forcedDt || dbg.fixedDt || Math.min(0.05, (now - last) / 1000);
  if (!dbg.fixedDt && !forcedDt) frameMs += (Math.min(100, now - last) - frameMs) * 0.05;
  last = now;
  tickDt = rawDt;
  simTick++;
  if (simTimers.length) {
    const due = simTimers.filter((t) => !t.dead && t.due <= simTick);
    simTimers = simTimers.filter((t) => !t.dead && t.due > simTick);
    for (const t of due) t.fn();
  }
  // v6.1: hit-stop and slow-mo scale the game clock only; the camera, particles and rendering run on real time.
  const fo = fxOn() ? fx.step(rawDt) : null;
  const dt = fo ? fo.dt : rawDt;
  stateTime += dt;
  // v6.6.2: after a long hit the camera is still travelling home; hold the run-up (briefly) until it is back
  if (state === 'runup' && !simming && settleT < CAMERA_SETTLE_MAX && shadowCam.distanceTo(CAM_HOME) > CAMERA_SETTLE_DIST) { settleT += dt; stateTime = 0; }
  else if (state === 'runup' && ritualLeft > 0 && !readyOn) { ritualLeft -= dt; stateTime = 0; }

  if (readyOn) { // v7.10.1: hold the first ball of a chase behind the get-ready card
    if (state !== 'runup') endReady();
    else {
      stateTime = 0;
      if (readyGo < 0) readyT += dt;
      if (readyGo < 0 && (dbg.autoplay || (readyT >= READY_AUTO && !(dbg.v8off && dbg.v8off.autoready)))) goReady(); // the test bot has no key to press
      if (readyGo >= 0) { readyGo -= dt; if (readyGo <= 0) endReady(); }
    }
  }
  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) { hud.banner.classList.remove('show'); hud.banner.classList.add('hide'); }
  }

  // swing timing window (the visual swing is animated by the batter rig)
  if (swing.active) {
    swing.t += dt;
    if (state !== 'bowling') swing.pt += dt; // physicsStep advances it while the ball is live
    if (swing.t > SWING_TIME + 0.25) swing.active = false;
  }
  // stepping down the pitch
  if (swing.used && swing.advance && !runners.active && (state === 'runup' || state === 'bowling' || state === 'pass' || state === 'hit')) {
    swing.advanceDist = ADVANCE * smooth01(swing.t / 0.3);
    strikerRig.root.position.z = SPOT_NEAR.z - swing.advanceDist;
  }

  // bowler run-up and delivery
  let runP = 0;
  if (state === 'runup') {
    runP = Math.min(1, stateTime / runupTime);
    bowler.position.lerpVectors(bowlerStart, BOWLER_RELEASE, dbg.v8off && dbg.v8off.brace ? runP : bowlerAnim.rootP(runP, bowlerKind));
    stepTimer -= dt;
    if (stepTimer <= 0 && runP < 0.92) { sound.step(); stepTimer = 0.17; }
    if (runP >= 1) {
      keeper.walk = false; keeper.mesh.position.copy(keeper.home); keeper.mesh.rotation.y = Math.atan2(-keeper.home.x, BAT_Z - keeper.home.z); keeper.anim.snapTurn(); keeper.anim.setRest('crouch'); keeper.anim.setMode('crouch');
      setState('bowling');
      stateTime = 0;
      releaseT = 0;
      relOffPending = !(dbg.v8off && dbg.v8off.release);
      ballMesh.visible = true;
      blob.visible = true;
      hud.delivery.textContent = `${displayKmh(ballSpeed)} km/h`;
      hud.delivery.classList.add('show');
      if (noBallNow) { showBanner('NO BALL!', '#ffd23f', 'free hit next ball'); }
      if (relFx) { // v6.1: your release lands here, when the ball leaves the hand
        const pf = fxTrigger(relFx, ball.x, ball.y, ball.z, { speed: 0.6 });
        if (!dbg.noRender) sound.releaseSnap(relFx.sound);
        if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: relFx.color, width: 0.08 + 0.1 * pf.trail, streak: relFx.tier === 'perfect' });
        relFx = null;
      }
    }
  } else if (state !== 'menu') {
    releaseT += dt;
  }
  setTurnEase(!(dbg.v8off && dbg.v8off.turnease));
  const bp = window.__cricket.bowlerPose; // debugging aid: freeze the bowler at { state, p, tAfter }
  if (state === 'menu' || state === 'toss') bowler.position.set(0, -60, 0); // bowler is off stage while choosing teams
  else if (bp) bowler.position.lerpVectors(bowlerStart, BOWLER_RELEASE, bowlerAnim.rootP(bp.p ?? 1, bowlerKind));
  bowlerAnim.update(dt, { kind: bowlerKind, ...(bp || (state === 'runup' || state === 'menu' || state === 'intro' || state === 'aim' || state === 'pick' || state === 'toss'
    ? { state: 'runup', p: runP, idle: state === 'runup' && ritualLeft > 0 }
    : { state: 'after', tAfter: releaseT, take: cover && cover.bowler ? cover.take : 0 })) });

  if (dbg.autoplay) autoPlay();
  stepSim();
  if (ai && state === 'bowling' && !swing.used && ai.plan.swing && stateTime >= ai.swingAt) {
    const pl = ai.plan;
    startSwing({ aim: pl.aim, loft: pl.loft, defend: pl.defend, advance: pl.advance });
  }

  // batters: backlift follows the bowler's approach; head tracks the ball
  ballVec.set(ball.x, ball.y, ball.z);
  const inPlay = state === 'bowling' || state === 'pass' || state === 'hit';
  const celebrating = state === 'outro' || state === 'finished';
  strikerRig.update(dt, {
    runup: state === 'runup' ? stateTime / runupTime : (state === 'menu' || state === 'toss' || state === 'aim' || state === 'pick' || state === 'finished' || state === 'intro' || state === 'outro' ? 0 : 1),
    ball: inPlay ? ballVec : null,
    look: celebrating ? centreLook : (strikerRig.root.position.z > 0 ? farLook : batterLook),
  });
  nonRig.update(dt, { look: celebrating ? centreLook : (nonRig.root.position.z > 0 ? farLook : batterLook) });
  updateRunners(dt);

  // fielders watch the ball once it is in play (and keep watching it after a hit)
  const ballLive = inPlay || state === 'run' || (state === 'result' && hitInfo);
  const bowlerComing = (state === 'runup' && ritualLeft <= 0) || state === 'bowling';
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

  if (inPlay) {
    acc += dt;
    while (acc >= PHYS_DT && (state === 'bowling' || state === 'hit' || state === 'pass')) {
      physicsStep(PHYS_DT);
      acc -= PHYS_DT;
    }
  } else {
    acc = 0;
  }
  if (state === 'run') stepRun(dt);
  if (state === 'run' || state === 'result') stepCover(dt);
  if (state === 'review') stepReview(dt);

  if (autoReplayPending && state === 'result' && !overBreakOn && stateTime > resultTimeNow()) {
    autoReplayPending = false;
    if (startBallReplay()) return;
  }
  if (simming) { // no holds or over cards between simulated balls
    if (overBreakOn) nextDelivery();
    else if (state === 'result' && stateTime > 0.1) {
      if (match.inningsOver(liveState())) endInnings(); else nextDelivery();
    }
  } else if (overBreakOn) {
    if (state !== 'result') endOverBreak();
    else {
      overBreakT += dt;
      const bar = $('obbar'); if (bar) bar.style.transform = `scaleX(${breakLeft(overBreakT).toFixed(3)})`;
      if (overBreakT >= OVER_BREAK_SECONDS) nextDelivery();
    }
  } else if (state === 'result' && stateTime > resultTimeNow()) {
    if (!practiceOn && (match.inningsOver(liveState()) || (challenge && challengeNow().status !== 'live'))) endInnings();
    else if (overBreakDue({ legalBalls: innings.legalBalls, perOver: innings.ballsPerOver, inningsOver: false, practice: practiceOn, shownFor: overBreakShownFor })) beginOverBreak();
    else nextDelivery();
  }

  // The ball keeps rolling visibly during the result pause for a missed ball
  if (state === 'result' && resultPending && !hitInfo && !passInfo) {
    stepBall(ball, dt);
  }

  updateStumps(dt);

  const aiming = state === 'aim';
  const panelOn = aiming || state === 'pick';
  const target = aiming && markerOn();
  if (target !== aimMarker.visible) aimMarker.visible = target;
  if (panelOn !== document.body.classList.contains('aiming')) document.body.classList.toggle('aiming', panelOn);
  if (aiming) { aimMarker.scale.setScalar(1 + 0.12 * Math.sin(now / 160)); updateMeter(); }
  // Bowling aid: the ring shows how far this delivery may stray, and tightens as the release marker nears the sweet spot.
  if (aiming && markerOn() && aimProf) {
    const g = releaseGrade(meterPos(stateTime, meterOf(cfg.difficulty).period), cfg.difficulty, !!(dbg.v8off && dbg.v8off.relcost));
    const sp = bowlSpread({ profile: aimProf, difficulty: cfg.difficulty, errMul: g.errMul * paceOf(aimSel.pace).err, length: aimSel.length });
    const wx = Math.max(0.12, sp.wx), wz = Math.max(0.12, sp.wz);
    if (spreadCur.x < 0) { spreadCur.x = wx; spreadCur.z = wz; } else { const k = Math.min(1, rawDt * 14); spreadCur.x += (wx - spreadCur.x) * k; spreadCur.z += (wz - spreadCur.z) * k; }
    spreadRing.set(spreadCur.x, spreadCur.z);
    spreadRing.mat.color.setHex(g.grade === 'perfect' || g.grade === 'good' ? 0x7dffa8 : g.grade === 'ok' ? 0xffe27a : 0xff8a80);
    spreadRing.mesh.position.set(aimMarker.position.x, 0.04, aimMarker.position.z);
    spreadRing.mesh.visible = true;
  } else if (spreadRing.mesh.visible) spreadRing.mesh.visible = false;
  // Batting aid: a ring fades in about 1.5 s before the bounce and closes on the spot.
  if (userBatting && bounceInfo && markerOn() && (state === 'runup' || state === 'bowling') && !swing.hitDone) {
    const f = markerFade(timeToBounce({ state, stateTime, runupTime, releaseT, bounceT: bounceInfo.t, bounces: ball.bounces }));
    landMarker.visible = f.visible;
    if (f.visible) { landMarker.position.set(bounceInfo.x, 0.045, bounceInfo.z); landMarker.scale.setScalar(f.scale); landMat.opacity = 0.9 * f.alpha; }
  } else if (landMarker.visible) landMarker.visible = false;

  ballMesh.position.set(ball.x, ball.y, ball.z);
  // v8.2: the sim releases the ball from one fixed point, so it used to pop in up to a metre from the bowler's hand (round the wicket,
  // a slinger, a left-armer). Visual only: it leaves the real hand and eases onto the sim path over RELEASE_BLEND seconds.
  if (relOffPending) { relOffPending = false; bowlerAnim.handWorld(relOff).sub(ballMesh.position); }
  const heldBall = !(dbg.v8off && dbg.v8off.release);
  if (state === 'bowling' && releaseT < RELEASE_BLEND && heldBall) {
    const k = smooth01(releaseT / RELEASE_BLEND);
    ballMesh.position.addScaledVector(relOff, 1 - k);
    ballMesh.scale.setScalar(IN_HAND_SCALE + (1 - IN_HAND_SCALE) * k);
  } else if (state === 'runup' && heldBall) { // v8.2: the ball is in his hand through the run-up (visual only; it was invisible until the release)
    bowlerAnim.handWorld(ballMesh.position);
    ballMesh.scale.setScalar(IN_HAND_SCALE);
    ballMesh.visible = true;
  } else if (ballMesh.scale.x !== 1) ballMesh.scale.setScalar(1);
  if (ballMesh.visible && inPlay) fxr.track(ball.x, ball.y, ball.z);
  blob.position.set(ball.x, 0.02, ball.z);
  if (cover && cover.loose) { ballMesh.position.copy(cover.loose); blob.position.set(ballMesh.position.x, 0.02, ballMesh.position.z); }
  if (ballHeld) {
    ballHeld.t += dt;
    ballMesh.position.lerp(ballHeld.anim.heldAt(holdPoint), smooth01(ballHeld.t / HOLD_BLEND));
    blob.position.set(ballMesh.position.x, 0.02, ballMesh.position.z);
  }
  if (ballMesh.visible && inPlay) { ballMesh.rotation.x -= dt * 22; ballMesh.rotation.z += dt * 3; }
  blob.scale.setScalar(Math.max(0.4, 1.4 - ball.y * 0.15));

  // Camera: slow fly-around on the menu; broadcast view behind the batter in play;
  // once the ball is hit, rise and follow.
  let lookNow = camLook;
  let bcActive = false;
  if (state === 'intro') {
    introT += dt;
    const st = introStage(introT);
    if (st !== introStageNow) {
      introStageNow = st;
      hud.intro.className = `show stage-${st}`;
      if (st === 'play') sound.cheer(0.7);
    }
    if (introT >= INTRO_DURATION && !introSkipping) { introSkipping = true; fadeThrough(endIntro); }
    const c = introCamera(introT);
    camera.position.set(...c.pos);
    camLook.set(...c.look);
  } else if (state === 'outro' || state === 'finished') {
    outroT += dt;
    if (state === 'outro' && outroT > outroShowFor(outroKind)) showScorecard();
    if (outroKind === 'won' && !dbg.noRender && outroT > nextFirework) { nextFirework = outroT + 1.5; stadium.celebrate('innings', { x: (Math.random() - 0.5) * 24, z: (Math.random() - 0.5) * 24 }); }
    const c = outroCamera(outroT, outroKind);
    camera.position.set(...c.pos);
    camLook.set(...c.look);
  } else if (state === 'menu' || state === 'toss') {
    const mo = menuOrbit(now / 1000, { reduced: menuReduced(now) }); // v8.8: slower orbit with a gentle rise and fall
    camTarget.set(mo.x, mo.y, mo.z);
    camLook.lerp(tmpLook.set(0, 1.5, 0), 0.1);
    camera.position.lerp(camTarget, 0.05);
  } else {
    const stumpingView = (state === 'pass' || (state === 'result' && passInfo)) && swing.advanceDist > 0.5;
    if (state === 'hit' || state === 'run' || stumpingView || (state === 'result' && hitInfo)) {
      camTarget.set(...hitCameraTarget({ ballX: ball.x, ballZ: ball.z, behind: !!(hitInfo && hitInfo.behind) }));
      if (hitInfo && hitInfo.six && ball.bounces === 0 && state !== 'result') { // v8.7.2 sixes camera (Classic): look ahead toward the rope, not up at the ball
        const sx = sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: hitInfo.landing.x, landZ: hitInfo.landing.z });
        camLook.lerp(tmpLook.set(...sx.look), kf(4.8));
      } else camLook.lerp(tmpLook.set(ball.x, Math.max(0.5, ball.y), stumpingView ? BAT_Z + 6 : ball.z), kf(4.8));
    } else {
      camTarget.copy(CAM_HOME);
      // while you aim, look down at the pitch so the target and spread rings clear the bowling panel (see AIM_LOOK)
      if (state === 'aim') camLook.lerp(tmpLook.set(...AIM_LOOK), kf(6));
      else camLook.lerp(tmpLook.set(0, 1.2, BOWL_Z + 4), kf(6));
    }
    // returning home (not following the ball) is quicker than following it; both are now frame-rate independent
    const following = state === 'hit' || state === 'run' || stumpingView || (state === 'result' && hitInfo);
    // the Classic camera always runs (in shadowCam) so the sim's settle check is identical whichever camera is drawn
    shadowCam.lerp(camTarget, kf(state === 'hit' && hitInfo && hitInfo.behind ? 8.4 : following ? 2.4 : 4.2));
    // v8.14 Classic six: the drawn camera rises to the Broadcast six shot's spot (no cut) so the rope and crowd stay under the ball.
    // Only the drawn camera: shadowCam, which the sim waits on, is untouched. V8OFF=sixcam turns it off with the rest of the six camera.
    const sixHit = !!(hitInfo && hitInfo.six) && (state === 'hit' || state === 'run' || state === 'result');
    if (sixHit && sixLift < 0.001) sixPos.set(...sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: hitInfo.landing.x, landZ: hitInfo.landing.z }).pos);
    sixLift += ((sixHit ? 1 : 0) - sixLift) * kf(sixHit ? 1.8 : 3);
    if (visualCam() === 'classic') camera.position.copy(shadowCam).lerp(sixPos, sixLift);
    else {
      // v7.4 Broadcast: behind the bowler, high and wide; after a hit it follows briefly, then cuts to a wide of the field
      bcActive = true;
      if (!bcPosInit) { bcPos.copy(camera.position); bcLook.copy(camLook); bcPosInit = true; }
      const hitNow = !stumpingView && (state === 'hit' || state === 'run' || (state === 'result' && !!hitInfo));
      if (hitNow) hitCamT += dt; else { hitCamT = 0; wideCut = false; }
      const shot = broadcastShot({ hit: hitNow, since: hitCamT });
      if (shot === 'wide') {
        const sixCam = !!(hitInfo && hitInfo.six && ball.bounces === 0);
        const w = sixCam ? sixShot({ ballX: ball.x, ballY: ball.y, ballZ: ball.z, landX: hitInfo.landing.x, landZ: hitInfo.landing.z }) : wideShot({ ballX: ball.x, ballZ: ball.z });
        const lk = sixCam ? w.look : [ball.x, Math.max(0.5, ball.y), ball.z];
        if (!wideCut) { bcPos.set(...w.pos); bcLook.set(sixCam ? lk[0] : ball.x, sixCam ? lk[1] : 0.8, sixCam ? lk[2] : ball.z); wideCut = true; }
        else { bcPos.lerp(tmpLook.set(...w.pos), kf(1.4)); bcLook.lerp(tmpLook.set(...lk), kf(5)); }
      } else {
        const ph = phaseFor(state), h = broadcastHome(userBatting ? 'bat' : 'bowl', ph);
        bcPos.lerp(tmpLook.set(...h.pos), kf(wideCutWas ? 5 : 4));
        bcLook.lerp(tmpLook.set(...h.look), kf(ph === 'ball' ? 7 : 5)); // pans to the batter as the ball is bowled
      }
      wideCutWas = wideCut;
      camera.position.copy(bcPos);
      lookNow = bcLook;
      wantHfov = shot === 'wide' ? (hitInfo && hitInfo.six && ball.bounces === 0 ? SIX_HFOV : WIDE_HFOV) : broadcastHfov(userBatting ? 'bat' : 'bowl', phaseFor(state));
    }
  }
  if (!bcActive) { bcPosInit = false; wantHfov = state === 'intro' || state === 'outro' || state === 'finished' ? RUNUP_HFOV : 72; if (state !== 'menu' && state !== 'toss' && state !== 'intro' && state !== 'outro' && state !== 'finished') {} else shadowCam.copy(camera.position); }
  document.body.classList.toggle('bc', bcActive);
  if (Math.abs(camHfov - wantHfov) > 0.01) { camHfov += (wantHfov - camHfov) * Math.min(1, kf(wantHfov < camHfov ? 6 : 3)); camera.fov = camHfov < 60 ? lensFov(camera.aspect, camHfov) : fovForAspect(camera.aspect, camHfov); camera.updateProjectionMatrix(); }
  camera.lookAt(lookNow);
  if (window.__cricket.camOverride) { // debugging aid: { pos:[x,y,z], look:[x,y,z] }
    camera.position.set(...window.__cricket.camOverride.pos);
    camera.lookAt(...window.__cricket.camOverride.look);
  }

  pendingVisDt += dt; pendingRawDt += rawDt;
  if (!dbg.noRender && doRender) {
    updateCrowd(pendingVisDt);
    stadium.update(pendingVisDt, camera);
    fxr.update(pendingRawDt, camera, fo ? fo.flash : 0);
    pendingVisDt = 0; pendingRawDt = 0;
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
  if (recorder.recording && !dbg.noRender && !simming) captureBall(dt);
  if (dbg.afterTick) dbg.afterTick();
}
// A throw inside a tick must never stop the loop: log it, show it once, keep drawing.
let loopErrs = 0;
function loopError(err) {
  loopErrs++;
  console.error('tick error', err);
  const t = document.getElementById('errtoast');
  if (t) { t.textContent = 'Tick error #' + loopErrs + ' in state ' + state + ' (please screenshot): ' + String(err && err.stack || err).slice(0, 400); t.style.display = 'block'; }
}
function frame(now) {
  if (dbg.noRender && dbg.fixedDt) {
    for (let i = 0; i < (dbg.stepsPerTick || 1); i++) tick(performance.now());
    setTimeout(() => frame(performance.now()), 0);
  } else if (simming) { // v8.20: as many ticks as fit in a frame, nothing drawn
    lastWall = now; simAcc = 0;
    const until = performance.now() + 30;
    while (simming && !paused && !helpOpen && !dbg.paused && performance.now() < until) { try { tick(now, simStep(), false); } catch (err) { loopError(err); break; } }
    renderSim();
    requestAnimationFrame(frame);
  } else {
    // v7.0: the simulation always advances in fixed steps (so a seeded match is the same on every machine); the frame
    // only decides how many steps are due. Only the last step of a frame is drawn.
    const wall = Math.min(100, now - lastWall); lastWall = now;
    frameMs += (wall - frameMs) * 0.05;
    perfStats.push(wall);
    simAcc = Math.min(0.25, simAcc + paceWall(wall, simStep() * 1000) / 1000); // v8.1.3: a frame near one step counts as one step (src/framepace.js)
    const step = simStep();
    let n = 0;
    const j0 = dbg.prof ? performance.now() : 0;
    if (dbg.prof) { renderer.info.autoReset = false; renderer.info.reset(); } // count every pass (shadows, scene, bloom), not just the last
    while (simAcc >= step && n < 8) { simAcc -= step; n++; try { tick(now, step, simAcc < step); } catch (err) { loopError(err); break; } }
    if (dbg.prof) dbg.prof.push({ ms: performance.now() - j0, wall, n, state, hit: hitInfo ? hitInfo.time : -1, hits: dbg.hits ? dbg.hits.length : 0, progs: renderer.info.programs ? renderer.info.programs.length : 0, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }); // v8.1.2: JS time per frame (tools/hitprof.cjs)
    if (qualitySetting === 'auto' && !paused && !glGuard.blocked && state !== 'menu') {
      const r = autoStep(autoState, { dt: wall / 1000, ms: frameMs, tier, ceiling: 'standard' });
      autoState = r.state;
      if (r.changed) applyTier(r.tier);
    }
    if (perfOn && now - perfAt > 250) { perfAt = now; perfEl.textContent = overlayLines(perfStats, lat, { tier, setting: qualitySetting, pixelRatio: renderer.getPixelRatio(), dprRaw: window.devicePixelRatio, seed: getSeed(), tick: simTick }).join('\n'); }
    stallWatch(now);
    requestAnimationFrame(frame);
  }
}
// If the ball stops moving for 2.5 s of real time while the game says it is in flight, say so on screen with the numbers needed to find why.
let stallZ = NaN, stallAt = 0;
function stallWatch(now) {
  if (state !== 'bowling' || glGuard.blocked || paused || dbg.paused || helpOpen || tutOpen || ballReplay || document.hidden) { stallAt = now; stallZ = NaN; return; }
  if (ball.z !== stallZ) { stallZ = ball.z; stallAt = now; return; }
  if (now - stallAt > 2500) {
    const t = document.getElementById('errtoast');
    if (t) { t.textContent = 'STALL (please screenshot): state=' + state + ' tick=' + simTick + ' z=' + ball.z.toFixed(2) + ' y=' + ball.y.toFixed(2) + ' vz=' + ball.vz.toFixed(2) + ' stateTime=' + stateTime.toFixed(2) + ' acc=' + acc + ' swing=' + JSON.stringify({ a: swing.active, u: swing.used, ai: swing.ai }) + ' frameMs=' + frameMs.toFixed(0); t.style.display = 'block'; noteError(errorLog, t.textContent); }
    stallAt = now + 1e9;
  }
}
let lastWall = performance.now(), simAcc = 0;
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
  for (const [, kind, v] of replayer.due(simTick)) {
    if (kind === 'kd' || kind === 'ku') window.dispatchEvent(new KeyboardEvent(kind === 'kd' ? 'keydown' : 'keyup', { key: v }));
    else if (kind === 'pd') press();
    else if (kind === 'cam') simCam = normalizeCamera(v);
    else if (kind === 'ck') { const el = document.querySelector(v); if (el) el.click(); }
  }
  if (replayer.done && !replayer.finishedAt) replayer.finishedAt = simTick;
}

// Everything the scorecards need from the innings that just finished, captured before stats reset.
function snapshotInnings() {
  const top = stats.topScorer();
  const bb = stats.bestBowler();
  const batRows = [];
  for (let i = 0; i < Math.min(order.next, battingRoster.players.length); i++) {
    const p = battingRoster.players[i];
    const st = stats.batter(i);
    const out = st.out ? dismissalText(st.out, bowlingRoster.attack[st.out.bowler] ? bowlingRoster.attack[st.out.bowler].short : '') : 'not out';
    batRows.push({ name: p.short, out, runs: st.runs, balls: st.balls, top: !!top && top.idx === i });
  }
  const bowlRows = [...stats.bowl.keys()].sort((a, b) => a - b).map((i) => {
    const st = stats.bowler(i);
    return { name: bowlingRoster.attack[i].short, overs: oversFromBalls(st.balls), wickets: st.wickets, runs: st.runs };
  });
  return {
    teamId: battingTeam.id, teamName: battingTeam.name, bowlingTeamName: fieldingTeam.name,
    runs: innings.runs, wickets: innings.wickets, oversText: innings.oversText, extras: innings.extras,
    fours: innings.fours, sixes: innings.sixes, runRate: innings.runRate, allOut: innings.wickets >= innings.maxWickets,
    batRows, bowlRows, charts: chartBalls.slice(), ...chartNames(),
    topScorer: top ? { name: battingRoster.players[top.idx].short, runs: top.runs, balls: top.balls } : null,
    bestBowler: bb ? { name: bowlingRoster.attack[bb.idx].short, wickets: bb.wickets, runs: bb.runs } : null,
  };
}

function endInnings() {
  stopSim();
  const log = snapshotInnings();
  const res = challenge ? challengeNow() : null;
  if (!res) match.completeInnings({ runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, log });
  const allOut = log.allOut;
  setState('outro');
  outroT = 0; nextFirework = 1.2;
  outroKind = res ? (res.status === 'passed' ? 'won' : 'lost') : match.isOver ? match.result().outcome : 'break'; // v8.0.3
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
  if (outroKind !== 'lost') { sound.cheer(outroKind === 'break' ? 0.45 : 0.6); stadium.celebrate('innings', { x: 0, z: -1 }); }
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
    f.anim.setMode(outroKind === 'won' ? pickOf(['pump', 'cheer', 'pump', 'clap']) : outroKind === 'lost' ? 'dejected' : outroKind === 'tied' ? 'clap' : allOut ? pickOf(['cheer', 'pump', 'clap']) : pickOf(['clap', 'stand', 'stand']));
  });
  bowler.position.set(-2.6, 0, 3.2);
  bowler.rotation.y = Math.atan2(2.6, -3.2);
  const slots = [[-1.3, 0.8], [1.3, 0.8]];
  [strikerRig, nonRig].forEach((r, i) => {
    r.root.visible = true;
    r.root.position.set(slots[i][0], 0, slots[i][1]);
    r.root.rotation.y = Math.atan2(-slots[i][0], -slots[i][1]);
    r.setMode(outroKind === 'won' ? 'salute' : outroKind === 'lost' || outroKind === 'tied' ? 'rest' : allOut ? 'rest' : 'salute');
  });
  if (res) finishChallenge(res, log); else if (match.isOver) finalizeMatch(); else fillScorecard(log);
  // v8.6 (Sego): no cutscene at the innings break, straight to the break card (V8OFF=breakscene brings the shot back)
  if (envOutroSkip() || (outroKind === 'break' && !(dbg.v8off && dbg.v8off.breakscene))) showScorecard();
}

// Innings break card: the first innings scorecard plus the target.
function fillScorecard(log) {
  const total = log.runs;
  const kind = challenge ? null : match.breakKind;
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
    ['Target', match.target || '-'],
  ];
  $('cardHi').innerHTML = tiles.map(([k, v], i) => `<div style="animation-delay:${0.7 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  const nextBat = match.battingSide === 'user' ? 'you bat next' : 'you bowl next';
  hud.stats.textContent = (kind === 'super' || kind === 'superAgain')
    ? `${nextBat} first · one over, two wickets`
    : `${match.target ? `${match.breakKind === 'chase' ? fieldingTeam.name : fieldingTeam.name} need ${match.target} to win from ${match.maxOvers} over${match.maxOvers === 1 ? '' : 's'}` : ''} · ${nextBat} · run rate ${log.runRate.toFixed(2)}${wearText('pace') ? ` · ${wearText('pace')}` : ''}`;
  $('btn-again').innerHTML = (kind === 'chase' ? 'Start 2nd innings' : kind === 'superChase' ? 'Start super over chase' : 'Start super over') + ' <kbd>Space</kbd>';
}
const batRowsHTML = (log, d0 = 0.3) => log.batRows.map((r, n) =>
  `<tr class="${r.top ? 'top' : ''}" style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.out}</td><td class="r">${r.runs}<small> (${r.balls})</small></td></tr>`).join('');
const bowlRowsHTML = (log, d0 = 0.4) => log.bowlRows.map((r, n) =>
  `<tr style="animation-delay:${d0 + n * 0.07}s"><td class="n">${r.name}</td><td class="o">${r.overs} ov</td><td class="r">${r.wickets}-${r.runs}</td></tr>`).join('');

// ---- v8.19: series mode. A series match is an ordinary match with cfg.series set; only finished ones are added.
const inSeries = () => !!(cfg && cfg.series && series && series.id === cfg.series);
function startSeriesMatch(conf) {
  if (!series || seriesState(series).over) return;
  startMatch({ ...conf, user: series.user, opp: series.opp, series: series.id });
}
const saveData = () => ({ record, progress: progressNow(), series });
function importSave(data) {
  record = data.record; challengeProgress = data.progress; series = data.series;
  saveRecord(store, record); saveProgress(store, challengeProgress); saveSeries(store, series);
}

// Full time: record the result, then fill the result card.
function finalizeMatch() {
  const res = match.result();
  const mine = match.innings.find((i) => i.side === 'user');
  const theirs = match.innings.find((i) => i.side === 'opp');
  record = applyResult(record, {
    outcome: res.outcome, overs: cfg.overs, userBest: mine.runs, userRuns: mine.runs, oppRuns: theirs.runs,
    opp: cfg.opp, difficulty: cfg.difficulty, when: new Date().toISOString(), venue: loadedVenue,
  });
  saveRecord(store, record);
  if (!replaying && inSeries()) {
    series = addMatch(series, { outcome: res.outcome, userRuns: mine.runs, userWickets: mine.wickets, oppRuns: theirs.runs, oppWickets: theirs.wickets, overs: cfg.overs, difficulty: cfg.difficulty, venue: loadedVenue });
    saveSeries(store, series);
  }
  if (runLog) { saveRunLog({ ...res, user: mine.runs, opp: theirs.runs, text: `${res.outcome} ${mine.runs}-${theirs.runs}` }); if (replaying) finishReplay(); }
  fillResult(res);
  if (res.outcome === 'lost') sound.groan(); else sound.cheer(1);
}

function fillResult(res) {
  const names = { user: teamById(cfg.user).name, opp: teamById(cfg.opp).name };
  const diff = difficultyOf(cfg.difficulty);
  const card = $('rcard');
  card.className = res.outcome;
  $('rKick').textContent = res.outcome === 'won' ? 'VICTORY' : res.outcome === 'lost' ? 'DEFEAT' : 'TIED';
  $('rHead').textContent = resultText(res, names);
  $('rSub').textContent = `${res.outcome === 'won' ? 'You won' : res.outcome === 'lost' ? 'You lost' : 'Honours even'} · ${diff.label} · ${cfg.overs} overs`;
  // v8.19: the series score under the result, and the way back to the series screen (which picks the next ground)
  const forSeries = inSeries();
  if (forSeries) {
    const st = seriesState(series);
    if (st.over) $('rKick').textContent = st.winner === 'user' ? 'SERIES WON' : st.winner === 'opp' ? 'SERIES LOST' : 'SERIES DRAWN';
    $('rSub').textContent += ` · ${scoreLine(series, names)}`;
  }
  $('btn-rematch').innerHTML = (!forSeries ? 'Rematch' : seriesState(series).over ? 'Series result' : 'Next match') + ' <kbd>Space</kbd>';
  $('btn-teams2').innerHTML = (cfg.series ? 'Back to series' : 'Main menu') + ' <kbd>Esc</kbd>';
  $('rInn').innerHTML = match.innings.map((inn, i) => {
    const winner = res.winner === inn.side;
    const label = i === 0 ? 'Batted first' : `Chased ${match.target}`;
    return `<div class="rinn ${winner ? 'win' : ''}"><img src="${flagDataURL(inn.log.teamId)}" alt="" />` +
      `<div class="who"><b>${inn.log.teamName}</b><small>${label}${inn.side === 'user' ? ' · you' : ''}</small></div>` +
      `<div class="sc">${inn.runs}<small>/${inn.wickets}</small><i>${inn.log.oversText} ov</i></div></div>`;
  }).join('');
  const tiles = [];
  for (const inn of match.innings) {
    const l = inn.log;
    tiles.push([`${l.teamId} top scorer`, l.topScorer ? `${l.topScorer.name} ${l.topScorer.runs} (${l.topScorer.balls})` : '-']);
    tiles.push([`Best bowler vs ${l.teamId}`, l.bestBowler ? `${l.bestBowler.name} ${l.bestBowler.wickets}-${l.bestBowler.runs}` : '-']);
  }
  if (match.supers.length) {
    const rows = [];
    for (let i = 0; i + 1 < match.supers.length; i += 2) {
      const a = match.supers[i], b = match.supers[i + 1];
      rows.push(`<div class="rinn super${b.runs > a.runs ? '' : ''}"><div class="who"><b>Super over${match.supers.length > 2 ? ` ${i / 2 + 1}` : ''}</b><small>one over, two wickets</small></div>` +
        `<div class="sc">${a.log.teamId} ${a.runs}/${a.wickets}<small> · </small>${b.log.teamId} ${b.runs}/${b.wickets}</div></div>`);
    }
    $('rInn').insertAdjacentHTML('beforeend', rows.join(''));
  }
  $('rTiles').innerHTML = tiles.map(([k, v], i) => `<div style="animation-delay:${0.5 + i * 0.08}s">${k}<b>${v}</b></div>`).join('');
  const st = record.streak;
  const streak = st > 0 ? `W${st}` : st < 0 ? `L${-st}` : '-';
  const best = record.best[String(cfg.overs)] || 0;
  $('rRec').innerHTML = `<span>Record</span> <b>P${record.played} W${record.won} L${record.lost} T${record.tied}</b> · ${winPercent(record)}% · streak ${streak}` +
    ` · best (${cfg.overs} ov) <b>${best}</b>${record.newBest ? ' <em>new best!</em>' : ''}`;
  mountCharts($('rCharts'), match.innings.map((inn) => ({ label: inn.log.teamId, balls: inn.log.charts || [], batNames: inn.log.batNames || [], bowlNames: inn.log.bowlNames || [] })));
  $('rChartSum').innerHTML = match.innings.flatMap((inn) => chartTiles(inn.log.charts || [], { batName: (i) => (inn.log.batNames || [])[i] || '', bowlName: (i) => (inn.log.bowlNames || [])[i] || '' }).map(([k, v]) => `<div><b>${inn.log.teamId}</b> · ${k}: ${v}</div>`)).join('');
  $('rCards').innerHTML = match.innings.map((inn) =>
    `<details><summary>${inn.log.teamName} scorecard · ${inn.runs}/${inn.wickets}</summary>` +
    `<div class="rcols"><table>${batRowsHTML(inn.log, 0)}</table><table>${bowlRowsHTML(inn.log, 0)}</table></div></details>`).join('');
}

function showScorecard() {
  if (state !== 'outro') return;
  setState('finished');
  document.body.classList.remove('cinematic');
  (match.isOver && !challenge ? hud.result : hud.overlay).classList.add('show');
}

function startSecondInnings() {
  if (state !== 'finished' || match.isOver || queued) return;
  queued = true;
  fadeThrough(() => {
    hud.overlay.classList.remove('show');
    setupSides();
    startInnings();
    if (match.inSuper && !match.isChase) showBanner('SUPER OVER', '#ffd23f', `${battingTeam.name} bat first · one over, two wickets`);
    else if (match.inSuper) showBanner(`SUPER OVER · TARGET ${match.target}`, '#ffd23f', `${battingTeam.name} need ${match.target} from 1 over`);
    else showBanner(`TARGET ${match.target}`, '#ffd23f', `${battingTeam.name} need ${match.target} from ${cfg.overs} overs`);
  });
}

function rematch() {
  if (state !== 'finished' || !match.isOver || queued) return;
  if (cfg.series) { queued = true; goMenu(); return; } // v8.19: the series screen picks the next ground
  queued = true;
  endRun();
  const c = beginRun('match', cfg); // a rematch is a new run with its own seed and log
  fadeThrough(() => { hud.result.classList.remove('show'); queued = false; newMatch(c); enterToss(); });
}

// ---------------------------------------------------------------- input
const menu = initMenu({
  onHelp: () => setHelp(true),
  sound,
  getRecord: () => record,
  onStart: startMatch,
  onChallenge: (id) => startChallenge(id),
  getProgress: () => progressNow(),
  getSeries: () => series,
  onSeriesNew: (d) => { series = newSeries({ ...d, id: Date.now().toString(36) }); saveSeries(store, series); },
  onSeriesPlay: startSeriesMatch,
  onSeriesEnd: () => { series = null; saveSeries(store, null); },
  getSaveData: saveData,
  getSaveCode: () => makeSaveCode(saveData()),
  onImport: importSave,
  onPractice: (c, m) => startPractice(c, m),
  getCrowdDetail: () => crowdDetail,
  onCrowdDetail: setCrowdDetail,
  getCamera: () => camMode,
  onCamera: (v) => setCamera(v, { log: false }),
  getQuality: () => qualitySetting,
  onQuality: setQualitySetting,
  onPreview: (t) => { applyTime(t); updateButtons(); },
  onVenue: (id) => { if (id !== 'random') loadVenue(id); },
  onWeather: (id) => stadium.setWeather(id), // v8.1.2: the menu's backdrop shows the weather you pick
});

function toggleMute() { sound.toggleMute(); updateButtons(); menu.refresh(); }
function cycleTime() {
  const order3 = ['day', 'dusk', 'night'];
  const next = order3[(order3.indexOf(stadium.mode) + 1) % order3.length];
  applyTime(next); // (a hand change of the light ends the match's light change)
  menu.setTime(next);
  updateButtons();
}

function press() {
  if (helpOpen || paused || tutOpen) return;
  if (state === 'menu') return;
  if (simming) { haltSim(); return; }
  if (state === 'review') { drsPress(); return; }
  if (state === 'toss') { tossAct('go'); return; }
  if (state === 'aim') { launchDelivery(); return; }
  if (state === 'pick') { confirmPick(); return; }
  if (state === 'intro') { skipIntro(); return; }
  if (state === 'outro') { showScorecard(); return; }
  if (state === 'finished') { if (challenge) retryChallenge(); else if (match.isOver) rematch(); else startSecondInnings(); return; }
  if (readyOn) { goReady(); return; }
  if (overBreakOn) { nextDelivery(); return; }
  startSwing();
}

// ---- v8.20: sim the over or the innings (src/sim.js). Started only by a logged input, so bug-report replays follow it.
const simReady = () => canSim({ inMatch: !!match && !practiceOn && !challenge && !queued, state, swung: humanBats() && swing.used, inningsOver: !!match && !!innings && match.inningsOver(liveState()) });
function requestSim(mode) {
  if (simming || paused || helpOpen || tutOpen || !simReady()) return;
  const coming = state === 'runup' && userBatting; // your ball has not left the hand: the AI takes it over
  if (coming) windowMul /= difficultyOf(cfg.difficulty).userWindow * windowFor(simCam);
  simming = newSim(mode, innings.legalBalls, innings.ballsPerOver);
  if (!simming) return;
  simming.from = { runs: innings.runs, wickets: innings.wickets };
  sound.hush(true);
  autoReplayPending = false;
  endReady();
  document.body.classList.add('simming');
  if (state === 'runup') { ritualLeft = 0; if (coming) { bounceInfo = null; ai = planAI(); } }
  renderSim();
}
// you asked it to stop: after the ball being played
function haltSim() { if (simming) simming.until = innings.legalBalls; }
function stopSim() {
  if (!simming) return;
  const runs = innings.runs - simming.from.runs, wk = innings.wickets - simming.from.wickets;
  simming = null;
  sound.hush(false);
  document.body.classList.remove('simming');
  clearStrips();
  renderScore();
  showLower('Simulated', `${runs} run${runs === 1 ? '' : 's'}, ${wk} wicket${wk === 1 ? '' : 's'}`, `${innings.runs}/${innings.wickets} after ${innings.oversText} overs`);
}
function stepSim() {
  const bar = $('simbar'), on = !simming && simReady();
  if (bar.classList.contains('show') !== on) bar.classList.toggle('show', on);
  if (!simming) return;
  if (state === 'pick') confirmPick(); // the AI's choice is already selected
  else if (state === 'aim') { deliveryNote = null; prepareDelivery(null, null); }
}
function renderSim() {
  if (!simming) return;
  $('simscore').textContent = `${battingTeam.name} ${innings.runs}/${innings.wickets} · ${innings.oversText} ov`;
}

// ---- v8.6: first-run how-to-play cards
let tutCache = null; // read once: the tick asks every frame
const tutSeen = () => { if (!tutCache) { try { tutCache = parseSeen(window.localStorage.getItem(TUTORIAL_KEY)); } catch { tutCache = { bat: true, bowl: true }; } } return tutCache; };
function tutMark(role) { const v = { ...tutSeen(), [role]: true }; tutCache = v; try { window.localStorage.setItem(TUTORIAL_KEY, JSON.stringify(v)); } catch {} }
function tutRender() {
  const steps = TUTORIAL[tutRole], st = steps[tutStep];
  $('tutK').textContent = `How to play · ${tutRole === 'bat' ? 'batting' : 'bowling'} · ${tutStep + 1} of ${steps.length}`;
  $('tutT').textContent = st.title; $('tutB').innerHTML = st.body;
  $('tutDots').innerHTML = steps.map((_, i) => `<i class="${i <= tutStep ? 'on' : ''}"></i>`).join('');
  $('tutBack').hidden = tutStep === 0;
  $('tutNext').innerHTML = tutStep === steps.length - 1 ? 'Got it <kbd>Space</kbd>' : 'Next <kbd>Space</kbd>';
}
function openTutorial(role) {
  tutRole = normalizeRole(role); tutStep = 0; tutOpen = true; tutMark(tutRole);
  for (const k of Object.keys(keys)) keys[k] = false;
  holdLower(); $('tut').classList.add('open'); tutRender();
}
function closeTutorial() { tutOpen = false; $('tut').classList.remove('open'); last = performance.now(); }
function tutGo(i) { if (i < 0) closeTutorial(); else { tutStep = i; tutRender(); } }
function tutKey(key) { tutGo(stepAfter(key, tutStep, TUTORIAL[tutRole].length)); }
$('tut').addEventListener('pointerdown', (e) => e.stopPropagation());
$('tutNext').addEventListener('click', () => { sound.ui(); tutGo(stepAfter(' ', tutStep, TUTORIAL[tutRole].length)); });
$('tutBack').addEventListener('click', () => { sound.ui(); tutGo(stepAfter('arrowleft', tutStep, TUTORIAL[tutRole].length)); });
$('tutSkip').addEventListener('click', () => { sound.ui(); closeTutorial(); });
$('helpTut').addEventListener('click', () => { // from the controls panel: show the cards for what you are doing now, or batting if you are in a menu
  sound.ui(); setHelp(false);
  if (state === 'menu') { tutCache = { bat: false, bowl: false }; try { window.localStorage.removeItem(TUTORIAL_KEY); } catch {} return; } // next real match shows them again
  openTutorial(userBatting ? 'bat' : 'bowl');
});
function helpTab(t) {
  document.querySelectorAll('#help .htabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('#help .pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === t));
}
document.querySelectorAll('#help .htabs button').forEach((b) => { b.onclick = () => helpTab(b.dataset.tab); });
function setHelp(on) {
  helpOpen = on;
  if (on) { syncHelpMarker(); $('helpReportNote').textContent = 'Something wrong? Press this while it is on screen.'; $('helpReportText').hidden = true; }
  $('help').classList.toggle('open', on);
  // open on the tab that matches what you are doing: nets, bowling, or batting
  if (on) helpTab(state === 'menu' ? 'bat' : practiceOn ? (practiceMode === 'bowl' ? 'bowl' : 'bat') : state === 'aim' || state === 'pick' || !userBatting ? 'bowl' : 'bat');
}
function toggleHelp() { setHelp(!helpOpen); }
// v8.12: the ball marker can be switched from the H panel, during play. Looks only: nothing in the sim reads it.
const helpMarkerNow = () => normalizeMarker(cfg && state !== 'menu' ? cfg.marker : menu.config.marker);
function syncHelpMarker() { document.querySelectorAll('#helpMarker button').forEach((b) => { const on = b.dataset.v === helpMarkerNow(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
document.querySelectorAll('#helpMarker button').forEach((b) => {
  b.addEventListener('click', () => {
    b.blur(); sound.ui();
    menu.setMarker(b.dataset.v);
    if (cfg) cfg.marker = b.dataset.v;
    if (cfg && !markerOn()) hidePitchMap();
    syncHelpMarker();
  });
});
// "Copy bug report" in the H panel. The sim is stopped while the panel is open, so the report is of the moment H was pressed.
function reportText() {
  const log = runLog ? { ...runLog.toJSON(), ticks: simTick } : lastRunLog ? lastRunLog.toJSON() : null;
  const errors = [...errorLog, ...badChanges.slice(-3).map((c) => `unlisted state change ${c.from} -> ${c.to} at tick ${c.tick}`)];
  return formatReport({
    version: VERSION_LABEL, build: BUILD_ID, when: new Date().toISOString(), browser: navigator.userAgent,
    screen: `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}`, graphics: `${qualitySetting} (${tier})`,
    query: location.search, state, tick: simTick, camera: camMode, errors,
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
  const done = match && !challenge ? match.innings.map((inn) => ({ label: inn.log.teamId, balls: inn.log.charts || [], batNames: inn.log.batNames || [], bowlNames: inn.log.bowlNames || [] })) : [];
  const now = (match && battingTeam && chartBalls.length) ? [{ label: `${battingTeam.id} now`, balls: chartBalls, ...chartNames() }] : [];
  mountCharts($('pCharts'), [...done, ...now], { keep: false });
}
function setPaused(on) {
  paused = on;
  $('pause').classList.toggle('open', on);
  if (on && !practiceOn && state !== 'menu') pauseCharts(); else $('pCharts').innerHTML = '';
  if (on) { for (const k of Object.keys(keys)) keys[k] = false; }
}
function togglePauseKey() { setPaused(togglePause(paused, state)); }
$('pResume').addEventListener('click', () => { sound.ui(); setPaused(false); });
$('pHelp').addEventListener('click', () => { sound.ui(); setHelp(true); });
$('pQuit').addEventListener('click', () => { sound.ui(); setPaused(false); goMenu(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || paused || !canPause(state) || dbg.autoplay || dbg.noRender) return;
  logInput('kd', 'p'); // a replay must pause here too, or the P that resumes would pause it for good
  setPaused(true);
});
$('help').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === $('help')) { logInput('ck', '#helpX'); setHelp(false); } }); // logged as the close button
$('helpX').addEventListener('click', () => setHelp(false));
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  // v7.7: while a replay plays the sim is frozen, so its keys are never logged (they would desync an event-log replay)
  if (tutOpen) { e.preventDefault(); if (!e.repeat) { ignoreKu = e.key; tutKey(e.key); } return; } // v8.6: the cards take every key, and none of them is logged
  if (ballReplay) { if (k === ' ' || k === 'enter' || k === 'escape' || k === 'r') { e.preventDefault(); ignoreKu = e.key; endBallReplay(); } return; }
  if (!e.repeat) logInput('kd', e.key);
  if (k === 'r' && !e.repeat && !e.metaKey && !e.ctrlKey && !replaying && !paused && !helpOpen && (state === 'result' || state === 'aim' || state === 'pick')) { if (startBallReplay()) { e.preventDefault(); return; } }
  if (!e.repeat && (k === ' ' || k === 'enter')) { if (state === 'aim') lat.mark('release', e.timeStamp); else if (userBatting && (state === 'runup' || state === 'bowling')) lat.mark('swing', e.timeStamp); }
  if (k === 'l' && !e.repeat && !e.metaKey && !e.ctrlKey && state !== 'menu') { setPerf(!perfOn); return; }
  if (helpOpen && (k === ' ' || k === 'enter')) { e.preventDefault(); setHelp(false); return; }
  if (state === 'menu' && !helpOpen && !e.repeat && !e.metaKey && !e.ctrlKey && menu.onKey(e.key)) { e.preventDefault(); return; }
  if (paused) { // paused: only P / Esc (resume), H (controls) and M (mute) work
    if (k === 'p' || k === 'escape') { e.preventDefault(); if (helpOpen) setHelp(false); else setPaused(false); }
    else if (k === 'h' || k === '?' || k === 'f1') { e.preventDefault(); toggleHelp(); }
    else if (k === 'm') toggleMute();
    return;
  }
  if (k === 'p' && !e.repeat) { togglePauseKey(); return; }
  if (k === 'g' && !e.repeat && !e.metaKey && !e.ctrlKey && state !== 'menu') { // v8.4: G shows or hides the live charts after each ball
    liveCharts = !liveCharts; try { window.localStorage.setItem('cricket-livecharts', liveCharts ? 'on' : 'off'); } catch {}
    if (!liveCharts) $('liveChart').classList.remove('show'); else if (state === 'result') renderLive($('liveChart'), chartBalls);
    return;
  }
  if (state === 'review' && !e.repeat && drsKey(k)) { e.preventDefault(); return; } // v8.4: R asks for the review
  if (k === ' ' || k === 'spacebar' || k === 'enter') {
    e.preventDefault();
    if (e.repeat) return;
    if (state === 'menu') menu.start(); else press();
  }
  if (k === 'escape' && simming && !helpOpen) { haltSim(); return; }
  if (k === 'escape' && state !== 'menu' && !helpOpen) goMenu();
  if ((k === 'o' || k === 'i') && !e.repeat && !e.metaKey && !e.ctrlKey) requestSim(k === 'o' ? 'over' : 'innings');
  if (state === 'toss' && !e.repeat) {
    if (k === '1') tossAct(toss.stage === 'call' ? 'heads' : 'bat');
    if (k === '2') tossAct(toss.stage === 'call' ? 'tails' : 'bowl');
  }
  if (state === 'pick' && !e.repeat) { // bowler: 1-5 picks, W/S or arrows move
    if (k >= '1' && k <= '5') pickSet(Number(k) - 1, true);
    if (k === 'w' || k === 'arrowup' || k === 'a' || k === 'arrowleft') pickStep(-1);
    if (k === 's' || k === 'arrowdown' || k === 'd' || k === 'arrowright') pickStep(1);
  }
  if (userBatting && !e.repeat && (k === 'q' || k === 'e') && (state === 'runup' || state === 'bowling' || state === 'result' || state === 'pass' || state === 'hit' || state === 'run')) {
    stance = stepIntent(stance, k === 'e' ? 1 : -1); sound.ui(); updateStance();
  }
  if (k === 'f' && !e.repeat && userBatting) { radarOn = !radarOn; try { window.localStorage.setItem('cricket-radar', radarOn ? '1' : '0'); } catch {} }
  if (state === 'aim' && !e.repeat) { // pace: Q/E, line: A/D, length: S (fuller) / W (shorter)
    if (k === 'q') aimStep('pace', -1);
    if (k === 'e') aimStep('pace', 1);
    if (k === 'f') aimStep('field', 1);
    if (k === 'z') aimStep(bowlerKind === 'spin' ? 'spin' : 'ball', 1);
    if (k === 'x' && (bowlerKind === 'spin' || aimSel.ball !== 'stock')) aimStep('amount', 1);
    if (k === 'a' || k === 'arrowleft') aimStep('line', mirrorsKeys(simCam) ? 1 : -1);
    if (k === 'd' || k === 'arrowright') aimStep('line', mirrorsKeys(simCam) ? -1 : 1);
    if (k === 'w' || k === 'arrowup') aimStep('length', 1);
    if (k === 's' || k === 'arrowdown') aimStep('length', -1);
  }
  if (k === 'h' || k === '?' || k === 'f1') { e.preventDefault(); toggleHelp(); }
  if (k === 'escape' && helpOpen) { setHelp(false); return; }
  if (k === 'n' && !e.repeat && state === 'finished' && challenge) playNextChallenge();
  if (k === 'm') toggleMute();
  if (k === 't') cycleTime();
  if (k === 'c' && !e.repeat && state !== 'menu' && !replaying) { setCamera(nextCamera(camMode)); showTiming(`Camera: ${camMode === 'broadcast' ? 'Broadcast' : 'Classic'}`); }
  if (k === 'w' || k === 'arrowup') keys.w = true;
  if (k === 'a' || k === 'arrowleft') keys[mirrorsKeys(simCam) ? 'd' : 'a'] = true;
  if (k === 'd' || k === 'arrowright') keys[mirrorsKeys(simCam) ? 'a' : 'd'] = true;
  if (k === 's' || k === 'arrowdown') keys.s = true;
  if (k === 'shift') keys.shift = true;
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (ballReplay) return;
  if (tutOpen) { if (ignoreKu === e.key) ignoreKu = null; return; }
  if (ignoreKu !== null && ignoreKu === e.key) { ignoreKu = null; return; }
  logInput('ku', e.key);
  const rel = simNow();
  if (k === 'w' || k === 'arrowup') { keys.w = false; keyRel.w = rel; }
  if (k === 'a' || k === 'arrowleft') { const kk = mirrorsKeys(simCam) ? 'd' : 'a'; keys[kk] = false; keyRel[kk] = rel; }
  if (k === 'd' || k === 'arrowright') { const kk = mirrorsKeys(simCam) ? 'a' : 'd'; keys[kk] = false; keyRel[kk] = rel; }
  if (k === 's' || k === 'arrowdown') { keys.s = false; keyRel.s = rel; }
  if (k === 'shift') { keys.shift = false; keyRel.shift = rel; }
});
// Browsers only allow audio after a user gesture, so wake it on the first one.
window.addEventListener('pointerdown', () => sound.init(), { capture: true });
window.addEventListener('keydown', () => sound.init(), { capture: true });
window.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (ballReplay) { swallowClick = true; endBallReplay(); return; }
  logInput('pd', 0);
  if (state === 'aim') lat.mark('release', e.timeStamp); else if (userBatting && (state === 'runup' || state === 'bowling')) lat.mark('swing', e.timeStamp);
  press();
});
document.addEventListener('click', (e) => { if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); return; } if (runLog && !replaying && e.isTrusted !== false && e.target.closest && e.target.closest('button') && !e.target.closest('#helpMarker, #helpReport')) { const sel = selectorOf(e.target); if (sel && state !== 'menu') logInput('ck', sel); } }, true);
function setPerf(on) { perfOn = on; if (perfEl) perfEl.classList.toggle('show', on); if (on) perfStats.reset(); }
function finishReplay() { replayDone = { seed: runLog.seed, ticks: simTick, balls: runLog.balls.length, fingerprint: fingerprint(runLog.toJSON()), log: runLog.toJSON() }; replaying = false; replayer = null; replayEnv = null; }
let replayDone = null;
// Replay a saved log from nothing: same seed, same config, same inputs on the same ticks.
function startReplay(log) {
  const parsed = parseLog(log);
  if (!parsed.ok) return parsed;
  const L = parsed.log;
  replayDone = null; replaying = true; replayEnv = L.env; replayer = new Replayer(L);
  simCam = normalizeCamera(L.env.cam);
  if (dbg.noRender) dbg.fixedDt = L.env.step;
  if (L.env.machine) practiceMachine = normalizeMachine(L.env.machine);
  if (L.env.force) practiceForce = normalizeForce(L.env.force);
  if (L.env.carry) { aimSel = { ...aimSel, ...L.env.carry.aim }; fieldChoice = L.env.carry.field; }
  if (L.mode === 'match') startMatch(L.cfg, { seed: L.seed });
  else if (L.mode === 'challenge') { if (!startChallenge(L.cfg.challenge, { seed: L.seed, cfg: L.cfg })) { replaying = false; replayer = null; replayEnv = null; return { ok: false, error: 'unknown challenge' }; } }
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
    practiceForce = normalizeForce(b.dataset.f);
    try { window.localStorage.setItem('cricket-force', practiceForce); } catch {}
    sound.ui(); renderNets(); return;
  }
  if (!b.dataset.m) return;
  const [k, v] = b.dataset.m.split(':');
  practiceMachine = normalizeMachine({ ...practiceMachine, [k]: v });
  try { window.localStorage.setItem('cricket-machine', JSON.stringify(practiceMachine)); } catch {}
  sound.ui();
  renderNets();
});
hud.btnMute.addEventListener('click', toggleMute);
hud.btnTime.addEventListener('click', cycleTime);
$('btn-again').addEventListener('click', () => { sound.ui(true); if (challenge) retryChallenge(); else startSecondInnings(); });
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
  if (state === 'pick') {
    if (b.id === 'bpPick') confirmPick();
    else if (b.dataset.bowler !== undefined) pickSet(Number(b.dataset.bowler), true);
    return;
  }
  if (state !== 'aim') return;
  if (b.dataset.pace) { aimSel.pace = b.dataset.pace; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.field) { fieldChoice = b.dataset.field; applySetting(bowlerKind); resetFielders(); sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.spin) { aimSel.spin = b.dataset.spin; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.ball) { aimSel.ball = b.dataset.ball; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.amt) { aimSel.amount = b.dataset.amt; sound.ui(); renderBowlPanel(); return; }
  if (b.dataset.line) { aimSel.line = b.dataset.line; sound.ui(); renderBowlPanel(); updateAimMarker(); }
  if (b.dataset.len) { aimSel.length = b.dataset.len; sound.ui(); renderBowlPanel(); updateAimMarker(); }
});
$('hintkey').addEventListener('click', () => { logInput('ck', '#hintkey'); toggleHelp(); }); // not a <button>, so it is logged here
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = camHfov < 60 ? lensFov(camera.aspect, camHfov) : fovForAspect(camera.aspect, camHfov);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  post.setSize(window.innerWidth, window.innerHeight);
});

// Expose a little state for debugging in the console and for automated tests.
window.__cricket = {
  get fade() { return fade; }, // v8.10 test hook: the light-change state
  get ballReplay() { return !!ballReplay; }, startBallReplay, endBallReplay, recorder,
  // test hook: advance the simulation by n fixed ticks and draw the last one (used by tools/ screenshots)
  stepTicks(n = 1) { const was = dbg.paused; dbg.paused = false; for (let i = 0; i < n; i++) tick(performance.now(), 1 / 60, i === n - 1); dbg.paused = was; },
  setCamera, get camMode() { return camMode; }, get simCam() { return simCam; }, get hfov() { return camera.fov; },
  loadVenue, mood, setCrowdDetail, get crowdDetail() { return crowdDetail; }, innings, order, ball, stadium, sound, fielders, keeper, umpire, menu, dbg, keys, camera, scene, bowlerAnim, batters,
  render(dt = 0.016) { stadium.update(dt, camera); drawScene(); },
  get state() { return state; },
  get badChanges() { return badChanges; },
  get glStatus() { return glGuard.status; }, get glContext() { return renderer.getContext(); }, // tools/smoke.cjs
  get cfg() { return cfg; },
  get batter() { return curBatter; },
  get bowler() { return curBowler; },
  get runners() { return runners; },
  get strikerRig() { return strikerRig; },
  get nonRig() { return nonRig; },
  get variation() { return variation; },
  start: startMatch, startReplay, get replayDone() { return replayDone; }, get lastLog() { return lastRunLog ? lastRunLog.toJSON() : null; },
  get simTick() { return simTick; }, build: BUILD_ID, get errors() { return errorLog; }, reportText, get tier() { return tier; }, setQuality: setQualitySetting, setPerf, get perfStats() { return perfStats; }, get lat() { return lat; }, get seed() { return getSeed(); },
  skipIntro, showScorecard, stats,
  get match() { return match; },
  get heldGap() { return ballHeld ? ballMesh.position.distanceTo(ballHeld.anim.heldAt(holdPoint)) : null; },
  get record() { return record; }, get series() { return series; },
  get userBatting() { return userBatting; },
  get cover() { return cover && { far: cover.pl.targetFar, bowler: cover.bowler, keeper: cover.mesh === keeper.mesh, thrower: cover.pl.f === keeper ? 'keeper' : 'field', t: cover.t, due: cover.due, set: cover.set, took: cover.took, over: !!cover.pl.res.over, returned: !!cover.pl.res.over && cover.took && !cover.back, gap: Math.hypot(cover.spot.x - cover.mesh.position.x, cover.spot.z - cover.mesh.position.z) }; },
  get ai() { return ai; },
  get chase() { return chaseLine(); },
  get userShots() { return userShots; },
  get aiFieldReason() { return aiFieldReason; }, get fieldNow() { return fieldNow; }, get aiProfile() { return aiProfileNow; }, aiCaptain,
  aimSel, launch: launchDelivery,
  fx, fxr, fxTrigger,
  startPractice, startChallenge, get challenge() { return challenge; }, get challengeResult() { return challengeResult; },
  get practice() { return { on: practiceOn, mode: practiceMode, machine: practiceMachine, ball: practiceBall }; },
  setMachine(m) { practiceMachine = normalizeMachine({ ...practiceMachine, ...m }); renderNets(); return practiceMachine; },
  get frameMs() { return frameMs; },
  get bounceInfo() { return bounceInfo; },
  get pitchReport() { return pitchReportNow; }, get lastRating() { return lastRating; }, get condMul() { return condMul; }, get setupNow() { return setupNow; }, setupHist,
  // contact-sheet aid: play the effects for one batting tier at the ball's current position
  fxTest(tier = 'perfect', shot = { type: 'drive', vel: [3, 9, -28] }) {
    dbg.fx = true;
    const prof = connectProfile(tier, shot);
    const pf = fxTrigger(prof, ball.x, ball.y, ball.z);
    if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: prof.color, width: 0.1 + 0.12 * pf.trail, streak: tier === 'great' || tier === 'perfect' });
    return prof;
  },
  get pickOpts() { return pickOpts; },
  get bowlerOvers() { return bowlerOvers; },
  get noBall() { return noBallNow; },
  get freeHit() { return freeHitNow; },
  pick: pickSet,
};

if (urlParams.get('replay') === 'last') { const l = loadLog(logStorage); if (l.ok) setTimeout(() => startReplay(l.log), 0); }
menu.show();
menu.setReady();
if (!urlParams.has('nosplash')) menu.go('splash'); // v6.4: splash once per page load (add ?nosplash to skip)
updateButtons();
requestAnimationFrame(frame);
