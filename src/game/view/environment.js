// Split out of main.js (v8.32): quality tier, lighting, time of day, crowd and stump animation.
import { applySway } from './sway.js';
import { ENV_K, applyCrowdDetail, camera, dbg, fade, gpuInfo, hemi, innings, mood, post, rim, shadowFocus, simNow, sound, stumpSets, sun, sunDir, tmpDir, visualCam } from '../context.js';
import { S } from '../state.js';
import { RIM, drawStripes, flatLook, scene, skylineFor } from './ground.js';
import { venueById } from '../../stadium/venues.js';
import { TIMES, createStadium } from '../../stadium/stadium.js';
import { BOUNDARY } from '../../ball/physics.js';
import { shapeFor } from '../../stadium/stadiumshape.js';
import { profileFor } from '../../stadium/groundprofile.js';
import { DETAIL as CROWD_DETAIL, idleAmount, noiseBase, normalizeDetail, pressureOf } from '../../stadium/crowd.js';
import { QUALITY, autoPick, newAutoState, normalizeQuality, normalizeTier, pixelRatioFor } from '../../render/quality.js';
import { setCharacterDetail } from '../../players/humanoid.js';
import { makeSkyEnv } from '../../render/post.js';
import { blendTimes, canFade, fadeAt, mixHex, normalizeFade } from '../../weather/daynight.js';

// One place that draws a frame: through the post chain when it is on, straight to the canvas otherwise.
export function drawScene() { const undo = applySway(camera, simNow(), visualCam() === 'broadcast' && S.cfg.motion !== 'reduced' && !dbg.noRender); if (post.on) post.render(); else S.renderer.render(scene, camera); undo(); } // v8.28: a tiny Broadcast sway, undone after the draw
export function menuReduced(now) {
  if (now - S.menuRedAt > 1000) {
    S.menuRedAt = now;
    try { S.menuRed = (JSON.parse(localStorage.getItem('cricket-cfg') || '{}') || {}).motion === 'reduced'; } catch { S.menuRed = false; }
  }
  return S.menuRed;
}
export function loadVenue(id) {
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
export function setCrowdDetail(v) {
  S.crowdDetail = normalizeDetail(v);
  try { window.localStorage.setItem('cricket-crowddetail', S.crowdDetail); } catch {}
  applyCrowdDetail();
}
function crowdPressureNow() {
  if (!S.match || S.practiceOn) return 0;
  return pressureOf({ chasing: S.match.isChase, target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets });
}
// Called once per drawn frame: advances reactions, starts the occasional wave, drives the crowd shader and the noise floor.
export function updateCrowd(dt) {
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
// Apply a tier live (Settings, ?quality=, or the auto step-down). Antialiasing is not changed here.
export function applyTier(t) {
  const before = S.tier;
  S.tier = normalizeTier(t);
  if (before && before !== S.tier && S.tierChanges) S.tierChanges.push(`${before} to ${S.tier}`);
  const q = QUALITY[S.tier];
  S.renderer.setPixelRatio(pixelRatioFor(S.tier, window.devicePixelRatio, gpuInfo.mobile));
  S.renderer.setSize(window.innerWidth, window.innerHeight);
  post.setSize(window.innerWidth, window.innerHeight);
  post.setOn(!flatLook && q.post !== false);
  if (sun.shadow.mapSize.x !== q.shadowMap) { sun.shadow.mapSize.set(q.shadowMap, q.shadowMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  rim.visible = q.rimLight;
  applyCrowdDetail();
  setCharacterDetail(q.detail);
}
export function setQualitySetting(v) {
  S.qualitySetting = normalizeQuality(v);
  try { window.localStorage.setItem('cricket-quality', S.qualitySetting); } catch {}
  S.autoState = newAutoState();
  applyTier(S.qualitySetting === 'auto' ? autoPick(gpuInfo) : S.qualitySetting);
}
export function followShadow() {
  if (flatLook) return;
  camera.getWorldDirection(tmpDir);
  let fx = 0, fz = 0;
  if (tmpDir.y < -0.04) { const t = Math.min(90, -camera.position.y / tmpDir.y); fx = camera.position.x + tmpDir.x * t; fz = camera.position.z + tmpDir.z * t; }
  const d = Math.hypot(fx, fz); if (d > 40) { fx *= 40 / d; fz *= 40 / d; }
  shadowFocus.set(Math.round(fx / 8) * 8, 0, Math.round(fz / 8) * 8);
  sun.target.position.copy(shadowFocus); sun.target.updateMatrixWorld();
  sun.position.copy(shadowFocus).add(sunDir);
}
function applyEnv(T, k) {
  if (flatLook || QUALITY[S.tier].post === false) { scene.environment = null; return; }
  const rt = makeSkyEnv(S.renderer, { top: scene.userData.skyTop ?? T.skyTop, horizon: scene.background ? scene.background.getHex() : T.skyHorizon, ground: T.hemiGround });
  scene.environment = rt.texture; scene.environmentIntensity = k;
  if (S.envRT) S.envRT.dispose(); S.envRT = rt;
}
// One look: a time name, or (v8.10, a 20-over match whose light changes) a blend of two names by t 0..1.
export function applyTimeMix(a, b, t) {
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
export function applyTime(name) { fade.on = false; applyTimeMix(name, name, 0); }
export function startFade() {
  fade.on = !S.practiceOn && normalizeFade(S.cfg.fade) === 'on' && canFade(S.cfg.overs, S.cfg.time); fade.start = S.cfg.time; fade.last = -1;
  if (fade.on) updateFade(fadeProgress());
}
// How far through the match: the first innings is the first half (by balls or wickets, whichever is further on, so an all-out innings still
// reaches its half), the chase the second.
export function fadeProgress() {
  const part = Math.min(1, Math.max(innings.legalBalls / (innings.maxOvers * innings.ballsPerOver || 1), innings.wickets / (innings.maxWickets || 1)));
  return (S.match && S.match.target ? 0.5 : 0) + 0.5 * part;
}
export function updateFade(progress) {
  if (!fade.on) return;
  const q = Math.round(progress * 40) / 40; // re-light in 2.5% steps (each re-light rebuilds the sky reflection map)
  if (q === fade.last) return;
  fade.last = q;
  const f = fadeAt(fade.start, q);
  applyTimeMix(f.a, f.b, f.t);
}
export function knockStumps(set, dir = 1) { // dir: +1 flies toward +z, -1 toward -z
  set.flying = true;
  sound.stumps();
  set.stumps.forEach((s, i) => {
    const bail = i >= 3; // bails fly higher and further
    set.flight[i].v.set((Math.random() - 0.5) * 3, (bail ? 4.5 : 3) + Math.random() * 2, dir * ((bail ? 4 : 3) + Math.random() * 3));
    set.flight[i].w.set(Math.random() * 8, 0, Math.random() * 8);
  });
}
export function resetStumps() {
  for (const set of stumpSets) {
    set.flying = false;
    set.stumps.forEach((s, i) => { s.position.copy(set.home[i].pos); s.rotation.copy(set.home[i].rot); });
  }
}
export function updateStumps(dt) {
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
