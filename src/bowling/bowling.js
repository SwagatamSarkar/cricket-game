import { rand } from '../core/rng.js';
// Pure bowling-variation logic. A bowler's style is derived from their name so it is stable.
// Movement units:
//   swing  = sideways acceleration of the ball in the air (m/s^2); +x = off side (away from a right-hander)
//   turn   = sideways speed added when the ball pitches (m/s); +x = off side

const fnv = (s) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
};

// 'swing' | 'seam' for pace bowlers, 'off' | 'leg' for spinners.
export function bowlerStyle(p) {
  const h = fnv(p.name || '');
  if (p.type === 'spin') return h & 1 ? 'leg' : 'off';
  return h & 1 ? 'swing' : 'seam';
}

// v7.7: left-arm or right-arm, from the name (a different bit of the hash from the style). A left-arm off-spinner is an
// orthodox bowler (turns away from a right-hander); a left-arm leg-spinner bowls chinaman (turns in).
export function bowlerArm(p) { return (fnv(p.name || '') >>> 1) & 1 ? 'left' : 'right'; }
/** Display name for a spinner's stock ball. */
export function stockName(p) {
  const style = bowlerStyle(p), left = bowlerArm(p) === 'left';
  return style === 'off' ? (left ? 'Orthodox' : 'Off-break') : (left ? 'Chinaman' : 'Leg-break');
}
function spinDir(p) { const d = bowlerStyle(p) === 'off' ? -1 : 1; return bowlerArm(p) === 'left' ? -d : d; } // +1 turns away from a right-hander

// v7.7: what the user chooses when bowling spin. kind: 'stock' | 'arm' | 'wrong'; amount: 'low' | 'med' | 'high';
// flight comes from the pace selector (slow = loopy and slower, fast = flat and quick).
export const SPIN_KINDS = ['stock', 'arm', 'wrong'];
export const SPIN_AMOUNTS = ['low', 'med', 'high'];
export const AMOUNT_MUL = { low: 0.65, med: 1, high: 1.35 };
export const FLIGHT = { slow: { turn: 1.15, speed: 0.92 }, medium: { turn: 1, speed: 1 }, fast: { turn: 0.75, speed: 1.08 } };
export const SPIN_LABEL = { stock: 'Stock', arm: 'Arm ball', wrong: "Wrong'un" };
export const AMOUNT_LABEL = { low: 'Little', med: 'Some', high: 'Big' };
export const FLIGHT_LABEL = { slow: 'Loopy', medium: 'Normal', fast: 'Flat' };
export const stepList = (list, cur, dir = 1) => list[(list.indexOf(cur) + dir + list.length) % list.length];
export function spinChoiceName(p, kind) {
  const left = bowlerArm(p) === 'left', style = bowlerStyle(p);
  if (kind === 'arm') return 'Arm ball';
  if (kind === 'wrong') return style === 'off' ? (left ? 'Carrom ball' : 'Doosra') : (left ? 'Wrong chinaman' : 'Googly');
  return stockName(p);
}
/** The user's delivery from a spinner. Pure. Returns the same shape as pickVariation. */
export function userSpinVariation(p, { kind = 'stock', amount = 'med', pace = 'medium' } = {}, rnd = rand) {
  const m = 0.6 + 0.8 * ((p.bowl ?? 70) / 100);
  const dir = spinDir(p), fl = FLIGHT[pace] || FLIGHT.medium, am = AMOUNT_MUL[amount] || 1;
  const jitter = 0.9 + 0.2 * rnd();
  const name = spinChoiceName(p, kind);
  if (kind === 'arm') return base({ name, turn: dir * 0.25 * am, speedMul: 1.1 });
  const sgn = kind === 'wrong' ? -dir : dir;
  return base({ name, turn: sgn * 2.2 * m * am * fl.turn * jitter, speedMul: 1 });
}

function pick(table, r) {
  const total = table.reduce((a, [w]) => a + w, 0); // v8.1: weights need not sum to 1
  let acc = 0;
  for (const [w, v] of table) { acc += w / total; if (r < acc) return v; }
  return table[table.length - 1][1];
}

