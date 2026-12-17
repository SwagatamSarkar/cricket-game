// v9.2: "Press A for sound". A browser keeps Web Audio silent until the page has had a real user gesture. Whether a gamepad button counts
// is up to the browser (not checked on an Xbox yet), so while a pad is in use and the audio context is not running, a small card asks
// for A. A calls sound.init(); if the context is still not running a moment later the card says so and asks for a click or a key.
// A click on the card works too (Edge's mouse mode on the console). The card is never shown to a keyboard or phone player.
import { sound } from '../context.js';
import { padOn } from './padlayer.js';

export function createPadSound() {
  const card = document.createElement('div');
  card.id = 'padsound'; card.setAttribute('role', 'status'); card.hidden = true;
  card.innerHTML = '<b>Press <kbd class="pk">A</kbd> for sound</b><span></span>';
  document.body.appendChild(card);
  const note = card.querySelector('span');
  let tried = false;
  const running = () => !!(sound.ctx && sound.ctx.state === 'running');
  const refresh = () => {
    const show = padOn() && !running();
    card.hidden = !show;
    if (show) note.textContent = tried ? 'The browser still blocks sound. Click the card, or press any key on a keyboard.' : '';
  };
  const unlock = () => { sound.init(); setTimeout(() => { tried = true; refresh(); }, 350); };
  window.addEventListener('keydown', (e) => { if (!e.isTrusted && e.key === ' ' && !card.hidden) { tried = false; unlock(); } }, true); // a pad's A (synthetic): the unlock itself is not consumed, the game still gets the key
  card.addEventListener('click', unlock);
  setInterval(refresh, 500);
}
