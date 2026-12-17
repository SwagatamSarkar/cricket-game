// Split out of main.js (v8.32): innings end, scorecard, match result, series and save import.
import { S } from '../state.js';
import { press } from './controls.js';
import { applyTouch } from '../input/touchact.js';
import { normalizeCamera } from '../../camera/broadcast.js';
import { aimMarker, allFielders, ballMesh, batRowsHTML, blob, bowlRowsHTML, bowler, challengeNow, chartNames, dbg, endRun, envOutroSkip, fxr, hidePitchMap, holdLower, inSeries, innings, order, runners, showBanner, sound, stats, store, umpire, wearText } from '../context.js';
import { dismissalText, oversFromBalls } from '../../match/stats.js';
import { stopSim } from '../play/sim.js';
import { beginRun, fadeThrough, saveRunLog, setState } from './session.js';
import { $, hud } from '../hud/hud.js';
import { finishChallenge } from './practice.js';
import { mountCharts } from '../../hud/chartpanel.js';
import { overTotals } from '../../hud/overchart.js';
import { addMatch, saveSeries, scoreLine, seriesState } from '../../modes/series.js';
import { inTournament, recordTournamentMatch } from './tournament.js';
import { saveTournament } from '../../modes/tournament.js';
import { newMatch, setupSides, startMatch } from './matchsetup.js';
import { newTally } from '../../match/boundaryrate.js';
import { applyResult, difficultyOf, resultText, saveRecord, winPercent } from '../../match/match.js';
import { saveProgress } from '../../modes/challenges.js';
import { finishReplay } from '../view/replaycontrol.js';
import { flagDataURL, teamById } from '../../players/teams.js';
import { chartTiles } from '../../hud/charts.js';
import { enterToss, goMenu, startInnings } from './matchflow.js';

export function selectorOf(el) {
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
export function deliverReplay() {
  for (const [, kind, v] of S.replayer.due(S.simTick)) {
    if (kind === 'kd' || kind === 'ku') window.dispatchEvent(new KeyboardEvent(kind === 'kd' ? 'keydown' : 'keyup', { key: v }));
    else if (kind === 'pd') press();
    else if (kind === 'tch') applyTouch(v); // v8.36: committed touch gestures and buttons; the raw down and up are ignored inside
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
    batRows, bowlRows, charts: S.chartBalls.slice(), overs: overTotals(innings.history, innings.ballsPerOver), maxOvers: innings.maxOvers, ...chartNames(),
    topScorer: top ? { name: S.battingRoster.players[top.idx].short, runs: top.runs, balls: top.balls } : null,
    bestBowler: bb ? { name: S.bowlingRoster.attack[bb.idx].short, wickets: bb.wickets, runs: bb.runs } : null,
  };
}
export function endInnings() {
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
export function fillScorecard(log) {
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
  mountCharts($('cardCharts'), [{ label: log.teamName, balls: log.charts, overs: log.overs, maxOvers: log.maxOvers, batNames: log.batNames, bowlNames: log.bowlNames }]);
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
export function startSeriesMatch(conf) {
  if (!S.series || seriesState(S.series).over) return;
  startMatch({ ...conf, user: S.series.user, opp: S.series.opp, series: S.series.id });
}
export function importSave(data) {
  S.record = data.record; S.challengeProgress = data.progress; S.series = data.series; S.tournament = data.tournament;
  saveRecord(store, S.record); saveProgress(store, S.challengeProgress); saveSeries(store, S.series); saveTournament(store, S.tournament);
}
// Full time: record the result, then fill the result card.
function finalizeMatch() {
  const res = S.match.result();
  const mine = S.match.innings.find((i) => i.side === 'user');
  const theirs = S.match.innings.find((i) => i.side === 'opp');
  S.record = applyResult(S.record, {
    outcome: res.outcome, overs: S.cfg.overs, userBest: mine.runs, userRuns: mine.runs, oppRuns: theirs.runs,
    opp: S.cfg.opp, difficulty: S.cfg.difficulty, when: new Date().toISOString(), venue: S.loadedVenue, faced: S.batTally.faced, bounds: S.batTally.bounds,
  });
  S.batTally = newTally();
  saveRecord(store, S.record);
  if (!S.replaying && inSeries()) {
    S.series = addMatch(S.series, { outcome: res.outcome, userRuns: mine.runs, userWickets: mine.wickets, oppRuns: theirs.runs, oppWickets: theirs.wickets, overs: S.cfg.overs, difficulty: S.cfg.difficulty, venue: S.loadedVenue });
    saveSeries(store, S.series);
  }
  recordTournamentMatch(res);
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
  const forCup = inTournament();
  if (forCup) $('rSub').textContent += ` · ${S.tournament.name}`;
  $('btn-rematch').innerHTML = (forCup ? 'Continue' : !forSeries ? 'Rematch' : seriesState(S.series).over ? 'Series result' : 'Next match') + ' <kbd>Space</kbd>';
  $('btn-teams2').innerHTML = (forCup ? 'Back to tournament' : S.cfg.series ? 'Back to series' : 'Main menu') + ' <kbd>Esc</kbd>';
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
  mountCharts($('rCharts'), S.match.innings.map((inn) => ({ label: inn.log.teamId, balls: inn.log.charts || [], overs: inn.log.overs, maxOvers: inn.log.maxOvers, batNames: inn.log.batNames || [], bowlNames: inn.log.bowlNames || [] })));
  $('rChartSum').innerHTML = S.match.innings.flatMap((inn) => chartTiles(inn.log.charts || [], { batName: (i) => (inn.log.batNames || [])[i] || '', bowlName: (i) => (inn.log.bowlNames || [])[i] || '' }).map(([k, v]) => `<div><b>${inn.log.teamId}</b> · ${k}: ${v}</div>`)).join('');
  $('rCards').innerHTML = S.match.innings.map((inn) =>
    `<details><summary>${inn.log.teamName} scorecard · ${inn.runs}/${inn.wickets}</summary>` +
    `<div class="rcols"><table>${batRowsHTML(inn.log, 0)}</table><table>${bowlRowsHTML(inn.log, 0)}</table></div></details>`).join('');
}
export function showScorecard() {
  if (S.state !== 'outro') return;
  setState('finished');
  document.body.classList.remove('cinematic');
  (S.match.isOver && !S.challenge ? hud.result : hud.overlay).classList.add('show');
}
export function startSecondInnings() {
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
export function rematch() {
  if (S.state !== 'finished' || !S.match.isOver || S.queued) return;
  if (S.cfg.series || S.cfg.tournament) { S.queued = true; goMenu(); return; } // v8.19: the series screen picks the next ground; v8.33: the tournament screen shows the table
  S.queued = true;
  endRun();
  const c = beginRun('match', S.cfg); // a rematch is a new run with its own seed and log
  fadeThrough(() => { hud.result.classList.remove('show'); S.queued = false; newMatch(c); enterToss(); });
}
