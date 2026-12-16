// v8.8, pure: filters for the ground picker. Chips combine with the search box (all must match).
import { venueTags, matchesQuery } from './venuecard.js';
import { continentOf } from '../stadium/venues.js';

export const PITCH_FILTERS = ['any', 'pace', 'spin', 'swing', 'balanced'];
export const PITCH_LABEL = { any: 'Any pitch', pace: 'Pace & bounce', spin: 'Spin', swing: 'Swing', balanced: 'Balanced' };
export const TIME_FILTERS = ['any', 'day', 'dusk', 'night'];
export const TIME_LABEL = { any: 'Any time', day: 'Day', dusk: 'Dusk', night: 'Night' };

export const normalizePitch = (v) => (PITCH_FILTERS.includes(v) ? v : 'any');
export const normalizeTime = (v) => (TIME_FILTERS.includes(v) ? v : 'any');

const TAG_OF = { pace: 'Pace & bounce', spin: 'Spin', swing: 'Swing', balanced: 'Balanced' };

/** Venues matching the search text, the pitch chip, the usual-time chip and an optional continent label. */
export function filterVenues(venues, { q = '', pitch = 'any', time = 'any', continent = 'any' } = {}) {
  const p = normalizePitch(pitch), t = normalizeTime(time);
  return venues.filter((v) => {
    const cont = continentOf(v);
    if (!matchesQuery({ ...v, continent: cont }, q)) return false;
    if (p !== 'any' && !venueTags(v).includes(TAG_OF[p])) return false;
    if (t !== 'any' && (v.defaultTime || 'day') !== t) return false;
    if (continent !== 'any' && cont !== continent) return false;
    return true;
  });
}
