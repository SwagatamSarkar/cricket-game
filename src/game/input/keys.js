// v8.25: the keyboard handlers (keydown, keyup), moved from main.js with the bodies unchanged. The pure key-to-action map is src/core/input.js.
// Every shared variable the old code read as a bare name is read from `ctx` at the moment of use (a getter in main.js), never copied: a
// handler can change `state` (press(), goMenu()) and read it again a few lines later, so a snapshot would change behaviour.
// `ctx` assigns three of them back through setters (liveCharts, stance, radarOn). `ignoreKu` (the key a tutorial card or a ball replay
// already took, so its key-up is skipped) is used only by these two handlers and lives here now.
// Registered where main.js used to register them, so the order of the window listeners is unchanged.
import { $ } from '../hud/hud.js';
import { actionOf, slotOf, heldKeyOf, lineStep } from '../../core/input.js';
import { stepIntent } from '../../batting/intent.js';
import { nextCamera, mirrorsKeys } from '../../camera/broadcast.js';
import { createTouchLayer } from './touchlayer.js';
import { createPadLayer } from './padlayer.js';
import { createPadNav } from './padnav.js';
import { createPadLabels } from './padlabels.js';
import { createPadSound } from './padsound.js';

export function createKeys(ctx) {
  const { lat, sound, menu } = ctx; // objects main.js never reassigns
  let ignoreKu = null;
  createPadSound(); createPadNav(); createPadLabels(); createPadLayer(); // the sound card is first: it must see A before the focus ring takes it
  // v9.2: Xbox pad, as key events
  createTouchLayer(); // v8.36: Casual touch (phones only; it does nothing unless body.touch-only)
  window.addEventListener('keydown', (e) => {
    if (ignoreKu === e.key) { if (e.repeat) { e.preventDefault(); return; } ignoreKu = null; } // a key that was taken stays taken until it is let go (a replay has no key-up for it)
    const a = actionOf(e.key), k = e.key.toLowerCase(); // v8.24: `a` is what the key asks for (src/core/input.js); `k` only goes to the tables that keep their own keys (drsKey)
    // v7.7: while a replay plays the sim is frozen, so its keys are never logged (they would desync an event-log replay)
    if (ctx.tutOpen) { e.preventDefault(); if (!e.repeat) { ignoreKu = e.key; ctx.tutKey(e.key); } return; } // v8.6: the cards take every key, and none of them is logged
    if (ctx.ballReplay) { if (a === 'confirm' || a === 'back' || a === 'review') { e.preventDefault(); ignoreKu = e.key; ctx.endBallReplay(); } return; }
    if (!e.repeat) ctx.logInput('kd', e.key);
    if (ctx.flying && !ctx.paused && !ctx.helpOpen && !e.metaKey && !e.ctrlKey && !/^F\d+$/.test(e.key)) { // v8.31: any key skips the flyover and does nothing else
      e.preventDefault(); ignoreKu = e.key; if (!e.repeat) ctx.press(); return;
    }
    if (a === 'review' && !e.repeat && !e.metaKey && !e.ctrlKey && !ctx.replaying && !ctx.paused && !ctx.helpOpen && (ctx.state === 'result' || ctx.state === 'aim' || ctx.state === 'pick')) { if (ctx.startBallReplay()) { e.preventDefault(); return; } }
    if (!e.repeat && a === 'confirm') { if (ctx.state === 'aim') lat.mark('release', e.timeStamp); else if (ctx.userBatting && (ctx.state === 'runup' || ctx.state === 'bowling')) lat.mark('swing', e.timeStamp); }
    if (a === 'perf' && !e.repeat && !e.metaKey && !e.ctrlKey && ctx.state !== 'menu') { ctx.setPerf(!ctx.perfOn); return; }
    if (ctx.helpOpen && a === 'confirm') { e.preventDefault(); ctx.setHelp(false); return; }
    if (ctx.state === 'menu' && !ctx.helpOpen && !e.repeat && !e.metaKey && !e.ctrlKey && menu.onKey(e.key)) { e.preventDefault(); return; }
    if (ctx.paused) { // paused: only P / Esc (resume), H (controls) and M (mute) work
      if (a === 'pause' || a === 'back') { e.preventDefault(); if (ctx.helpOpen) ctx.setHelp(false); else ctx.setPaused(false); }
      else if (a === 'help') { e.preventDefault(); ctx.toggleHelp(); }
      else if (a === 'mute') ctx.toggleMute();
      return;
    }
    if (a === 'pause' && !e.repeat) { ctx.togglePauseKey(); return; }
    if (a === 'charts' && !e.repeat && !e.metaKey && !e.ctrlKey && ctx.state !== 'menu') { // v8.4: G shows or hides the live charts after each ball
      ctx.liveCharts = !ctx.liveCharts; try { window.localStorage.setItem('cricket-livecharts', ctx.liveCharts ? 'on' : 'off'); } catch {}
      if (!ctx.liveCharts) $('liveChart').classList.remove('show'); else if (ctx.state === 'result') ctx.renderLive($('liveChart'), ctx.chartBalls);
      return;
    }
    if (ctx.state === 'review' && !e.repeat && ctx.drsKey(k)) { e.preventDefault(); return; } // v8.4: R asks for the review
    if (a === 'confirm') {
      e.preventDefault();
      if (e.repeat) return;
      if (ctx.state === 'menu') menu.start(); else ctx.press();
    }
    if (a === 'back' && ctx.simming && !ctx.helpOpen) { ctx.haltSim(); return; }
    if (a === 'back' && ctx.state !== 'menu' && !ctx.helpOpen) ctx.goMenu();
    if ((a === 'simOver' || a === 'simInnings' || a === 'simFive' || a === 'simTen') && !e.repeat && !e.metaKey && !e.ctrlKey) ctx.requestSim({ simOver: 'over', simInnings: 'innings', simFive: 'five', simTen: 'ten' }[a]);
    if (ctx.state === 'toss' && !e.repeat) {
      if (a === 'slot1') ctx.tossAct(ctx.toss.stage === 'call' ? 'heads' : 'bat');
      if (a === 'slot2') ctx.tossAct(ctx.toss.stage === 'call' ? 'tails' : 'bowl');
    }
    if (ctx.state === 'pick' && !e.repeat) { // bowler: 1-5 picks, W/S or arrows move
      if (slotOf(a)) ctx.pickSet(slotOf(a) - 1, true);
      if (a === 'up' || a === 'left') ctx.pickStep(-1);
      if (a === 'down' || a === 'right') ctx.pickStep(1);
    }
    if (ctx.userBatting && !e.repeat && (a === 'stepDown' || a === 'stepUp') && (ctx.state === 'runup' || ctx.state === 'bowling' || ctx.state === 'result' || ctx.state === 'pass' || ctx.state === 'hit' || ctx.state === 'run')) {
      ctx.stance = stepIntent(ctx.stance, a === 'stepUp' ? 1 : -1); sound.ui(); ctx.updateStance();
    }
    if (a === 'field' && !e.repeat && ctx.userBatting) { ctx.radarOn = !ctx.radarOn; try { window.localStorage.setItem('cricket-radar', ctx.radarOn ? '1' : '0'); } catch {} }
    if (ctx.state === 'aim' && !e.repeat) { // pace: Q/E, line: A/D, length: S (fuller) / W (shorter)
      if (a === 'stepDown') ctx.aimStep('pace', -1);
      if (a === 'stepUp') ctx.aimStep('pace', 1);
      if (a === 'field') ctx.aimStep('field', 1);
      if (a === 'ballKind') ctx.aimStep(ctx.bowlerKind === 'spin' ? 'spin' : 'ball', 1);
      if (a === 'spinAmount' && (ctx.bowlerKind === 'spin' || ctx.aimSel.ball !== 'stock')) ctx.aimStep('amount', 1);
      if (a === 'left' || a === 'right') ctx.aimStep('line', lineStep(a, mirrorsKeys(ctx.simCam)));
      if (a === 'up') ctx.aimStep('length', 1);
      if (a === 'down') ctx.aimStep('length', -1);
    }
    if (a === 'help') { e.preventDefault(); ctx.toggleHelp(); }
    if (a === 'back' && ctx.helpOpen) { ctx.setHelp(false); return; }
    if (a === 'nextChallenge' && !e.repeat && ctx.state === 'finished' && ctx.challenge) ctx.playNextChallenge();
    if (a === 'mute') ctx.toggleMute();
    if (a === 'timeOfDay') ctx.cycleTime();
    if (a === 'camera' && !e.repeat && ctx.state !== 'menu' && !ctx.replaying) { ctx.setCamera(nextCamera(ctx.camMode)); ctx.showTiming(`Camera: ${ctx.camMode === 'broadcast' ? 'Broadcast' : 'Classic'}`); }
    const held = heldKeyOf(a, mirrorsKeys(ctx.simCam)); // W, S, A, D and the arrows, with A and D swapped for the Broadcast camera; Shift
    if (held) ctx.keys[held] = true;
  });
  window.addEventListener('keyup', (e) => {
    const a = actionOf(e.key);
    if (ctx.ballReplay) return;
    if (ctx.tutOpen) { if (ignoreKu === e.key) ignoreKu = null; return; }
    if (ignoreKu !== null && ignoreKu === e.key) { ignoreKu = null; return; }
    ctx.logInput('ku', e.key);
    const rel = ctx.simNow();
    const held = heldKeyOf(a, mirrorsKeys(ctx.simCam));
    if (held) { ctx.keys[held] = false; ctx.keyRel[held] = rel; }
  });
}
