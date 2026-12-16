// Split out of main.js (v8.32): choosing a bowler, aiming and releasing the ball.
import { endOverBreak, showInningsSplash } from '../flow/matchflow.js';
import { fadeProgress, resetStumps, updateFade } from '../view/environment.js';
import { BOWLER_RELEASE, RUN_WIDE_PACE, RUN_WIDE_SPIN, aimMarker, ball, ballMesh, batSgn, blob, bowler, bowlerAnim, bowlerStart, coach, dbg, fxr, gfxOn, hidePitchMap, histOf, humanBats, innings, lefty, meterEl, order, ppOff, renderCards, runners, showBanner, showCard, showLower, showTiming, sound, spreadCur, stand, standOff, stats, tipOf, umpire, wearOn, wearText } from '../context.js';
import { S } from '../state.js';
import { endCover } from './fieldingstep.js';
import { $, hud } from '../hud/hud.js';
import { applySetting, placeRoles, resetFielders, swapRigs } from '../flow/matchsetup.js';
import { ballsLabel, machineBowlerType, resolveMachine } from '../../modes/practice.js';
import { aiPickBowler, bowlerOptions, canPick, maxOversPer } from '../../match/bowlers.js';
import { setState } from '../flow/session.js';
import { LENGTHS, LENGTH_LABEL, LENGTH_RANGE, LINES, LINE_LABEL, LINE_X, difficultyOf, stepChoice } from '../../match/match.js';
import { mirrorsKeys, windowFor } from '../../camera/broadcast.js';
import { settleWindow } from '../../match/partnership.js';
import { strengthsFor } from '../../batting/batting.js';
import { STYLE_LABEL, batterProfile, batterStyle } from '../../ai/ai.js';
import { lookFor } from '../../players/looks.js';
import { traitsFor } from '../../players/traits.js';
import { actionFor, roundTheWicket } from '../../bowling/bowlstyle.js';
import { BAT_Z, BOWL_Z, stepBall } from '../../ball/physics.js';
import { batterIntroCard, bowlerIntroCard } from '../../hud/gfx.js';
import { AMOUNT_LABEL, FLIGHT_LABEL, PACE_BALL_LABEL, PACE_KINDS, SPIN_AMOUNTS, SPIN_KINDS, SPIN_LABEL, bowlerGifts, giftText, stepList } from '../../bowling/bowling.js';
import { PP_OUTSIDE, powerplayOvers } from '../../match/powerplay.js';
import { prepareDelivery } from './batting.js';
import { bowlerProfile } from '../../players/teams.js';
import { PACES, PACE_LABEL, meterLayout, meterOf, meterPos, resolveRelease, stepPace } from '../../bowling/bowlmeter.js';
import { FIELD_LABEL, FIELD_PRESETS } from '../../fielding/fielding.js';
import { wearLevel } from '../../ball/wear.js';
import { wearMesh } from '../view/ground.js';
import { batterHint } from '../../bowling/bowlfeedback.js';
import { setupMeter } from '../../ai/setup.js';
import { conditionLine } from '../../ball/conditions.js';
import { venueById } from '../../stadium/venues.js';
import { rand } from '../../core/rng.js';

export function nextDelivery() {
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
export function pickStep(dir) {
  const n = S.pickOpts.length;
  for (let k = 1; k <= n; k++) {
    const i = (S.pickSel + dir * k + n * 4) % n;
    if (S.pickOpts[i].available) { S.pickSel = i; break; }
  }
  sound.ui();
  renderPickPanel();
}
export function pickSet(idx, confirm = false) {
  if (!canPick(S.pickOpts, idx)) return;
  S.pickSel = idx;
  if (confirm) { confirmPick(); return; }
  sound.ui();
  renderPickPanel();
}
export function confirmPick() {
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
export function aimStep(kind, dir) {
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
export function updateAimMarker() {
  const [lo, hi] = LENGTH_RANGE[S.aimSel.length];
  aimMarker.position.set(LINE_X[S.aimSel.line] * batSgn(), 0.04, BAT_Z - (lo + hi) / 2);
}
// v8.6: the wear level for the next delivery, and the overlay that shows it
export function updateWear() {
  const total = (S.cfg && S.cfg.overs ? S.cfg.overs : 0) * 6 * 2;
  S.wearNow = wearOn() ? wearLevel(S.wearBalls, total, S.wearRateNow) : 0;
  wearMesh.material.opacity = Math.min(0.7, S.wearNow * 0.75);
  wearMesh.visible = S.wearNow > 0.03;
  updateFade(fadeProgress());
}
export function renderBowlPanel() {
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
export function updateMeter() {
  if (!meterEl.dot || !meterEl.dot.isConnected) meterEl.dot = $('mDot');
  if (!meterEl.dot) return;
  meterEl.dot.style.left = `${meterPos(S.stateTime, meterOf(S.cfg.difficulty).period) * 100}%`;
}
export function launchDelivery(posOverride) {
  if (S.state !== 'aim') return;
  const pos = posOverride !== undefined ? posOverride : meterPos(S.stateTime, meterOf(S.cfg.difficulty).period);
  const rel = resolveRelease({ pace: S.aimSel.pace, pos, difficulty: S.cfg.difficulty, rnd: dbg.noBallRnd || rand, legacy: !!(dbg.v8off && dbg.v8off.relcost) });
  const bowlTip = S.practiceOn && coach.enabled ? tipOf(coach.bowl({ grade: rel.grade, length: S.aimSel.length, line: S.aimSel.line, weak: S.batHint })) : '';
  showTiming(rel.label, rel.grade === 'perfect' || rel.grade === 'good' ? 'good' : rel.grade === 'poor' ? 'bad' : '', bowlTip);
  sound.ui(true);
  prepareDelivery({ ...S.aimSel }, rel);
}
// A yorker or bouncer is named for the length the user chose; other balls keep their variation's name.
export function nameForChoice(v, len, kind) {
  const special = v.name === 'Yorker' || v.name === 'Bouncer';
  if (len === 'yorker') return special || v.name === 'Good length' ? 'Yorker' : `${v.name} yorker`;
  if (len === 'short' && kind === 'pace') return special || v.name === 'Good length' ? 'Bouncer' : `${v.name} (short)`;
  return special ? 'Good length' : v.name;
}
// Seconds from release until the ball first reaches z (used to time the AI batter's swing).
export function timeToZ(z) {
  const b = { ...ball };
  let t = 0;
  for (let i = 0; i < 2400 && b.z < z; i++) { stepBall(b, 1 / 240); t += 1 / 240; }
  return t;
}
