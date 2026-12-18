// Split out of main.js (v8.32): ball physics, finishing a delivery and reactions.
import { countBall } from '../../match/boundaryrate.js';
import { HUD_LENGTH, PAD_Z, RED, allFielders, ball, batAssist, batSgn, bowlerAnim, byeRunning, chartsOff, coach, commentaryOn, dbg, drsOn, fx, fxOn, fxr, gfxOn, hatTrick, histOf, holdBall, innings, joinWhy, keeper, lastReact, latOf, markerOn, mood, nearStumps, order, renderScore, runners, say, shotMem, showBanner, showCard, showLower, showPitchMap, showTiming, simAfter, smooth01, sound, stand, standOff, stats, tipOf, trackPts, umpire } from '../context.js';
import { bounceProfile, framesSlow, scaleProfile, wicketProfile } from '../../render/connect.js';
import { S } from '../state.js';
import { BALL_R, BAT_Z, CONTACT_HALF, CONTACT_Z, STUMP_HALF_WIDTH, STUMP_HEIGHT, WIDE_LINE, predictLanding, stepBall } from '../../ball/physics.js';
import { pitchReport } from '../../ball/landing.js';
import { byeDeflection, byeOutcome, extraText, legByeDeflection, legByeOutcome, legByeRuns, settleDelivery } from '../../match/extras.js';
import { ballRecord, saveRunLog, setState } from '../flow/session.js';
import { worthReplaying } from '../../camera/replay.js';
import { chartRecord } from '../../hud/charts.js';
import { renderLive } from '../../hud/chartpanel.js';
import { $, hud } from '../hud/hud.js';
import { momentExtra } from '../../match/pacing.js';
import { isTenseNow } from './batting.js';
import { dismissalText, oversFromBalls } from '../../match/stats.js';
import { deliveryRating } from '../../bowling/bowlfeedback.js';
import { setupSaid } from '../../ai/setup.js';
import { conditionNote } from '../../ball/conditions.js';
import { reactionFor } from '../../bowling/bowlstyle.js';
import { batterBoundaryReaction, batterMood, bowlerWicketStyle, cheerVariant, fielderBoundaryMode, fielderWicketMode, groanCrew, groanKind, reactDelay, walkStyle } from '../../players/reactions.js';
import { traitsFor } from '../../players/traits.js';
import { boundaryLevel, bowlerMilestoneLevel, milestoneLevel, noiseLevel, wicketReaction } from '../../audio/crowdaudio.js';
import { swapRigs } from '../flow/matchsetup.js';
import { explainShot, lengthBand } from '../../batting/batting.js';
import { batMilestone, batMilestoneCard, bowlMilestone, bowlMilestoneCard, hatTrickCard, wicketCard } from '../../hud/gfx.js';
import { ballLine } from '../../audio/commentary.js';
import { abortRunners, registerHit, stepFielding } from './fieldingstep.js';
import { simReached } from '../../match/sim.js';
import { stopSim } from './sim.js';
import { displayKmh } from '../../bowling/bowling.js';
import { SWING_CONTACT, contactMs, contactTiming, cueLayout, missCall } from '../../batting/timing.js';
import { flawFor } from '../../batting/mistime.js';
import { hitsPad, lbwDecision, stumpingDecision } from '../../umpiring/umpire.js';
import { rand } from '../../core/rng.js';
import { FALSE_REACH, trackEdge, trackLbw, umpireEdge, umpireLbw } from '../../umpiring/drs.js';
import { beginReview } from './review.js';
import { trackData } from '../../umpiring/drsview.js';
import { knockStumps } from '../view/environment.js';
import { chooseInterceptor } from '../../fielding/fielding.js';
import { suitedShots, suitedText } from '../../batting/suited.js';
import { byeFactor, stumpFactor } from '../../fielding/keeping.js';

// v8.2: a diving catch carries the fielder to the ball (he used to dive on the spot, up to 2.4 m short of it). He closes
// all but 0.35 m of the gap in 0.3 s. A held catch ends the ball, so it is stepped with the frame; a drop stays on sim time.
export function startDiveSlide(f, nr, held) {
  const dx = ball.x - f.mesh.position.x, dz = ball.z - f.mesh.position.z, d = Math.hypot(dx, dz);
  if (d < 0.4) return;
  f.mesh.rotation.y = Math.atan2(dx, dz);
  const go = d - 0.35;
  f.slide = { vx: (dx / d) * go / 0.3, vz: (dz / d) * go / 0.3, t: 0, held };
}
export function stepDiveSlide(f, dt) {
  const s = f.slide;
  if (!s) return;
  s.t += dt;
  if (s.t > 0.05 && s.t < 0.35) { f.mesh.position.x += s.vx * dt; f.mesh.position.z += s.vz * dt; }
  else if (s.t >= 0.35) f.slide = null;
}
export function fxTrigger(profile, x, y, z, opts) {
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
// ---------------------------------------------------------------- results
export function finishDelivery(o0) {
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
  countBall(S.batTally, o, { userBatting: S.userBatting, simming: !!S.simming, practice: S.practiceOn, challenge: !!S.challenge, replaying: !!(S.replaying || S.replayer) }); // v8.34: your boundary rate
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
  dbg.log.push({ ctx: !S.userBatting && !S.practiceOn ? S.aiCtx : null, text: o.text, runs: o.runs, wicket: !!o.wicket, how: o.how || null, extra: o.extra || null, kind: S.bowlerKind, variation: S.variation && S.variation.name,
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
function onFirstBounce() {
  // a stock ball is named 'Good length' by default: say where it really pitched (v8.7.1)
  // (same bands as the batting hints, so the label never disagrees with the advice)
  const dName = S.variation.name === 'Good length' && lengthBand(S.pitchLen) ? HUD_LENGTH[lengthBand(S.pitchLen)] : S.variation.name;
  hud.delivery.textContent = `${dName} · ${displayKmh(S.ballSpeed)} km/h${S.pitchReportNow ? ` · ${S.pitchReportNow.label}` : ''}`;
  hud.delivery.classList.add('show');
}
export function physicsStep(dt) {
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
export function runResult(runs) {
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
export function updateCue() {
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
