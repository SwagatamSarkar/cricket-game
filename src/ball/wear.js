// v8.6, pure: pitch wear. The pitch breaks up as a match goes on, so the ball turns more, comes up a little lower and less evenly, and seam
// and pace off the pitch fade. No randomness (the unevenness is a hash of the ball number), no rendering, nothing from the game.
//
// A `level` 0..1 comes from how much of the match has been bowled (balls bowled on the pitch over both innings' balls), eased in
// (p^1.3) so the first overs barely change, times a rate from the ground (a turning pitch wears faster) and the weather (rain slows
// it, a hot clear day speeds it). Full wear moves turn up by WEAR_TURN (20%, the same size as one ground's whole turn range) and the
// rest by a few percent, on top of what src/ball/conditions.js already gives the ground and weather.
import { venueById } from '../stadium/venues.js';

export const WEAR_TURN = 0.2;     // turn at full wear: +20%
export const WEAR_BOUNCE = 0.08;  // bounce at full wear: -8%
export const WEAR_UNEVEN = 0.16;  // bounce unevenness at full wear: +-8% ball to ball
export const WEAR_SEAM = 0.1;     // seam movement at full wear: -10%
export const WEAR_PACE = 0.04;    // pace kept off the pitch at full wear: -4% (and PACE_SHARE of that reaches the ball)
export const TURN_CEIL = 1.4;     // turn never goes past this, whatever the ground

const WEATHER_RATE = { clear: 1.1, overcast: 0.95, 'light-rain': 0.7, fog: 0.9 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How fast this ground and weather wear a pitch: about 0.7 (a green pitch in rain) to 1.4 (a dry turner on a hot day). */
export const WEAR_SETTINGS = ['off', 'on'];
export const WEAR_LABEL = { off: 'Off', on: 'On' };
export const normalizeWear = (v) => (v === 'on' ? 'on' : 'off'); // v8.15: off unless chosen

export function wearRate(venue, weatherId = 'clear') {
  const v = typeof venue === 'string' ? venueById(venue) : venue;
  const turn = v && v.conditions && Number.isFinite(v.conditions.turn) ? clamp(v.conditions.turn, 0, 1) : 0.5;
  return (0.75 + 0.5 * turn) * (WEATHER_RATE[weatherId] ?? 1);
}

/** Wear 0..1 after `balls` of a match of `totalBalls` (both innings), at `rate` (see wearRate). */
export function wearLevel(balls, totalBalls, rate = 1) {
  if (!(totalBalls > 0) || !(balls > 0)) return 0;
  return clamp(Math.pow(clamp(balls / totalBalls, 0, 1), 1.3) * rate, 0, 1);
}

/** A repeatable number in [0, 1) from a ball number (integer hash, no random stream). */
export function jitterOf(n) {
  let x = Math.imul((n | 0) + 1, 2654435761) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** The condition multipliers (src/ball/conditions.js shape) with wear applied for this delivery. `ballNo` picks the bounce unevenness. */
export function applyWear(m, level, ballNo = 0) {
  if (!m || !(level > 0)) return m;
  const uneven = (jitterOf(ballNo) - 0.5) * WEAR_UNEVEN * level;
  return {
    ...m,
    turn: Math.min(TURN_CEIL, m.turn * (1 + WEAR_TURN * level)),
    seam: m.seam * (1 - WEAR_SEAM * level),
    bounce: m.bounce * (1 - WEAR_BOUNCE * level + uneven),
    pace: m.pace * (1 - WEAR_PACE * level),
  };
}

/** A short word for the card and the bowling panel. */
export function wearWord(level) {
  if (level < 0.12) return 'fresh';
  if (level < 0.4) return 'slightly worn';
  if (level < 0.7) return 'wearing';
  return 'worn and breaking up';
}

/** Ground card tag: only a ground that wears clearly faster or slower than usual gets one. */
export function wearTag(venue, weatherId = 'clear') {
  const r = wearRate(venue, weatherId);
  if (r >= 1.2) return 'Wears fast';
  if (r <= 0.85) return 'Wears slowly';
  return null;
}

/** The turn gain in percent at this level (what a spinner would feel), for the break card. */
export const turnGainPct = (level) => Math.round(WEAR_TURN * level * 100);
