// v8.1.1, pure: setting a batter up. A bowler who changes length, line or pace after a run of the same, or who keeps probing a
// weakness, finds the batter in the wrong place. A bowler who just repeats himself gets read. No randomness except in the AI
// bowler's own plan (the caller passes `rnd`), and no rendering.
//
// A ball is described by `ballRecord`. The history is the last few balls to ONE batter (the caller keeps one per batter and
// clears it on a wicket and at the start of an innings). `setupScore` is -0.35..1: positive favours the bowler. The batting
// side reads it as a small drop in footwork fit (`SETUP_FIT`, in `battingFit`), through the same edge, mishit and quality
// channels as a bad footwork choice, so the human batter and the AI batter are both affected the same way.
import { lengthBand } from '../batting/batting.js';

export const HISTORY = 6;
export const SETUP_FIT = 0.35;           // fit points per unit of score
export const SCORE_MIN = -0.35, SCORE_MAX = 1;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const ORDER = { yorker: 0, full: 1, good: 2, length: 3, short: 4 };
export const sideOf = (x) => (x < -0.1 ? 'leg' : x < 0.4 ? 'stump' : 'off');
export const speedOf = (speedMul) => (speedMul < 0.85 ? 'slow' : 'normal');
const SIDE_WORD = { leg: 'the leg side', stump: 'the stumps', off: 'outside off' };
const BAND_WORD = { yorker: 'yorkers', full: 'full balls', good: 'good-length balls', length: 'back-of-a-length balls', short: 'short balls' };

/** A delivery as the history keeps it. `len` pitch length (m), `x` where it arrived at the stumps, `kind` 'pace' | 'spin'. */
export function ballRecord({ len, x = 0, kind = 'pace', speedMul = 1 }) {
  const band = lengthBand(len);
  return band ? { band, side: sideOf(x), kind, speed: speedOf(speedMul) } : null;
}

export class SetupHistory {
  constructor() { this.list = []; }
  push(rec) { if (!rec) return; this.list.push(rec); if (this.list.length > HISTORY) this.list.shift(); }
  reset() { this.list.length = 0; }
}

// Where the batter is weak, from his v8.0 strengths (each -1..1): what kind of ball probes it.
const probes = (strengths, rec) => {
  if (!strengths || !rec) return false;
  const i = ORDER[rec.band];
  if (strengths.front <= -0.3 && i <= 1) return true;
  if (strengths.back <= -0.3 && i >= 3) return true;
  if (rec.kind === 'spin' ? strengths.spin <= -0.3 : strengths.pace <= -0.3) return true;
  return false;
};

/**
 * How well `next` follows what this batter has faced. Returns { score, reasons } where each reason is
 * { id, said, plan, v }: `said` for the verdict line (past tense), `plan` for the hint. `hist` is a SetupHistory or its list.
 */
export function setupScore(hist, next, strengths = null) {
  const h = (hist && hist.list ? hist.list : hist) || [];
  const reasons = [];
  if (!next || !h.length) return { score: 0, reasons };
  const last = h[h.length - 1], last2 = h.slice(-2), last3 = h.slice(-3);
  const ni = ORDER[next.band];
  // 1. a change of length after two of the other kind
  if (last2.length === 2 && last2.every((b) => ORDER[b.band] >= 3) && ni <= 1) reasons.push({ id: 'length', v: 0.5, said: 'pitched up after the short balls', plan: 'pitch it up now' });
  else if (last2.length === 2 && last2.every((b) => ORDER[b.band] <= 1) && ni >= 3) reasons.push({ id: 'length', v: 0.5, said: 'bounced out after the full balls', plan: 'bounce him out now' });
  // 2. several on one line, then a switch
  if (last3.length === 3 && last3.every((b) => b.side === last3[0].side) && next.side !== last3[0].side)
    reasons.push({ id: 'line', v: 0.4, said: `switched from ${SIDE_WORD[last3[0].side]}`, plan: `switch from ${SIDE_WORD[last3[0].side]}` });
  // 3. a change of pace after three at one pace, or a change of kind after three of the other
  if (last3.length === 3 && last3.every((b) => b.kind === next.kind && b.speed !== 'slow') && next.speed === 'slow') reasons.push({ id: 'pace', v: 0.4, said: 'the slower ball after the run of quick ones', plan: 'the slower ball' });
  else if (last3.length === 3 && last3.every((b) => b.kind !== next.kind)) reasons.push({ id: 'kind', v: 0.25, said: next.kind === 'spin' ? 'spin after the pace' : 'pace after the spin', plan: next.kind === 'spin' ? 'bring on the spin' : 'back to pace' });
  // 4. keeps probing a weakness
  const probing = probes(strengths, next) ? last3.filter((b) => probes(strengths, b)).length : 0;
  if (probing >= 2) reasons.push({ id: 'weak', v: Math.min(0.36, 0.12 * (probing + 1)), said: 'kept at his weakness', plan: 'keep at his weakness' });
  // 5. the same ball again and again is read (unless it is at a weakness)
  const same = h.slice(-3);
  if (same.length === 3 && same.every((b) => b.band === next.band && b.side === next.side) && !probing) reasons.push({ id: 'read', v: -0.25, said: 'he has seen the same ball too often', plan: 'vary it: he is reading you' });
  const total = reasons.reduce((a, r) => a + r.v, 0);
  return { score: clamp(total, SCORE_MIN, SCORE_MAX), reasons };
}

