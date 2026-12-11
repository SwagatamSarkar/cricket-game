// v8.9: batting hand. Pure helpers, no sim randomness (a separate hash, so a roster's own
// rnd() sequence and every existing seeded match are unchanged).
//
// Convention: world +x is the off side for a RIGHT-hander. sideSign('L') = -1 mirrors x (and shot
// angles' sign) so screen-relative keys keep working: Left arrow always drives to the screen's left.

export const LEFT_PER_TEAM = 3;            // about 3 of 11 (Sego, 2026-12-11)

export function hashHand(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

// Exactly LEFT_PER_TEAM left-handers per squad, chosen from the eight batting-capable players
// (bowlers stay right-handed). Returns an array of 'L' | 'R' in the same order as `players`.
export function assignHands(teamId, players, count = LEFT_PER_TEAM) {
  const ranked = players
    .map((p, i) => ({ i, ok: p.role !== 'bowler', h: hashHand('hand:' + teamId + ':' + p.name) }))
    .filter((e) => e.ok)
    .sort((a, b) => a.h - b.h || a.i - b.i)
    .slice(0, count);
  const left = new Set(ranked.map((e) => e.i));
  return players.map((_, i) => (left.has(i) ? 'L' : 'R'));
}

export const handOf = (p) => (p && p.hand === 'L' ? 'L' : 'R');
export const isLeft = (p) => handOf(p) === 'L';
export const sideSign = (p) => (isLeft(p) ? -1 : 1);

// Mirror a world x (metres) or a shot angle's sign for a left-hander; identity for a right-hander.
export const mirrorX = (x, p) => x * sideSign(p);

// Shot names read from the batter's own off side, so the screen key stays the same but the name flips.
const SWAP = [['cover', 'on'], ['off', 'on'], ['square cut', 'pull'], ['cut', 'pull'], ['point', 'square leg'], ['mid-off', 'mid-on'], ['extra cover', 'midwicket']];
export function shotName(name, p) {
  if (!isLeft(p) || typeof name !== 'string') return name;
  let out = name;
  for (const [a, b] of SWAP) {
    const re = new RegExp(`\\b${a}\\b`, 'i');
    if (re.test(out)) { out = out.replace(re, b); break; }
  }
  return out;
}

// `worldSide` is 'off' for world +x (the right-hander's off side). Returns the batter's own word for it.
export const sideLabel = (worldSide, p) => {
  const off = worldSide === 'off';
  return (off !== isLeft(p)) ? 'off' : 'leg';
};

// A field setting { keeper: [x, z], fielders: [[x, z], ...] } is written for a right-hander (+x = his off side).
// For a left-hander return a mirrored copy (new arrays; the preset tables are never touched).
export function mirrorField(setting, p) {
  if (!isLeft(p)) return setting;
  return { ...setting, keeper: [-setting.keeper[0], setting.keeper[1]], fielders: setting.fielders.map(([x, z]) => [-x, z]) };
}
