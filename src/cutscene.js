// Pure camera paths for the intro flyover and the end-of-innings celebration.
// A path is a function of time returning { pos:[x,y,z], look:[x,y,z] }.

export const INTRO_DURATION = 16.0;
import { homePosition } from './framing.js';
export const HOME_POS = homePosition();
export const HOME_LOOK = [0, 1.2, -6];

// time (s), camera position, look-at point
const KEYS = [
  [0.0, [-60, 30, 52], [0, 4, 0]],
  [2.7, [-34, 14, -40], [0, 2, 0]],
  [4.9, [2.8, 1.9, -13.6], [0, 1.3, 6]],
  [7.0, [0.9, 2.0, 3.8], [-0.2, 1.3, 9.7]],
  [10.0, [0.5, 2.0, 2.4], [-0.2, 1.3, 9.7]], // v8.6: a slow settle behind the weather card
  [14.0, [0.5, 2.0, 2.4], [-0.2, 1.3, 9.7]], // v8.6: holds while the opening batters' cards show
  [INTRO_DURATION, HOME_POS, HOME_LOOK],
];

// Catmull-Rom through the keyframes, evaluated at u in [0,1] between keys i and i+1.
const cr = (p0, p1, p2, p3, u) => {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
};
const sm = (u) => u * u * (3 - 2 * u);

function sample(t, which) {
  const n = KEYS.length;
  const tt = Math.max(KEYS[0][0], Math.min(KEYS[n - 1][0], t));
  let i = 0;
  while (i < n - 2 && tt > KEYS[i + 1][0]) i++;
  const [t0, , ] = KEYS[i];
  const t1 = KEYS[i + 1][0];
  const u = sm((tt - t0) / (t1 - t0));
  const g = (k) => KEYS[Math.max(0, Math.min(n - 1, k))][which];
  return [0, 1, 2].map((a) => cr(g(i - 1)[a], g(i)[a], g(i + 1)[a], g(i + 2)[a], u));
}

export function introCamera(t) {
  return { pos: sample(t, 1), look: sample(t, 2) };
}

// Slow orbit around the middle of the pitch while the players celebrate.
const celebrateCamera = (t) => {
  const a = Math.PI * 0.9 + t * 0.2;
  const r = 17 - Math.min(t, 6) * 0.5;
  const h = 2.4 + Math.min(t, 6) * 0.5;
  return { pos: [Math.sin(a) * r, h, Math.cos(a) * r - 1], look: [0, 1.5, 0] };
};

// v8.0.3: the end of an innings and the end of the match no longer share one shot.
//  break : a calm push-in along the pitch from the bowler's end toward the players walking off (no fireworks).
//  won   : a faster orbit that cranes up and out over the celebration.
//  lost  : a low, slow drift away from a dejected group, looking down at the middle.
//  tied  : a steady, level orbit, neither a celebration nor a collapse.
export const OUTRO_KINDS = ['break', 'won', 'lost', 'tied'];
export function outroCamera(t, kind = 'celebrate') {
  if (kind === 'break') {
    const u = Math.min(t, 9);
    return { pos: [3.2 - 0.12 * u, 2.1 - 0.03 * u, 22 - 0.95 * u], look: [0, 1.3, 0] };
  }
  if (kind === 'won') {
    const a = Math.PI * 0.9 + t * 0.34;
    const r = 15.5 - Math.min(t, 8) * 0.25;
    const h = 1.9 + Math.min(t, 8) * 0.95;
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r - 1], look: [0, 1.7 + 0.15 * Math.min(t, 8), 0] };
  }
  if (kind === 'lost') {
    const u = Math.min(t, 10);
    const a = Math.PI * 1.15;
    const r = 10 + u * 0.9;
    return { pos: [Math.sin(a) * r, 1.5 + u * 0.17, Math.cos(a) * r], look: [0, 0.9, 0] };
  }
  if (kind === 'tied') {
    const a = Math.PI * 0.5 + t * 0.12;
    return { pos: [Math.sin(a) * 15, 3.4, Math.cos(a) * 15], look: [0, 1.4, 0] };
  }
  return celebrateCamera(t);
}
// How long the cutscene plays before the card appears (the match ending gets longer to be seen).
export const outroShowFor = (kind) => (kind === 'won' ? 6.5 : kind === 'lost' ? 5.5 : kind === 'tied' ? 5 : kind === 'break' ? 3.8 : 4.2);

// Which intro stage is showing at time t.
export function introStage(t) {
  if (t < 3.3) return 'title';
  if (t < 7.1) return 'cards';
  if (t < 11.0) return 'weather'; // v8.6: the weather report
  if (t < 14.4) return 'batters'; // v8.6: the opening batters and bowler
  return 'play';
}
