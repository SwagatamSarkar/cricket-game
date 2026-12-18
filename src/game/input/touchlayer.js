// v8.36: the Casual touch layer for phones (body.touch-only). It reads pointers, recognises a tap or swipe (src/batting/gesture.js),
// logs every input as a 'tch' entry (src/core/touch.js) and hands the committed one to applyTouch (touchact.js), the same function a
// replay calls. Nothing here decides a shot: touchFlags + classifyShot do. Created once from main.js.
import { S } from '../state.js';
import { lat } from '../context.js';
import { logInput } from '../flow/session.js';
import { $ } from '../hud/hud.js';
import { Recogniser, HOLD_MS } from '../../batting/gesture.js';
import { touchEntry, stripCell, STRIP_LINES, STRIP_LENGTHS } from '../../core/touch.js';
import { mirrorsKeys } from '../../camera/broadcast.js';
import { LINES, LENGTHS } from '../../match/match.js';
import { PACE_LABEL } from '../../bowling/bowlmeter.js';
import { SPIN_LABEL } from '../../bowling/bowling.js';
import { applyTouch } from './touchact.js';

const COACH_BAT = 'cricket-touch-coach-bat2', COACH_BOWL = 'cricket-touch-coach-bowl';
const seen = (k) => { try { return window.localStorage.getItem(k) === '1'; } catch { return false; } };
const mark = (k) => { try { window.localStorage.setItem(k, '1'); } catch {} };

export const touchOn = () => document.body.classList.contains('touch-only');