// ---------------------------------------------------------------- v8.1: bowler identity
// What a bowler is good at beyond his rating, from his name: one specialty (a yorker, a bouncer, a slower ball, or late movement)
// at about 1.25 and the rest near 1, plus how steady he is (`control`, 0.92 to 1.1). Average effect is neutral.
export const GIFTS = ['yorker', 'bouncer', 'slower', 'movement'];
export const GIFT_LABEL = { yorker: 'Yorker specialist', bouncer: 'Bouncer specialist', slower: 'Slower-ball expert', movement: 'Late movement', turn: 'Big turner', flight: 'Flights it well' };
export function bowlerGifts(p) {
  const h = fnv(String(p.name || 'x') + ':gift');
  const g = { yorker: 1, bouncer: 1, slower: 1, movement: 1, control: 0.92 + 0.18 * (((h >>> 9) & 255) / 255), specialty: null };
  if (p.type === 'spin') {
    const sp = (h >>> 3) & 1 ? 'turn' : 'flight';
    g.specialty = sp; g[sp] = 1.25; g.turn = g.turn || 1; g.flight = g.flight || 1;
    return g;
  }
  const spec = GIFTS[(h >>> 3) % GIFTS.length];
  g[spec] = 1.25; g.specialty = spec;
  return g;
}
export const giftText = (g) => (g && g.specialty ? GIFT_LABEL[g.specialty] : '');

// ---------------------------------------------------------------- v8.1: the user's pace variations
// kind: 'stock' | 'away' | 'in' | 'cutter' | 'slower'. `away` and `in` are the outswinger and inswinger of a swing bowler and
// the seam-away and seam-in of a seam bowler. amount (little, some, big) scales both the movement and the risk of losing line.
export const PACE_KINDS = ['stock', 'away', 'in', 'cutter', 'slower'];
export const PACE_BALL_LABEL = { stock: 'Stock', away: 'Away', in: 'In', cutter: 'Cutter', slower: 'Slower' };
export function paceBallName(p, kind) {
  const swing = bowlerStyle(p) === 'swing';
  if (kind === 'away') return swing ? 'Outswinger' : 'Seam away';
  if (kind === 'in') return swing ? 'Inswinger' : 'Seam in';
  if (kind === 'cutter') return 'Off-cutter';
  if (kind === 'slower') return 'Slower ball';
  return 'Good length';
}
// How well each ball suits each length (the movement is multiplied by this): swing needs a full ball, seam and cutters want
// the good length or just short of it, a slower ball is a good-length weapon; a bouncer or a yorker is its own ball.
export const LENGTH_FIT = {
  away:   { yorker: 0.8, full: 1.1, good: 1.0, short: 0.5 },
  in:     { yorker: 0.8, full: 1.1, good: 1.0, short: 0.5 },
  cutter: { yorker: 0.5, full: 0.7, good: 1.0, short: 1.1 },
  slower: { yorker: 0.9, full: 0.8, good: 1.0, short: 0.9 },
  stock:  { yorker: 1, full: 1, good: 1, short: 1 },
};
// Line error that comes with trying something: more movement and trickier balls stray more. (Multiplies errMul.)
const KIND_RISK = { stock: 1, away: 1.06, in: 1.06, cutter: 1.14, slower: 1.2 };
const AMOUNT_RISK = { low: 0.95, med: 1, high: 1.18 };
/** What choosing this ball costs and gains. Returns { errMul, moveMul }. A specialist bowler loses less and gains more. */
export function paceRisk({ kind = 'stock', amount = 'med', length = 'good', gifts = null } = {}) {
  const g = gifts || { movement: 1, slower: 1, yorker: 1, bouncer: 1 };
  const fit = (LENGTH_FIT[kind] || LENGTH_FIT.stock)[length] ?? 1;
  const gift = kind === 'slower' ? g.slower : kind === 'stock' ? 1 : g.movement;
  const lenGift = length === 'yorker' ? g.yorker : length === 'short' ? g.bouncer : 1;
  const errMul = (KIND_RISK[kind] || 1) * (kind === 'stock' ? 1 : AMOUNT_RISK[amount] || 1) / Math.sqrt(gift * lenGift);
  return { errMul, moveMul: fit * (kind === 'stock' ? 1 : gift) };
}
/** The user's delivery from a pace bowler. Same shape as pickVariation. */
export function userPaceVariation(p, { kind = 'stock', amount = 'med', length = 'good' } = {}, rnd = rand) {
  const m = 0.6 + 0.8 * ((p.bowl ?? 70) / 100);
  const am = AMOUNT_MUL[amount] || 1, jitter = 0.9 + 0.2 * rnd();
  const swing = bowlerStyle(p) === 'swing';
  const name = paceBallName(p, kind);
  const mv = paceRisk({ kind, amount, length, gifts: bowlerGifts(p) }).moveMul;
  if (kind === 'away' || kind === 'in') {
    const sgn = kind === 'away' ? 1 : -1;
    return swing ? base({ name, swing: sgn * 2.1 * m * am * jitter * mv }) : base({ name, turn: sgn * 1.15 * m * am * jitter * mv });
  }
  if (kind === 'cutter') return base({ name, turn: -2.0 * m * am * jitter * mv, speedMul: 0.9 });
  if (kind === 'slower') return base({ name, speedMul: 1 - 0.26 * (0.7 + 0.3 * am) * (mv > 1 ? 1.05 : 1) });
  return base({ name });
}

