// v8.1, pure: what the bowler is told about a delivery, and what he is told about the batter before it.
// Nothing here draws a random number or touches the sim; it only reads numbers the game already has.
import { lengthBand, BAND_LABEL } from '../batting/batting.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ballQuality (src/match/pressure.js, 0..1) into a word and a tone for the feedback line.
export const RATINGS = [
  [0.78, 'Excellent ball', 'great'],
  [0.64, 'Good ball', 'good'],
  [0.5, 'Decent ball', ''],
  [0.38, 'Loose ball', 'bad'],
  [0, 'Gift ball', 'bad'],
];
export function ratingOf(q) {
  const v = Number.isFinite(q) ? q : 0.5;
  for (const [min, label, tone] of RATINGS) if (v >= min) return { label, tone };
  return { label: 'Gift ball', tone: 'bad' };
}

const lineWord = (x) => (x == null ? '' : x < -0.45 ? 'the pads' : x < -0.1 ? 'leg stump' : x < 0.12 ? 'middle stump' : x < 0.4 ? 'off stump' : x < 0.9 ? 'outside off' : 'wide outside off');

/**
 * One line for the ball just bowled. `quality` from ballQuality; `len` the pitch length (m); `x` where it arrived across the
 * stumps; `move` 0..1; `grade` the release grade; `landing` from pitchReport ({ label, tone, dist }); `name` the delivery.
 * Returns { label, tone, why }: `label` is the verdict, `why` the reasons, most useful first.
 */
export function deliveryRating({ quality, len = null, x = null, move = 0, grade = null, landing = null, name = '', wide = false, noBall = false, notes = [] } = {}) {
  if (noBall) return { label: 'No ball', tone: 'bad', why: 'you overstepped: release earlier on the meter' };
  if (wide) return { label: 'Wide', tone: 'bad', why: 'too far down the leg side or outside off: aim nearer the stumps' };
  const r = ratingOf(quality);
  const band = lengthBand(len);
  const why = [];
  if (band) why.push(`${BAND_LABEL[band].replace(/^an? /, '')} on ${lineWord(x)}`.replace(/^./, (c) => c.toUpperCase()));
  if (move >= 0.45) why.push('it moved a lot');
  else if (move >= 0.2) why.push('some movement');
  if (landing) why.push(landing.label === 'On target' ? 'on target' : landing.label.toLowerCase());
  for (const n of notes) if (n) why.push(n); // v8.1.1: the set-up and the conditions
  if (r.tone === 'bad' && band) {
    const tip = band === 'full' || band === 'yorker' ? 'a half-volley is there to hit' : band === 'short' ? 'sat up to be pulled' : (x != null && Math.abs(x - 0.18) > 0.7 ? 'too far from the stumps' : 'nothing to trouble him');
    why.push(tip);
  } else if (grade === 'poor' && r.tone !== 'great' && r.tone !== 'good') why.push('a rushed release');
  return { label: r.label, tone: r.tone, why: why.join(' · ') };
}

// ---------------------------------------------------------------- batter weaknesses
const NOTES = {
  front: ['weak on the front foot: pitch it up', 'strong on the front foot'],
  back: ['uneasy on the back foot: bowl short', 'strong off the back foot'],
  pace: ['struggles against pace', 'strong against pace'],
  spin: ['struggles against spin', 'strong against spin'],
};
/**
 * A hint about the batter at the crease, from his strengths (src/batting/batting.js, each -1..1). Only the clearest one is reported:
 * the weakest area when it is below -0.3 (`kind` 'weak'), else the strongest when it is above 0.5 (`kind` 'strong'), else null.
 * `spin` says what the user is bowling, so a hint about the other kind of bowling is not shown.
 */
export function batterHint(strengths, { spin = false } = {}) {
  if (!strengths) return null;
  const keys = ['front', 'back', spin ? 'spin' : 'pace'];
  let weak = null, strong = null;
  for (const k of keys) {
    const v = strengths[k];
    if (v == null) continue;
    if (!weak || v < weak.v) weak = { k, v };
    if (!strong || v > strong.v) strong = { k, v };
  }
  if (weak && weak.v <= -0.3) return { kind: 'weak', area: weak.k, text: NOTES[weak.k][0] };
  if (strong && strong.v >= 0.5) return { kind: 'strong', area: strong.k, text: NOTES[strong.k][1] };
  return null;
}
