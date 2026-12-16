// v6.6.2, pure: batting intent. A stance you set with Q (more defensive) and E (more attacking) that trades scoring
// power against how much of the ball you can reach and how likely an edge is. Balanced changes nothing.
export const INTENTS = ['defend', 'balanced', 'attack'];
export const INTENT_LABEL = { defend: 'Defend', balanced: 'Balanced', attack: 'Attack' };
export const normalizeIntent = (v) => (INTENTS.includes(v) ? v : 'balanced');
const T = {
  defend: { power: 0.8, accept: 1.15, edgeFrom: 0.1, edgeMax: -0.1, moveEdge: 0.8 },
  balanced: { power: 1, accept: 1, edgeFrom: 0, edgeMax: 0, moveEdge: 1 },
  attack: { power: 1.12, accept: 0.85, edgeFrom: -0.1, edgeMax: 0.1, moveEdge: 1.15 },
};
export const stepIntent = (cur, dir) => INTENTS[Math.max(0, Math.min(INTENTS.length - 1, INTENTS.indexOf(normalizeIntent(cur)) + dir))];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// `assist` is an entry of ASSIST in timing.js; returns a copy adjusted for the stance.
export function applyIntent(assist, intent) {
  const t = T[normalizeIntent(intent)];
  return { ...assist, accept: assist.accept * t.accept, power: (assist.power ?? 1) * t.power,
    edgeFrom: clamp(assist.edgeFrom + t.edgeFrom, 0.3, 0.9), edgeMax: clamp(assist.edgeMax + t.edgeMax, 0.1, 0.8),
    moveEdge: (assist.moveEdge ?? 0) * t.moveEdge };
}
