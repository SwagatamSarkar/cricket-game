// v8.4, pure: the wagon wheel and the pitch map. Reads per-ball chart records; draws SVG strings. No sim input, no randomness.
//
// A chart record (one per delivery, kept for the innings by main.js `chartBall`):
//   { bat, bowl, runs, wicket, extra, hit, x, z, px, pz }
//   bat / bowl  roster indices;  runs  runs off the bat (a wide counts its extra runs);  extra  null | 'wide' | 'noball' | 'bye' | 'legbye'
//   hit  the bat touched it;  x, z  where the ball ended (world metres, pitch centre = 0,0, batter end z = BAT_Z)
//   px, pz  where it pitched (null when it never bounced, for example a full toss)
// Directions are drawn from above with the bowler at the top. Sides are not labelled off/leg because that depends on the
// batter's hand; the summary uses straight / square / behind instead.

export const CHART_BAT_Z = 10;     // the batter's end (same as physics BAT_Z; kept local so this file stays pure)
export const CHART_BOUNDARY = 62;  // same as physics BOUNDARY
export const PITCH_HALF_W = 1.6;   // pitch map half width (m): the stumps are 0.11 m and a wide is about 0.9 m outside
export const PITCH_LEN_MAX = 12;   // pitch map length shown (m in front of the batter)

export const CLASSES = ['dot', 'run', 'four', 'six', 'wicket'];
export const CLASS_LABEL = { dot: 'Dot', run: '1-3 runs', four: 'Four', six: 'Six', wicket: 'Wicket' };
export const CLASS_COLOR = { dot: '#9aa7b4', run: '#4fb3ff', four: '#ffd23f', six: '#ff7a3d', wicket: '#ff4d6d' };

export function classOf(b) {
  if (b.wicket) return 'wicket';
  if (b.runs >= 6) return 'six';
  if (b.runs >= 4) return 'four';
  if (b.runs > 0) return 'run';
  return 'dot';
}

const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

/** A tidy record from whatever main.js has: never throws, always has numbers where numbers are needed. */
export function chartRecord(o) {
  o = o || {};
  return {
    bat: o.bat | 0, bowl: o.bowl | 0, runs: num(o.runs), wicket: !!o.wicket, extra: o.extra || null, hit: !!o.hit,
    hand: o.hand === 'L' ? 'L' : 'R', x: num(o.x), z: num(o.z, CHART_BAT_Z), px: Number.isFinite(o.px) ? o.px : null, pz: Number.isFinite(o.pz) ? o.pz : null,
  };
}

/** v8.9: the batting hand of the balls a chart shows ('L' or 'R'), or null when they are mixed or there are none.
 *  key 'bat' or 'bowl' with idx (or null for everyone). Used to label the off and leg sides. */
export function handOfBalls(balls, key = 'bat', idx = null) {
  let h = null;
  for (const b of balls || []) {
    if (idx != null && b[key] !== idx) continue;
    const x = b.hand === 'L' ? 'L' : 'R';
    if (h === null) h = x; else if (h !== x) return null;
  }
  return h;
}

/** Wagon wheel points for one batter (idx) or everyone (null). Only balls the bat touched, plus wickets caught in the field. */
export function wheelPoints(balls, bat = null) {
  const out = [];
  for (const b of balls || []) {
    if (bat != null && b.bat !== bat) continue;
    if (!b.hit || (b.extra && b.extra !== 'noball')) continue; // a wide, bye or leg bye has no shot
    const dx = b.x, dz = CHART_BAT_Z - b.z;          // dz > 0 is towards the bowler
    const dist = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);                  // 0 = straight down the ground, + = to the right on the page
    const boundary = b.runs >= 4 && !b.wicket;
    const r = boundary ? 1 : Math.min(1, Math.max(0.04, Math.hypot(b.x, b.z) / CHART_BOUNDARY)); // fours and sixes always reach the rope
    out.push({ angle, r, dist, cls: classOf(b), runs: b.runs });
  }
  return out;
}

/** Pitch map points for one bowler (idx) or everyone (null). `len` = metres in front of the batter's stumps. */
export function pitchPoints(balls, bowl = null) {
  const out = [];
  for (const b of balls || []) {
    if (bowl != null && b.bowl !== bowl) continue;
    if (b.px == null || b.pz == null) continue;
    out.push({ x: b.px, len: CHART_BAT_Z - b.pz, cls: classOf(b), runs: b.runs, extra: b.extra });
  }
  return out;
}

// Direction sectors seen from above, bowler at the top. Returns the sector name of an angle (radians).
export function sectorOf(angle) {
  const a = Math.abs(angle) * 180 / Math.PI; // 0 straight, 90 square, 180 directly behind the batter
  return a < 30 ? 'straight' : a < 70 ? 'in front of square' : a < 110 ? 'square' : 'behind';
}

