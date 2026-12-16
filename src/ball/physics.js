// Pure ball physics helpers. Coordinates: x = right (camera view from behind the
// batter), y = up, z = along the pitch. Bowler end is at BOWL_Z, batter end at BAT_Z.
// The batter faces -z; balls that are hit travel toward -z.

export const G = 9.8;
export const BALL_R = 0.1;
export const BAT_Z = 10;
export const BOWL_Z = -10;
export const CONTACT_Z = BAT_Z - 0.7;
export const CONTACT_HALF = 1.3; // half-length of the bat's hitting window along z
export const BOUNDARY = 62;
export const STUMP_HALF_WIDTH = 0.14;
export const STUMP_HEIGHT = 0.71;
export const WIDE_LINE = 1.0;
export const CREASE_Z = BAT_Z - 1.22; // popping crease; the batter stands behind it (larger z)
export const STANCE_X = -0.4;          // middle-stump guard
import { classifyShot, SHOT_LABEL } from '../batting/shots.js';
import { edgeChance, edgeVelocity, moveEdgeChance, edgeRoll } from './edges.js';
import { battingFit, timingEffect, mishitShape, NEUTRAL_FIT } from '../batting/batting.js';

export const LOFT_CARRY = 0.83;
const PITCH_BOUNCE_VZ = 0.78;
const PITCH_BOUNCE_VY = 0.55;
const FIELD_BOUNCE = 0.5;
const FIELD_BOUNCE_H = 0.85;
const ROLL_DECEL = 6.5; // v7.8: was 2.0 (a ball hit at 25 m/s rolled 150 m); real outfields stop it in about 60 to 80 m

// Compute release position/velocity so the ball pitches `length` metres in front of the
// batter's stumps and arrives at x = `line` at the stumps. `swing` (m/s^2, sideways, in the air)
// and `turn` (m/s kick sideways at the pitch) bend the path but the ball still arrives at `line`.
export function makeDelivery({ speed, length, line, swing = 0, turn = 0, bvy = PITCH_BOUNCE_VY, bvz = PITCH_BOUNCE_VZ }) {
  const x0 = 0.2, y0 = 2.1, z0 = BOWL_Z + 0.5;
  const landZ = BAT_Z - length;
  const t = (landZ - z0) / speed;
  const vy = (BALL_R - y0 + 0.5 * G * t * t) / t;
  const tAfter = length / (speed * bvz);
  const vx = (line - x0 - 0.5 * swing * t * t - swing * t * tAfter - turn * tAfter) / (t + tAfter);
  const pitchX = x0 + vx * t + 0.5 * swing * t * t;
  return { pos: [x0, y0, z0], vel: [vx, vy, speed], ax: swing, turn, pitchX, bvy, bvz };
}

// Advance a ball one step. `ball` = { x,y,z,vx,vy,vz,bounces,onPitch }.
// Returns true if it bounced this step.
export function stepBall(ball, dt) {
  let bounced = false;
  ball.vy -= G * dt;
  if (ball.onPitch && ball.ax) ball.vx += ball.ax * dt; // swing acts until the pitch
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  if (ball.y <= BALL_R && ball.vy < 0) {
    ball.y = BALL_R;
    if (Math.abs(ball.vy) < 1.5) {
      // Rolling on the ground. v6.5 guard: a ball that never bounced still counts as grounded, so fielders can
      // pick it up and a ball over the rope is a four, not a six (no normal shot hit this path in testing).
      if (ball.bounces === 0) ball.bounces = 1;
      ball.vy = 0;
      const sp = Math.hypot(ball.vx, ball.vz);
      if (sp > 0) {
        const ns = Math.max(0, sp - ROLL_DECEL * dt);
        ball.vx *= ns / sp;
        ball.vz *= ns / sp;
      }
    } else {
      bounced = true;
      ball.bounces++;
      if (ball.onPitch) {
        ball.vy *= -(ball.bvy || PITCH_BOUNCE_VY); // v8.1.1: the ground's bounce and pace off the pitch ride on the ball
        ball.vz *= ball.bvz || PITCH_BOUNCE_VZ;
        ball.vx += ball.turn || 0;
        ball.pitchX = ball.x;
        ball.onPitch = false;
      } else {
        ball.vy *= -FIELD_BOUNCE;
        ball.vx *= FIELD_BOUNCE_H;
        ball.vz *= FIELD_BOUNCE_H;
      }
    }
  }
  return bounced;
}

