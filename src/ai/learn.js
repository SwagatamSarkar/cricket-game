// v8.26, pure: the AI bowler learns how you score. It remembers the shot types that scored off him this innings, lets old
// ones fade (half-life HALF_LIFE balls), and when one shot keeps scoring he bowls to take it away (`counterBall`) and
// sets his field to where those recent shots went (`recentShots`). No randomness and no rendering here: the caller draws
// from the sim's `rand` only when a counter is wanted. The memory is rebuilt from logged inputs, so replays match.
export const HALF_LIFE = 10;      // balls: a scoring shot counts half as much ten balls later
export const NOTICE_HEAT = 0.9;   // heat of the top shot below which nothing is noticed (v8.33: was 1.2, so one six now registers)
export const NOTICE_SPAN = 2.0;   // heat above NOTICE_HEAT at which he is fully sure (v8.33: was 2.8, so two sixes in a row make him certain)
export const FIELD_MIN_W = 0.3;   // a shot still counts for the field while its weight is above this (about 17 balls)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// What a scoring ball is worth to the memory (dots, wickets and extras are not remembered).
export const shotValue = (runs) => (runs >= 6 ? 2 : runs >= 4 ? 1.5 : runs >= 2 ? 1 : runs >= 1 ? 0.4 : 0);

// How the bowler answers each shot: where to pitch (`len`, metres from the stumps) and the line `x` at the stumps.
export const COUNTER = {
  drive: { len: 1.2, x: 0.1 }, onDrive: { len: 1.2, x: 0.1 }, lofted: { len: 1.2, x: 0.1 }, slog: { len: 1.2, x: 0.15 },
  cover: { len: 6.0, x: 0.15 }, squareDrive: { len: 6.0, x: 0.15 }, punch: { len: 6.0, x: 0.15 },
  cut: { len: 3.0, x: 0.1 }, lateCut: { len: 3.0, x: 0.1 }, upperCut: { len: 3.0, x: 0.1 },
  pull: { len: 1.4, x: 0.15 }, hook: { len: 1.4, x: 0.15 },
  flick: { len: 4.4, x: 0.55 }, glance: { len: 4.4, x: 0.55 }, scoop: { len: 4.4, x: 0.55 },
  sweep: { len: 2.8, x: 0.5 }, reverseSweep: { len: 2.8, x: 0.5 },
};
export const counterBall = (type) => COUNTER[type] || null;

export class ShotMemory {
  constructor() { this.list = []; }
  reset() { this.list.length = 0; }
  /** Remember a scoring shot. `ball` is the innings' legal-ball count when it was played. */
  add(type, runs, ball, where) {
    const v = shotValue(runs);
    if (!type || v <= 0 || !COUNTER[type]) return;
    this.list.push({ type, v, ball, x: where ? where.x : 0, z: where ? where.z : 0, runs });
    if (this.list.length > 40) this.list.shift();
  }
  weight(e, now) { return Math.pow(0.5, Math.max(0, now - e.ball) / HALF_LIFE); }
  heat(now) {
    const h = {};
    for (const e of this.list) h[e.type] = (h[e.type] || 0) + e.v * this.weight(e, now);
    return h;
  }
  /** The shot he has noticed, with how sure he is (0..1), or null. */
  dominant(now) {
    const h = this.heat(now);
    let top = null, total = 0;
    for (const [type, v] of Object.entries(h)) { total += v; if (!top || v > top.v) top = { type, v }; }
    if (!top || top.v < NOTICE_HEAT) return null;
    const level = clamp((top.v - NOTICE_HEAT) / NOTICE_SPAN, 0, 1) * clamp((top.v / total - 0.3) / 0.4, 0, 1);
    return level > 0 ? { type: top.type, level } : null;
  }
  /** Landing points of the scoring shots (two runs or more) that still count, for the field. */
  recentShots(now) {
    return this.list.filter((e) => e.runs >= 2 && this.weight(e, now) >= FIELD_MIN_W).map((e) => ({ x: e.x, z: e.z }));
  }
}

/** Chance he bowls the counter ball this delivery: the difficulty's strength times how sure he is, capped. */
export const learnUse = (strength, dom) => (dom && strength > 0 ? Math.min(0.75, strength * dom.level * 1.1) : 0);
