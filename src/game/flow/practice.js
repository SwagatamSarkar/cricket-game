// Split out of main.js (v8.32): one-over challenges and the nets.
import { dual, pick } from '../../core/hints.js';
import { CHALLENGES, challengeById, challengeTarget, goalText, nextChallenge, recordAttempt, saveProgress } from '../../modes/challenges.js';
import { allFielders, coach, endRun, innings, menu, netsCage, netsEl, progressNow, recorder, showBanner, sound, store, umpire } from '../context.js';
import { S } from '../state.js';
import { endBallReplay, finishReplay } from '../view/replaycontrol.js';
import { beginRun, fadeThrough, saveRunLog } from './session.js';
import { newMatch, setupSides } from './matchsetup.js';
import { Match } from '../../match/match.js';
import { startInnings } from './matchflow.js';
import { fillScorecard } from './results.js';
import { $, hud } from '../hud/hud.js';
import { wearMesh } from '../view/ground.js';
import { FORCE_SHOTS, MACHINE_LABELS, MACHINE_OPTIONS } from '../../modes/practice.js';
import { SHOT_LABEL } from '../../batting/shots.js';

export function startChallenge(id, opts = {}) {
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
export function retryChallenge(id = S.challenge && S.challenge.id) {
  if (S.state !== 'finished' || !S.challenge || S.queued) return;
  S.queued = true;
  endRun();
  startChallenge(id);
}
export function playNextChallenge() {
  const next = S.challenge && S.challengeResult && S.challengeResult.status === 'passed' ? nextChallenge(S.challenge.id) : null;
  if (next) retryChallenge(next.id);
}
export function finishChallenge(res, log) {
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
  hud.stats.textContent = passed ? (nextChallenge(S.challenge.id) ? pick(document.body.classList.contains('touch-only'), 'Press N for the next one.', 'Tap Next challenge to go on.') : 'That was the last one on the list.') : 'A retry starts from the same setup.';
  $('btn-again').innerHTML = 'Try again <kbd>Space</kbd>';
  $('btn-teams').innerHTML = 'Challenges <kbd>Esc</kbd>';
  $('btn-next').hidden = !(passed && nextChallenge(S.challenge.id));
  if (passed) sound.cheer(1); else sound.groan();
}
// ---- v6.2: practice (the nets). No toss, no innings limits, no score. Batting nets use a ball machine.
export function startPractice(c0, mode = 'bat', opts = {}) {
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
function showNets() {
  coach.reset();
  document.body.classList.add('practice'); renderNets();
  netsCage.visible = true;
  for (const f of allFielders) f.anim.rig.setVisible(false);
  umpire.rig.setVisible(false);
  const hint = document.getElementById('nethint');
  if (hint) hint.innerHTML = S.practiceMode === 'bat'
    ? dual('<b>Batting nets</b> <kbd>Space</kbd> swing · <kbd>A</kbd>/<kbd>D</kbd> aim · <kbd>W</kbd> loft · <kbd>S</kbd> defend · <kbd>Q</kbd>/<kbd>E</kbd> stance · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave', '<b>Batting nets</b> tap to swing · swipe to aim · swipe up to loft · Defend · Stance · Menu to leave')
    : dual('<b>Bowling nets</b> <kbd>1</kbd>-<kbd>5</kbd> bowler · <kbd>Q</kbd>/<kbd>E</kbd> pace · <kbd>A</kbd>/<kbd>D</kbd> line · <kbd>W</kbd>/<kbd>S</kbd> length · <kbd>Space</kbd> release · <kbd>H</kbd> controls · <kbd>Esc</kbd> leave', '<b>Bowling nets</b> tap the strip for line and length · Pace · Release · Menu to leave');
}
export function hideNets() {
  document.body.classList.remove('practice'); S.netsHtml = ''; S.netsPage = 1; if (netsEl) netsEl.innerHTML = '';
  netsCage.visible = false;
  for (const f of allFielders) f.anim.rig.setVisible(true);
  umpire.rig.setVisible(true);
}
export function renderNets() {
  if (!S.practiceOn || !netsEl) return;
  const row = (k, title) => `<div class="nt-row"><span>${title}</span><div class="seg">${MACHINE_OPTIONS[k].map((v) => `<button data-m="${k}:${v}" class="${S.practiceMachine[k] === v ? 'on' : ''}">${MACHINE_LABELS[k][v]}</button>`).join('')}</div></div>`;
  const hints = `<div class="nt-row"><span>Hints</span><div class="seg"><button data-h="on" class="${coach.enabled ? 'on' : ''}">On</button><button data-h="off" class="${coach.enabled ? '' : 'on'}">Off</button></div></div>`;
  const shotRow = `<div class="nt-row"><span>Shot</span><div class="seg">${FORCE_SHOTS.map((v) => `<button data-f="${v}" class="${S.practiceForce === v ? 'on' : ''}">${v === 'auto' ? 'Auto' : SHOT_LABEL[v]}</button>`).join('')}</div></div>`;
  const note = '<div class="nt-note">Takes effect from the next ball. Shot: Auto plays what your keys and the ball call for; pick one to force it.</div>';
  const head = `<div class="nt-head"><b>Nets</b><small>${S.practiceMode === 'bat' ? 'batting' : 'bowling'} · no score, no wickets</small></div>`;
  const exit = `<button class="btn" id="ntExit">Leave nets <kbd>Esc</kbd></button>`;
  const twoPages = S.practiceMode === 'bat' && document.body.classList.contains('touch-only'); // v9.1: a phone 390 px high shows the batting nets in two pages, not one that scrolls
  const pg = S.netsPage === 2 || S.netsPage === 3 ? S.netsPage : 1;
  const html = twoPages
    ? head + (pg === 1 ? row('pace', 'Pace') + row('line', 'Line') + row('length', 'Length') : pg === 2 ? row('type', 'Type') + hints : shotRow) + `<button class="btn" data-pg="${pg === 3 ? 1 : pg + 1}">${pg === 3 ? '‹ First page' : `More ${pg}/3 ›`}</button>` + exit
    : head +
    (S.practiceMode === 'bat' ? row('pace', 'Pace') + row('line', 'Line') + row('length', 'Length') + row('type', 'Type') + shotRow + hints + note
      : hints + '<div class="nt-note">Spread ring and pitch map are always on. A new bowler can be chosen every 6 balls.</div>') + exit;
  // v6.6: renderScore() calls this every frame in the nets; rebuilding identical HTML detached the buttons between
  // mouse-down and mouse-up, so clicks on the nets panel could be lost. Only touch the DOM when something changed.
  if (html === S.netsHtml && netsEl.firstChild) return;
  S.netsHtml = html;
  netsEl.innerHTML = html;
}