// timing t in [-1, 1]: negative = early (leg side, -x), positive = late (off side, +x).
// aim in [-1, 0, 1], loft boolean, defend = block. ballY/ballX describe the ball at the bat
// (ballX relative to the batter), spin = facing a spinner, advance 0..1 = stepped down the pitch.
// pitchLen (v6.3) = metres in front of the batter where the ball pitched, move 0..1 = how much it swung/seamed/turned.
// rnd() decides edges; the default never edges so the function is deterministic.
// Angles: thetaDeg 0 is straight down the ground, +90 square on the off side, beyond 90 is behind square
// (third man), negative is the leg side.
// Returns { vel:[x,y,z], quality, mishit, edge, type, label }.
export function computeShot({
  t, aim = 0, loft = false, ballSpeed = 24, power = 1, defend = false,
  ballY = 0.8, ballX = 0, spin = false, advance = 0, rnd = () => 0.999,
  edgeFrom = 0.5, edgeMax = 0.55, pitchLen = null, move = 0, force = null, moveEdge = 0, moveDir = 0, moveEdgeMul = 1, strengths = null, v8off = null, setup = 0, placeSd = 0,
}) {
  const off = v8off || {};   // v8.0 A/B switches for tools/balance.cjs (V8OFF=fit,timing,mishit): any key set switches that part off
  const tc = Math.max(-1, Math.min(1, t));
  let quality = 1 - Math.abs(tc) * 0.75;
  // v6.6: the direction keys (aim) pick the shot family; timing only nudges the angle (it no longer steers by up to 40 degrees)
  // and sets quality. `lineAdj` bends the shot a few degrees toward where the ball is (outside off goes off side).
  const lineAdj = Math.max(-6, Math.min(6, (ballX - 0.4) * 8));
  let thetaDeg = tc * 14 + aim * 25 + lineAdj;
  let type = classifyShot({ thetaDeg: aim * 25, loft, defend, ballY, ballX, spin, pitchLen, aim, t: tc, ballSpeed, legacy: !!off.newshots });
  if (force && SHOT_LABEL[force] && force !== 'edge') type = force; // nets shot picker (v6.6)
  const dirOf = aim !== 0 ? Math.sign(aim) : 0;
  // v8.0: footwork and the batter's strengths (src/batting/batting.js). With the length unknown (older callers) nothing changes.
  const bf = pitchLen != null && type !== 'edge' && !off.fit ? battingFit({ type, advance: advance > 0, pitchLen, spin, strengths, defend, loft, setup: off.setup ? 0 : setup, legacy: !!off.newshots, noMenace: !!off.menace, ballSpeed, ballY }) : NEUTRAL_FIT;
  quality = Math.max(0.05, Math.min(1, quality * bf.qMul));
  const mishit = Math.abs(tc) > bf.mishitAt;
  const te = off.timing ? { kind: timingEffect({ tc, loft, defend }).kind, speedMul: 1, elevAdd: 0, elevMul: 1 } : timingEffect({ tc, loft, defend });
  const why = { foot: bf.foot, band: bf.band, fit: bf.fit, skill: bf.skill, timingKind: te.kind };

  // Edges: a thin nick behind the batter, more likely with poor timing, a ball outside off or a moving ball.
  // v7.9.1: plus movement edges (swing, seam, turn beating the bat), which do not need poor timing. One roll decides both.
  const ec = Math.min(edgeMax * 1.4, edgeChance({ tc, edgeFrom, edgeMax, ballX, move, defend }) * bf.edgeMul);
  const me = moveEdgeChance({ tc, move, ballX, defend, spin, k: moveEdge }) * (1 + (bf.edgeMul - 1) * 0.5) * moveEdgeMul;
  if (ec > 0 || me > 0) {
    const r = rnd();
    const roll = edgeRoll(r, ec, me);
    if (roll.edge) {
      const e = edgeVelocity(tc, rnd, { side: roll.kind === 'movement' ? (moveDir || (tc >= 0 ? 1 : -1)) : 0, defend, spin });
      return {
        vel: e.vel, quality: 0.2, mishit: false, edge: true, edgeKind: roll.kind, toSlips: e.toSlips, type: 'edge', label: SHOT_LABEL.edge, ...why,
      };
    }
  }

  let elevDeg = loft ? 18 + 22 * quality : 3 + (1 - quality) * 14;
  let speed = (8 + 26 * quality) * (0.85 + 0.3 * Math.min(1, ballSpeed / 30));
  const clampTheta = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  switch (type) {
    case 'defence':
      speed = 2.5 + 4 * quality; elevDeg = 2 + (1 - quality) * 8; thetaDeg = clampTheta(tc * 8 + aim * 6, -16, 16); break;
    // Angles: 0 = straight, +90 = square on the off side, beyond 90 = behind square (third man); negative = leg side.
    case 'cut': // square cut: early = toward point, late = square
      thetaDeg = clampTheta(82 + 22 * tc + 8 * aim, 50, 108);
      elevDeg = loft ? 15 + 12 * quality : 2 + (1 - quality) * 10; speed *= 0.95; break;
    case 'lateCut': // late cut: past the slips toward third man
      thetaDeg = clampTheta(108 + 12 * tc + 8 * aim, 100, 128);
      elevDeg = 2 + (1 - quality) * 8; speed *= 0.82; break;
    case 'upperCut': // lofted over the cordon
      thetaDeg = clampTheta(100 + 12 * tc + 8 * aim, 85, 122);
      elevDeg = 22 + 14 * quality; speed *= 0.95; break;
    case 'pull': // early = in front of square (mid-wicket), late = behind square (fine leg)
      thetaDeg = clampTheta(-(78 + 25 * tc) + 8 * aim, -125, -45);
      elevDeg = loft ? 14 + 18 * quality : 4 + (1 - quality) * 14; break;
    case 'hook': // a pull at a quick short ball, in the air
      thetaDeg = clampTheta(-(92 + 22 * tc) + 8 * aim, -130, -60);
      elevDeg = 18 + 16 * quality; speed *= 1.03; break;
    case 'sweep':
      thetaDeg = clampTheta(-(62 + 25 * tc) + 8 * aim, -115, -35);
      elevDeg = loft ? 12 + 16 * quality : 2 + (1 - quality) * 10; speed *= 0.8; break;
    case 'reverseSweep': // off side, behind square
      thetaDeg = clampTheta(100 + 20 * tc + 8 * aim, 75, 128);
      elevDeg = 2 + (1 - quality) * 10; speed *= 0.8; break;
    // v6.6: explicit angles so every shot has its own spread. Early = in front of square, late = squarer or finer.
    case 'drive': // straight
      thetaDeg = clampTheta(tc * 14 + lineAdj, -24, 24); break;
    case 'cover':
      thetaDeg = clampTheta(28 + 18 * tc + lineAdj * 0.5, 10, 55); break;
    case 'onDrive':
      thetaDeg = clampTheta(-(30 + 20 * tc) + lineAdj * 0.5, -70, -10); speed *= 0.97; break;
    case 'flick': // from straight mid-wicket (early) to fine leg (late)
      thetaDeg = clampTheta(-(48 + 34 * tc) + lineAdj * 0.5, -98, -10); speed *= 0.95; break;
    case 'glance': // v8.23: a late flick off the pads, fine of square leg
      thetaDeg = clampTheta(-(112 + 28 * tc) + lineAdj * 0.4, -150, -96); speed *= 0.95; break;
    case 'squareDrive': // v8.23: front foot, hit square on the off side
      thetaDeg = clampTheta(66 + 18 * tc + lineAdj * 0.4, 48, 84); speed *= 0.97; break;
    case 'punch': // v8.23: back foot, a firm push along the ground between mid-off and cover
      thetaDeg = clampTheta((dirOf > 0 ? 24 : 4) + 16 * tc + lineAdj * 0.5, -12, 46); speed *= 0.96; break;
    case 'scoop': // v8.23: over the keeper's head to fine leg; hard to time, so quality and timing decide how far
      thetaDeg = clampTheta(-(142 + 18 * tc), -168, -122); elevDeg = 30 + 12 * quality; speed *= 0.66; break;
    case 'lofted': // straight, or over cover when the off side was asked for
      thetaDeg = dirOf > 0 ? clampTheta(28 + 18 * tc + lineAdj * 0.5, 10, 55) : clampTheta(tc * 14 + lineAdj, -24, 24); break;
    case 'slog': // over mid-wicket
      thetaDeg = clampTheta(-(42 + 24 * tc), -90, -18); break;
    default: break;
  }
  // v8.23: AI placement error. The AI picks a gap and then hit it to the degree every time; `placeSd` (degrees, from the difficulty)
  // spreads its shots around that line, more when the contact is poor. One rnd draw, so replays match. V8OFF=placement removes it.
  if (placeSd > 0 && type !== 'defence' && !off.placement) {
    const u = rnd() + rnd() - 1; // triangular, -1..1
    thetaDeg += u * placeSd * (0.6 + 0.8 * (1 - quality)) * 1.6;
  }
  // v8.0: timing and footwork shape the ball's elevation and pace; a mishit is a believable one (leading edge, inside edge,
  // top edge, toe end) with its own direction, height and weak pace.
  elevDeg = Math.max(1, elevDeg * te.elevMul + te.elevAdd + (off.elev ? 0 : defend ? 0.5 : 1) * bf.elevAdd);
  speed *= te.speedMul * bf.speedMul;
  speed *= power * (1 + 0.1 * advance);
  // v8.23: the ball has no drag, so a lofted drive timed 0.3 off still cleared the rope. Lofted shots carry less; a clean hit is
  // still a six, a mistimed one is a catch or a four. V8OFF=loftcarry restores the old carry.
  if ((type === 'lofted' || type === 'slog') && !off.loftcarry) speed *= LOFT_CARRY;
  let mishitKind = null;
  if (mishit && off.mishit) { elevDeg = Math.max(elevDeg, 28); speed *= 0.5; }
  else if (mishit) {
    const m = mishitShape(tc, rnd, thetaDeg);
    mishitKind = m.kind; thetaDeg = m.thetaDeg; elevDeg = m.elevDeg; speed *= m.speedMul;
  }
  const theta = (thetaDeg * Math.PI) / 180;
  const elev = (elevDeg * Math.PI) / 180;
  const h = Math.cos(elev) * speed;
  return {
    vel: [Math.sin(theta) * h, Math.sin(elev) * speed, -Math.cos(theta) * h],
    quality, mishit, edge: false, type, label: type === 'defence' && bf.foot === 'back' ? 'Back-foot defence' : SHOT_LABEL[type], thetaDeg, mishitKind, ...why,
  };
}

// Where (x,z) and when an airborne ball first comes down to ground level.
export function predictLanding(ball) {
  const t =
    (ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * G * Math.max(0, ball.y - BALL_R))) / G;
  return { t, x: ball.x + ball.vx * t, z: ball.z + ball.vz * t };
}

// Runs for a ball fielded at `elapsed` seconds after the hit, `throwDist` metres from the stumps.
export function runsForFielding(elapsed, throwDist) {
  const total = elapsed + throwDist / 24;
  return Math.max(0, Math.min(3, Math.floor(total / 2.2)));
}
