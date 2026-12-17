// Split out of main.js (v8.32): state changes, the run log and the input log.
import { badChanges, ball, envIntro, envOutroSkip, fxOn, innings, keyRel, logStorage, simAfter, simCancel, simStep, sound, urlParams } from '../context.js';
import { hud } from '../hud/hud.js';
import { S } from '../state.js';
import { canChange } from '../../core/states.js';
import { forkRng, rand, randomSeed, seedRandom, toSeed } from '../../core/rng.js';
import { currentTeamId } from '../../players/teams.js';
import { normalizeVenue, resolveVenue, venueById } from '../../stadium/venues.js';
import { normalizeWeather } from '../../weather/weather.js';
import { EventLog, saveLog } from '../../core/eventlog.js';
import { VERSION_LABEL } from '../../core/version.js';

export function liveState() { return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls }; }
export function updateButtons() {
  hud.btnMute.textContent = sound.muted ? 'Sound off' : 'Sound on';
  hud.btnTime.textContent = S.stadium.mode[0].toUpperCase() + S.stadium.mode.slice(1);
}
export function setState(to) {
  if (!canChange(S.state, to, { userBatting: S.userBatting })) {
    badChanges.push({ from: S.state, to, userBatting: S.userBatting, tick: S.simTick });
    console.warn(`unlisted state change ${S.state} -> ${to} (userBatting ${S.userBatting}, tick ${S.simTick})`);
  }
  S.state = to;
}
// Fade to black, run `mid` while the screen is dark, then fade back in.
export function fadeThrough(mid) {
  hud.fade.classList.add('on');
  simCancel(S.fadeTimer);
  S.fadeTimer = simAfter(() => { mid(); requestAnimationFrame(() => hud.fade.classList.remove('on')); }, 460);
}
export function beginRun(mode, c, extra = {}) {
  const sp = urlParams.get('seed');
  const seed = extra.seed != null ? extra.seed : sp != null && !S.urlSeedUsed ? (S.urlSeedUsed = true, toSeed(sp)) : randomSeed();
  seedRandom(seed);
  S.botRand = forkRng(seed, 'bot');
  S.simTick = 0; S.simTimers = []; S.acc = 0; S.touchDefend = false;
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
export function saveRunLog(result) {
  if (!S.runLog) return;
  S.runLog.finish(result, S.simTick);
  if (!S.replaying) saveLog(logStorage, S.runLog);
}
export function logInput(kind, value) { if (S.runLog && !S.replaying) S.runLog.input(S.simTick, kind, value); }
export function ballRecord(o) {
  try {
    return {
      inn: S.match ? S.match.innings.length : 0, bowler: S.curBowlerIdx, kmh: Math.round(S.ballSpeed * 3.6),
      runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, noBall: !!S.noBallNow, freeHit: !!S.freeHitNow,
      shot: S.swing && S.swing.used ? (S.lastShotType || null) : null, edge: !!(S.hitInfo && S.hitInfo.edge), ox: +ball.x.toFixed(2), oz: +ball.z.toFixed(2),
    };
  } catch { return { runs: o.runs }; }
}