export function createTouchLayer() {
  const rec = new Recogniser();
  let holdTimer = 0, swipeId = null;
  const body = document.body;

  const send = (entry) => { logInput('tch', entry); applyTouch(entry); };
  const commit = (g, stamp) => {
    holdTimer = 0;
    lat.mark('swing', stamp); // the judged swing instant is the recognition instant; the log also holds the touch-down tick
    send(touchEntry(g.type, g.x, g.y, g.dx, g.dy, g.ms));
  };

  // ---- the pitch view: tap or swipe to bat. When it takes the pointer (capture phase, before main.js's handler) nothing else sees it.
  function take(e) {
    if (!e.target || e.target.tagName !== 'CANVAS') return false; // only the pitch view itself: panels and buttons keep their own taps
    if (!touchOn() || e.pointerType === 'mouse' && !/[?&]touch\b/.test(location.search)) return false;
    if (S.helpOpen || S.paused || S.tutOpen) return false;
    if (S.state === 'aim') return true; // a stray tap on the pitch view while bowling releases nothing
    if (!(S.userBatting && !S.simming && (S.state === 'runup' || S.state === 'bowling'))) return false;
    if (rec.active) return true; // a second finger is ignored
    swipeId = e.pointerId;
    rec.down(e.clientX, e.clientY, e.timeStamp, e.pointerId);
    logInput('tch', touchEntry('down', e.clientX, e.clientY));
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { const g = rec.poll(performance.now()); if (g) commit(g, performance.now()); }, HOLD_MS);
    return true;
  }
  window.addEventListener('pointerdown', (e) => { if (e.button === 0 && !S.ballReplay && take(e)) e.stopPropagation(); }, true);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== swipeId || !rec.active) return;
    const g = rec.move(e.clientX, e.clientY, e.timeStamp);
    if (g) { clearTimeout(holdTimer); commit(g, e.timeStamp); }
  });
  const lift = (e) => {
    if (e.pointerId !== swipeId) return;
    swipeId = null; clearTimeout(holdTimer);
    const was = rec.active, x0 = rec.x0, y0 = rec.y0, t0 = rec.t0;
    const g = e.type === 'pointercancel' ? (rec.cancel(), null) : rec.up(e.clientX, e.clientY, e.timeStamp);
    if (was) logInput('tch', touchEntry('up', e.clientX, e.clientY, e.clientX - x0, e.clientY - y0, e.timeStamp - t0));
    if (g) commit(g, e.timeStamp);
  };
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);

  // ---- buttons
  const button = (id, el, { hold = false } = {}) => {
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (hold) { try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('on'); }
      if (id === 'release') lat.mark('release', e.timeStamp);
      send(touchEntry('btn', id, 1));
    });
    if (hold) {
      const up = (e) => { e.stopPropagation(); if (el.classList.contains('on')) { el.classList.remove('on'); send(touchEntry('btn', id, 0)); } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }
  };
  // v9.0: Defend latches (tap it, then tap or swipe to play the next ball defensively; applyTouch clears it after the swing). No two-thumb hold.
  $('tDefend').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); send(touchEntry('btn', 'defend', S.touchDefend ? 0 : 1)); });
  // v9.0: Menu, Stance and Field go through the keyboard's own keys (Esc, Q/E, F), so they are logged and replayed like keys.
  const key = (k) => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); };
  const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); fn(); });
  let menuArmed = 0;
  const disarm = () => { clearTimeout(menuArmed); menuArmed = 0; $('tMenu').textContent = 'Menu'; $('tMenu').classList.remove('arm'); };
  tap($('tMenu'), () => { // the first tap asks "Leave?" (red), the second leaves; v9.2.1: the question stays up 4 s
    if (!menuArmed) { menuArmed = setTimeout(disarm, 4000); $('tMenu').textContent = 'Leave?'; $('tMenu').classList.add('arm'); return; }
    disarm(); key('Escape');
  });
  tap($('tStance'), () => { if (S.stance === 'attack') { key('q'); key('q'); } else key('e'); }); // Balanced, Attack, Defend, Balanced
  tap($('tField'), () => key('f'));
  tap($('tPause'), () => key('p')); // the pause panel (wagon wheel, pitch map, Overs tab); P is the only other way in
  tap($('tReview'), () => key('r')); // asks for the review in the DRS window (the R key, logged as a key)
  // the result card's two pages (v9.1); the card starts on the summary each time it opens
  const rcard = $('rcard'), rpage = (n) => { rcard.classList.toggle('rp1', n === 1); rcard.classList.toggle('rp2', n === 2); for (const b of $('rtabs').children) b.classList.toggle('on', +b.dataset.rp === n); };
  rpage(1);
  $('rtabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) rpage(+b.dataset.rp); });
  new MutationObserver(() => { if (!$('result').classList.contains('show')) rpage(1); }).observe($('result'), { attributes: true, attributeFilter: ['class'] });
  const full = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {} };
  tap($('tFull'), full);
  $('btn-full').addEventListener('click', full); // the menu's own Full pill (v9.1)
  button('pace', $('tPace')); button('spin', $('tSpin')); button('release', $('tRelease'));

  // ---- the pitch strip: a tap sets line and length together, a drag fine-tunes
  const strip = $('tStrip');
  let lastCell = '';
  const stripAt = (e, force) => {
    const r = strip.getBoundingClientRect();
    const xk = ((e.clientX - r.left) / r.width) * 1000, yk = ((e.clientY - r.top) / r.height) * 1000;
    const c = stripCell(xk, yk, mirrorsKeys(S.simCam)), key = `${c.line}.${c.length}`;
    if (!force && key === lastCell) return;
    lastCell = key;
    send(touchEntry('strip', xk, yk));
  };
  strip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); try { strip.setPointerCapture(e.pointerId); } catch {} lastCell = ''; stripAt(e, true); });
  strip.addEventListener('pointermove', (e) => { if (strip.hasPointerCapture && strip.hasPointerCapture(e.pointerId)) stripAt(e, false); });

  // ---- what shows, kept in step with the match a few times a second
  const dot = $('tDot'), tPace = $('tPace'), tSpin = $('tSpin'), coach = $('tCoach');
  let coachTimer = 0;
  const say = (text, key) => { if (seen(key)) return; mark(key); coach.textContent = text; coach.classList.add('show'); clearTimeout(coachTimer); coachTimer = setTimeout(() => coach.classList.remove('show'), 4500); };
  function sync() {
    const on = touchOn();
    const ok = on && !S.paused && !S.helpOpen && !S.tutOpen && !S.simming && !S.rotateBlock;
    const bat = ok && S.userBatting && (S.state === 'runup' || S.state === 'bowling');
    const aim = ok && S.state === 'aim';
    body.classList.toggle('t-bat', bat); body.classList.toggle('t-aim', aim);
    body.classList.toggle('t-bowl', ok && !S.userBatting && (S.state === 'aim' || S.state === 'runup' || S.state === 'bowling')); // v9.3: the one-line scoreboard strip while you bowl too
    body.classList.toggle('t-review', on && S.state === 'review' && !!S.drsRun && S.drsRun.phase === 'prompt' && !!S.drsRun.userSide);
    body.classList.toggle('t-play', on && !S.rotateBlock && S.state !== 'menu' && !S.paused && !S.helpOpen && !S.tutOpen && !S.simming);
    $('tDefend').classList.toggle('on', !!S.touchDefend);
    if (!on) return;
    if (bat) { say('Tap to swing. Swipe to aim, up to lift. Tap Defend to block the next ball.', COACH_BAT); $('tStance').textContent = { defend: 'Defend', attack: 'Attack' }[S.stance] || 'Balanced'; }
    if (aim) {
      say('Tap the strip for line and length, then Release.', COACH_BOWL);
      body.classList.toggle('t-spinner', S.bowlerKind === 'spin');
      tPace.textContent = PACE_LABEL[S.aimSel.pace] || 'Pace';
      tSpin.textContent = SPIN_LABEL[S.aimSel.spin] || 'Spin';
      const col = LINES.indexOf(S.aimSel.line), row = LENGTHS.indexOf(S.aimSel.length);
      const c = mirrorsKeys(S.simCam) ? STRIP_LINES - 1 - col : col;
      dot.style.left = `${((c + 0.5) / STRIP_LINES) * 100}%`; dot.style.top = `${((row + 0.5) / STRIP_LENGTHS) * 100}%`;
    }
  }
  setInterval(sync, 100);
  return { take, sync };
}
