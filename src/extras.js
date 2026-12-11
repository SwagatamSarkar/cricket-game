import { rand } from './rng.js';
// v6, pure: no-balls, free hits, byes and leg byes.
//
// A delivery outcome `o` is the object main.js builds before it scores a ball:
//   { runs, wicket, how, extra, text, color, where, runOutWho }
// `settleDelivery` applies the no-ball and free-hit rules to it; `byeOutcome` / `legByeOutcome` decide
// whether a missed ball or a pad strike turns into byes. No rendering, randomness comes in as `rnd`.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// A free hit follows a no-ball. Wides in between do not use it up. `history` is Innings.history.
export function isFreeHit(history) {
  for (let i = history.length - 1; i >= 0; i--) {
    const e = history[i].extra;
    if (e === 'noball') return true;
    if (e === 'wide') continue;
    return false;
  }
  return false;
}

// Dismissals that still count on a no-ball or a free hit.
export const survivesNoBall = (how) => how === 'run out';

// Apply the no-ball / free-hit rules. Returns a new outcome; the input is not changed.
// `saved: true` when a dismissal was cancelled.
export function settleDelivery(o, { noBall = false, freeHit = false } = {}) {
  const out = { ...o, saved: false, noBall: !!noBall, freeHit: !!freeHit };
  if ((noBall || freeHit) && out.wicket && !survivesNoBall(out.how)) {
    out.wicket = false;
    out.saved = true;
    out.savedHow = out.how;
    out.how = null;
    out.runOutWho = undefined;
  }
  if (noBall) {
    out.extra = 'noball';
    if (out.saved) { out.text = 'NO BALL · NOT OUT'; out.color = '#ffd23f'; }
    else if (!out.wicket) { out.text = out.runs > 0 ? `NO BALL + ${out.runs}` : 'NO BALL'; if (out.runs < 4) out.color = '#ffd23f'; }
  } else if (freeHit && out.saved) {
    out.text = 'FREE HIT · NOT OUT'; out.color = '#ffd23f';
  }
  return out;
}

// The keeper fails to gather a ball that beat the bat. cx = where it passed the stumps (x), speed in m/s.
// Returns { runs, p }: runs 0 means no bye.
export function byeOutcome({ cx = 0, speed = 25, keeperSkill = 0.8, noBall = false, rnd = rand, factor = 1 }) {
  if (noBall) return { runs: 0, p: 0 };
  const off = Math.max(0, Math.abs(cx) - 0.4);
  const p = clamp((0.05 + 0.3 * off + (speed > 30 ? 0.02 : 0) - 0.06 * (keeperSkill - 0.5)) * factor, 0.01, 0.4);
  if (rnd() >= p) return { runs: 0, p };
  const r = rnd();
  const runs = off > 0.35 && r < 0.35 ? 4 : r < 0.85 ? 1 : 2;
  return { runs, p };
}

// A ball that hits the pad and is not out. swung: the batter played at it. Returns { runs, p }.
export function legByeOutcome({ swung = false, noBall = false, rnd = rand }) {
  if (noBall) return { runs: 0, p: 0 };
  const p = swung ? 0.2 : 0.5;
  if (rnd() >= p) return { runs: 0, p };
  const r = rnd();
  return { runs: r < 0.78 ? 1 : r < 0.92 ? 2 : 4, p };
}

export const extraText = (extra, runs) => {
  if (extra === 'bye') return runs === 1 ? 'BYE' : `${runs} BYES`;
  if (extra === 'legbye') return runs === 1 ? 'LEG BYE' : `${runs} LEG BYES`;
  if (extra === 'noball') return runs > 0 ? `NO BALL + ${runs}` : 'NO BALL';
  if (extra === 'wide') return 'WIDE';
  return '';
};
