// v8.1.1, pure: what a ground's pitch character and the weather do to the ball. No randomness and no rendering.
//
// A venue's `conditions` (src/stadium/venues.js: pace, bounce, swing, turn, each 0..1 with 0.5 neutral) and the weather's `effects`
// (src/weather/weather.js) become multipliers around 1. Together they never move anything by more than CAP (20%), and a venue alone
// reaches that only at the extremes (0 or 1), so most grounds sit well inside it.
//   swing  scales the sideways acceleration of a swing bowler's ball in the air
//   seam   scales the sideways kick of a seam ball or cutter off the pitch (follows the venue's pace and swing)
//   turn   scales a spinner's turn
//   bounce scales how high the ball comes up after the pitch (PITCH_BOUNCE_VY)
//   pace   scales the speed it keeps off the pitch, but only a quarter as much (about 5% at the extreme): speed was never tuned to this
import { venueById } from '../stadium/venues.js';
import { WEATHER } from '../weather/weather.js';
import { wearTag } from './wear.js';

export const CAP = 0.2;
export const PACE_SHARE = 0.25;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const around = (c) => 1 + (clamp(c ?? 0.5, 0, 1) - 0.5) * 2 * CAP;   // 0 -> 0.8, 0.5 -> 1, 1 -> 1.2

export const NEUTRAL = Object.freeze({ swing: 1, seam: 1, turn: 1, bounce: 1, pace: 1 });

/** The multipliers for a venue (object or id) in a weather. Anything unknown is neutral. */
export function conditionMuls(venue, weatherId = 'clear') {
  const v = typeof venue === 'string' ? venueById(venue) : venue;
  if (!v || !v.conditions) return { ...NEUTRAL };
  const c = v.conditions, w = (WEATHER[weatherId] && WEATHER[weatherId].effects) || {};
  const fin = (base, key) => clamp(base + (w[key] || 0), 1 - CAP, 1 + CAP);
  return {
    swing: fin(around(c.swing), 'swing'),
    seam: fin((around(c.pace) + around(c.swing)) / 2, 'seam'),
    turn: fin(around(c.turn), 'turn'),
    bounce: fin(around(c.bounce), 'bounce'),
    pace: fin(around(c.pace), 'pace'),
  };
}

/** What stepBall and makeDelivery use: the bounce and the pace kept off the pitch, as the factors replacing the constants. */
export function bounceFactors(m, { vy = 0.55, vz = 0.78 } = {}) {
  return { bvy: vy * (m ? m.bounce : 1), bvz: vz * (1 + ((m ? m.pace : 1) - 1) * PACE_SHARE) };
}

/** Apply the movement multipliers to a chosen variation. `kind` is 'pace' or 'spin'. Returns a new object. */
export function applyConditions(variation, kind, m) {
  if (!m || !variation) return variation;
  return {
    ...variation,
    swing: (variation.swing || 0) * m.swing,
    turn: (variation.turn || 0) * (kind === 'spin' ? m.turn : m.seam),
  };
}

export const pct = (mul) => Math.round((mul - 1) * 100);
const signed = (n) => (n > 0 ? `+${n}%` : `${n}%`);

/** Tags for the ground card and the intro: only the conditions that matter (6% or more either way). */
export function conditionTags(venue, weatherId = 'clear') {
  const m = conditionMuls(venue, weatherId), out = [];
  for (const [k, label] of [['swing', 'Swing'], ['seam', 'Seam'], ['turn', 'Turn'], ['bounce', 'Bounce']]) {
    const p = pct(m[k]);
    if (Math.abs(p) >= 6) out.push(`${label} ${signed(p)}`);
  }
  const wt = wearTag(venue, weatherId); // v8.6: how fast the pitch breaks up
  if (wt) out.push(wt);
  return out;
}

/** Which multiplier a delivery depends on, and its name. */
export function moveKey(kind, { swing = 0, turn = 0 } = {}) {
  if (kind === 'spin') return 'turn';
  return Math.abs(swing) >= Math.abs(turn) && swing ? 'swing' : 'seam';
}

/**
 * A short reason for the delivery line when the conditions changed a ball that moved: `move` is 0..1 (src/main.js moveNow).
 * Returns { text, good } or null. `good` is true when they helped the bowler.
 */
export function conditionNote(m, { kind = 'pace', swing = 0, turn = 0, move = 0 } = {}) {
  if (!m || move < 0.2) return null;
  const key = moveKey(kind, { swing, turn }), p = pct(m[key]);
  const word = key === 'turn' ? 'turn' : key === 'swing' ? 'swing' : 'seam movement';
  if (p >= 7) return { text: `the conditions helped the ${word}`, good: true };
  if (p <= -7) return { text: `the pitch held the ${word} back`, good: false };
  return null;
}

/** One line for the bowling panel: the weather, then the conditions that matter for this bowler. */
export function conditionLine(venue, weatherId, kind = 'pace') {
  const m = conditionMuls(venue, weatherId);
  const keys = kind === 'spin' ? ['turn', 'bounce'] : ['swing', 'seam', 'bounce'];
  const parts = keys.map((k) => [k, pct(m[k])]).filter(([, p]) => Math.abs(p) >= 6).map(([k, p]) => `${k[0].toUpperCase()}${k.slice(1)} ${signed(p)}`);
  const wl = WEATHER[weatherId] && weatherId !== 'clear' ? WEATHER[weatherId].label : '';
  return [wl, ...parts].filter(Boolean).join(' · ');
}