/** One line about a batter's scoring: where the runs came. `balls` are chart records, `bat` a roster index or null. */
export function wheelSummary(balls, bat = null) {
  let total = 0; const by = { straight: 0, 'in front of square': 0, square: 0, behind: 0 };
  let shots = 0, boundaries = 0, dots = 0;
  for (const b of balls || []) {
    if (bat != null && b.bat !== bat) continue;
    if (b.extra && b.extra !== 'noball') continue;
    if (b.runs === 0 && !b.hit) { dots++; continue; }
    if (b.runs === 0) dots++;
    if (!b.hit) continue;
    shots++;
    if (b.runs >= 4) boundaries++;
    const s = sectorOf(Math.atan2(b.x, CHART_BAT_Z - b.z));
    by[s] += b.runs; total += b.runs;
  }
  if (shots === 0) return 'No shots to show yet.';
  if (total === 0) return `${shots} shot${shots === 1 ? '' : 's'}, no runs from them yet.`;
  const [best, runs] = Object.entries(by).sort((p, q) => q[1] - p[1])[0];
  const pct = Math.round(100 * runs / total);
  const behindNote = by.behind > 0 ? ` · ${Math.round(100 * by.behind / total)}% behind the wicket` : '';
  return `${pct}% of the runs came ${best === 'straight' ? 'straight down the ground' : best === 'behind' ? 'behind the wicket' : best} · ${boundaries} boundar${boundaries === 1 ? 'y' : 'ies'}${behindNote}`;
}

export const LENGTHS = [
  ['Yorker / full toss', 0, 2.2], ['Full', 2.2, 4.4], ['Good length', 4.4, 7], ['Short of a length', 7, 9], ['Short', 9, 99],
];
export const lengthName = (len) => { for (const [n, lo, hi] of LENGTHS) if (len >= lo && len < hi) return n; return 'Short'; };

/** One line about a bowler's lengths and what they cost. */
export function pitchSummary(balls, bowl = null) {
  const pts = pitchPoints(balls, bowl);
  if (!pts.length) return 'No pitched deliveries to show yet.';
  const by = new Map();
  for (const p of pts) { const k = lengthName(p.len); const e = by.get(k) || { n: 0, runs: 0, w: 0 }; e.n++; e.runs += p.runs; if (p.cls === 'wicket') e.w++; by.set(k, e); }
  const [top, e] = [...by.entries()].sort((a, b) => b[1].n - a[1].n)[0];
  const pct = Math.round(100 * e.n / pts.length);
  const wk = pts.filter((p) => p.cls === 'wicket').length;
  const dots = pts.filter((p) => p.cls === 'dot').length;
  return `${pct}% ${top.toLowerCase()} · ${Math.round(100 * dots / pts.length)}% dots · ${wk} wicket${wk === 1 ? '' : 's'} from ${pts.length} ball${pts.length === 1 ? '' : 's'}`;
}

/** Every roster index that has something to plot, in order (for the filter drop-downs). */
export function indicesOf(balls, key) {
  const s = new Set();
  for (const b of balls || []) s.add(b[key]);
  return [...s].sort((a, b) => a - b);
}

// v8.9: OFF / LEG tags for a chart of one batting hand. World +x is the right of the page; it is the off side for a right-hander.
const sideTags = (hand, xl, xr, y) => {
  if (hand !== 'L' && hand !== 'R') return '';
  const [l, r] = hand === 'L' ? ['OFF', 'LEG'] : ['LEG', 'OFF'];
  const t = (x, a, w) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="8" fill="rgba(255,255,255,.55)">${w}</text>`;
  return t(xl, 'start', l) + t(xr, 'end', r);
};
const f1 = (v) => (Math.round(v * 10) / 10).toString();

/**
 * The wagon wheel as an SVG string. `size` px square. `latest` marks the last point (the ball just played) with a ring.
 * The batter's end is at the bottom centre; the bowler is at the top.
 */
export function wheelSVG(points, { size = 220, latest = false, label = 'Wagon wheel', hand = null } = {}) {
  const c = size / 2, R = size * 0.46, oy = c; // origin at the middle: the pitch is in the centre of the ground
  let s = `<svg class="chart wheel" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${label}">`;
  s += `<circle cx="${c}" cy="${c}" r="${f1(R)}" fill="rgba(20,70,40,.55)" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>`;
  s += `<circle cx="${c}" cy="${c}" r="${f1(R * 27.4 / CHART_BOUNDARY)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-dasharray="3 3"/>`;
  s += `<rect x="${f1(c - 2.5)}" y="${f1(c - R * 0.1)}" width="5" height="${f1(R * 0.2)}" fill="rgba(214,190,140,.9)"/>`;
  points.forEach((p, i) => {
    // from the batter's end (a little below centre) to the point; angle 0 is straight up the page
    const x0 = c, y0 = oy + R * 0.1;
    const x1 = c + Math.sin(p.angle) * R * p.r, y1 = oy + R * 0.1 - Math.cos(p.angle) * R * p.r;
    const col = CLASS_COLOR[p.cls];
    s += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${col}" stroke-width="${p.cls === 'four' || p.cls === 'six' ? 2 : 1.4}" stroke-linecap="round" opacity="${p.cls === 'dot' ? 0.55 : 0.95}"/>`;
    if (latest && i === points.length - 1) s += `<circle cx="${f1(x1)}" cy="${f1(y1)}" r="4.5" fill="none" stroke="#fff" stroke-width="1.8"/>`;
  });
  s += `<text x="${c}" y="12" text-anchor="middle" font-size="9" fill="rgba(255,255,255,.6)">BOWLER</text>${sideTags(hand, 4, size - 4, size - 6)}</svg>`;
  return s;
}

