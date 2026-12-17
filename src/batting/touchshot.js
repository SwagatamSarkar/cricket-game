// v8.36, pure: Casual touch batting. A recognised gesture becomes the four flags `startSwing` already takes. It never picks the
// shot: `classifyShot` (src/batting/shots.js) still does that from the flags and the ball, so no shot logic is duplicated and the
// keyboard path is untouched.
//
// Flags are screen-relative, like the keyboard: aim +1 is "D" (right), -1 is "A" (left). The caller turns them into held keys through
// `heldKeyOf(action, mirrored)` (src/core/input.js), so the Broadcast camera mirror applies to a thumb exactly as it does to a key.

import { SHORT_PITCH } from './shots.js';

/**
 * Casual assist (design section 2): a tap (aim 0) on a ball on the pads asks for the leg-side flick, because `classifyShot` only flicks
 * with the leg-side aim and a plain tap would drive it. (A wide ball outside off needs nothing: `classifyShot` already cuts or drives it.)
 * v9.0: on. Touch only, and it reads the same ball state live and in replay, so replays match. `V8OFF=tapassist` turns it off.
 */
export const TAP_ASSIST = true;
export const ASSIST_BELOW = 0.3; // ballX (batter-relative, + = off side) under which the ball is on the pads: the flick line in shots.js

/**
 * gesture: { kind: 'tap' | 'swipe', side: -1 | 0 | 1, loft: boolean, defend: boolean }
 *   side is the screen direction of a swipe (-1 left, +1 right, 0 none); loft is an upward swipe; defend is the held Defend button.
 * ball (optional, only the assist reads it): { ballX, ballY, pitchLen, spin }
 * Returns { aim, loft, defend, advance }. Advance is never set in Casual (decided for v8.36: the game does not step out).
 */
export function touchFlags({ gesture, ball = null, assist = TAP_ASSIST, leg = -1 } = {}) {
  const g = gesture || {};
  if (g.defend) return { aim: 0, loft: false, defend: true, advance: false }; // defend wins over everything, as in classifyShot
  let aim = g.kind === 'swipe' && (g.side === 1 || g.side === -1) ? g.side : 0;
  const loft = g.kind === 'swipe' && !!g.loft;
  // `leg` is the aim value that means the leg side for this batter and camera; a short ball is left to the pull (classifyShot)
  if (assist && aim === 0 && g.kind === 'tap' && ball && Number.isFinite(ball.ballX) && ball.ballX < ASSIST_BELOW && !(ball.pitchLen >= SHORT_PITCH)) aim = leg;
  return { aim, loft, defend: false, advance: false };
}
