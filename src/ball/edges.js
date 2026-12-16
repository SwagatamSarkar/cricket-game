import { rand } from '../core/rng.js';
// v6.3, pure: edges (a thin nick off the bat).
//
// Who gets one: late timing, more so against a ball outside off or one that moves (swing, seam, spin).
// Where it goes: a late edge flies behind the batter on the off side toward the slips, carrying at catchable
// height; an early one is a glance down the leg side. `rnd` returns [0,1).
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Chance that a swing with timing tc (-1 early .. +1 late) finds the edge. edgeFrom/edgeMax are the
// difficulty's (see ASSIST in src/batting/timing.js). Balls outside off and moving balls make it more likely.
export function edgeChance({ tc = 0, edgeFrom = 0.5, edgeMax = 0.55, ballX = 0, move = 0, defend = false }) {
  const outside = ballX > 0.6 && tc > 0;
  const from = outside ? edgeFrom - 0.1 : edgeFrom;
  const a = Math.abs(tc);
  if (a <= from) return 0;
  let p = Math.min(edgeMax, (a - from) * 1.2);
  if (outside) p *= 1.35;
  p *= 1 + 0.25 * clamp(move, 0, 1);
  if (defend) p *= 0.5;
  return clamp(p, 0, edgeMax * 1.4);
}

// v7.9.1: movement edges. Swing, seam and turn find the edge even when the shot is well timed: a ball that
// moves late and arrives in the corridor around off stump can beat the bat. The chance scales with how much the ball
// moved (0..1), the line (the corridor from just outside the batter's off stump is the danger zone, the pads and
// very wide balls are not), and shrinks (but never vanishes) when the shot is timed in the middle. `k` is the
// difficulty's strength (MOVE_EDGE for the human batter, AI_MOVE_EDGE for AI batters); 0 switches it off.
export const MOVE_EDGE = { easy: 0.12, medium: 0.17, hard: 0.22 };
export const AI_MOVE_EDGE = { easy: 0.17, medium: 0.12, hard: 0.08 };   // Easy's AI batters are the clumsiest
export const moveEdgeOf = (id) => (MOVE_EDGE[id] != null ? MOVE_EDGE[id] : MOVE_EDGE.medium);
export const aiMoveEdgeOf = (id) => (AI_MOVE_EDGE[id] != null ? AI_MOVE_EDGE[id] : AI_MOVE_EDGE.medium);
export function moveEdgeChance({ tc = 0, move = 0, ballX = 0, defend = false, spin = false, k = 0 } = {}) {
  if (!(k > 0) || !(move > 0)) return 0;
  const control = 0.45 + 0.55 * clamp(Math.abs(tc) / 0.55, 0, 1);       // timed in the middle: safer, never safe
  let line;
  if (ballX < 0.2) line = 0.35;                                         // on the pads: a clip, not a nick
  else if (ballX < 0.5) line = 0.35 + 0.65 * (ballX - 0.2) / 0.3;
  else if (ballX <= 1.2) line = 1;                                      // off stump and just outside
  else line = Math.max(0.4, 1 - 1.5 * (ballX - 1.2));                   // leaving it alone
  let p = k * Math.pow(clamp(move, 0, 1), 1.2) * line * control;
  if (spin) p *= 0.85;
  if (defend) p *= 0.9;                                                  // soft hands, but a forward defence still nicks one
  return clamp(p, 0, 0.35);
}
// Combines the late-timing edge and the movement edge into one chance, and says which one fired for a roll `r`.
export function edgeRoll(r, timing, movement) {
  const total = 1 - (1 - timing) * (1 - movement);
  if (!(r < total)) return { edge: false, kind: null, total };
  const share = timing + movement > 0 ? movement / (timing + movement) : 0;
  return { edge: true, kind: r < total * share ? 'movement' : 'timing', total };
}

// How the ball leaves the edge: { vel: [x, y, z], toSlips }. +x is the off side, +z is behind the batter.
// Late = off side toward the slips and gully; early = a leg-side glance (fine leg, keeper's gloves).
// v7.9.1: `opt.side` overrides the side (a movement edge follows the movement: away = outside edge to the slips, in = inside
// edge fine); `opt.defend` softens it (a defensive nick dribbles to the cordon); `opt.spin` slows it.
export function edgeVelocity(tc, rnd = rand, opt = {}) {
  const side = opt.side != null && opt.side !== 0 ? Math.sign(opt.side) : tc > 0 ? 1 : -1;
  const sp = (10 + 7 * rnd()) * (opt.defend ? 0.6 : 1) * (opt.spin ? 0.8 : 1);                  // m/s
  const elev = ((10 + 14 * rnd()) * Math.PI) / 180;              // carries to slip height
  const psi = ((3 + 42 * rnd() * rnd() + 14 * rnd()) * Math.PI) / 180; // angle off straight back; mostly slips, sometimes gully
  const h = Math.cos(elev) * sp;
  return { vel: [side * Math.sin(psi) * h, Math.sin(elev) * sp, Math.cos(psi) * h], toSlips: side > 0 };
}
