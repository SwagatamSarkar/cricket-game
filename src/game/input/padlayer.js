// v9.2: the Xbox pad. Polls the Gamepad API each frame, turns the first connected pad into key presses (src/core/pad.js) and
// dispatches real keydown/keyup events on window, so the keyboard handler in keys.js logs them as `kd`/`ku` and replays hold.
// The first press adds body.pad-on (menus and hints can switch to pad wording); a mouse move or key press takes it away again.
import { padKeys, padDiff } from '../../core/pad.js';

export const padOn = () => document.body.classList.contains('pad-on');

export function createPadLayer() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  let held = new Set(), raf = 0; const since = new Map();
  const first = () => { for (const p of navigator.getGamepads()) if (p && p.connected) return p; return null; };
  const fire = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  const release = () => { for (const k of held) fire('keyup', k); held = new Set(); };
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (document.hidden) { release(); return; }
    const now = padKeys(first(), held), d = padDiff(held, now);
    if (d.down.length && !padOn()) document.body.classList.add('pad-on');
    const t = performance.now();
    for (const k of d.down) since.set(k, t + 380);
    for (const k of d.up) since.delete(k);
    if (document.body.classList.contains('in-menu')) for (const k of now) if (/^Arrow/.test(k) && since.has(k) && t >= since.get(k)) { since.set(k, t + 130); d.down.push(k); } // held in a menu: step again
    for (const k of d.up) fire('keyup', k);
    for (const k of d.down) fire('keydown', k);
    held = now;
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const stop = () => { if (raf && !first()) { cancelAnimationFrame(raf); raf = 0; release(); document.body.classList.remove('pad-on'); } };
  window.addEventListener('gamepadconnected', start);
  window.addEventListener('gamepaddisconnected', stop);
  // a real mouse move or key press hands the screen back to the keyboard wording
  const away = (e) => { if (e.isTrusted && padOn()) document.body.classList.remove('pad-on'); };
  window.addEventListener('mousemove', away, { passive: true });
  window.addEventListener('keydown', away, true);
  if (first()) start();
}