/** The pitch map as an SVG string: the pitch seen from behind the bowler's arm, the batter's stumps at the bottom. */
export function pitchSVG(points, { width = 150, height = 240, latest = false, label = 'Pitch map', hand = null } = {}) {
  const padT = 6, padB = 18, w = width, h = height;
  const X = (x) => w / 2 + (x / PITCH_HALF_W) * (w / 2 - 6);
  const Y = (len) => h - padB - (Math.min(len, PITCH_LEN_MAX) / PITCH_LEN_MAX) * (h - padB - padT);
  let s = `<svg class="chart pitch" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`;
  s += `<rect x="${f1(X(-1.52))}" y="${padT}" width="${f1(X(1.52) - X(-1.52))}" height="${h - padT - padB}" fill="rgba(190,160,100,.35)"/>`;
  // length bands
  const TAGS = ['', 'full', 'good', 'back of a length', 'short'];
  for (const [i, [, lo]] of LENGTHS.slice(1).entries()) {
    const y = Y(lo), n = TAGS[i + 1];
    s += `<line x1="4" y1="${f1(y)}" x2="${w - 4}" y2="${f1(y)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="4 4"/>`;
    s += `<text x="${w - 5}" y="${f1(y - 2)}" text-anchor="end" font-size="8" fill="rgba(255,255,255,.45)">${n}</text>`;
  }
  s += `<line x1="${f1(X(-0.11))}" y1="${h - padB}" x2="${f1(X(-0.11))}" y2="${h - padB + 7}" stroke="#eee" stroke-width="2"/>`;
  s += `<line x1="${f1(X(0))}" y1="${h - padB}" x2="${f1(X(0))}" y2="${h - padB + 7}" stroke="#eee" stroke-width="2"/>`;
  s += `<line x1="${f1(X(0.11))}" y1="${h - padB}" x2="${f1(X(0.11))}" y2="${h - padB + 7}" stroke="#eee" stroke-width="2"/>`;
  points.forEach((p, i) => {
    const x = Math.max(6, Math.min(w - 6, X(p.x))), y = Y(p.len);
    const col = CLASS_COLOR[p.cls];
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${p.cls === 'wicket' ? 4.6 : 3.4}" fill="${col}" stroke="rgba(0,0,0,.55)" stroke-width="0.8"/>`;
    if (latest && i === points.length - 1) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="none" stroke="#fff" stroke-width="1.6"/>`;
  });
  s += `${sideTags(hand, 4, width - 4, 12)}</svg>`;
  return s;
}

/** The colour key under a chart. */
export function legendHTML() {
  return `<div class="clegend">${CLASSES.map((k) => `<span><i style="background:${CLASS_COLOR[k]}"></i>${CLASS_LABEL[k]}</span>`).join('')}</div>`;
}

/**
 * A "scoring / bowling" line for the result card: the batter and bowler worth a second look, from chart records.
 * Returns [] when there is not enough to say.
 */
export function chartTiles(balls, { batName = () => '', bowlName = () => '' } = {}) {
  const out = [];
  const bats = indicesOf(balls, 'bat');
  let best = null;
  for (const i of bats) {
    const rs = (balls || []).filter((b) => b.bat === i && !(b.extra && b.extra !== 'noball'));
    const runs = rs.reduce((a, b) => a + b.runs, 0);
    if (!best || runs > best.runs) best = { i, runs };
  }
  if (best && best.runs > 0) out.push([`${batName(best.i)} scored`, wheelSummary(balls, best.i)]);
  let bw = null;
  for (const i of indicesOf(balls, 'bowl')) {
    const pts = pitchPoints(balls, i);
    if (pts.length < 6) continue;
    const dots = pts.filter((p) => p.cls === 'dot').length / pts.length;
    if (!bw || dots > bw.dots) bw = { i, dots };
  }
  if (bw) out.push([`${bowlName(bw.i)} bowled`, pitchSummary(balls, bw.i)]);
  return out;
}
