// Split out of main.js (v8.32): simulating an over or an innings, and the test bot.
import { S } from '../state.js';
import { confirmPick, launchDelivery, pickSet } from './delivery.js';
import { PACES } from '../../bowling/bowlmeter.js';
import { PACE_KINDS, SPIN_AMOUNTS, SPIN_KINDS } from '../../bowling/bowling.js';
import { LENGTHS, LINES, difficultyOf } from '../../match/match.js';
import { ball, clearStrips, dbg, innings, keys, renderScore, showLower, simReady, sound } from '../context.js';
import { startSecondInnings } from '../flow/results.js';
import { CONTACT_Z } from '../../ball/physics.js';
import { SWING_CONTACT } from '../../batting/timing.js';
import { planAI, prepareDelivery, startSwing } from './batting.js';
import { windowFor } from '../../camera/broadcast.js';
import { newSim, simOversUseful } from '../../match/sim.js';
import { endReady } from '../flow/matchflow.js';
import { $ } from '../hud/hud.js';

export function autoPlay() {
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
export function requestSim(mode) {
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
export function haltSim() { if (S.simming) S.simming.until = innings.legalBalls; }
export function stopSim() {
  if (!S.simming) return;
  const runs = innings.runs - S.simming.from.runs, wk = innings.wickets - S.simming.from.wickets;
  S.simming = null;
  sound.hush(false);
  document.body.classList.remove('simming');
  clearStrips();
  renderScore();
  showLower('Simulated', `${runs} run${runs === 1 ? '' : 's'}, ${wk} wicket${wk === 1 ? '' : 's'}`, `${innings.runs}/${innings.wickets} after ${innings.oversText} overs`);
}
export function stepSim() {
  const bar = $('simbar'), on = !S.simming && simReady();
  if (bar.classList.contains('show') !== on) bar.classList.toggle('show', on);
  if (on) for (const [id, mode] of [['simFive', 'five'], ['simTen', 'ten']]) $(id).hidden = !simOversUseful(mode, innings.legalBalls, innings.ballsPerOver, S.match.maxOvers);
  if (!S.simming) return;
  if (S.state === 'pick') confirmPick(); // the AI's choice is already selected
  else if (S.state === 'aim') { S.deliveryNote = null; prepareDelivery(null, null); }
}
export function renderSim() {
  if (!S.simming) return;
  $('simscore').textContent = `${S.battingTeam.name} ${innings.runs}/${innings.wickets} · ${innings.oversText} ov`;
}
