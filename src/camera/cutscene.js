// Pure camera paths for the intro flyover and the end-of-innings celebration.
// A path is a function of time returning { pos:[x,y,z], look:[x,y,z] }.

export const INTRO_DURATION = 10; // v8.18 (Sego): was 16 s; v8.28: 10 s, for the venue card and the line-ups
import { homePosition } from './framing.js';
import { broadcastHome } from './broadcast.js';
export const HOME_POS = homePosition();
export const HOME_LOOK = [0, 1.2, -6];
// v8.15 (Sego): every cut scene stays at the Broadcast camera's distance, because the players do not hold up close. The intro ends on the
// Broadcast run-up view and the game fades from there to the chosen camera.
const TV = broadcastHome('bat', 'run');

// v8.18: one continuous move instead of stop-and-start keyframes. From high above the far stand it sweeps most of the way round
// the ground, coming down as it goes, and settles behind the bowler's arm. Cylindrical coordinates round the TV view's axis.
const END = { a: Math.PI, r: -TV.pos[2] - 1, h: TV.pos[1] };
const START = { a: Math.PI - 4.1, r: 78, h: 36, look: [0, 9, 0] };
const SETTLE = INTRO_DURATION - 0.7; // still for the last moment, under "PLAY!"
// already moving on the first frame (slope M), coming to rest at the end
const M = 0.8;
const ease = (u) => M * u + (3 - 2 * M) * u * u + (M - 2) * u * u * u;
const mix = (a, b, u) => a + (b - a) * u;

export function introCamera(t) {
  const s = ease(Math.max(0, Math.min(1, t / SETTLE)));
  const a = mix(START.a, END.a, s), r = mix(START.r, END.r, s), h = mix(START.h, END.h, s);
  if (s >= 1) return { pos: [...TV.pos], look: [...TV.look] };
  return { pos: [Math.sin(a) * r, h, Math.cos(a) * r - 1], look: START.look.map((v, i) => mix(v, TV.look[i], s)) };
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
  if (t < 2.4) return 'title'; // v8.28: with the venue flash card
  if (t < 5.2) return 'cards'; // v8.28: the two line-ups
  if (t < 7.3) return 'weather'; // v8.6: the weather report
  if (t < 9.2) return 'batters'; // v8.6: the opening batters and bowler
  return 'play';
}