export const setupFit = (score) => SETUP_FIT * clamp(score || 0, SCORE_MIN, SCORE_MAX);

// ---------------------------------------------------------------- what the bowler could try next
export const CAND_LEN = { yorker: 1.2, full: 2.7, good: 4.5, length: 5.7, short: 7.6 };
export const CAND_X = { leg: -0.3, stump: 0.1, off: 0.5 };

/** Every sensible next ball with its score, best first. `kind` 'pace' | 'spin'. */
export function candidates(hist, strengths, kind = 'pace') {
  const bands = kind === 'spin' ? ['full', 'good', 'length'] : ['yorker', 'full', 'good', 'length', 'short'];
  const out = [];
  for (const band of bands) for (const side of ['leg', 'stump', 'off']) for (const speed of kind === 'pace' ? ['normal', 'slow'] : ['normal']) {
    const next = { band, side, kind, speed };
    out.push({ ...next, len: CAND_LEN[band], x: CAND_X[side], speedMul: speed === 'slow' ? 0.78 : 1, ...setupScore(hist, next, strengths) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** The indicator for the bowling panel: 0..3 pips and a line saying what to try, from the best next ball. */
export function setupMeter(hist, strengths, kind = 'pace') {
  const best = candidates(hist, strengths, kind)[0];
  if (!best || best.score < 0.15) {
    const h = (hist && hist.list) || [];
    const read = h.length >= 3 && h.slice(-3).every((b) => b.band === h[h.length - 1].band && b.side === h[h.length - 1].side);
    return { pips: 0, text: read ? 'he is reading it: vary the ball' : '', best: null };
  }
  const pips = best.score >= 0.55 ? 3 : best.score >= 0.35 ? 2 : 1;
  return { pips, text: best.reasons.map((r) => r.plan).join(', '), best };
}

/** The part of the verdict line: why the ball you bowled worked, or why it did not. */
export function setupSaid(res) {
  if (!res || !res.reasons.length) return '';
  const good = res.reasons.filter((r) => r.v > 0), bad = res.reasons.filter((r) => r.v < 0);
  if (good.length) return `set up: ${good.map((r) => r.said).join(', ')}`;
  return bad.map((r) => r.said).join(', ');
}

/**
 * The AI bowler's plan for this ball: with probability `use` he follows the best set-up ball if it is worth it (score 0.3 or
 * more), otherwise null (he bowls as before). `rnd` is drawn exactly once so the stream does not depend on the history.
 */
export function aiSetupPlan(hist, strengths, kind, { rnd, use = 0.4 } = {}) {
  const r = rnd();
  if (r >= use) return null;
  const best = candidates(hist, strengths, kind)[0];
  if (!best || best.score < 0.3) return null;
  return best;
}
export const AI_SETUP_USE = { easy: 0.2, medium: 0.4, hard: 0.6 };
// v9.4: how often an AI pace bowler with no plan lands the ball in the good-length zone instead of anywhere from full toss to bouncer (2.2 to 8.2 m: only about a quarter were good length, so pace was easier to hit than spin). V8OFF=bowldisc.
export const AI_PACE_DISCIPLINE = { easy: 0, medium: 0.35, hard: 0.5 };
export const GOOD_LENGTH_ZONE = [3.6, 5.4];
