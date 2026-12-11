// v6.1, pure: the on-pitch aids.
//
// Batting: where and when the ball will bounce, and how a ring on the pitch fades in and shrinks toward it.
// Bowling: how far your delivery may stray from the target (the spread ring) and, after the ball pitches,
// how far it landed from where you aimed (the pitch map).
// One shared setting (Auto / On / Off, Auto = Easy only) switches all of these on.
// No rendering and no globals.
import { stepBall, BAT_Z } from './physics.js';
import { difficultyOf, LINE_X, LENGTH_RANGE } from './match.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------- setting
export const MARKER_SETTINGS = ['auto', 'on', 'off'];
export const MARKER_LABEL = { auto: 'Auto', on: 'On', off: 'Off' };
export const normalizeMarker = (v) => (MARKER_SETTINGS.includes(v) ? v : 'auto');
// Auto means Easy only.
export const markerEnabled = (setting, difficulty) => {
  const s = normalizeMarker(setting);
  return s === 'on' || (s === 'auto' && difficulty === 'easy');
};

// ---------------------------------------------------------------- batting: the landing marker
export const MARKER_LEAD = 1.5; // seconds before the bounce that the ring starts to appear

// Where (x, z) and when (seconds after release) a delivery first bounces. `delivery` is the result of
// makeDelivery. Uses the same stepper and bounce rule as the game, so it includes swing, seam and pace.
export function predictBounce(delivery, dt = 1 / 240) {
  const [x, y, z] = delivery.pos;
  const [vx, vy, vz] = delivery.vel;
  const b = { x, y, z, vx, vy, vz, bounces: 0, onPitch: true, ax: delivery.ax || 0, turn: delivery.turn || 0, pitchX: delivery.pitchX, bvy: delivery.bvy, bvz: delivery.bvz };
  let t = 0;
  for (let i = 0; i < 3 / dt; i++) {
    const hit = stepBall(b, dt);
    t += dt;
    if (hit) return { x: b.x, z: b.z, t, length: BAT_Z - b.z };
    if (b.z > BAT_Z + 2) break;
  }
  return null; // never bounced on the way to the batter (should not happen for makeDelivery)
}

// Ring state for `tToBounce` seconds before the bounce. Hidden before the lead time and from the bounce on.
// Returns { visible, alpha, scale }: scale shrinks from `from` to `to` as the ball nears the landing point.
export function markerFade(tToBounce, { lead = MARKER_LEAD, fadeIn = 0.3, from = 1.7, to = 0.35 } = {}) {
  if (!Number.isFinite(tToBounce) || tToBounce <= 0 || tToBounce > lead) return { visible: false, alpha: 0, scale: from };
  const p = clamp(1 - tToBounce / lead, 0, 1);
  const e = 1 - (1 - p) * (1 - p); // ease out: closes in quickly, then settles on the spot
  return { visible: true, alpha: clamp((lead - tToBounce) / fadeIn, 0, 1), scale: from + (to - from) * e };
}

// Seconds from now until the bounce. During the run-up the ball has not left the hand yet.
export function timeToBounce({ state, stateTime = 0, runupTime = 1, releaseT = 0, bounceT, bounces = 0 }) {
  if (!Number.isFinite(bounceT)) return -1;
  if (state === 'runup') return Math.max(0, runupTime - stateTime) + bounceT;
  if (state === 'bowling' && bounces === 0) return bounceT - releaseT;
  return -1;
}

// ---------------------------------------------------------------- bowling: the spread ring
// Half-extent (metres) of where your delivery can land around the aimed point, from the same numbers
// userDelivery uses: line error +-wx; length error +-wz on top of the chosen length band's own half-width.
// errMul comes from the release grade and pace. Wides are not part of the ring.
export function bowlSpread({ profile = {}, difficulty = 'medium', errMul = 1, length = 'good' } = {}) {
  const d = difficultyOf(difficulty).bowlError * errMul;
  const spread = profile.lineSpread ?? 1;
  const f = clamp(spread / 1.6, 0.3, 1);
  const [lo, hi] = LENGTH_RANGE[length] || LENGTH_RANGE.good;
  return { wx: 0.45 * spread * d, wz: (hi - lo) / 2 + 1.0 * f * d };
}

// The aimed point on the pitch (x, z) for a line and length choice (the centre of the length band).
export function aimPoint(line, length) {
  const [lo, hi] = LENGTH_RANGE[length] || LENGTH_RANGE.good;
  return { x: LINE_X[line] ?? 0, z: BAT_Z - (lo + hi) / 2 };
}

// ---------------------------------------------------------------- bowling: the pitch map
const m1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

// How far the ball pitched from where you aimed. +x is the off side; a larger z is fuller (closer to the batter).
// Returns { dx, dz, dist, tone, label }.
export function pitchReport({ target, pitched }) {
  const dx = pitched.x - target.x, dz = pitched.z - target.z;
  const dist = Math.hypot(dx, dz);
  const tone = dist < 0.5 ? 'great' : dist < 1.0 ? 'good' : dist < 1.8 ? '' : 'bad';
  if (dist < 0.3) return { dx, dz, dist, tone, label: 'On target' };
  const parts = [];
  if (Math.abs(dz) >= 0.25) parts.push(`${m1(Math.abs(dz))} m ${dz > 0 ? 'fuller' : 'shorter'}`);
  if (Math.abs(dx) >= 0.15) parts.push(`${m1(Math.abs(dx))} m ${dx > 0 ? 'off side' : 'leg side'}`);
  return { dx, dz, dist, tone, label: `Pitched ${parts.join(', ') || m1(dist) + ' m off'}` };
}
