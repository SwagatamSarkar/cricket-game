// v8.16, pure, display only: which shots suited a ball, shown after a poor hit or a miss.
// Each suggestion is what the keys really play, because it comes from the same `classifyShot` the swing uses.
import { classifyShot, SHOT_LABEL, WIDE_CUT } from './shots.js';
import { baseFit, footOf, lengthBand } from './batting.js';

export const OUTSIDE_OFF = 0.85;  // ball line relative to the batter (+ = off side), as in shots.js: off stump
export const AT_PADS = 0.3;       // and just outside leg stump
export const GOOD_ENOUGH = 0.2;   // footwork fit below this is not worth attacking

/**
 * `pitchLen` metres from the stumps (null = full toss: no advice), `ballY` height at the bat, `ballX` line relative to the
 * batter, `spin` facing a spinner. Returns a list of { kind: 'shot'|'defend'|'leave'|'step', type?, aim? }.
 */
export function suitedShots({ pitchLen = null, ballY = 0.8, ballX = 0, spin = false } = {}) {
  const band = lengthBand(pitchLen);
  if (!band) return [];
  const aim = ballX > OUTSIDE_OFF ? 1 : ballX < AT_PADS ? -1 : 0;
  const type = classifyShot({ aim, ballY, ballX, spin, pitchLen });
  const fit = baseFit({ foot: footOf({ type, band }), band, type, spin });
  const out = [fit >= GOOD_ENOUGH ? { kind: 'shot', type, aim } : { kind: ballX > WIDE_CUT ? 'leave' : 'defend' }];
  if (spin && (band === 'full' || band === 'good') && ballX <= WIDE_CUT) out.push({ kind: 'step' });
  return out;
}

// `hand` +1 right-handed (D is the off side), -1 left-handed (mirrored).
export function suitedText(list, hand = 1) {
  if (!list.length) return '';
  const word = (s) => {
    if (s.kind === 'leave') return 'leave it alone';
    if (s.kind === 'defend') return 'defend (S)';
    if (s.kind === 'step') return 'step down (Shift)';
    const key = s.aim === 0 ? 'no A/D' : s.aim * hand > 0 ? 'D' : 'A';
    return `${SHOT_LABEL[s.type].toLowerCase()} (${key})`;
  };
  return `Suited: ${list.map(word).join(' or ')}`;
}
