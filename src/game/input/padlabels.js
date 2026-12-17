// v9.2: while body.pad-on, every <kbd> hint on the page names a pad button (Space is A, Esc is B, W is an up arrow) and hints for
// keys the pad has no button for are hidden. Original text is kept in data-kbd and put back when the keyboard takes over.
// The words come from src/core/pad.js; canvas text and prose that names a key ("press Esc") are not rewritten.
import { padLabel } from '../../core/pad.js';
import { padOn } from './padlayer.js';

export function createPadLabels() {
  const apply = (on) => {
    document.querySelectorAll('kbd:not(.pk)').forEach((k) => {
      if (on) {
        if (!('kbd' in k.dataset)) k.dataset.kbd = k.textContent;
        const p = padLabel(k.dataset.kbd);
        if (p) { if (k.textContent !== p) k.textContent = p; k.classList.remove('pad-nokey'); } else k.classList.add('pad-nokey');
      } else if ('kbd' in k.dataset) { k.textContent = k.dataset.kbd; delete k.dataset.kbd; k.classList.remove('pad-nokey'); }
    });
  };
  let last = false;
  const sync = () => { const on = padOn(); if (on || last) apply(on); last = on; };
  // body class changes (pad-on) and new nodes (a screen redrawn) matter; our own kbd edits and the per-frame HUD text do not
  let queued = false;
  const later = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); };
  new MutationObserver((recs) => {
    if (!padOn() && !last) return;
    if (recs.some((r) => (r.type === 'attributes' ? r.target === document.body : [...r.addedNodes].some((n) => n.nodeType === 1 && (n.tagName === 'KBD' || n.querySelector('kbd')))))) later();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
}
