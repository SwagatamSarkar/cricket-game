// Split out of main.js (v8.32): mute, time of day and the main action button.
import { menu, sound } from '../context.js';
import { updateButtons } from './session.js';
import { S } from '../state.js';
import { applyTime } from '../view/environment.js';
import { haltSim } from '../play/sim.js';
import { drsPress } from '../play/review.js';
import { goReady, skipIntro, tossAct } from './matchflow.js';
import { confirmPick, launchDelivery, nextDelivery } from '../play/delivery.js';
import { FLY_SECONDS } from '../../camera/flyover.js';
import { rematch, showScorecard, startSecondInnings } from './results.js';
import { retryChallenge } from './practice.js';
import { startSwing } from '../play/batting.js';

export function toggleMute() { sound.toggleMute(); updateButtons(); menu.refresh(); }
export function cycleTime() {
  const order3 = ['day', 'dusk', 'night'];
  const next = order3[(order3.indexOf(S.stadium.mode) + 1) % order3.length];
  applyTime(next); // (a hand change of the light ends the match's light change)
  menu.setTime(next);
  updateButtons();
}
export function press() {
  if (S.helpOpen || S.paused || S.tutOpen) return;
  if (S.state === 'menu') return;
  if (S.simming) { haltSim(); return; }
  if (S.state === 'review') { drsPress(); return; }
  if (S.state === 'toss') { tossAct('go'); return; }
  if (S.state === 'aim') { launchDelivery(); return; }
  if (S.state === 'pick') { confirmPick(); return; }
  if (S.state === 'intro') { if (S.introT < FLY_SECONDS) S.introT = FLY_SECONDS; else skipIntro(); return; } // v8.31: the first press skips only the flyover
  if (S.state === 'outro') { showScorecard(); return; }
  if (S.state === 'finished') { if (S.challenge) retryChallenge(); else if (S.match.isOver) rematch(); else startSecondInnings(); return; }
  if (S.readyOn) { goReady(); return; }
  if (S.overBreakOn) { nextDelivery(); return; }
  startSwing();
}
