// v6.2, pure: practice mode (the nets).
//
// Batting nets use a ball machine you set up (pace, line, length, type; each can be Random). Bowling nets are
// the normal bowling controls (the ball marker setting applies). No score, overs or wickets. This file only decides what
// the machine bowls; the game turns it into a delivery with the same physics as a match.
// `rnd` is injectable (returns [0,1)) so the sequence can be made repeatable later (seeded matches are in v7.0).
import { PACES, PACE_LABEL } from '../bowling/bowlmeter.js';
import { LINES, LENGTHS, LINE_LABEL, LENGTH_LABEL } from '../match/match.js';
import { rand } from '../core/rng.js';

export const MACHINE_TYPES = ['straight', 'swing', 'seam', 'spin'];
export const TYPE_LABEL = { straight: 'Straight', swing: 'Swing', seam: 'Seam', spin: 'Spin' };
export const MACHINE_OPTIONS = {
  pace: [...PACES, 'random'],
  line: [...LINES, 'random'],
  length: [...LENGTHS, 'random'],
  type: [...MACHINE_TYPES, 'random'],
};
export const MACHINE_LABELS = {
  pace: { ...PACE_LABEL, random: 'Random' },
  line: { ...LINE_LABEL, random: 'Random' },
  length: { ...LENGTH_LABEL, random: 'Random' },
  type: { ...TYPE_LABEL, random: 'Random' },
};
export const DEFAULT_MACHINE = { pace: 'medium', line: 'middle', length: 'good', type: 'straight' };

// Anything missing or unknown (including corrupt storage) falls back to the default for that field.
export function normalizeMachine(m) {
  const out = {};
  for (const k of Object.keys(DEFAULT_MACHINE)) out[k] = m && MACHINE_OPTIONS[k].includes(m[k]) ? m[k] : DEFAULT_MACHINE[k];
  return out;
}

const pickOf = (list, rnd) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];

// Replace every Random with a concrete choice for this ball.
export function resolveMachine(m, rnd = rand) {
  const n = normalizeMachine(m);
  return {
    pace: n.pace === 'random' ? pickOf(PACES, rnd) : n.pace,
    line: n.line === 'random' ? pickOf(LINES, rnd) : n.line,
    length: n.length === 'random' ? pickOf(LENGTHS, rnd) : n.length,
    type: n.type === 'random' ? pickOf(MACHINE_TYPES, rnd) : n.type,
  };
}

// Ball speed in m/s (the game's units; displayKmh turns it into km/h). Spin is slower at every setting.
const SPEED = { slow: 18, medium: 24, fast: 29 };
const SPIN_SPEED = { slow: 14, medium: 16.5, fast: 19 };
export const machineSpeed = ({ pace = 'medium', type = 'straight' } = {}) => (type === 'spin' ? SPIN_SPEED : SPEED)[pace] ?? SPEED.medium;

// The machine's accuracy: a fraction of a bowler's own error, and never a wide.
export const MACHINE_ERR = 0.45;

// What the ball does in the air and off the pitch, in the same units as pickVariation in src/bowling/bowling.js:
// swing = sideways acceleration (m/s^2, +x off side), turn = sideways speed added at the pitch (m/s).
// Returns { name, swing, turn, speedMul, length: null } ; the direction is random for swing, seam and spin.
export function machineVariation(type, rnd = rand) {
  const sign = rnd() < 0.5 ? -1 : 1;
  const lerp = (lo, hi) => lo + (hi - lo) * rnd();
  const base = { swing: 0, turn: 0, speedMul: 1, length: null };
  switch (type) {
    case 'swing': { const s = lerp(1.6, 2.6); return { ...base, name: sign > 0 ? 'Outswinger' : 'Inswinger', swing: sign * s }; }
    case 'seam': { const t = lerp(0.9, 1.6); return { ...base, name: sign > 0 ? 'Seam away' : 'Seam in', turn: sign * t }; }
    case 'spin': { const t = lerp(1.8, 3.0); return { ...base, name: sign < 0 ? 'Off-break' : 'Leg-break', turn: sign * t }; }
    default: return { ...base, name: 'Straight' };
  }
}

// Which kind of bowler the machine looks like on screen: spin gets a spinner's run-up and action.
export const machineBowlerType = (type) => (type === 'spin' ? 'spin' : 'pace');

// The session counter for the nets HUD (balls faced or bowled).
export const ballsLabel = (n, mode) => `${n} ball${n === 1 ? '' : 's'} ${mode === 'bowl' ? 'bowled' : 'faced'}`;

// v6.6: the nets shot picker. 'auto' lets the game choose from your keys and the ball; any other value forces that shot
// (direction and quality still come from timing), so every shot can be tried against any ball.
export const FORCE_SHOTS = ['auto', 'drive', 'cover', 'onDrive', 'flick', 'glance', 'squareDrive', 'punch', 'scoop', 'cut', 'lateCut', 'upperCut', 'pull', 'hook', 'sweep', 'reverseSweep', 'lofted', 'slog', 'defence'];
export const normalizeForce = (v) => (FORCE_SHOTS.includes(v) ? v : 'auto');
