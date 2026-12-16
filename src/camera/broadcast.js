// v7.4, pure: the Broadcast camera. Classic is the old view from behind the batter. Broadcast is the TV view from behind the
// bowler's arm, high and wide, which follows a hit for a moment and then CUTS to a wide shot of the field.
//
// Because Broadcast looks down the pitch from the other end, screen-left is world +x. `mirrorsKeys` says when the A/D keys
// must be swapped so "left" still means left on screen. That choice changes the simulation, so the game logs it (see main.js).
import { BAT_Z, BOWL_Z } from '../ball/physics.js';

export const CAMERAS = ['classic', 'broadcast'];
export const CAMERA_LABEL = { classic: 'Classic', broadcast: 'Broadcast' };
export const normalizeCamera = (v) => (CAMERAS.includes(v) ? v : 'classic');
export const nextCamera = (v) => CAMERAS[(CAMERAS.indexOf(normalizeCamera(v)) + 1) % CAMERAS.length];
export const mirrorsKeys = (cam) => normalizeCamera(cam) === 'broadcast';

/** Timing window multiplier for the user batting from Broadcast: the ball travels away from the camera, so depth is harder to read. */
export const BROADCAST_WINDOW = 1.12;
export const windowFor = (cam) => (normalizeCamera(cam) === 'broadcast' ? BROADCAST_WINDOW : 1);

// The batting view works like a TV operator: during the run-up the lens is wide enough to hold the bowler's whole run-up
// ('run'), then, as the ball is bowled, it pans and zooms in on the batter ('ball'). The camera itself does not move.
export const BROADCAST_HFOV = 34;   // 'ball' framing: a long lens, the batter is big enough to read
export const RUNUP_HFOV = 46;       // 'run' framing: wide enough for the bowler's run-up and the stumps
export const BOWLER_HFOV = 44;    // v7.7: pulled back and narrower (was 52 from 12 m behind), the bowler was too close and too big
export const broadcastHfov = (role, phase = 'ball') => (role === 'bowl' ? BOWLER_HFOV : phase === 'run' ? RUNUP_HFOV : BROADCAST_HFOV);
export const WIDE_HFOV = 62;
export const CUT_DELAY = 0.45;      // seconds after the bat meets the ball before the cut to the wide shot

/** Where the delivery is: 'run' until the ball is bowled, then 'ball'. */
export const phaseFor = (state) => (state === 'runup' || state === 'pick' || state === 'aim' || state === 'ready' ? 'run' : 'ball');

/** Home position and look point. 'bat' = you are batting (high and wide); 'bowl' = you are bowling (bowler's eye). */
export function broadcastHome(role = 'bat', phase = 'ball') {
  if (role === 'bowl') return { pos: [0, 10, BOWL_Z - 30], look: [0, 0.8, BAT_Z - 2] }; // v8.7.2: the same height and distance as the batting view (was 8.5 / 28)
  const pos = [0, 10, BOWL_Z - 30];
  return phase === 'run' ? { pos, look: [0, 0, -2] } : { pos, look: [0, 1.2, BAT_Z - 1] };
}

/** Which shot Broadcast shows: 'home' before the hit and briefly after, then 'wide'. */
export function broadcastShot({ hit, since }) {
  return hit && since >= CUT_DELAY ? 'wide' : 'home';
}

const len = (x, z) => Math.hypot(x, z) || 1;
/**
 * The wide shot after a hit: from the far side of the ball's flight, high enough to see the fielders, looking at the ball.
 * Straight hits (toward the bowler's end) are seen from behind the batter; leg and off side shots from the opposite wing.
 */
export function wideShot({ ballX = 0, ballZ = 0 } = {}) {
  const dx = ballX, dz = ballZ - BAT_Z;               // direction the ball has gone from the batter
  const d = len(dx, dz);
  const back = 24;
  const px = clamp(-dx / d * back * 0.8 + ballX * 0.15, -40, 40);
  const pz = clamp(BAT_Z + -dz / d * back + (dz / d) * 0 , -44, 44);
  return { pos: [px, 13 + Math.min(8, Math.hypot(ballX, ballZ) * 0.1), pz], look: [ballX, 0.8, ballZ] };
}

export const SIX_HFOV = 72;
/**
 * v8.7.2: the wide shot for a ball that will clear the rope. Same side as wideShot but higher and further back, and it looks
 * ahead of the ball toward where it lands (not at the ball itself), so the rope and the crowd stay in frame and the ball is
 * not a dot against the sky.
 */
export function sixShot({ ballX = 0, ballY = 0, ballZ = 0, landX = ballX, landZ = ballZ } = {}) {
  const w = wideShot({ ballX: landX, ballZ: landZ });
  const k = 0.55;
  return {
    pos: [w.pos[0], w.pos[1] + 7, w.pos[2]],
    look: [ballX + (landX - ballX) * k, Math.max(1.5, Math.min(5, ballY * 0.15)), ballZ + (landZ - ballZ) * k],
  };
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/** Vertical field of view for a horizontal one. Unlike Classic's fovForAspect it is not clamped to 36 degrees: Broadcast needs a long lens. */
export function lensFov(aspect, hfov) {
  const a = Number.isFinite(aspect) && aspect > 0.1 ? aspect : 16 / 9;
  return Math.max(10, Math.min(62, (2 * Math.atan(Math.tan((hfov * Math.PI / 180) / 2) / a)) * 180 / Math.PI));
}
