// Split out of main.js (v8.32): menu, toss, intro, over break and the get-ready card.
import { dual } from '../../core/hints.js';
import { S } from '../state.js';
import { CAM_HOME, READY_BEAT, aiCaptain, aimMarker, batters, bcLook, bcPos, camLook, camera, commentaryOn, dbg, dropLowerQueue, endRun, envIntro, fillIntro, fx, fxr, gfxOn, hatTrick, hidePitchMap, holdLower, innings, landMarker, menu, order, ppOff, renderDrsInfo, renderScore, resetScoreBump, runners, say, setupHist, shadowCam, shotMem, showCard, simCancel, sound, spreadRing, stand, stats, tossBtn, tossLater, visualCam } from '../context.js';
import { $, hud } from '../hud/hud.js';
import { flagDataURL, teamById } from '../../players/teams.js';
import { fadeThrough, setState } from './session.js';
import { aiTossDecision, resolveToss } from '../../match/match.js';
import { rand } from '../../core/rng.js';
import { setupSides } from './matchsetup.js';
import { HOME_LOOK, introStage } from '../../camera/cutscene.js';
import { PressureTracker } from '../../match/pressure.js';
import { freshReviews } from '../../umpiring/drs.js';
import { hideDrs } from '../../umpiring/drsview.js';
import { renderLive } from '../../hud/chartpanel.js';
import { nextDelivery } from '../play/delivery.js';
import { endCover } from '../play/fieldingstep.js';
import { hideNets } from './practice.js';
import { FLY_SECONDS, INTRO_HOLD, landmarkTarget } from '../../camera/flyover.js';
import { skylineFor } from '../view/ground.js';
import { venueById } from '../../stadium/venues.js';
import { batterIntroCard, bowlerIntroCard } from '../../hud/gfx.js';
import { STYLE_LABEL, batterProfile } from '../../ai/ai.js';
import { bowlerGifts, giftText } from '../../bowling/bowling.js';
import { broadcastHome } from '../../camera/broadcast.js';
import { lastOverEntries, overSummary } from '../../hud/overbreak.js';
import { overTotals, wormSVG, wormLegend } from '../../hud/overchart.js';
import { oversFromBalls } from '../../match/stats.js';
import { overLine } from '../../audio/commentary.js';
import { powerplayOvers } from '../../match/powerplay.js';
import { goalText } from '../../modes/challenges.js';

function clearToss() {
  S.tossTimers.forEach(simCancel);
  S.tossTimers = [];
  hud.toss.classList.remove('show');
  S.toss = { stage: 'idle' };
}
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
export function enterToss() {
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
export function tossAct(act) {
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
export function tossLine() {
  const t = S.match.toss;
  const who = teamById(S.match.teamId(t.winner)).name;
  return `${who} won the toss and chose to ${t.decision}`;
}
function snapCamera() {
  camera.position.copy(CAM_HOME); shadowCam.copy(CAM_HOME); S.wideCut = false; S.hitCamT = 0;
  camLook.set(HOME_LOOK[0], HOME_LOOK[1], HOME_LOOK[2]);
}
export function startInnings(opts = {}) {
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
  const wasChallenge = !!S.challenge, wasSeries = !!(S.cfg && S.cfg.series && !practiceWas), wasTournament = !!(S.cfg && S.cfg.tournament && !practiceWas);
  $('splash2').classList.remove('show');
  S.challenge = null; S.challengeResult = null;
  menu.show();
  if (wasChallenge) menu.go('challenges');
  else if (wasSeries) menu.go('series');
  else if (wasTournament) menu.go('tournament');
}
export function goMenu() { fadeThrough(showMenu); }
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
export function endIntro() {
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
export function skipIntro() {
  if (S.state !== 'intro' || S.introSkipping) return;
  S.introSkipping = true;
  fadeThrough(endIntro);
}
// v8.37: a small worm under the over summary: this innings, and the first innings for comparison when chasing. Totals come from the delivery history.
function overWorm(n) {
  if (n < 2) return '';
  const series = [];
  const first = S.match.isChase && S.match.innings[0] && S.match.innings[0].log && S.match.innings[0].log.overs;
  if (first) series.push({ label: S.match.innings[0].log.teamId, totals: first });
  series.push({ label: first ? `${S.battingTeam.id} now` : S.battingTeam.id, totals: overTotals(innings.history, innings.ballsPerOver) });
  const mo = Math.max(innings.maxOvers, 1);
  return `<div class="obworm">${wormSVG(series, { width: 300, height: 96, maxOvers: mo })}${series.length > 1 ? wormLegend(series) : ''}</div>`;
}
export function beginOverBreak() {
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
    overWorm(n) +
    `<div class="hint">${dual('Space to continue', 'Tap to continue')}</div><div class="bar"><i id="obbar"></i></div>`;
  document.body.classList.toggle('reduce-motion', S.cfg.motion === 'reduced'); // v8.37: no slide or fade on the card
  $('overcard').classList.add('show');
  if (commentaryOn()) say(overLine({ over: n, runs: sum.runs, wickets: sum.wickets, maiden: sum.maiden, score: { runs: innings.runs, wickets: innings.wickets }, need, balls: innings.maxOvers * innings.ballsPerOver - innings.legalBalls }));
  S.stadium.wave(4);
}
// v7.3: broadcast-style splash at the start of each innings. Purely visual (CSS animation, never blocks play).
export function showInningsSplash() {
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
function beginReady() {
  S.readyOn = true; S.readyT = 0; S.readyGo = -1;
  const balls = innings.maxOvers * innings.ballsPerOver;
  const op = S.battingRoster.players;
  $('overcard').innerHTML = S.challenge
    ? `<div class="k">ONE-OVER CHALLENGE · GET READY</div>` +
      `<div class="row"><b>${S.challenge.title}</b></div><div class="row">${goalText(S.challenge)}</div>` +
      `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${S.curBowler ? S.curBowler.short : S.fieldingTeam.name}</div>` +
      `<div class="hint" id="readyhint">${dual('Press Space to start now', 'Tap to start now')}</div>`
    : `<div class="k">${S.match.inSuper ? 'SUPER OVER' : '2ND INNINGS'} · GET READY</div>` +
    `<div class="big">${S.match.target}<small>to win</small></div>` +
    `<div class="row">${S.battingTeam.name} need ${S.match.target} from ${balls} balls</div>` +
    `<div class="row">Openers: ${op[0].short} &amp; ${op[1].short} · facing ${S.curBowler ? S.curBowler.short : S.fieldingTeam.name}</div>` +
    `<div class="hint" id="readyhint">${dual('Press Space to start now', 'Tap to start now')}</div>`;
  $('overcard').classList.add('show');
}
// Pressing start hides the card and gives READY_BEAT seconds with the bowler at his mark before he runs in.
export function goReady() {
  if (!S.readyOn || S.readyGo >= 0) return;
  S.readyGo = READY_BEAT;
  $('overcard').classList.remove('show');
}
export function endReady() {
  if (!S.readyOn) return;
  S.readyOn = false; S.readyGo = -1;
  $('overcard').classList.remove('show');
}
export function endOverBreak() {
  S.overBreakOn = false;
  $('overcard').classList.remove('show');
}