const base = (o) => ({ name: 'Good length', swing: 0, turn: 0, speedMul: 1, length: null, ...o });

// Choose what the bowler tries on this ball. `rnd` returns [0,1).
// Result: { name, swing, turn, speedMul, length: [min,max] | null }
export function pickVariation(p, rnd = rand) {
  const m = 0.6 + 0.8 * ((p.bowl ?? 70) / 100); // better bowlers get more movement
  const style = bowlerStyle(p);
  const lerp = (lo, hi) => lo + (hi - lo) * rnd();

  if (p.type === 'spin') {
    const dir = spinDir(p); // off-spin turns in to a right-hander (-x), leg-spin turns away; left-armers the other way
    const kind = pick([[0.5, 'stock'], [0.15, 'arm'], [0.15, 'wrong'], [0.12, 'flight'], [0.08, 'flat']], rnd());
    switch (kind) {
      case 'arm': return base({ name: 'Arm ball', speedMul: 1.1 });
      case 'wrong': return base({ name: spinChoiceName(p, 'wrong'), turn: -dir * lerp(1.6, 2.8) * m });
      case 'flight': return base({ name: 'Flighted', turn: dir * lerp(1.5, 2.6) * m, speedMul: 0.9, length: [2.0, 3.4] });
      case 'flat': return base({ name: 'Quicker one', turn: dir * lerp(0.8, 1.6) * m, speedMul: 1.12, length: [4.6, 6.2] });
      default: return base({ name: stockName(p), turn: dir * lerp(1.8, 3.0) * m });
    }
  }

  const g = bowlerGifts(p); // v8.1: a specialist reaches for his weapon more often
  const table = style === 'swing'
    ? [[0.25, 'stock'], [0.25 * g.movement, 'out'], [0.2 * g.movement, 'in'], [0.1 * g.yorker, 'yorker'], [0.1 * g.bouncer, 'bouncer'], [0.1 * g.slower, 'slower']]
    : [[0.25, 'stock'], [0.2 * g.movement, 'away'], [0.2 * g.movement, 'seamIn'], [0.1 * g.yorker, 'yorker'], [0.12 * g.bouncer, 'bouncer'], [0.08 * g.slower, 'slower'], [0.05, 'cutter']];
  switch (pick(table, rnd())) {
    case 'out': return base({ name: 'Outswinger', swing: lerp(1.6, 2.6) * m });
    case 'in': return base({ name: 'Inswinger', swing: -lerp(1.6, 2.6) * m });
    case 'away': return base({ name: 'Seam away', turn: lerp(0.8, 1.5) * m });
    case 'seamIn': return base({ name: 'Seam in', turn: -lerp(0.8, 1.5) * m });
    case 'cutter': return base({ name: 'Off-cutter', turn: -lerp(1.6, 2.4) * m, speedMul: 0.9 });
    case 'yorker': return base({ name: 'Yorker', length: [0.9, 1.5], speedMul: 1.02 });
    case 'bouncer': return base({ name: 'Bouncer', length: [7.4, 8.4], speedMul: 1.04 });
    case 'slower': return base({ name: 'Slower ball', speedMul: 0.74 });
    default: return base();
  }
}

// Arcade display speed in km/h (the game's metres per second scaled so pace reads like real pace).
export const displayKmh = (ms) => Math.round(ms * 3.6 * 1.35);
