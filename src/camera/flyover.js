// v8.31, pure: the opening flyover. It looks past the roofline at the ground's signature landmark, then comes down into the
// view you play from. The camera stays well inside the boundary rope the whole way, so it cannot pass through a stand, a bank,
// a tree or terrain at any ground: the landmark is only looked at, from a distance. A path is a function of time returning
// { pos:[x,y,z], look:[x,y,z], hfov } (hfov in degrees, for broadcast.js's lensFov).
import { broadcastHome, broadcastHfov } from './broadcast.js';

export const FLY_SECONDS = 4.5;          // the intro cards start after this
export const INTRO_HOLD = 2;             // seconds (sim time) before the first run-up once the intro has gone
export const SPLASH_START = FLY_SECONDS - 1.4; // the venue name fades in on the outfield as the camera lands (v8.33: sooner, since it now fades out as the title card comes in)
export const LANDMARK_AIM_HEIGHT = 40;   // metres up the landmark: above every roof, inside the hero and the peaks
export const FLY_HFOV = 60;

const START = { angle: -1.1, radius: 44, height: 30 }; // angle: radians round the ground from the play view
const PAN = 0.14;                        // radians either side of the landmark, within a phone's narrow portrait view
const PAN_END = 2.6, DOWN_FROM = 2.2;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (u) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
const mix = (a, b, u) => a + (b - a) * u;
const turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u; // the short way round

/** The view you play from: where the flyover ends, and the whole intro's view when there is no flyover. */
export function playView(role = 'bat') {
  const h = broadcastHome(role, 'run');
  return { pos: [...h.pos], look: [...h.look], hfov: broadcastHfov(role, 'run') };
}

/** Where to aim for a skyline plan's signature landmark (the first one), at the end of the ground the play view faces. */
export function landmarkTarget(plan) {
  const list = (plan && plan.landmarks) || [];
  const lead = list.length ? list.filter((l) => l.id === list[0].id) : [];
  const l = lead.find((x) => Math.sin(x.a) > 0) || lead[0];
  return l ? [Math.cos(l.a) * l.r, LANDMARK_AIM_HEIGHT, Math.sin(l.a) * l.r] : [0, LANDMARK_AIM_HEIGHT, 195];
}

const angles = (from, to) => {
  const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2];
  return { yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)) };
};

export function flyoverCamera(t, { target = landmarkTarget(null), role = 'bat' } = {}) {
  const end = playView(role);
  if (t >= FLY_SECONDS) return end;
  const s = smooth(t / FLY_SECONDS);
  const a = mix(Math.PI + START.angle, Math.PI, s), r = mix(START.radius, Math.hypot(end.pos[0], end.pos[2]), s);
  const pos = [Math.sin(a) * r, mix(START.height, end.pos[1], s), Math.cos(a) * r];
  const at = angles(pos, target), rest = angles(end.pos, end.look), down = smooth((t - DOWN_FROM) / (FLY_SECONDS - DOWN_FROM));
  const yaw = turn(at.yaw + mix(PAN, -PAN, smooth(t / PAN_END)), rest.yaw, down), pitch = mix(at.pitch, rest.pitch, down);
  const c = Math.cos(pitch) * 50;
  return { pos, look: [pos[0] + Math.sin(yaw) * c, pos[1] + Math.sin(pitch) * 50, pos[2] + Math.cos(yaw) * c], hfov: mix(FLY_HFOV, end.hfov, down) };
}
