// v8.2, pure: the AI captain's per-batter tweaks. The presets (src/fielding/fielding.js) set the shape of the field; this moves up to two
// fielders to suit the batter in front of him: a leg slip for one who struggles on the back foot, a short cover for one who
// struggles on the front foot, a silly point for one who struggles against spin. Only the balanced and attacking presets are
// touched (defend and death are deliberately fixed), and a catcher is taken from the ring or a third slip, never a boundary rider.
// Coordinates as in fielding.js: x right (off side), z along the pitch, the batter at BAT_Z, leg side is -x.
import { BAT_Z } from '../ball/physics.js';

const WEAK = -0.25;     // a strength at or below this is a weakness
const MAX_MOVES = 2;
// Where a catcher goes, and which fielders of each preset may be taken to fill the spot (the first one not already moved).
const SPOTS = {
  legSlip: { to: [-3.0, BAT_Z + 7.6], say: 'Leg slip: he is shaky on the back foot' },
  shortCover: { to: [9, 3], say: 'Short cover: he is shaky on the front foot' },
  sillyPoint: { to: [4.2, BAT_Z - 2.6], say: 'Silly point: he is shaky against spin' },
};
const DONORS = {
  pace: { balanced: [[8, -24], [-14, -10]], attacking: [[3.6, BAT_Z + 7.6]] },
  spin: { balanced: [[-36, -28], [16, -8]], attacking: [[-2.2, BAT_Z - 4], [16, -8]] },
};
const near = (f, p) => Math.hypot(f[0] - p[0], f[1] - p[1]);

/**
 * @param {{keeper:number[], fielders:number[][]}} setting a preset's field
 * @param {{ preset:string, kind:'pace'|'spin', strengths:{front:number, back:number, spin:number, pace:number} }} ctx
 * @returns {{ setting: object, reason: string }} a new setting (the input is never changed) and why, or '' when nothing moved
 */
export function tuneField(setting, { preset, kind, strengths }) {
  const copy = { keeper: [...setting.keeper], fielders: setting.fielders.map((f) => [...f]) };
  const donors = (DONORS[kind] || {})[preset];
  if (!donors || !strengths) return { setting: copy, reason: '' };
  const wants = [];
  if (strengths.back <= WEAK && kind === 'pace') wants.push(['legSlip', strengths.back]);
  if (strengths.front <= WEAK) wants.push(['shortCover', strengths.front]);
  if (strengths.spin <= WEAK && kind === 'spin') wants.push(['sillyPoint', strengths.spin]);
  wants.sort((a, b) => a[1] - b[1]);
  const used = new Set();
  const said = [];
  for (const [name] of wants) {
    if (used.size >= MAX_MOVES) break;
    const spot = SPOTS[name];
    if (copy.fielders.some((f) => near(f, spot.to) < 2.5)) continue; // somebody is already there
    let pick = -1;
    for (const d of donors) {
      const i = copy.fielders.findIndex((f, k) => !used.has(k) && near(f, d) < 1);
      if (i >= 0) { pick = i; break; }
    }
    if (pick < 0) continue;
    copy.fielders[pick] = [...spot.to];
    used.add(pick);
    said.push(spot.say);
  }
  return { setting: copy, reason: said.join(' · ') };
}
