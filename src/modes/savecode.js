// v8.19: the save as a text code, to move it to another browser or keep it safe. Pure.
// The code holds the series, the tournament (setup, seed and your results; the rest is rebuilt), the win/loss record and the challenge progress; settings are not in it.
// Format: AC1.<base64 of the JSON>.<checksum>. The checksum catches a code that lost or gained characters on the way.
import { normalizeRecord } from '../match/match.js';
import { PROGRESS_KEY, loadProgress } from './challenges.js';
import { normalizeSeries } from './series.js';
import { normalizeTournament, toSaved } from './tournament.js';

const PREFIX = 'AC1';

// FNV-1a
function checksum(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
}

export function makeSaveCode({ record, progress, series, tournament }) {
  const { newBest, ...rec } = record || {};
  const bytes = new TextEncoder().encode(JSON.stringify({ record: rec, progress: progress || {}, series: series || null, tournament: tournament ? toSaved(tournament) : null }));
  const body = btoa(String.fromCharCode(...bytes));
  return `${PREFIX}.${body}.${checksum(body)}`;
}

/** { ok: true, data: { record, progress, series, tournament } } or { ok: false, error }. Never throws. */
export function readSaveCode(text) {
  const parts = String(text || '').replace(/\s+/g, '').split('.'); // mail and chat programs wrap long lines
  const broken = { ok: false, error: 'The code is incomplete or changed. Copy all of it again.' };
  if (parts[0] !== PREFIX) return { ok: false, error: 'This is not a save code.' };
  if (parts.length !== 3) return broken; // cut short: the checksum is missing
  const [, body, sum] = parts;
  if (checksum(body) !== sum) return broken;
  try {
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0))));
    if (!raw || typeof raw.record !== 'object') return broken;
    const progress = loadProgress({ getItem: (k) => (k === PROGRESS_KEY ? JSON.stringify(raw.progress || {}) : null) });
    return { ok: true, data: { record: normalizeRecord(raw.record), progress, series: normalizeSeries(raw.series), tournament: normalizeTournament(raw.tournament) } };
  } catch { return broken; }
}

/** One line on what a save holds, for the confirmation before an import replaces it. */
export function saveSummary({ record, progress, series, tournament }) {
  const r = normalizeRecord(record);
  const passed = Object.values(progress || {}).filter((e) => e.passed).length;
  const s = series ? `${series.user} v ${series.opp}, best of ${series.length}, ${series.matches.length} played` : 'no series';
  const tn = tournament ? ` · ${tournament.name}, ${tournament.userResults.length} played` : '';
  return `P${r.played} W${r.won} L${r.lost} T${r.tied} · ${passed} challenge${passed === 1 ? '' : 's'} passed · ${s}${tn}`;
}
