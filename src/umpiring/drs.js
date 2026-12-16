// v8.4, pure: the decision review system (DRS). Ball tracking for LBW, an edge trace for caught-behind, the on-field umpire's
// (fallible) call, the review rules (one per innings per side, kept on umpire's call) and the AI's choice to review.
// No DOM and no three.js. Anything random takes `rnd` (the sim's `rand` in the game), so replays line up.
// x: + = off side, - = leg side, as in src/umpiring/umpire.js. Distances in metres.
import { STUMP_HALF_WIDTH, STUMP_HEIGHT, BALL_R } from '../ball/physics.js';

export const REVIEWS_PER_INNINGS = 1;
export const DRS_SETTINGS = ['on', 'off'];
export const normalizeDrs = (v) => (v === 'off' ? 'off' : 'on');
export const DRS_LABEL = { on: 'On (1 review)', off: 'Off' };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function gauss(rnd) { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

// The leg-side pitching limit the game has always used (src/umpiring/umpire.js): a ball pitched this far outside leg cannot be out lbw.
export const PITCH_LEG_LIMIT = -(STUMP_HALF_WIDTH + 0.1);

/**
 * Ball tracking for an lbw appeal. pitchX: where it pitched; projX / projY: where it was heading at the stumps.
 * Wickets: 'hitting' (centre of the ball inside the stumps), "umpire's call" (centre outside but the ball still clips them),
 * or 'missing'. The impact row is the line the ball was travelling on (this game puts the batter's pads on the stumps' line).
 */
export function trackLbw({ pitchX, projX, projY }) {
  const pitching = pitchX < PITCH_LEG_LIMIT ? 'outside leg' : 'in line';
  const over = Math.hypot(Math.max(0, Math.abs(projX) - STUMP_HALF_WIDTH), Math.max(0, projY - STUMP_HEIGHT));
  const wickets = over === 0 ? 'hitting' : over <= BALL_R ? "umpire's call" : 'missing';
  const impact = Math.abs(projX) <= STUMP_HALF_WIDTH + BALL_R ? 'in line' : projX > 0 ? 'outside off' : 'outside leg';
  const umpiresCall = pitching === 'in line' && wickets === "umpire's call";
  const truthOut = pitching === 'in line' && wickets === 'hitting';
  return { kind: 'lbw', pitching, impact, wickets, umpiresCall, truthOut, pitchX, projX, projY, over };
}

// How well the umpire sees the ball. The standard deviation is in metres; `lean` widens the zone he gives out (a benefit of the doubt).
export const UMPIRE_SIGMA = { x: 0.07, y: 0.06, pitch: 0.08 };
export const UMPIRE_LEAN = 0.1;
/** The on-field lbw call: the track seen through noise. Returns true for out. */
export function umpireLbw({ pitchX, projX, projY }, rnd, { sigma = UMPIRE_SIGMA, lean = UMPIRE_LEAN } = {}) {
  const px = pitchX + gauss(rnd) * sigma.pitch, x = projX + gauss(rnd) * sigma.x, y = projY + gauss(rnd) * sigma.y;
  if (px < PITCH_LEG_LIMIT) return false;
  return Math.abs(x) <= STUMP_HALF_WIDTH + lean && y <= STUMP_HEIGHT + lean;
}

/** Edge trace for a caught-behind appeal: truth is whether the ball hit the bat. */
export function trackEdge({ edge }) {
  return { kind: 'edge', edge: !!edge, truthOut: !!edge, umpiresCall: false };
}
export const EDGE_MISS = 0.08;   // a real edge the umpire does not hear
export const EDGE_FALSE = 0.05;  // a close miss he gives out anyway (only for a swing that passed within FALSE_REACH of the bat)
export const FALSE_REACH = 0.3;
/** The on-field call for a caught-behind. `edge`: did it touch the bat. `close`: for no edge, did it pass near enough to fool him. */
export function umpireEdge({ edge, close = false }, rnd) {
  if (edge) return rnd() >= EDGE_MISS;
  return close && rnd() < EDGE_FALSE;
}

/**
 * What a review does. onFieldOut: the umpire's call. track: from trackLbw / trackEdge.
 * result 'overturned' or 'stands'; keeps: the side keeps its review (it was right, or it was umpire's call); out: the final verdict.
 */
export function reviewResult({ onFieldOut, track }) {
  if (track.umpiresCall) return { result: 'stands', umpiresCall: true, keeps: true, out: onFieldOut };
  const out = !!track.truthOut;
  if (out !== onFieldOut) return { result: 'overturned', umpiresCall: false, keeps: true, out };
  return { result: 'stands', umpiresCall: false, keeps: false, out };
}

/** Reviews left for each side this innings: bat (against a dismissal) and field (against a not-out). */
export const freshReviews = (n = REVIEWS_PER_INNINGS) => ({ bat: n, field: n });

/**
 * Should the user be offered a review on a not-out appeal? Only a pad ball with a hit on the stumps in the picture, so the prompt
 * does not hold up every dot ball. An out is always offered to the batter.
 */
export function offerReview({ onFieldOut, track }) {
  if (onFieldOut) return true;
  if (track.kind === 'edge') return track.edge; // a true nick given not out; a clean miss is never worth a prompt
  return track.pitching === 'in line' && track.over <= 0.45;
}

// How sharp each difficulty's AI is when it decides whether to review (a lower noise is a sharper read) and how brave
export const AI_REVIEW = { easy: { noise: 1.0, thr: 0.3 }, medium: { noise: 0.7, thr: 0.35 }, hard: { noise: 0.5, thr: 0.4 } };
/**
 * Does the AI side review? It cannot see the track, only a noisy read of whether the call is wrong.
 * urgency 0..1 (a late innings, a last wicket, a steep chase) makes it braver. Returns true to review.
 */
export function aiReviews({ onFieldOut, track, left, difficulty = 'medium', urgency = 0 }, rnd) {
  if (!(left > 0)) return false;
  const a = AI_REVIEW[difficulty] || AI_REVIEW.medium;
  const wrong = !!track.truthOut !== onFieldOut;
  const signal = track.umpiresCall ? -0.3 : wrong ? 1 : -1;
  return signal + gauss(rnd) * a.noise > a.thr - 0.4 * clamp(urgency, 0, 1);
}

/**
 * A scrolling edge trace: `n` samples with noise, and a spike at the bat when there is an edge. Seeded by `seed` so it is stable.
 * Returns { samples: number[], at: index of the pass, spike: boolean }.
 */
export function edgeTrace(edge, seed = 1, n = 120) {
  let a = (seed * 2654435761) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const at = Math.round(n * 0.62), samples = [];
  for (let i = 0; i < n; i++) {
    let v = (r() - 0.5) * 0.06;
    const d = i - at;
    if (edge && d >= 0 && d < 9) v += (0.9 - 0.09 * d) * (d % 2 ? -0.7 : 1) * (0.8 + 0.4 * r());   // the nick: a sharp ringing spike
    else if (!edge && d >= -1 && d <= 1) v += (r() - 0.5) * 0.12;                                 // the ball going by: a little hiss, nothing more
    samples.push(+v.toFixed(3));
  }
  return { samples, at, spike: !!edge };
}

/** The headline for a verdict. */
export function verdictText({ onFieldOut, res, kind }) {
  const what = kind === 'edge' ? 'caught behind' : 'lbw';
  if (res.umpiresCall) return { head: "UMPIRE'S CALL", sub: onFieldOut ? 'Decision stays: OUT' : 'Decision stays: NOT OUT', tone: 'call' };
  if (res.result === 'overturned') return res.out ? { head: 'OUT!', sub: `Decision overturned: ${what}`, tone: 'out' } : { head: 'NOT OUT', sub: 'Decision overturned', tone: 'notout' };
  return res.out ? { head: 'OUT!', sub: 'Decision stands', tone: 'out' } : { head: 'NOT OUT', sub: 'Decision stands', tone: 'notout' };
}
