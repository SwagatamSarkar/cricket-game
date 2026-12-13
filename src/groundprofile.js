// v8.10, pure: the "profile" of an upgraded ground: how its bowl is split (tiers, stands, gaps), its signature structure and the extras around
// the field. London and Kolkata are written by hand in PROFILES (the pilots); v8.15 derives a profile, with no signature structure, for every
// other large or huge roofed ground. The rest keep the single seating ring. No three.js here, so the layout is unit-tested; src/stadium.js builds
// the meshes.
import { VENUES } from './venues.js';
import { shapeFor } from './stadiumshape.js';

const DEG = Math.PI / 180;

/** Pilot grounds. `sig` is the signature structure; `roof` how the roof is built; the rest are layout numbers. */
export const PROFILES = {
  london: {
    sig: 'pavilion', sigAngle: -130, sigHalf: 17,           // a long red-brick pavilion with a gabled roof, a balcony and a clock, left of the centre line
    stands: 9, gapDeg: 4.2, standOffset: 0,      // nine stands with a stairway and exit between each
    lowerShare: 0.5, overhang: 2.4, concourseH: 2.3,
    roofStyle: 'truss', roofRibs: 40,
    trim: 0xb8b2a4, wall: 0x4a4540, backWall: 0x7a4a3c, step: 0xa9a49a,
    dugouts: true, cameraTowers: 2, cushions: 0x1d4f91,
    sightFrame: 0x2b3440,
  },
  kolkata: {
    sig: 'clock-tower', sigAngle: -60, sigHalf: 17.5,          // an old clock tower at the end of a long colonnaded club house
    stands: 12, gapDeg: 3.6, standOffset: 0,
    lowerShare: 0.45, overhang: 2.8, concourseH: 2.5,
    roofStyle: 'sails', roofRibs: 48,
    trim: 0xd9d0bc, wall: 0x3f3a34, backWall: 0xd6c8a4, step: 0xb2a894,
    dugouts: true, cameraTowers: 2, cushions: 0x2a6a5a,
    sightFrame: 0x3a2f24,
  },
};
const DERIVED_STANDS = { large: 10, huge: 12 };

/** v8.15: the profile a roofed large or huge ground gets from its own stadium entry, or null. Its roof keeps the venue's kind and arc. */
export function derivedProfile(venue) {
  const stands = venue && DERIVED_STANDS[venue.stadium.capacity];
  if (!stands) return null;
  const shape = shapeFor(venue.stadium);
  if (shape.roof === 'none') return null;
  return {
    sig: null, stands, gapDeg: 3.8, standOffset: 0,
    lowerShare: 0.47, overhang: 2.6, concourseH: 2.4,
    roofStyle: shape.roof === 'sails' || shape.roof === 'ring' ? shape.roof : 'truss', roofRibs: 44, roofArc: shape.arc,
    backShade: true,                             // the top rows under the roof sit in shade, as on the single ring (v8.14)
    trim: 0xc4bfb2, wall: 0x45423d, step: 0xa9a49a,
    dugouts: true, cameraTowers: 2, cushions: shape.accent,
    sightFrame: 0x2e343c,
  };
}
export const profileFor = (id) => PROFILES[id] || derivedProfile(VENUES.find((v) => v.id === id));

/** The parts of the stands that lie under a roof covering `arc` radians centred behind the batter (+z). No arc means all the way round. */
export function roofedSpans(spans, arc = Math.PI * 2) {
  if (arc >= Math.PI * 2) return spans.map((s) => ({ ...s }));
  const lo = Math.PI / 2 - arc / 2, hi = Math.PI / 2 + arc / 2, out = [];
  for (const s of spans) for (const turn of [-Math.PI * 2, 0, Math.PI * 2]) {
    const a0 = Math.max(s.a0, lo + turn), a1 = Math.min(s.a1, hi + turn);
    if (a1 - a0 > 0.03) out.push({ a0, a1, mid: (a0 + a1) / 2, cut0: a0 > s.a0, cut1: a1 < s.a1 });
  }
  return out;
}

/**
 * The bowl of an upgraded ground. `base` is the venue's shape numbers ({ rows, dr, dh, h0 }), `R0` the radius of the first row.
 * Returns the rows (every seating row with its radius, height, tier and a shade 0..1 for rows under an overhang), the profile of the
 * structure for one stand (points with a shade each, for the lathe), the outer radius and top height, and the stand angles.
 */
