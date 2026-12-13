// Pure camera paths for the intro flyover and the end-of-innings celebration.
// A path is a function of time returning { pos:[x,y,z], look:[x,y,z] }.

export const INTRO_DURATION = 16.0;
import { homePosition } from './framing.js';
import { broadcastHome } from './broadcast.js';
export const HOME_POS = homePosition();
export const HOME_LOOK = [0, 1.2, -6];
// v8.15 (Sego): every cut scene stays at the Broadcast camera's distance, because the players do not hold up close. The intro ends on the
// Broadcast run-up view and the game fades from there to the chosen camera.
const TV = broadcastHome('bat', 'run');

// time (s), camera position, look-at point
const KEYS = [
  [0.0, [-60, 30, 52], [0, 4, 0]],
  [2.7, [-34, 17, -50], [0, 2, 0]],
  [4.9, [-6, 12, -46], [0, 0.5, -2]],
  [7.0, TV.pos, TV.look],
  [10.0, [1.5, 10.5, -41], TV.look], // a slow drift behind the weather and batter cards
  [14.0, [-1.5, 10.5, -41], TV.look],
  [INTRO_DURATION, TV.pos, TV.look],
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

// A point on an arc round the pitch, angle `a` (PI = straight behind the bowler's arm), radius `r`, height `h`.
const arc = (a, r, h, lookY = 1.2) => ({ pos: [Math.sin(a) * r, h, Math.cos(a) * r - 1], look: [0, lookY, 0] });
const celebrateCamera = (t) => arc(Math.PI + 0.3 - t * 0.06, 42, 11 + Math.min(t, 6) * 0.4, 1.5);

// v8.0.3: the end of an innings and the end of the match no longer share one shot. v8.15: all of them from far (see TV above).
//  break : a calm, short push-in from behind the bowler's arm (no fireworks).
//  won   : an orbit that cranes up over the celebration.
//  lost  : a slow drift away from a dejected group.
//  tied  : a steady, level orbit, neither a celebration nor a collapse.
export const OUTRO_KINDS = ['break', 'won', 'lost', 'tied'];
export function outroCamera(t, kind = 'celebrate') {
  if (kind === 'break') {
    const u = Math.min(t, 9);
    return { pos: [3.2 - 0.12 * u, 11 - 0.05 * u, -45 + 0.45 * u], look: [0, 1.2, 0] };
  }
  if (kind === 'won') return arc(Math.PI - 0.4 + t * 0.08, 42, 10 + Math.min(t, 8) * 1.2, 1.7);
  if (kind === 'lost') { const u = Math.min(t, 10); return arc(Math.PI + 0.3, 40 + u * 0.8, 9 + u * 0.2, 0.9); }
  if (kind === 'tied') return arc(Math.PI - 0.25 + t * 0.05, 42, 12, 1.4);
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
