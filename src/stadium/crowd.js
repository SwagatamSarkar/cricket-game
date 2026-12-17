// v7.5 crowd behaviour, as a pure model (no three.js, no sim randomness, so it can never disturb a replay).
// The stadium shader only reads the numbers this file produces: who supports whom, how the sides react, how tense it is.

// ---- crowd detail (a visual setting, separate from the graphics tier)
export const CROWD_DETAILS = ['low', 'normal', 'full'];
export const CROWD_DETAIL_LABEL = { low: 'Low', normal: 'Normal', full: 'Full' };
export const DETAIL = {
  //        density: fraction of spectators drawn on top of the tier; flags: share of flag-wavers shown; idle: chatter hops;
  //        wave: automatic Mexican wave; amp: how strongly the sides react
  low:    { density: 0.6, flags: 0,   idle: 0, wave: false, amp: 0.8 },
  normal: { density: 1,   flags: 0.5, idle: 1, wave: true,  amp: 1 },
  full:   { density: 1,   flags: 1,   idle: 1, wave: true,  amp: 1.2 },
};
export function normalizeDetail(v) { return CROWD_DETAILS.includes(v) ? v : 'normal'; }

// ---- home ground bias: a city favours its own team
const HOME = {
  India: 'IND', Australia: 'AUS', England: 'ENG', Pakistan: 'PAK', 'South Africa': 'RSA', 'New Zealand': 'NZL',
  'Sri Lanka': 'SRI', Bangladesh: 'BAN', 'West Indies': 'WIN', Barbados: 'WIN', 'Saint Lucia': 'WIN', 'Saint Vincent': 'WIN', Jamaica: 'WIN', 'Trinidad and Tobago': 'WIN', 'Saint Kitts and Nevis': 'WIN', Afghanistan: 'AFG',
  Ireland: 'IRE', Zimbabwe: 'ZIM', Netherlands: 'NED', Scotland: 'SCO', Namibia: 'NAM', USA: 'USA', Canada: 'CAN', UAE: 'UAE', Kenya: 'KEN', Italy: 'ITA',
};
export function homeTeamFor(country) { return HOME[country] || null; }

// Share of seats for the batting side's fans (a), the fielding side's fans (b), rest neutral.
export function splitFor({ homeId = null, batId, fieldId }) {
  if (homeId && homeId === batId) return { a: 0.6, b: 0.08, neutral: 0.32 };
  if (homeId && homeId === fieldId) return { a: 0.08, b: 0.6, neutral: 0.32 };
  return { a: 0.42, b: 0.22, neutral: 0.36 };
}
// 0 = neutral, 1 = batting side's fans, 2 = fielding side's fans, from one random draw per seat.
export function sideOf(r, split) { return r < split.a ? 1 : r < split.a + split.b ? 2 : 0; }

// ---- match pressure, 0 (relaxed) to 1 (nerve-shredding)
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export function pressureOf({ chasing, target, runs = 0, wickets = 0, legalBalls = 0, maxBalls = 30, maxWickets = 10 }) {
  const progress = clamp01(legalBalls / Math.max(1, maxBalls));
  const wFrac = clamp01(wickets / Math.max(1, maxWickets));
  if (chasing && target) {
    const need = target - runs;
    if (need <= 0) return 0.2;
    const left = Math.max(0, maxBalls - legalBalls);
    if (left === 0 || wickets >= maxWickets) return 1;
    const rrr = (need / left) * 6;
    const pr = clamp01((rrr - 4) / 8);
    return clamp01((0.6 * pr + 0.4 * wFrac) * (0.45 + 0.55 * progress) + 0.1 * progress);
  }
  return clamp01(Math.min(0.8, 0.12 + 0.38 * progress + 0.3 * wFrac));
}
export function idleAmount(pressure) { return 0.25 + 0.75 * clamp01(pressure); }
// Crowd-noise floor for the audio: calm 0.1 up to 0.4 when it is tight.
export function noiseBase(pressure) { return 0.1 + 0.3 * clamp01(pressure); }

// ---- reactions: batting fans, fielding fans, neutrals. Each value runs -1 (groan and sit) to +1 (stand and cheer).
const TARGETS = {
  six:     { bat: 1,    field: -0.6,  neutral: 0.8,  hold: 3.5 },
  four:    { bat: 0.8,  field: -0.35, neutral: 0.6,  hold: 2.5 },
  wicket:  { bat: -0.9, field: 1,     neutral: 0.3,  hold: 3 },
  runs:    { bat: 0.25, field: 0,     neutral: 0.1,  hold: 1.2 },
  innings: { bat: 0.7,  field: 0.7,   neutral: 0.7,  hold: 4 },
};
export const REACTION_KINDS = Object.keys(TARGETS);

export class CrowdMood {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.v = { bat: 0, field: 0, neutral: 0 };
    this.t = { bat: 0, field: 0, neutral: 0 };
    this.hold = 0;
    this.waveIn = 35 + rnd() * 30;     // seconds of calm before the next automatic wave
    this.calm = 0;
  }
  hit(kind) {
    const k = TARGETS[kind];
    if (!k) return;
    for (const s of ['bat', 'field', 'neutral']) {
      if (this.hold <= 0 || Math.abs(k[s]) >= Math.abs(this.t[s])) this.t[s] = k[s];
    }
    this.hold = Math.max(this.hold, k.hold);
    this.calm = 0;
  }
  // Advances the envelopes; returns the seconds of Mexican wave to start (0 for none).
  step(dt, { allowWave = true, pressure = 0 } = {}) {
    if (this.hold > 0) this.hold -= dt;
    else for (const s of ['bat', 'field', 'neutral']) this.t[s] = Math.sign(this.t[s]) * Math.max(0, Math.abs(this.t[s]) - dt * 0.6);
    const up = 1 - Math.exp(-dt * 6), down = 1 - Math.exp(-dt * 1.6);
    for (const s of ['bat', 'field', 'neutral']) {
      const to = this.t[s], from = this.v[s];
      this.v[s] += (to - from) * (Math.abs(to) > Math.abs(from) ? up : down);
    }
    const quiet = Math.abs(this.v.bat) < 0.08 && Math.abs(this.v.field) < 0.08 && this.hold <= 0;
    this.calm = quiet ? this.calm + dt : 0;
    if (allowWave && quiet && pressure < 0.6 && this.calm >= this.waveIn) {
      this.calm = 0;
      this.waveIn = 35 + this.rnd() * 30;
      return 6;
    }
    return 0;
  }
}
