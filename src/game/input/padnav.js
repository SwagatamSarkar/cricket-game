// v9.2: D-pad focus ring for the menu screens and the ground picker (pad-on only). It reads the page for clickable controls
// (buttons, selects, anything with a pointer cursor), moves a focus ring with the arrows (src/core/padnav.js picks the target),
// clicks on A and closes the picker on B. Runs in the capture phase so a handled pad key never reaches the keyboard handler.
// Pad keys are the synthetic events from padlayer.js (isTrusted false); a real keyboard is never touched.
import { pickNext, startIndex } from '../../core/padnav.js';
import { padOn } from './padlayer.js';

const DIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BASE = 'button, select, input, [role="button"]:not([tabindex="-1"]), [tabindex="0"]';

export function createPadNav() {
  let cur = null;
  // the topmost screen the ring works on: the picker, nets card, help, pause, the result cards, the toss, then the menu. The how-to-play
  // cards (#tut) are left alone: A, B and the D-pad already step, skip and go back there.
  const LAYERS = ['#vp.open', '#netspick.open', '#help.open', '#pause.open', '#overlay.show', '#result.show', '#toss.show'];
  const root = () => {
    if (document.querySelector('#tut.open')) return null;
    for (const q of LAYERS) { const el = document.querySelector(q); if (el) return el; }
    return document.body.classList.contains('in-menu') ? document.getElementById('menu') : null;
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const targets = () => {
    const r = root();
    if (!r) return [];
    return [...r.querySelectorAll('*')].filter((el) => {
      if (!visible(el)) return false;
      if (el.matches(BASE)) return true;
      const cs = getComputedStyle(el);
      return cs.cursor === 'pointer' && !(el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer');
    });
  };
  const setCur = (el) => {
    if (cur) cur.classList.remove('pad-focus');
    cur = el; if (el) { el.classList.add('pad-focus'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  };
  const handle = (e) => {
    if (e.isTrusted || !padOn()) return;
    const list = targets();
    if (!list.length) { setCur(null); return; }
    const dir = DIR[e.key];
    if (dir) {
      let i = cur ? list.indexOf(cur) : -1;
      if (i < 0) i = -1;
      const main = list.map((el) => el.classList.contains('play') || el.classList.contains('primary'));
      const rects = () => list.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const n = i < 0 ? startIndex(main.some(Boolean) ? main : list.map((el) => el.classList.contains('on'))) : pickNext(rects(), i, dir);
      setCur(list[n]); stop(e); return;
    }
    if ((e.key === ' ' || e.key === 'Enter') && cur && list.includes(cur)) {
      stop(e);
      if (cur.matches('input, select')) cur.focus(); else cur.click();
      return;
    }
    if (e.key === 'Escape') { const x = document.querySelector('#vp.open .vp-x, #netspick.open .np-x'); if (x) { stop(e); x.click(); setCur(null); } return; }
    if (e.key === 'q' || e.key === 'e') { // bumpers: previous and next tab on the setup screen
      const tabs = [...(root().querySelectorAll('.tabs button, #rtabs button, .htabs button') || [])].filter(visible);
      if (!tabs.length) return;
      const i = tabs.findIndex((t) => t.classList.contains('on'));
      const j = Math.max(0, Math.min(tabs.length - 1, i + (e.key === 'e' ? 1 : -1)));
      stop(e); if (j !== i) tabs[j].click(); setCur(null);
    }
  };
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', handle, true);
  window.addEventListener('keyup', (e) => { if (!e.isTrusted && padOn() && DIR[e.key] && targets().length) e.stopImmediatePropagation(); }, true);
  new MutationObserver(() => { if (cur && !cur.isConnected) setCur(null); }).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(() => { if (cur && !padOn()) setCur(null); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); // the keyboard or mouse took over: next pad press starts fresh
}