export function bowlLayout(base, profile, R0) {
  const rows = [], pts = [];
  const total = base.rows, lowerN = Math.max(3, Math.round(total * profile.lowerShare)), upperN = Math.max(3, total - lowerN);
  const { dr, dh, h0 } = base;
  const push = (r, h, shade) => pts.push({ r, h, shade });
  push(R0 - dr / 2, 0, 0.7);
  // lower tier: the same terraces as the plain bowl; the last three rows sit under the overhang
  for (let k = 0; k < lowerN; k++) {
    const r = R0 + k * dr, h = h0 + k * dh, under = k >= lowerN - 3 ? 0.62 + 0.12 * (lowerN - 1 - k) / 2 : 1;
    rows.push({ tier: 0, r, h, shade: under });
    push(r - dr / 2, h, under); push(r + dr / 2, h, under);
  }
  const rLast = R0 + (lowerN - 1) * dr + dr / 2, hLast = h0 + (lowerN - 1) * dh;
  // the concourse: a dark wall behind the lower tier (exits are drawn on it), then the underside of the upper deck reaching forward as the overhang
  const hWall = hLast + profile.concourseH, rLip = rLast - profile.overhang, hLip = hWall + 0.9;
  push(rLast, hLast + 0.05, 0.3); push(rLast, hWall, 0.3);
  push(rLip, hLip, 0.28);                         // underside of the upper deck
  push(rLip, hLip + 1.0, 1);                      // the lip, a pale fascia
  // upper tier: steeper
  const dhU = dh * 1.22, drU = dr * 0.92, rU0 = rLip + 1.5, hU0 = hLip + 1.5;
  for (let j = 0; j < upperN; j++) {
    const r = rU0 + j * drU, h = hU0 + j * dhU;
    rows.push({ tier: 1, r, h, shade: 1 });
    if (j === 0) push(r - drU / 2, h, 1);
    push(r - drU / 2, h, 1); push(r + drU / 2, h, 1);
  }
  const last = rows[rows.length - 1], outerR = last.r + drU / 2 + 0.5, topH = last.h;
  push(outerR - 0.5, topH + 2.6, 0.85); push(outerR, topH + 2.6, 0.85); push(outerR, 0, 0.8);
  return { rows, pts, lowerN, upperN, outerR, topH, rLast, hLast, hWall, rLip, hLip, R0 };
}

/**
 * Angular spans (radians, world angle a with x = cos a, z = sin a) of the stands, the centres of the gaps between them, and `cut`: the
 * stretch where the signature building stands in place of seating (the stand nearest `sigAngle` is split around it). `R0` is the first row's radius.
 */
export function standSpans(profile, R0 = 70) {
  const n = profile.stands, gap = profile.gapDeg * DEG, step = (Math.PI * 2) / n, off = (profile.standOffset || 0) * DEG;
  // gap centres sit between stands; the middle of a stand faces the main camera (a = -90 degrees)
  let spans = [], gaps = [], cut = null;
  for (let k = 0; k < n; k++) {
    const mid = -Math.PI / 2 + off + k * step;
    spans.push({ a0: mid - step / 2 + gap / 2, a1: mid + step / 2 - gap / 2, mid });
    gaps.push({ a: mid + step / 2, w: gap });
  }
  if (profile.sig && Number.isFinite(profile.sigAngle)) {
    const want = profile.sigAngle * DEG;
    let best = 0, bd = 9;
    spans.forEach((s, i) => { const d = Math.abs(Math.atan2(Math.sin(s.mid - want), Math.cos(s.mid - want))); if (d < bd) { bd = d; best = i; } });
    const s = spans[best], hw = (profile.sigHalf || 17) / (R0 + 4);
    cut = { a: s.mid, w: hw * 2, half: profile.sigHalf || 17 };
    const parts = [];
    if (s.mid - hw - s.a0 > 0.02) parts.push({ a0: s.a0, a1: s.mid - hw, mid: (s.a0 + s.mid - hw) / 2 });
    if (s.a1 - (s.mid + hw) > 0.02) parts.push({ a0: s.mid + hw, a1: s.a1, mid: (s.mid + hw + s.a1) / 2 });
    spans = [...spans.slice(0, best), ...parts, ...spans.slice(best + 1)];
  }
  return { spans, gaps, cut };
}

/** Is the world angle a inside any gap (so no seats go there)? `pad` widens the gap a little. */
export function inGap(gaps, a, pad = 0) {
  for (const g of gaps) {
    const d = Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a));
    if (Math.abs(d) < g.w / 2 + pad) return true;
  }
  return false;
}
