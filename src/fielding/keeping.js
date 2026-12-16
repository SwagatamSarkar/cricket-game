// v8.2: where the wicketkeeper stands, and what it changes. Pure: no randomness.
// He stands up to the stumps to spin and to medium pace, back to quick bowling and in the last overs (boundary riders, a
// slog), and a little deeper to the very quick. Standing up makes a stumping possible and takes more byes on a bad line;
// standing back means a stumping is rarely on and an edge has more time to carry to him.
import { BAT_Z } from '../ball/physics.js';

export const KEEPER_UP_Z = BAT_Z + 1.5;
export const MEDIUM_PACE = 24;   // m/s: a pace bowler at or under this is a medium-pacer and the keeper stands up to him
export const QUICK_PACE = 27.5;  // at or over this he stands deeper

/** 'up' or 'back'. `speed` is the bowler's stock pace; `preset` the field in use. */
export function keeperStance({ kind = 'pace', speed = 25, preset = 'balanced' } = {}) {
  if (kind === 'spin') return 'up';
  if (preset === 'death' || preset === 'defensive') return 'back';
  return speed <= MEDIUM_PACE ? 'up' : 'back';
}

/** The keeper's z for a stance; `backZ` is the preset's own standing-back spot. */
export function keeperZ(stance, { speed = 25, backZ = BAT_Z + 9 } = {}) {
  if (stance === 'up') return KEEPER_UP_Z;
  return speed >= QUICK_PACE ? Math.max(backZ, BAT_Z + 10.5) : backZ;
}

/** Slips and a gully stand where the keeper does: when he is up they come in with him (those beyond 4 m behind the stumps). */
export function pullInSlip(z, stance, backZ = BAT_Z + 9) {
  if (stance !== 'up' || z <= BAT_Z + 4) return z;
  return z - (backZ - KEEPER_UP_Z) * 0.55;
}

/** A stumping needs him close: standing back, the chance is halved. */
export const stumpFactor = (stance) => (stance === 'up' ? 1 : 0.5);
/** Byes: up to the stumps there is less time to react to a bad line; back, more. */
export const byeFactor = (stance) => (stance === 'up' ? 1.25 : 0.85);
