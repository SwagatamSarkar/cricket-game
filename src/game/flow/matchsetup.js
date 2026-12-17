// Split out of main.js (v8.32): starting a match, setting the two sides and settings.
import { newTally } from '../../match/boundaryrate.js';
import { S } from '../state.js';
import { SPOT_FAR, SPOT_NEAR, WICKETS, aiCaptain, allFielders, batters, bowlerAnim, dbg, fielders, innings, keeper, learnOn, lefty, ppNow, ppOff, recorder, shotMem } from '../context.js';
import { autoPreset, fieldSetting } from '../../fielding/fielding.js';
import { tuneField } from '../../fielding/fieldplan.js';
import { mirrorField } from '../../players/hand.js';
import { DIFFICULTIES, Match, adaptField, difficultyOf } from '../../match/match.js';
import { enforceCircle } from '../../match/powerplay.js';
import { bowlerProfile, flagDataURL, kitFor, makeRoster, patternFor, sponsorFor, teamById } from '../../players/teams.js';
import { keeperStance, keeperZ, pullInSlip } from '../../fielding/keeping.js';
import { BAT_Z, STANCE_X } from '../../ball/physics.js';
import { lookFor } from '../../players/looks.js';
import { traitsFor } from '../../players/traits.js';
import { hud, vivid } from '../hud/hud.js';
import { homeTeamFor, splitFor } from '../../stadium/crowd.js';
import { normalizeVenue, resolveVenue, venueById } from '../../stadium/venues.js';
import { applyTime, loadVenue, startFade } from '../view/environment.js';
import { beginRun, fadeThrough, updateButtons } from './session.js';
import { hideNets } from './practice.js';
import { normalizePace } from '../../match/pacing.js';
import { normalizeDrs } from '../../umpiring/drs.js';
import { normalizeGfx } from '../../hud/gfx.js';
import { normalizeCommentary } from '../../audio/commentary.js';
import { normalizeWear, wearRate } from '../../ball/wear.js';
import { normalizeWeather } from '../../weather/weather.js';
import { conditionMuls } from '../../ball/conditions.js';
import { updateWear } from '../play/delivery.js';
import { endBallReplay } from '../view/replaycontrol.js';
import { enterToss } from './matchflow.js';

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
export function applySetting(kind) {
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
export function resetFielders() {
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
export function swapRigs() { [S.strikerRig, S.nonRig] = [S.nonRig, S.strikerRig]; }
// Put both batters on their ends with the right kit and mode.
export function placeRoles() {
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
export function setupSides() {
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
export function newMatch(c) {
  S.practiceOn = false;
  S.challenge = null; S.challengeResult = null;
  hideNets();
  S.cfg = { ...c, difficulty: DIFFICULTIES[c.difficulty] ? c.difficulty : 'medium', pace: normalizePace(c.pace), drs: normalizeDrs(c.drs), gfx: normalizeGfx(c.gfx), commentary: normalizeCommentary(c.commentary), wear: normalizeWear(c.wear) };
  loadVenue(resolveVenue(normalizeVenue(c.venue), () => 0)); // beginRun already made it concrete
  { const vv = venueById(resolveVenue(normalizeVenue(c.venue), () => 0)); S.cfg.weather = normalizeWeather(c.weather, vv ? vv.weather : ['clear']); S.condMul = conditionMuls(vv, S.cfg.weather); S.wearRateNow = wearRate(vv, S.cfg.weather); S.wearBalls = 0; updateWear(); S.stadium.setWeather(S.cfg.weather); }
  S.stance = 'balanced';
  S.match = new Match({ user: S.cfg.user, opp: S.cfg.opp, overs: S.cfg.overs, difficulty: S.cfg.difficulty, maxWickets: WICKETS, superOver: true });
}
export function startMatch(c0, opts = {}) {
  S.batTally = newTally(); recorder.reset(); S.replayWarm = false; S.autoReplayPending = false; if (S.ballReplay) endBallReplay();
  const c = beginRun('match', c0, opts);
  fadeThrough(() => { newMatch(c); enterToss(); });
}
export function overTally() {
  return { runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, fours: innings.fours, sixes: innings.sixes,
    dots: innings.history.filter((h) => h.legal && h.runs === 0).length, yorkers: innings.history.filter((h) => h.legal && h.yorker).length };
}
