// Batting timing assist and feedback (pure, no rendering).
//
// The ball is "in the zone" while it is within `half` metres of the contact point along z.
// Assist widens what counts as a hit (`accept`) and softens how a mistimed hit is graded
// (`forgive`), so a human with ~60 ms of reaction jitter still connects often.

// v6.5: contact is judged at one instant, SWING_CONTACT seconds into the swing (when the bat animation reaches
// the impact pose), not the first moment the ball touches the window. The old rule scored ~90% of swings as
// "early" (mean error -0.8 of the window). `accept` was re-tuned so a ~60 ms human jitter still connects:
// easy ~96%, medium ~90%, hard ~80% at 28 m/s (see test/v65.test.js).
export const SWING_CONTACT = 0.12;
// v6.6.2: `accept` only decides whether the bat reaches the ball. How good the hit is graded against `grade` (the
// v6.4 window width), so widening `accept` in v6.5 no longer made the same timing error score as a better shot.
// `power` scales the human's shot power per difficulty: 0.9 on Easy brings its boundary rate (about 15% of hits for a
// human pressing on the cue with ~60 ms jitter, modelled in test/v662.test.js and the changelog) back to v6.4's.
export const ASSIST = {
  easy:   { accept: 2.6, grade: 1.9, forgive: 0.55, grace: 0.4, edgeFrom: 0.75, edgeMax: 0.3, power: 0.9, moveEdge: 0.12 },
  medium: { accept: 2.1, grade: 1.6, forgive: 0.4,  grace: 0.35, edgeFrom: 0.65, edgeMax: 0.4, power: 1, moveEdge: 0.17 },
  hard:   { accept: 1.6, grade: 1.3, forgive: 0.15, grace: 0.25, edgeFrom: 0.5, edgeMax: 0.55, power: 1, moveEdge: 0.22 },
};
export const assistOf = (id) => ASSIST[id] || ASSIST.medium;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Normalised timing error in [-1,1] -> graded error. forgive=0 leaves it unchanged;
// larger values pull mid-range errors toward perfect while keeping the extremes bad.
export function forgiveT(x, forgive = 0) {
  const a = clamp(Math.abs(x), 0, 1);
  return Math.sign(x) * Math.pow(a, 1 + forgive);
}

// dz = ball.z - contactZ. Returns whether the bat can reach it, and the graded timing t.
export function contactTiming({ dz, half, accept = 1, forgive = 0, grade = accept }) {
  const reach = half * accept;
  if (!(reach > 0) || !Number.isFinite(dz)) return { hit: false, t: 0, x: 0 };
  const x = dz / reach;
  if (Math.abs(x) > 1) return { hit: false, t: 0, x };
  // grade against the (narrower) grading width: errors past it are the worst grade but still connect
  const xq = clamp(dz / (half * grade), -1, 1);
  return { hit: true, t: forgiveT(xq, forgive), x };
}

// Label shown after a hit.
export function gradeTiming(t, { mishit = false, edge = false } = {}) {
  if (edge) return { label: 'Edged', tone: 'bad' };
  if (mishit) return { label: t < 0 ? 'Mistimed: too early' : 'Mistimed: too late', tone: 'bad' };
  const a = Math.abs(t);
  if (a < 0.2) return { label: 'Perfect timing!', tone: 'great' };
  if (a < 0.5) return { label: t < 0 ? 'Good, a touch early' : 'Good, a touch late', tone: 'good' };
  return { label: t < 0 ? 'Early' : 'Late', tone: 'ok' };
}

// v8.16: milliseconds early (negative) or late (positive) at the moment of contact. dz = ball.z - contactZ, vz = ball speed.
export function contactMs(dz, vz) {
  return Number.isFinite(dz) && vz > 0 ? Math.round(dz / vz * 1000) : null;
}
// The label after a hit with the milliseconds in it; the words that only said "early" or "late" give way to the number.
export function withMs(label, ms) {
  if (ms == null) return label;
  const n = Math.abs(ms), side = ms < 0 ? 'early' : 'late';
  const by = n === 0 ? 'on the button' : `${n} ms ${side}`;
  if (label.startsWith('Good')) return `Good · ${by}`;
  if (label === 'Early' || label === 'Late') return n === 0 ? label : `${label} by ${n} ms`;
  if (label.startsWith('Mistimed')) return `Mistimed · ${by}`;
  return `${label} · ${by}`;
}

// Why a swing found nothing. zAtStart = ball z when the swing began, vz = ball speed toward
// the bat (m/s), swingMid = seconds from swing start to the middle of its active phase.
export function missCall({ zAtStart, vz, contactZ, swingMid = SWING_CONTACT }) {
  if (![zAtStart, vz, contactZ].every(Number.isFinite) || vz <= 0) return { label: 'Missed', side: 0, ms: 0 };
  const zMid = zAtStart + vz * swingMid;
  const dz = zMid - contactZ; // <0: the bat was there before the ball
  const ms = Math.round(Math.abs(dz) / vz * 1000);
  if (Math.abs(dz) < 0.05) return { label: 'Missed', side: 0, ms: 0 };
  return dz < 0
    ? { label: `Too early by ${ms} ms`, side: -1, ms }
    : { label: `Too late by ${ms} ms`, side: 1, ms };
}

// A key counts as held if it is down now or was released at most `grace` seconds ago.
export function heldRecently({ down, releasedAt = -Infinity, now, grace = 0.35 }) {
  return !!down || (now - releasedAt >= 0 && now - releasedAt <= grace);
}

// Position (0..1) of the ball along the timing cue, and the zone edges.
export function cueLayout({ ballZ, contactZ, half, accept = 1, from = -12, to = 2.5 }) {
  const reach = half * accept;
  const lo = contactZ - reach - 0 + from * 0, hi = contactZ + reach;
  const zmin = lo + from, zmax = hi + to;
  const span = zmax - zmin;
  const p = (z) => clamp((z - zmin) / span, 0, 1);
  return { dot: p(ballZ), zoneFrom: p(lo), zoneTo: p(hi), perfectFrom: p(contactZ - reach * 0.2), perfectTo: p(contactZ + reach * 0.2) };
}
