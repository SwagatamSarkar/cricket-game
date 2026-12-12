// What the player sees when the browser has no WebGL, or takes it away mid-game (GPU reset, a reclaimed tab).
// While `blocked`, main.js does not step the game, and keys and clicks go no further than here, so they are neither
// acted on nor written to the event log. Key releases still pass, so nothing stays held down.

const RELOAD_AFTER_MS = 6000; // how long to wait for the browser to hand the context back before offering a reload

function panel() {
  const el = document.createElement('div');
  el.id = 'glpanel';
  el.setAttribute('role', 'alertdialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:100;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:rgba(8,18,14,0.94);color:#fff;font:16px/1.5 system-ui,sans-serif;';
  el.innerHTML = '<b style="font-size:24px"></b><span style="max-width:480px"></span><button type="button" style="display:none;padding:10px 22px;border:0;border-radius:10px;background:#7be0a0;color:#052;font:700 15px system-ui,sans-serif;cursor:pointer"></button>';
  document.body.appendChild(el);
  const [title, text, button] = el.children;
  return {
    button,
    show(t, body, label = '') {
      el.style.display = 'flex';
      title.textContent = t; text.textContent = body;
      button.textContent = label; button.style.display = label ? '' : 'none';
    },
    hide() { el.style.display = 'none'; },
  };
}

/** The game could not create a WebGL context at all. */
export function showNoWebGL() {
  const p = panel();
  p.show('3D graphics are not available', 'This game needs WebGL. Try an up-to-date Chrome, Edge, Safari or Firefox with hardware acceleration switched on, then reload.', 'Reload');
  p.button.addEventListener('click', () => location.reload());
}

/** Watch a renderer's canvas. `onRestored` runs once the context is back, before the player continues. */
export function createGlGuard(canvas, { onRestored } = {}) {
  let status = 'ok', ui = null, timer = 0;
  const resume = () => { status = 'ok'; ui.hide(); };
  const act = () => { if (status === 'restored') resume(); else if (status === 'lost') location.reload(); };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // without this the browser never restores it
    status = 'lost';
    ui = ui || panel();
    ui.show('Graphics stopped', 'The browser took the 3D graphics away. The game is paused while it brings them back.');
    clearTimeout(timer);
    timer = setTimeout(() => { if (status === 'lost') ui.show('Graphics stopped', 'They have not come back. Reloading starts the game again; this match will be lost.', 'Reload'); }, RELOAD_AFTER_MS);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(timer);
    try { onRestored?.(); } catch (err) { console.error('could not rebuild graphics', err); }
    status = 'restored';
    ui.show('Graphics are back', 'Press Space or Continue to carry on.', 'Continue');
  });
  const block = (e) => {
    if (status === 'ok') return;
    e.stopImmediatePropagation();
    if (e.type === 'keydown') {
      if (e.metaKey || e.ctrlKey) return; // browser shortcuts such as reload still work
      e.preventDefault();
      if (status === 'restored' && !e.repeat && (e.key === ' ' || e.key === 'Enter')) resume();
    } else if (e.type === 'click' && e.target === ui.button) act();
  };
  for (const type of ['keydown', 'pointerdown', 'click']) window.addEventListener(type, block, { capture: true });
  return { get blocked() { return status !== 'ok'; }, get status() { return status; } };
}
