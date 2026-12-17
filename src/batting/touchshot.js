// v8.36, pure: Casual touch batting. A recognised gesture becomes the four flags `startSwing` already takes. It never picks the
// shot: `classifyShot` (src/batting/shots.js) still does that from the flags and the ball, so no shot logic is duplicated and the
// keyboard path is untouched.
//
// Flags are screen-relative, like the keyboard: aim +1 is "D" (right), -1 is "A" (left). The caller turns them into held keys through
// `heldKeyOf(action, mirrored)` (src/core/input.js), so the Broadcast camera mirror applies to a thumb exactly as it does to a key.

/**
 * Casual assist (design section 2, optional): a tap (aim 0) on a ball well outside off drives rather than leaving it to chance.
 * Off until hand-play shows taps going wrong. It is one row of the table.
 */
export const TAP_ASSIST = false;
export const ASSIST_FROM = 1.1; // ballX (batter-relative, + = off side) beyond which the assist would apply: the wide-ball line in shots.js

/**
 * gesture: { kind: 'tap' | 'swipe', side: -1 | 0 | 1, loft: boolean, defend: boolean }
 *   side is the screen direction of a swipe (-1 left, +1 right, 0 none); loft is an upward swipe; defend is the held Defend button.
 * ball (optional, only the assist reads it): { ballX, ballY, pitchLen, spin }
 * Returns { aim, loft, defend, advance }. Advance is never set in Casual (decided for v8.36: the game does not step out).
 */
export function touchFlags({ gesture, ball = null, assist = TAP_ASSIST } = {}) {
  const g = gesture || {};
  if (g.defend) return { aim: 0, loft: false, defend: true, advance: false }; // defend wins over everything, as in classifyShot
  let aim = g.kind === 'swipe' && (g.side === 1 || g.side === -1) ? g.side : 0;
  const loft = g.kind === 'swipe' && !!g.loft;
  if (assist && aim === 0 && g.kind === 'tap' && ball && Number.isFinite(ball.ballX) && ball.ballX > ASSIST_FROM) aim = 1;
  return { aim, loft, defend: false, advance: false };
}
