// v8.36: what a committed touch does. Live play and replay both call `applyTouch(entry)` with the same logged value, so a replayed
// thumb does exactly what the live one did. It goes through the keyboard's own path: it holds the same keys a player would (A/D, W, S,
// swapped for the Broadcast camera by heldKeyOf), calls press() (the Space / click action, which reaches startSwing), then puts the keys
// back. Bowling goes through aimStep() and press(), the same functions as the Q/E/Z, A/D, W/S and Space keys.
import { S } from '../state.js';
import { keys, keyRel } from '../context.js';
import { press } from '../flow/controls.js';
import { aimStep } from '../play/delivery.js';
import { heldKeyOf } from '../../core/input.js';
import { mirrorsKeys } from '../../camera/broadcast.js';
import { LINES, LENGTHS } from '../../match/match.js';
import { isCommitted, flagKeys, stripCell, stepsBetween, paceCycle } from '../../core/touch.js';
import { swipeOf } from '../../batting/gesture.js';
import { touchFlags } from '../../batting/touchshot.js';

/** Swing with the flags a gesture gives: hold the keys, press, put them back. */
function swingWith(flags) {
  const names = flagKeys(flags, mirrorsKeys(S.simCam), heldKeyOf);
  const saved = names.map((k) => [k, keys[k], keyRel[k]]);
  for (const k of names) keys[k] = true;
  try { press(); } finally { for (const [k, d, r] of saved) { keys[k] = d; if (r === undefined) delete keyRel[k]; else keyRel[k] = r; } }
}

export function applyTouch(v) {
  if (!isCommitted(v)) return; // raw down and up are for analysis; replay ignores them
  const [type, a, b, dx, dy] = v;
  if (type === 'tap' || type === 'swipe') {
    const s = type === 'swipe' ? swipeOf(dx, dy) : { side: 0, loft: false };
    swingWith(touchFlags({ gesture: { kind: type, side: s.side, loft: s.loft, defend: !!S.touchDefend } }));
  } else if (type === 'strip') {
    if (S.state !== 'aim') return;
    const cell = stripCell(a, b, mirrorsKeys(S.simCam));
    for (const d of stepsBetween(LINES.indexOf(S.aimSel.line), cell.line)) aimStep('line', d);
    for (const d of stepsBetween(LENGTHS.indexOf(S.aimSel.length), cell.length)) aimStep('length', d);
  } else if (type === 'btn') {
    if (a === 'defend') S.touchDefend = !!b;
    else if (S.state !== 'aim') return;
    else if (a === 'pace') for (const d of paceCycle(S.aimSel.pace)) aimStep('pace', d);
    else if (a === 'spin') { if (S.bowlerKind === 'spin') aimStep('spin', 1); }
    else if (a === 'release') press();
  }
}
