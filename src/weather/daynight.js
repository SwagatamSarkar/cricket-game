// v8.10, pure: a light that changes during a match (20 overs only). A match that starts by day goes through dusk into night; one that
// starts at dusk goes into night. Progress is the share of all the match's balls already bowled. Look only: nothing here touches the sim.

export const FADE_OVERS = 20;
// [progress, time name]: the look holds at a key and eases to the next one. Day-night keeps full daylight through most of the first
// innings, is at dusk around the break, and is under the floodlights for the chase.
export const FADE_KEYS = {
  day: [[0, 'day'], [0.28, 'day'], [0.55, 'dusk'], [0.85, 'night'], [1, 'night']],
  dusk: [[0, 'dusk'], [0.3, 'dusk'], [0.75, 'night'], [1, 'night']],
};

/** Can this setup change light? Only 20-over matches that do not start at night. */
export const canFade = (overs, time) => overs === FADE_OVERS && (time === 'day' || time === 'dusk');
export const normalizeFade = (v) => (v === true || v === 'on' ? 'on' : 'off');

/** { a, b, t }: the two time names to blend and how far from a to b, for a start time and a progress 0..1. */
export function fadeAt(start, progress) {
  const keys = FADE_KEYS[start];
  if (!keys) return { a: start, b: start, t: 0 };
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  for (let i = 0; i < keys.length - 1; i++) {
    const [p0, n0] = keys[i], [p1, n1] = keys[i + 1];
    if (p <= p1) { const u = p1 > p0 ? (p - p0) / (p1 - p0) : 0; return { a: n0, b: n1, t: n0 === n1 ? 0 : u * u * (3 - 2 * u) }; }
  }
  const last = keys[keys.length - 1][1];
  return { a: last, b: last, t: 0 };
}

const COLOR_KEYS = ['skyTop', 'skyHorizon', 'fog', 'hemiSky', 'hemiGround', 'sunColor', 'warm'];
const lerp = (a, b, t) => a + (b - a) * t;
export function mixHex(a, b, t) {
  const ch = (h, s) => (h >> s) & 255;
  const c = (s) => Math.round(lerp(ch(a, s), ch(b, s), t));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/** Blend two TIMES entries (src/stadium/stadium.js): numbers ease, colours (COLOR_KEYS) mix per channel, `sunPos` mixes per axis. Returns a new object. */
export function blendTimes(A, B, t) {
  if (t <= 0) return { ...A };
  if (t >= 1) return { ...B };
  const out = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k], b = B[k];
    if (a === undefined || b === undefined) { out[k] = a === undefined ? b : a; if (k === 'floodK') out[k] = lerp(a ?? 1.1, b ?? 1.1, t); continue; }
    if (COLOR_KEYS.includes(k)) out[k] = mixHex(a, b, t);
    else if (Array.isArray(a)) out[k] = a.map((v, i) => lerp(v, b[i], t));
    else if (typeof a === 'number') out[k] = lerp(a, b, t);
    else out[k] = a;
  }
  return out;
}
