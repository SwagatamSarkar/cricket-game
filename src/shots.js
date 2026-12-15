// Pure shot-selection logic. The player only chooses timing, aim, loft and defend/step-out;
// the shot played depends on the ball as well, as it does in real batting.

export const SHOT_LABEL = {
  defence: 'Forward defence',
  drive: 'Straight drive',
  cover: 'Cover drive',
  flick: 'Flick off the pads',
  glance: 'Leg glance',
  squareDrive: 'Square drive',
  punch: 'Back-foot punch',
  scoop: 'Scoop over the keeper',
  onDrive: 'On drive',
  cut: 'Square cut',
  lateCut: 'Late cut',
  upperCut: 'Upper cut',
  pull: 'Pull',
  hook: 'Hook',
  sweep: 'Sweep',
  reverseSweep: 'Reverse sweep',
  lofted: 'Lofted drive',
  slog: 'Slog',
  edge: 'Edge!',
};

// The batting animation each shot plays. v7.11: every shot has its own pose (they used to borrow one), so this is the identity
// unless a shot is deliberately mapped to another. `test/v711.test.js` checks that every labelled shot has a pose.
export const POSE_OF = {};
export const poseOf = (type) => POSE_OF[type] || type;

// v6.3: a ball pitched this far from the batter (metres) or more counts as short. Ball height at the bat
// cannot tell short from good length (a short ball from a medium-pace bowler arrives at about 0.75 m), so
// the pitching point is used when it is known.
export const SHORT_PITCH = 6.0;
// Ball line relative to the batter (+ = off side). The batter stands about 0.4 m leg side of the middle stump
// line, so off stump is about 0.85, middle 0.4 and leg 0.2. Beyond CUT_FROM a ball is outside off for a cut;
// aiming off (D) lowers it, aiming leg (A) raises it.
export const CUT_FROM = 0.6;
export const WIDE_CUT = 1.1;
// v8.23: timing past this turns a cut into a late cut (it was 0.35, which a normal press almost never reached).
export const LATE_CUT_AT = 0.22;
// A glance needs timing this late on a ball at the pads. A punch is a back-foot drive to a ball from this far (metres) to SHORT_PITCH.
export const GLANCE_AT = 0.25;
export const PUNCH_FROM = 5.0;
// A scoop or ramp is lofted over the keeper at a ball this full (metres from the batter) and this quick (m/s).
export const SCOOP_LEN = 2.0;
export const SCOOP_SPEED = 24;

// v6.6: the direction keys pick the shot. `aim` (D = +1 off side, A = -1 leg side, none = 0 straight) decides which
// family is played; the ball (length, line, height, spin) decides which shot of the family; timing only sets power
// and a little of the angle. `thetaDeg` is only used when `aim` is 0 (older callers): beyond +-14 degrees it
// counts as an off or leg request.
// ballY:    height of the ball at the bat; ballX: ball line relative to the batter (+ = off side)
// pitchLen: metres in front of the batter where the ball pitched (null if unknown); t: timing -1..1 (late > 0);
// ballSpeed in m/s.
export function classifyShot({ thetaDeg = 0, loft = false, defend = false, ballY = 0.8, ballX = 0, spin = false,
  pitchLen = null, aim = 0, t = 0, ballSpeed = 24, legacy = false }) {
  if (defend) return 'defence';
  const dir = aim !== 0 ? Math.sign(aim) : thetaDeg >= 14 ? 1 : thetaDeg <= -14 ? -1 : 0;
  const short = pitchLen == null ? ballY > 1.05 : pitchLen >= SHORT_PITCH;
  const lateAt = legacy ? 0.35 : LATE_CUT_AT;
  const cutFrom = CUT_FROM - 0.15 * aim;
  const outsideOff = ballX > cutFrom;
  const low = ballY < 0.55;
  if (short && ballY > 0.4) {
    // off side asked for: cut family (even at a ball on the body); leg side asked for: pull or hook;
    // straight: the ball decides, as before (outside off is cut, at the body is pulled)
    if (dir > 0 || (dir === 0 && outsideOff)) return loft ? 'upperCut' : t > lateAt ? 'lateCut' : 'cut';
    return loft && ballSpeed >= 26 ? 'hook' : 'pull';
  }
  // v8.23: a full or good-length ball wide outside off is driven square on the front foot; only a back-of-a-length ball is cut
  const wideFull = !legacy && !short && !loft && ballX > WIDE_CUT && ballY >= 0.5 && pitchLen != null && pitchLen < PUNCH_FROM;
  if (dir === 0 && !short && ballX > WIDE_CUT && ballY >= 0.5 && !loft) return wideFull ? 'squareDrive' : t > lateAt ? 'lateCut' : 'cut'; // a wide ball outside off
  if (!legacy && !short && loft && dir === 0 && pitchLen != null && pitchLen < SCOOP_LEN && ballSpeed >= SCOOP_SPEED) return 'scoop';
  if (dir > 0) {
    // reverse sweep needs a spinner, a low ball and a ball that is in line (not one to cut or drive on the off side)
    if (spin && low && !loft && !outsideOff) return 'reverseSweep';
    if (!loft && ballX > WIDE_CUT && ballY >= 0.5) return wideFull ? 'squareDrive' : t > lateAt ? 'lateCut' : 'cut';
    if (!legacy && !loft && !short && pitchLen != null && pitchLen >= PUNCH_FROM) return 'punch';
    return loft ? 'lofted' : 'cover';
  }
  if (dir < 0) {
    if (spin && low && !loft) return 'sweep';
    if (loft) return 'slog';
    if (!legacy && t > GLANCE_AT && (ballX < 0.3 || ballY < 0.5)) return 'glance'; // a late glance to fine leg
    return ballX < 0.3 || ballY < 0.5 ? 'flick' : 'onDrive'; // on the pads or low: flick; otherwise drive to the on side
  }
  if (!legacy && !loft && !short && pitchLen != null && pitchLen >= PUNCH_FROM) return 'punch'; // back-of-a-length ball: back-foot punch
  return loft ? 'lofted' : 'drive'; // straight
}
