import * as THREE from 'three';
import { createHumanoid } from './humanoid.js';
import { approach } from '../core/safe.js';
import { NEUTRAL_TRAITS } from './traits.js';
import { flawPose } from '../batting/mistime.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeIn = (t) => { t = clamp(t, 0, 1); return t * t; };
const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };

// ------------------------------------------------------------------ batter
// Right-handed batter standing side-on. In the rig's local frame: +z faces the off side,
// +x points at the bowler, +y up. The bat is described by its grip point G and blade
// angle phi (0 = hanging straight down, +ve swings it forward toward the bowler),
// with psi rotating the swing plane toward the off (+) or leg (-) side.
// Modes: 'stance' (batting), 'run' (heading set by the game; local +z = forward), 'rest' (non-striker).

export const BATTER_MODES = ['stance', 'run', 'rest', 'salute', 'milestone', 'out'];
const BLADE = 0.55; // grip-to-sweet-spot distance
const KEYS = ['gx', 'gy', 'gz', 'phi', 'psi', 'yaw', 'lean', 'stride', 'hipsY', 'pitch', 'hx'];
const STANCE = { gx: -0.02, gy: 0.82, gz: 0.42, phi: 0.2, psi: 0, yaw: 0, lean: 0.02, stride: 0, hipsY: 0.84, pitch: 0, hx: 0 };
const BACKLIFT = { gx: -0.3, gy: 1.2, gz: 0.3, phi: -2.3, psi: 0, yaw: -0.3, lean: 0, stride: 0, hipsY: 0.85, pitch: 0, hx: 0 };
const FOLLOW = { gx: 0.02, gy: 1.5, gz: 0.12, phi: 2.75, psi: 0, yaw: 0.9, lean: 0.15, stride: 1, hipsY: 0.92, pitch: 0.05, hx: 0.2 };
const P = (b, o) => ({ ...b, ...o });
export const OUT_HOLD = 1.5; // seconds a dismissed batter stands still before walking off
export const WALK_SPEED = 1.3; // m/s

// v7.3: cross-fades between whole poses. Batters and bowlers used to jump when their mode changed (run to stance, release to
// follow-through, celebration to rest). `cut()` remembers the last pose drawn and `emit()` blends away from it over `dur` seconds.
function makeBlender(rig, dur = 0.18) {
  const NUM = ['hipsY', 'hipsX', 'pitch', 'yaw', 'roll'], VEC = ['handR', 'handL', 'footR', 'footL'];
  const last = { hipsY: 0.85, hipsX: 0, pitch: 0, yaw: 0, roll: 0, handR: v3(), handL: v3(), footR: v3(), footL: v3() };
  const from = { hipsY: 0.85, hipsX: 0, pitch: 0, yaw: 0, roll: 0, handR: v3(), handL: v3(), footR: v3(), footL: v3() };
  const tmp = { handR: v3(), handL: v3(), footR: v3(), footL: v3() };
  let t = 1, seen = false;
  return {
    cut() { if (!seen) return; for (const k of NUM) from[k] = last[k]; for (const k of VEC) from[k].copy(last[k]); t = 0; },
    emit(p, dt) {
      const out = { ...p };
      if (t < 1 && seen) {
        t = Math.min(1, t + dt / dur);
        const w = smooth(t);
        for (const k of NUM) out[k] = from[k] + ((p[k] || 0) - from[k]) * w;
        for (const k of VEC) { tmp[k].copy(from[k]).lerp(p[k], w); out[k] = tmp[k]; }
      }
      for (const k of NUM) last[k] = out[k] || 0;
      for (const k of VEC) last[k].copy(out[k]);
      seen = true;
      rig.update(out);
    },
  };
}

// v8.6: heading snaps. The game sets a figure's heading directly (a batter turning at the crease, a keeper going from the crouch to a run),
// so it used to turn up to 180 degrees in one frame. `step` eases a big change at TURN_RATE and passes small, continuous changes
// straight through. A figure placed by the game (it jumped more than 0.3 m since last frame) and any frame with `enabled` false are
// never eased, so a batter's stance (which the bat contact depends on) is exact.
let TURN_ON = true;
/** `V8OFF=turnease` turns the heading ease off (main.js calls this every frame). */
export function setTurnEase(on) { TURN_ON = !!on; }
const TURN_RATE = 9; // rad/s, about 0.35 s for a half turn
const TURN_SNAP = 0.3; // rad: a change bigger than this in one frame is eased
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function makeTurnEase(root) {
  let written = null, target = 0, active = false, lx = NaN, lz = NaN;
  return {
    /** v8.9: the next step takes the heading as written (no eased turn): for a heading that must be right at once */
    snap() { written = null; },
    step(dt, enabled = true) {
      const ext = root.rotation.y, p = root.position;
      const moved = lx === lx ? Math.hypot(p.x - lx, p.z - lz) : 99;
      lx = p.x; lz = p.z;
      if (written === null || ext !== written) target = ext;
      if (!enabled || moved > 0.3 || written === null) { active = false; written = target; root.rotation.y = target; return; }
      const d = wrapPi(target - (written ?? target));
      if (!active && Math.abs(d) > TURN_SNAP) active = true;
      if (active) {
        const step = TURN_RATE * dt;
        if (Math.abs(d) <= step + 0.02) { active = false; written = target; } else written = wrapPi(written + Math.sign(d) * step);
      } else written = target;
      root.rotation.y = written;
    },
  };
}

// v8.6 expressions (see `setFace` in src/players/humanoid.js): which face goes with which mode or reaction. Faces are visual only.
const FACE_BATTER = { stance: 'focus', run: 'focus', rest: 'neutral', salute: 'joy', milestone: 'joy', out: 'sad' };
const FACE_FIELD = {
  ready: 'neutral', stand: 'neutral', crouch: 'focus', run: 'focus', pick: 'focus', throw: 'focus', dive: 'focus', catch: 'focus', keeperTake: 'focus', bails: 'focus',
  cheer: 'joy', clap: 'joy', pump: 'roar', appeal: 'roar', four: 'joy', six: 'joy', out: 'focus',
  groan: 'sad', fumble: 'sad', hips: 'sad', shrug: 'sad', dejected: 'sad',
};
const WICKET_FACE = { fist: 'roar', roar: 'roar', arms: 'joy', sky: 'joy', clap: 'joy', point: 'joy', appeal: 'roar' };
const bowlerFaceFor = (kind) => (WICKET_FACE[kind] || (/^(four|six|miss|drop)/.test(kind || '') ? 'sad' : 'joy'));

// Each shot has its own backlift, contact-pose tweaks, follow-through and timing.
export const SHOT_POSES = {
  drive: { back: BACKLIFT, follow: FOLLOW, imp: {}, Ti: 0.12, Tf: 0.32 },
  cover: { back: BACKLIFT, follow: P(FOLLOW, { psi: 0.5, yaw: 1.2, phi: 2.6, hx: 0.25 }), imp: {}, Ti: 0.12, Tf: 0.34 },
  flick: { back: P(BACKLIFT, { phi: -2.0 }), follow: P(FOLLOW, { psi: -1.0, phi: 2.2, yaw: -0.2, stride: 0.7, gy: 1.3 }), imp: {}, Ti: 0.12, Tf: 0.3 },
  lofted: { back: P(BACKLIFT, { gy: 1.3, phi: -2.5 }), follow: P(FOLLOW, { gy: 1.8, phi: 3.05, yaw: 1.0, lean: 0.22, hipsY: 0.95 }), imp: {}, Ti: 0.13, Tf: 0.38 },
  slog: { back: P(BACKLIFT, { gy: 1.3, phi: -2.5, yaw: -0.5 }), follow: P(FOLLOW, { psi: -0.9, phi: 2.9, yaw: -0.6, lean: 0.26, stride: 0.8, gy: 1.7 }), imp: {}, Ti: 0.13, Tf: 0.38 },
  cut: { back: P(BACKLIFT, { gy: 1.35, phi: -2.6, yaw: -0.1, hipsY: 0.83 }), follow: P(FOLLOW, { psi: 1.3, phi: 1.9, gy: 1.2, yaw: 0.6, stride: 0.3, hx: -0.15, pitch: -0.05 }), imp: { yaw: 0.3, pitch: -0.05, hx: -0.12, stride: 0.2 }, Ti: 0.1, Tf: 0.3 },
  pull: { back: P(BACKLIFT, { gy: 1.25, phi: -2.5 }), follow: P(FOLLOW, { psi: -1.3, phi: 2.3, gy: 1.35, yaw: -0.7, stride: 0.2, lean: -0.1, hx: -0.1 }), imp: { yaw: -0.35, pitch: -0.1, hx: -0.1, stride: 0.2 }, Ti: 0.1, Tf: 0.3 },
  sweep: { back: P(BACKLIFT, { gy: 0.95, phi: -1.2, hipsY: 0.7, pitch: 0.15 }), follow: P(FOLLOW, { psi: -1.2, phi: 1.9, gy: 0.7, yaw: -0.5, hipsY: 0.5, pitch: 0.35, stride: 1 }), imp: { hipsY: 0.5, pitch: 0.35, stride: 1, yaw: -0.2 }, Ti: 0.14, Tf: 0.34 },
  defence: { back: P(BACKLIFT, { gy: 1.0, phi: -1.0, gx: -0.1 }), follow: P(STANCE, { gy: 0.6, phi: 0.1, stride: 0.7, pitch: 0.2, gx: 0.4 }), imp: { phi: 0.1, psi: 0, pitch: 0.2, stride: 0.7 }, Ti: 0.1, Tf: 0.22 },
};
// v7.11: the four shots that used to borrow another's pose now have their own, so each reads differently on screen.
// On drive: the cover drive mirrored, body opening to the leg side. Late cut: a short punch from beside the body at a ball that
// has come past him, lower and tighter. Upper cut: bat flung high over the slips, up on his toes. Hook: a full swing across the
// line at a ball at his head, weight falling away to leg.
SHOT_POSES.onDrive = { back: BACKLIFT, follow: P(FOLLOW, { psi: -0.55, yaw: 0.5, phi: 2.6, hx: 0.1, gz: 0.2 }), imp: { yaw: 0.3, psi: -0.4 }, Ti: 0.12, Tf: 0.34 };
SHOT_POSES.lateCut = { back: P(BACKLIFT, { gy: 1.3, phi: -2.4, yaw: -0.05, hipsY: 0.8 }), follow: P(FOLLOW, { psi: 1.45, phi: 1.5, gy: 0.95, gx: -0.1, yaw: 0.3, stride: 0.15, hx: -0.2, pitch: 0.12, lean: -0.05, hipsY: 0.78 }), imp: { yaw: 0.1, pitch: 0.1, hx: -0.2, stride: 0.1, hipsY: 0.8 }, Ti: 0.12, Tf: 0.26 };
SHOT_POSES.upperCut = { back: P(BACKLIFT, { gy: 1.5, phi: -2.7, yaw: -0.1 }), follow: P(FOLLOW, { psi: 1.1, phi: 2.3, gy: 1.95, yaw: 0.5, stride: 0.2, hx: -0.1, pitch: -0.12, hipsY: 0.97, lean: 0.12 }), imp: { yaw: 0.25, pitch: -0.1, hx: -0.1, stride: 0.2, hipsY: 0.95 }, Ti: 0.11, Tf: 0.34 };
SHOT_POSES.hook = { back: P(BACKLIFT, { gy: 1.4, phi: -2.6, yaw: -0.3 }), follow: P(FOLLOW, { psi: -1.5, phi: 2.2, gy: 1.7, yaw: -1.0, stride: 0.1, lean: -0.22, hx: -0.15, pitch: -0.1, hipsY: 0.9 }), imp: { yaw: -0.5, pitch: -0.12, hx: -0.1, stride: 0.1, hipsY: 0.9 }, Ti: 0.1, Tf: 0.34 };
// v8.23: four new shots. Glance: the bat turned across at the pads, weight on the front foot. Square drive: the cover drive with the body
// opened to the off side. Punch: a short firm push from the back foot. Scoop: down low, the bat flicked up and back over the shoulder.
SHOT_POSES.glance = { back: P(BACKLIFT, { phi: -2.0 }), follow: P(FOLLOW, { psi: -1.5, phi: 1.9, yaw: -0.5, stride: 0.8, gy: 1.0, pitch: 0.05 }), imp: { yaw: -0.3 }, Ti: 0.12, Tf: 0.28 };
SHOT_POSES.squareDrive = { back: BACKLIFT, follow: P(FOLLOW, { psi: 0.9, yaw: 1.4, phi: 2.4, hx: 0.3, stride: 0.6 }), imp: { yaw: 0.5 }, Ti: 0.12, Tf: 0.32 };
SHOT_POSES.punch = { back: P(BACKLIFT, { gy: 1.2, phi: -2.2, hipsY: 0.88 }), follow: P(FOLLOW, { phi: 2.0, gy: 1.1, stride: 0.15, pitch: 0.05, hipsY: 0.88, lean: -0.05 }), imp: { stride: 0.1, hipsY: 0.88 }, Ti: 0.11, Tf: 0.28 };
SHOT_POSES.scoop = { back: P(BACKLIFT, { gy: 0.9, phi: -1.5, hipsY: 0.65, pitch: 0.2, yaw: 0.2 }), follow: P(FOLLOW, { psi: -1.9, phi: 2.8, gy: 1.4, yaw: -0.9, hipsY: 0.6, pitch: -0.2, lean: -0.3, stride: 0.3 }), imp: { hipsY: 0.62, pitch: -0.1, stride: 0.3 }, Ti: 0.13, Tf: 0.34 };
SHOT_POSES.edge = SHOT_POSES.defence;
// v8.0: a back-foot defence (to a short or back-of-a-length ball): weight back, a short stride, the bat angled down in front.
SHOT_POSES.defenceBack = { back: P(BACKLIFT, { gy: 1.05, phi: -1.0, gx: -0.1, hipsY: 0.86 }), follow: P(STANCE, { gy: 0.85, phi: 0.1, stride: 0.1, pitch: 0.05, gx: 0.3, hipsY: 0.88, lean: -0.08 }), imp: { phi: 0.1, psi: 0, pitch: 0.05, stride: 0.1, hipsY: 0.88 }, Ti: 0.1, Tf: 0.22 };
const poseKey = (type, foot) => (type === 'defence' && foot === 'back' ? 'defenceBack' : type);
SHOT_POSES.reverseSweep = { ...SHOT_POSES.sweep, follow: P(SHOT_POSES.sweep.follow, { psi: 1.2, yaw: 0.6 }), imp: { ...SHOT_POSES.sweep.imp, yaw: 0.25 } };

function lerpPose(a, b, t) {
  const o = {};
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}

export function createBatter(scene, { shirt = 0x2255cc, helmet = 0x16356f } = {}) {
  const rig = createHumanoid(scene, { shirt, pants: 0xf2f2f2, pads: true, helmet });
  const stancePos = new THREE.Vector3(-0.4, 0, 9.7);
  rig.root.position.copy(stancePos);
  let hand = 1; // v8.9: -1 for a left-hander (rig mirrored, stands facing the other way)
  rig.root.rotation.y = Math.PI / 2; // local +z -> world +x (off side on screen), local +x -> toward bowler

  // Bat: local -y runs from the grip toward the toe; local x is the face normal.
  const bat = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0xe3cb98 });
  const woodDark = new THREE.MeshLambertMaterial({ color: 0xc7a96f });
  const grip = new THREE.MeshLambertMaterial({ color: 0x1d1d22 });
  const tape = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.108), wood);   // flat hitting face
  face.position.set(0.012, -0.4, 0);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), woodDark); // thick spine behind
  spine.position.set(-0.02, -0.36, 0);
  const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.03, 12), wood);
  toe.rotation.x = Math.PI / 2; toe.rotation.z = Math.PI / 2; toe.position.set(0.012, -0.685, 0);
  toe.scale.set(1, 1, 0.28);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.1, 8), wood);
  shoulder.position.set(0, -0.08, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.36, 8), grip);
  handle.position.y = 0.1;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.025, 8), tape);
  band.position.y = -0.04;
  const stickerMat = new THREE.MeshLambertMaterial({ color: 0xd32f2f });
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.14), stickerMat);
  sticker.position.set(0.0285, -0.38, 0); sticker.rotation.y = Math.PI / 2;
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.02), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  stripe.position.set(0.0286, -0.46, 0); stripe.rotation.y = Math.PI / 2;
  for (const m of [face, spine, toe, shoulder, handle, band]) m.castShadow = true;
  bat.add(face, spine, toe, shoulder, handle, band, sticker, stripe);
  rig.root.add(bat);

  const cur = { ...STANCE };
  const blend = makeBlender(rig);
  const turnEase = makeTurnEase(rig.root);
  let TR = NEUTRAL_TRAITS;
  let swingT = null;
  let flawP = null; // v8.2: how a badly timed shot looks (src/batting/mistime.js), applied from contact on
  let shot = 'drive';
  let contact = null; // { x, y, z, theta } in world coords + shot azimuth
  let idle = 0;
  let mode = 'stance';
  let runPhase = 0, habitGlove = 0;
  let outT = 0, outKind = 'bowled', walkDir = null, walkPhase = 0; // v7.11: dismissal reaction, then the walk off
  let outMood = 'default', outWalk = 'down'; // v8.0.3: how he takes it (see src/players/reactions.js) and how he walks off
  // v8.0.3 footwork: which foot leads the shot, the pose at the moment the swing began, and the smoothed foot/weight offsets
  let swFoot = 'front', swStart = null;
  const fm = { hx: 0, hy: 0, pitch: 0, stride: 0, rx: 0, rz: 0, rLift: 0, lx: 0 };

  function impactPose() {
    let gx = 0.38, gy = 0.98, gz = 0.38, phi = 0.25, psi = 0;
    if (contact) {
      const rp = rig.root.position;
      const bx = rp.z - contact.z; // ball position in rig-local x (toward bowler)
      const by = contact.y;
      const bz = contact.x - rp.x; // rig-local z (off side)
      gy = clamp(by + 0.5, 0.5, 1.3);
      phi = Math.acos(clamp((gy - by) / BLADE, 0.05, 1));
      gx = clamp(bx - BLADE * Math.sin(phi), 0.0, 0.85);
      gz = clamp(bz, -0.9, 1.1);
      psi = clamp(contact.theta * 0.9, -1.2, 1.2);
    }
    return { gx, gy, gz, phi, psi, yaw: 0.45, lean: 0.12, stride: 0.9, hipsY: 0.82, pitch: 0, hx: 0.1, ...SHOT_POSES[shot].imp };
  }

  const tmpD = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const tmpZ = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const handR = new THREE.Vector3();
  const handL = new THREE.Vector3();
  const footR = new THREE.Vector3();
  const footL = new THREE.Vector3();
  const lookPt = new THREE.Vector3();

  function orientBat(phi, psi, gx, gy, gz) {
    const sp = Math.sin(phi), cp = Math.cos(phi);
    const cs = Math.cos(psi), ss = Math.sin(psi);
    tmpD.set(sp * cs, -cp, sp * ss);            // grip -> toe
    tmpN.set(cp * cs, sp, cp * ss);             // swing direction = face normal
    tmpZ.crossVectors(tmpN, tmpD.clone().negate());
    basis.makeBasis(tmpN, tmpD.clone().negate(), tmpZ);
    bat.quaternion.setFromRotationMatrix(basis);
    bat.position.set(gx, gy, gz);
    handR.set(gx, gy, gz).addScaledVector(tmpD, 0.02);
    handL.set(gx, gy, gz).addScaledVector(tmpD, -0.2);
  }

  return {
    root: rig.root, rig,
    setKit: (k = {}) => { if (k.stickerColor !== undefined) stickerMat.color.set(k.stickerColor); rig.setKit(k); },
    get mode() { return mode; },
    get shot() { return shot; },
    // opts: { type } the shot the player intends (the real one is set at contact)
    startSwing(opts = {}) {
      if (swingT === null) {
        swingT = 0; flawP = null; const k = poseKey(opts.type, opts.foot); shot = SHOT_POSES[k] ? k : 'drive';
        swFoot = opts.foot === 'back' || opts.foot === 'out' ? opts.foot : 'front';
        swStart = { ...cur }; // the backlift now grows out of the stance he is actually in, instead of snapping to it
      }
    },
    /** v8.2: { kind, sev } from flawFor: an early or late shot, a mishit, an edge or a miss */
    setFlaw(f) { flawP = flawPose(f); },
    setContact(c) { contact = c; if (c.flaw !== undefined) flawP = flawPose(c.flaw); const k = poseKey(c.type, c.foot); if (c.type && SHOT_POSES[k]) shot = k; },
    setStance(x, z) { stancePos.set(x, 0, z); },
    /** v8.9: true for a left-hander: mirrors the figure and faces the stance the other way. Call before reset('stance'). */
    setHand(left) { hand = left ? -1 : 1; rig.setMirror(!!left); },
    get hand() { return hand; },
    setTraits(t) { TR = t || NEUTRAL_TRAITS; },
    setMode(m) {
      if (m === mode) return;
      blend.cut();
      mode = m;
      runPhase = 0;
      rig.setFace(FACE_BATTER[m] || 'neutral');
    },
    // v7.11: the dismissed batter. `kind` is the dismissal ('bowled', 'lbw', 'caught', 'stumped', 'run out', ...); `dir` = {x, z}
    // world heading of the walk off. He reacts where he stands for OUT_HOLD seconds, then walks that way with his head down.
    startOut(kind, dir, opts = {}) {
      outKind = kind || 'bowled'; outT = 0; walkPhase = 0;
      outMood = opts.mood || 'default'; outWalk = opts.walk || 'down';
      walkDir = dir ? { x: dir.x, z: dir.z } : null;
      this.setMode('out');
      rig.setFace(outMood === 'angry' ? 'roar' : 'sad');
    },
    get outTime() { return outT; },
    get walking() { return mode === 'out' && outT > OUT_HOLD; },
    reset(m = 'stance') {
      swingT = null; contact = null; shot = 'drive'; swStart = null; swFoot = 'front'; flawP = null;
      for (const k of Object.keys(fm)) fm[k] = 0;
      if (m !== mode) blend.cut();
      mode = m;
      rig.setFace(FACE_BATTER[m] || 'neutral');
      Object.assign(cur, STANCE);
      if (m === 'stance') { rig.root.position.copy(stancePos); rig.root.rotation.y = hand * Math.PI / 2; }
    },
    get swinging() { return swingT !== null && swingT < 0.7; },

    // ctx: { runup: 0..1 (bowler progress, 1 once released), ball: Vector3|null, look?: Vector3 }
    update(dt, ctx = {}) {
      idle += dt;
      if (TURN_ON) turnEase.step(dt, mode !== 'stance');

      if (mode === 'run') {
        runPhase += dt * 12;
        const s = Math.sin(runPhase), c = Math.cos(runPhase);
        footR.set(-0.13, Math.max(0, c) * 0.28 * TR.gait, s * 0.5);
        footL.set(0.13, Math.max(0, -c) * 0.28 * TR.gait, -s * 0.5);
        orientBat(0.55, Math.PI / 2, -0.26, 0.92 + 0.05 * s, 0.22 + 0.1 * c);
        handL.set(0.26, 1.0 + 0.05 * c * TR.gait, 0.12 - 0.32 * s * TR.gait);
        blend.emit({
          dt, hipsY: 0.86 + 0.03 * Math.sin(runPhase * 2), pitch: 0.26, yaw: 0.16 * s, roll: 0,
          handR, handL, footR, footL, lookAt: null,
        }, dt);
        return;
      }
      if (mode === 'salute') { // celebration: each batter has his own (bat high, fist pump, point to the sky, point the bat)
        const b = Math.abs(Math.sin(idle * 3 * TR.energy));
        const c = TR.celebration;
        if (c === 'fist') { orientBat(0.15, 0, 0.1, 1.3 + 0.3 * b, 0.25); handL.set(-0.28, 1.9 + 0.2 * b, 0.2); }
        else if (c === 'sky') { orientBat(-0.35, 0, 0.05, 1.9, 0.2); handL.set(0.0, 2.1 + 0.1 * b, 0.3); }
        else if (c === 'point') { orientBat(1.25, 0.7, 0.3, 1.5 + 0.05 * b, 0.45); handL.set(-0.2, 1.15, 0.2); }
        else { orientBat(0.15, 0, 0.08, 1.95 + 0.05 * b, 0.25); handL.set(-0.28, 1.95, 0.25); }
        footR.set(-0.2, 0, -0.05); footL.set(0.2, 0, 0.08);
        if (ctx.look) lookPt.copy(ctx.look); else lookPt.set(0, 1.5, 0);
        blend.emit({
          dt, hipsY: 0.88 + 0.04 * b, pitch: c === 'sky' ? -0.3 : -0.12, yaw: 0, roll: 0,
          handR, handL, footR, footL, lookAt: null,
        }, dt);
        return;
      }
      if (mode === 'out') { // v7.11: dismissed. Reacts to how he got out, then walks off head down with the bat trailing.
        outT += dt;
        const k = outKind, hold = outT < OUT_HOLD;
        const w = hold ? 0 : smooth((outT - OUT_HOLD) / 0.35);
        if (w > 0 && walkDir) {
          walkPhase += dt * (5 + 1.5 * TR.energy) * (outWalk === 'slow' ? 0.7 : outWalk === 'brisk' ? 1.3 : 1);
          const wy = Math.atan2(walkDir.x, walkDir.z);
          let dy = wy - rig.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          rig.root.rotation.y += dy * (1 - Math.exp(-dt * 6)); // turn, not snap
          const ws = WALK_SPEED * (outWalk === 'slow' ? 0.75 : outWalk === 'brisk' ? 1.25 : 1);
          rig.root.position.x += walkDir.x * ws * w * dt;
          rig.root.position.z += walkDir.z * ws * w * dt;
        }
        const s = Math.sin(walkPhase), c = Math.cos(walkPhase);
        const px = rig.root.position.x, pz = rig.root.position.z, sgn = pz > 0 ? 1 : -1;
        const t = outT, e = smooth(t / 0.3); // ease into the reaction
        let hips = 0.84, pitch = 0.12, yaw = 0, roll = 0;
        if (w > 0) {
          footR.set(-0.12, Math.max(0, c) * 0.1, s * 0.25);
          footL.set(0.12, Math.max(0, -c) * 0.1, -s * 0.25);
          // how he walks depends on how he went: a bowled batter trails the bat, a caught one slaps it against his pad
          if (outWalk === 'bat') { // a good innings: the bat raised to the crowd, the other hand waving, head up
            orientBat(0.12, 0, 0.1, 1.7 + 0.04 * s, 0.3); handL.set(0.1, 1.75 + 0.12 * Math.sin(walkPhase * 0.8), 0.35);
            hips += 0.01 * Math.sin(walkPhase * 2); pitch = -0.12; yaw = 0.06 * s;
            lookPt.set(px + walkDir.x * 4, 3.0, pz + walkDir.z * 4 + 6 * sgn);
          } else {
            orientBat(0.1, 0, -0.2, 0.7, 0.25 + 0.04 * s);
            handL.set(0.2, 0.85, 0.1 - 0.12 * s);
            hips += 0.01 * Math.sin(walkPhase * 2); pitch = outWalk === 'slow' ? 0.4 : 0.28; yaw = 0.1 * s;
            lookPt.set(px + walkDir.x * 3, 0.1, pz + walkDir.z * 3);
            if (outWalk === 'look' && Math.sin(walkPhase * 0.3) > 0.1) { // v8.2: a glance back at the pitch, then on
              yaw = 0.5; pitch = 0.1; lookPt.set(px - walkDir.x * 6, 1.4, pz - walkDir.z * 6);
            } else if (outWalk === 'brisk') { pitch = 0.18; orientBat(0.1, 0, -0.2, 0.55, 0.45 + 0.1 * s); handL.set(0.2, 0.95, 0.15 - 0.2 * s); }
          }
        } else {
          footR.set(-0.2, 0, -0.04); footL.set(0.26, 0, 0.1);
          // each dismissal has its own full-body reaction (before, they differed only in the head and one hand)
          if (k === 'bowled' || k === 'hit wicket') {       // turns right round to see the stumps, bat dangling, shoulders sag
            orientBat(0.1, 0, 0.1, 0.72, 0.4); handL.set(0.15, 0.9, 0.2);
            yaw = -0.9 * e; pitch = 0.3 * e; hips = 0.82;
            lookPt.set(px, 0.4, pz + 0.8 * sgn);
          } else if (k === 'lbw') {                          // disbelief: bat held out wide, other hand to the helmet, shakes his head and body
            orientBat(0.9, 1.2, 0.2, 1.0, 0.65); handL.set(0.0, 1.55 + 0.1 * (1 - e), 0.3);
            yaw = 0.35 * Math.sin(t * 9) * Math.min(1, t * 3) * (1 - t / OUT_HOLD); pitch = 0.05; roll = 0.05 * Math.sin(t * 9);
            lookPt.set(px + 0.8 * Math.sin(t * 9), 1.2, pz - 3 * sgn);
          } else if (k === 'caught behind') {                // looks round at the keeper, bat lowered, shrugs
            orientBat(0.15, 0, 0.1, 0.8, 0.4); handL.set(0.05, 1.2 + 0.08 * Math.sin(t * 4), 0.55);
            yaw = 0.7 * e; pitch = 0.18; hips = 0.85;
            lookPt.set(px, 1.0, pz + 4 * sgn);
          } else if (k.startsWith('caught')) {               // eyes follow the ball up, then he slams the bat into the turf
            const slam = smooth((t - 0.45) / 0.18), up = 1 - smooth((t - 0.45) / 0.18);
            orientBat(0.15 + 0.5 * slam, 0, 0.08, 1.45 * up + 0.35 * slam, 0.3); handL.set(0.1, 1.1, 0.2);
            pitch = t < 0.45 ? -0.35 * e : 0.35 * slam - 0.35 * (1 - slam) * 0; hips = 0.86 - 0.05 * slam;
            lookPt.set(px + 0.5, t < 0.45 ? 8 : 0.2, pz - 3 * sgn);
          } else if (k === 'stumped') {                      // caught out of his ground: doubles over, hand on the helmet
            orientBat(0.12, 0, 0.1, 0.72, 0.4); handL.set(0.0, 1.5, 0.28);
            pitch = 0.5 * e; hips = 0.74; yaw = 0.2 * e;
            lookPt.set(px + 0.3, 0.1, pz - 1 * sgn);
          } else {                                           // run out: hands on hips, bent forward, looks at the crease
            orientBat(0.1, 0, 0.3, 0.7, 0.45); handL.set(0.28, 1.0, 0.4);
            pitch = 0.42 * e; hips = 0.8; yaw = -0.3 * e;
            lookPt.set(px, 0.05, pz - 0.5 * sgn);
          }
          // v8.0.3: how he takes it overrides the plain reaction (the walk-off then follows)
          if (outMood === 'dejected') {          // shoulders sink, head down, bat hangs, a slow shake of the head
            orientBat(0.05, 0, 0.05, 0.55, 0.35); handL.set(0.12, 0.72, 0.15);
            hips = 0.8 - 0.04 * e; pitch = 0.45 * e; yaw = 0.14 * Math.sin(t * 3) * e; roll = 0.02 * Math.sin(t * 2);
            lookPt.set(px, 0.05, pz + 0.3 * sgn);
          } else if (outMood === 'angry') {      // winds up and slams the bat into the turf, then a hand to the helmet
            const wind = smooth(t / 0.3), slam = smooth((t - 0.32) / 0.12), after = smooth((t - 0.6) / 0.3);
            orientBat(-0.9 * wind * (1 - slam) + 0.9 * slam, 0, 0.1, (0.8 + 0.9 * wind) * (1 - slam) + 0.3 * slam, 0.3);
            handL.set(0.2, (1.0 + 0.5 * wind) * (1 - slam) + 1.5 * after * slam + 0.9 * slam * (1 - after), 0.2);
            hips = 0.84 - 0.06 * slam; pitch = 0.1 + 0.3 * slam; yaw = 0.25 * slam;
            lookPt.set(px + 0.6, 0.1, pz - 1.2 * sgn);
          } else if (outMood === 'stunned') {    // stands rigid, hand to the helmet, eyes up as if asking for the replay
            orientBat(0.08, 0, 0.1, 0.78, 0.35); handL.set(0.0, 1.62, 0.3);
            hips = 0.9; pitch = -0.12 * e; yaw = 0.1 * Math.sin(Math.max(0, t - 0.6) * 5) * (1 - t / OUT_HOLD);
            lookPt.set(px, 6, pz - 2 * sgn);
          } else if (outMood === 'sporting') {   // lifts the bat to the bowler and applauds with the other hand
            orientBat(0.12, 0, 0.1, 1.25, 0.38); handL.set(0.1, 1.15 + 0.03 * Math.sin(t * 11), 0.42 - 0.07 * Math.abs(Math.sin(t * 11)));
            hips = 0.88; pitch = -0.04; yaw = 0.3 * e; roll = 0;
            lookPt.set(px, 1.4, pz - 7 * sgn);
          }
        }
        blend.emit({
          dt, hipsY: hips, pitch, yaw, roll,
          handR, handL, footR, footL, lookAt: lookPt,
        }, dt);
        return;
      }
      if (mode === 'milestone') { // v7.11: fifty or hundred. Turns to the stands, bat raised to the crowd, other hand waving or pointing up.
        const b = Math.abs(Math.sin(idle * 2.4 * TR.energy)), c = TR.celebration;
        orientBat(0.12, 0, 0.08, 1.75 + 0.1 * b, 0.28);
        if (c === 'sky') handL.set(0.1, 1.95 + 0.1 * b, 0.1);
        else if (c === 'point') handL.set(0.25, 1.1, 0.5);
        else handL.set(-0.1, 1.7 + 0.15 * Math.sin(idle * 5), 0.4);
        footR.set(-0.18, 0, -0.04); footL.set(0.2, 0, 0.08);
        lookPt.set(rig.root.position.x, 3.5, rig.root.position.z + 12);
        blend.emit({
          dt, hipsY: 0.87 + 0.025 * b, pitch: -0.2, yaw: 0, roll: 0.03 * Math.sin(idle * 2),
          handR, handL, footR, footL, lookAt: lookPt,
        }, dt);
        return;
      }
      if (mode === 'rest') {
        orientBat(0.12, 0, 0.12, 0.74, 0.4);
        footR.set(-0.14, 0, -0.04);
        footL.set(0.2, 0, 0.12);
        const sway = Math.sin(idle * 1.6) * 0.012;
        if (ctx.look) lookPt.copy(ctx.look); else lookPt.set(0, 1.5, 0);
        blend.emit({
          dt, hipsY: 0.82 + sway, pitch: 0.12, yaw: 0.05, roll: 0.03 * Math.sin(idle * 0.9),
          handR, handL, footR, footL, lookAt: ctx.look ? lookPt : null,
        }, dt);
        return;
      }

      let SP = SHOT_POSES[shot];
      if (SP.follow.phi > 1.5 && TR.finish !== 1) { // v8.29: a flourish or a check, per player (not on a defensive shot)
        const f = TR.finish;
        SP = { ...SP, follow: { ...SP.follow, phi: Math.min(3.2, SP.follow.phi * f), yaw: SP.follow.yaw * f, gy: STANCE.gy + (SP.follow.gy - STANCE.gy) * f } };
      }
      let target, fwW = 0;
      habitGlove = 0;
      if (swingT === null) {
        const b = smooth((ctx.runup - 0.5) / 0.5);
        target = lerpPose(STANCE, BACKLIFT, b);
        // little bat tap before the bowler arrives, then a small trigger movement as he releases
        // v7.3: each batter has his own tap rhythm, stance height, backlift and between-ball habit
        const tap = Math.sin(idle * TR.tapRate);
        target.gy += 0.025 * TR.tapAmp * tap * (1 - b) + TR.lift * b;
        target.phi += 0.1 * TR.tapAmp * tap * (1 - b);
        target.hipsY += 0.006 * Math.sin(idle * 2.2) + TR.crouch * (1 - 0.5 * b);
        target.hx += TR.trigger * smooth((ctx.runup - 0.85) / 0.15);
        if (TR.stance === 'upright') { const w = 1 - b; target.gy += 0.3 * w; target.gx -= 0.14 * w; target.phi -= 1.5 * w; target.hipsY += 0.05 * w; } // bat held up, waiting
        else if (TR.stance === 'low') { const w = 1 - 0.6 * b; target.hipsY -= 0.11 * w; target.pitch += 0.18 * w; target.gy -= 0.08 * (1 - b); }
        target.yaw += TR.open * (1 - 0.6 * b); // v7.11: open or side-on stance, a little squarer once the bat is up
        const calm = 1 - smooth((ctx.runup - 0.05) / 0.25);
        const pulse = Math.pow(Math.max(0, Math.sin(idle * Math.PI * 2 / TR.habitEvery)), 10) * calm;
        if (TR.habit === 'tap') { target.gy -= 0.14 * pulse; target.phi += 0.25 * pulse; }
        else if (TR.habit === 'shuffle') { target.hx += 0.07 * pulse; }
        else if (TR.habit === 'glove') { habitGlove = pulse; }
      } else {
        swingT += dt;
        const Ti = SP.Ti, Tf = SP.Tf, Th = 0.1, Tr = 0.7;
        const t = swingT;
        const impact = impactPose();
        if (t < Ti) target = lerpPose(lerpPose(swStart || SP.back, SP.back, smooth(t / (Ti * 0.5))), impact, easeIn(t / Ti));
        else if (t < Ti + Tf) target = lerpPose(impact, SP.follow, easeOut((t - Ti) / Tf));
        else if (t < Ti + Tf + Th) target = { ...SP.follow };
        else target = lerpPose(SP.follow, STANCE, smooth((t - Ti - Tf - Th) / Tr));
        if (flawP && t > Ti) { // v8.2: a badly timed shot: the body and bat give it away
          fwW = smooth((t - Ti) / 0.1) * (t < Ti + Tf + Th ? 1 : 1 - smooth((t - Ti - Tf - Th) / Tr));
          if (flawP.cut) target = lerpPose(target, impact, flawP.cut * fwW);
          target = { ...target };
          for (const k of Object.keys(flawP.off)) target[k] += flawP.off[k] * fwW;
        }
      }
      const k = 1 - Math.exp(-dt * (swingT !== null && swingT < 0.5 ? 45 : 14));
      for (const key of KEYS) cur[key] = approach(cur[key], target[key], k);

      orientBat(cur.phi, cur.psi, cur.gx, cur.gy, cur.gz);
      handL.y += 0.1 * habitGlove;

      // v8.0.3 footwork: front-foot shots reach out, plant the front foot and rise on the back toe; back-foot shots go
      // back and across, stand tall and play late off the rear foot; stepping out is a longer stride that drags the back
      // foot up. The offsets ease in toward contact and out through the recovery, so nothing snaps.
      let env = 0, tFoot = 0, FS = SP;
      if (swingT !== null) {
        tFoot = swingT;
        const endF = FS.Ti + FS.Tf + 0.1;
        env = tFoot < FS.Ti ? smooth(tFoot / FS.Ti) : tFoot < endF ? 1 : 1 - smooth((tFoot - endF) / 0.7);
      }
      const FT = swFoot === 'back' ? { hx: -0.12, hy: 0.035, pitch: -0.05, stride: -0.3, rx: -0.12, rz: -0.04, rLift: 0, lx: -0.1 }
        : swFoot === 'out' ? { hx: 0.14, hy: -0.1, pitch: 0.12, stride: 0.35, rx: 0.2, rz: 0.04, rLift: 0.1, lx: 0.1 }
          : { hx: 0.05, hy: -0.03, pitch: 0.06, stride: 0.1, rx: 0.02, rz: 0.03, rLift: 0.07, lx: 0 };
      const kf = 1 - Math.exp(-dt * 16);
      for (const key of Object.keys(fm)) fm[key] = approach(fm[key], FT[key] * env, kf);
      const s = clamp(cur.stride + fm.stride, 0, 1.5);
      let lift = 0;
      if (swingT !== null) {
        const endF = FS.Ti + FS.Tf + 0.1;
        const amp = swFoot === 'back' ? 0.03 : swFoot === 'out' ? 0.2 : 0.14;
        if (tFoot < FS.Ti) lift = amp * Math.sin(Math.PI * clamp(tFoot / FS.Ti, 0, 1));            // the front foot leaves the ground and lands at contact
        else if (tFoot > endF) lift = 0.05 * Math.sin(Math.PI * clamp((tFoot - endF) / 0.7, 0, 1)); // a small step back on the way to the stance
      }
      const wide = TR.width * 0.5 + (TR.stance === 'low' ? 0.07 * (1 - s) : 0);
      footL.set(0.32 + 0.42 * s + wide + fm.lx, lift, 0);
      footR.set(-0.28 + 0.1 * s - wide + fm.rx, 0.035 * s + fm.rLift, -0.02 + fm.rz);

      const ball = ctx.ball;
      if (ball) lookPt.copy(ball);
      else lookPt.set(0, 1.5, -10);
      let fyaw = 0;
      if (flawP && swingT !== null && fwW > 0) {
        const rp = rig.root.position, late = smooth((swingT - SHOT_POSES[shot].Ti - 0.2) / 0.25);
        if (flawP.lift) footR.y += flawP.lift * fwW;
        if (flawP.sting) { handL.y += 0.3 * flawP.sting * fwW + 0.06 * Math.sin(swingT * 22) * flawP.sting; handL.x += 0.22 * flawP.sting * fwW; } // the left hand comes off the handle and shakes
        if (flawP.shake) fyaw = 0.22 * flawP.shake * Math.sin(swingT * 13) * fwW;
        if (flawP.look && late > 0) lookPt.set(rp.x, 1.0, rp.z + 8).lerp(lookPt, 1 - flawP.look * late); // turns to see the keeper take it
      }

      blend.emit({
        dt, hipsY: cur.hipsY + fm.hy, hipsX: 0.2 * s + cur.hx + fm.hx, pitch: cur.pitch + fm.pitch,
        yaw: cur.yaw + fyaw, roll: -cur.lean,
        handR, handL, footR, footL, lookAt: lookPt,
      }, dt);
    },
  };
}

// ------------------------------------------------------------------ bowler
// Faces +z (toward the batter). Right-arm over: windmill arm angle `a` (0 = down,
// -pi = straight up, release just past the top).
// kind: 'pace' (long, fast run-up, a bound before the delivery stride, big follow-through)
//       'spin' (short, smooth approach, lower lean, gentler action)
const RELEASE_A = -(Math.PI + 0.35);
const SIDE_ON = 0.45; // v8.6: radians of extra turn at the gather

// v7.12: one parameter set per action (see src/bowling/bowlstyle.js). Computed for a right-armer; a left-armer is mirrored at the end.
//  rate/ramp: step cycle speed and how much it quickens toward the crease; stride, lean, bob: run shape; startP: where the delivery
//  begins; bound: jump into the delivery stride; load: where the hands gather ('over' above the head, 'chest'); yawD: how side-on the
//  delivery is; side/hScale: arm plane (a slinger's arm swings low and wide); cross: where the arm goes after release (+ across the body);
//  wrist: finger cue at release (+ off-spin, - leg-spin); fol/pitchF: follow-through length and lean.
const ACT = {
  fast:    { brace: 1, rate: 13, ramp: 0.5, stride: 0.5, lean: 0.2, bob: 0.03, amp: 0.12, startP: 0.72, bound: 1, load: 'over', yawD: 0.35, side: 0, hScale: 1, cross: 0.15, wrist: 0, fol: 0.45, pitchF: 0.3, rollD: 0 },
  medium:  { brace: 0.8, rate: 11, ramp: 0.15, stride: 0.42, lean: 0.12, bob: 0.025, amp: 0.1, startP: 0.7, bound: 0.55, load: 'chest', yawD: 0.3, side: 0, hScale: 1, cross: 0.1, wrist: 0, fol: 0.5, pitchF: 0.22, rollD: 0 },
  slinger: { brace: 0.9, rate: 12, ramp: 0.35, stride: 0.46, lean: 0.16, bob: 0.03, amp: 0.1, startP: 0.74, bound: 0.8, load: 'chest', yawD: 0.55, side: 0.45, hScale: 0.5, cross: -0.25, wrist: 0, fol: 0.4, pitchF: 0.3, rollD: 0.28 },
  offspin: { brace: 0.4, drive: 0.5, rate: 9, ramp: 0.05, stride: 0.34, lean: 0.05, bob: 0.015, amp: 0.06, startP: 0.66, bound: 0.3, load: 'chest', yawD: 0.22, side: 0, hScale: 1, cross: 0.7, wrist: 1, fol: 0.55, pitchF: 0.2, rollD: 0 },
  legspin: { brace: 0.4, drive: 0.5, rate: 9.5, ramp: 0.05, stride: 0.36, lean: 0.07, bob: 0.018, amp: 0.06, startP: 0.66, bound: 0.55, load: 'chest', yawD: 0.26, side: 0, hScale: 1, cross: -0.5, wrist: -1, fol: 0.55, pitchF: 0.2, rollD: -0.06 },
};
export const BOWL_ACTIONS = ACT;

// v8.6 release part 2 (visual only): the run-up slows into the delivery stride so the front foot can be planted in the world
// instead of skating against the body. rootEase maps run progress to travelled fraction; the path length is fixed per kind.
const RUN_LEN = { pace: 7.4, spin: 3.8 };
const END_SLOW = 0.15;   // speed at release as a share of the run speed
const FOOT_Z = 0.4;      // front foot, ahead of the body, at release (body-frame metres)
const LEG = 0.93;        // hip to ankle when straight, a little under the sum of thigh and shin
const REM = { pace: 0.2, spin: 0.14 }; // distance the body still travels after the front foot lands
function rootEase(p, startP) {
  const k = 1 / (startP + (1 - startP) * (1 - (1 - END_SLOW) / 2));
  if (p <= startP) return k * p;
  const u = (p - startP) / (1 - startP);
  return k * (startP + (1 - startP) * (u - ((1 - END_SLOW) / 2) * u * u));
}
function landP(startP, kind) { // run progress at which the front foot lands
  const target = 1 - REM[kind] / RUN_LEN[kind];
  let lo = startP, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (rootEase(m, startP) < target) lo = m; else hi = m; }
  return hi;
}
const ACT_FOR_KIND = { pace: 'fast', spin: 'offspin' };

// Reaction poses held after the delivery: [hipsY, pitch, yaw, handR, handL] (right-armer frame; bowler faces +z).
const REACT = {
  four: { hipsY: 0.84, pitch: 0.3, hR: [-0.38, 1.0, 0.02], hL: [0.38, 1.0, 0.02], shake: 0.18 },       // hands on hips, head down
  six: { hipsY: 0.8, pitch: 0.38, hR: [-0.12, 1.78, 0.05], hL: [0.12, 1.78, 0.05], shake: 0.1 },       // both hands on head
  miss: { hipsY: 0.86, pitch: 0.15, hR: [-0.1, 1.72, 0.1], hL: [0.38, 1.0, 0.0], shake: 0.28 },        // beaten: hand through the hair
  drop: { hipsY: 0.78, pitch: -0.2, hR: [-0.12, 1.8, 0.05], hL: [0.12, 1.8, 0.05], shake: 0.08, roll: 0.08 }, // hands on head, eyes to the sky
  fist: { hipsY: 0.9, pitch: -0.1, hR: [-0.35, 2.0, 0.2], hL: [0.25, 1.1, 0.3], bounce: 1 },
  arms: { hipsY: 0.9, pitch: -0.15, hR: [-0.6, 1.95, 0.0], hL: [0.6, 1.95, 0.0], bounce: 1 },
  sky: { hipsY: 0.9, pitch: -0.25, hR: [-0.2, 2.15, 0.1], hL: [0.35, 1.2, 0.2], bounce: 0.6 },
  point: { hipsY: 0.88, pitch: 0.05, yaw: -0.3, hR: [-0.15, 1.45, 0.75], hL: [0.3, 1.0, 0.1], bounce: 0.6 },
  // v8.2: other ways to take a boundary, a miss or a drop, so the same event does not always look the same
  four_b: { hipsY: 0.7, pitch: 0.7, hR: [-0.25, 0.55, 0.25], hL: [0.25, 0.55, 0.25], shake: 0.03 },          // hands on knees, head down
  four_c: { hipsY: 0.86, pitch: 0.08, yaw: 0.4, hR: [-0.38, 1.0, 0.02], hL: [0.5, 1.25, 0.45], shake: 0.1 },  // one hand on hip, a shrug to the side
  six_b: { hipsY: 0.72, pitch: -0.3, hR: [-0.25, 0.6, 0.25], hL: [0.25, 0.6, 0.25], shake: 0.03 },           // hands on knees, watching it go
  six_c: { hipsY: 0.86, pitch: 0.1, hR: [-0.7, 1.15, 0.1], hL: [0.7, 1.15, 0.1], shake: 0.12 },              // arms out wide: what can I do?
  miss_b: { hipsY: 0.86, pitch: 0.1, hR: [-0.3, 1.15, 0.35], hL: [0.3, 1.15, 0.35], shake: 0.2 },            // fists clenched, a quiet shake of the head
  miss_c: { hipsY: 0.86, pitch: 0.12, yaw: -0.25, hR: [-0.38, 1.0, 0.02], hL: [0.38, 1.0, 0.02], shake: 0.08 }, // hands on hips, a wry look
  drop_b: { hipsY: 0.82, pitch: 0.05, hR: [-0.6, 1.25, 0.2], hL: [0.6, 1.25, 0.2], shake: 0.15 },            // palms out: how did that go down?
  drop_c: { hipsY: 0.8, pitch: -0.1, hR: [-0.1, 1.85, 0.08], hL: [0.3, 1.0, 0.1], shake: 0.1 },              // one hand on the head
  // v8.0.3: more ways to celebrate
  roar: { hipsY: 0.84, pitch: -0.32, hR: [-0.32, 1.25, 0.3], hL: [0.32, 1.25, 0.3], bounce: 1.4 },            // head back, both fists clenched at the chest
  clap: { hipsY: 0.9, pitch: -0.05, hR: [-0.06, 1.95, 0.2], hL: [0.06, 1.95, 0.2], bounce: 0.8 },            // hands clapped together overhead
  appeal: { hipsY: 0.9, pitch: -0.2, hR: [-0.1, 2.12, 0.1], hL: [0.35, 1.15, 0.25], bounce: 0.5, yaw: 0.15 }, // one finger up, turned to the umpire
};

// v8.2: one of the pose variants for four / six / miss / drop (visual randomness; never repeats the last one for that kind)
const VARIANTS = { four: ['four', 'four_b', 'four_c'], six: ['six', 'six_b', 'six_c'], miss: ['miss', 'miss_b', 'miss_c'], drop: ['drop', 'drop_b', 'drop_c'] };
const lastVariant = {};
function variantOf(kind) {
  const v = VARIANTS[kind];
  if (!v) return kind;
  const pool = v.filter((x) => x !== lastVariant[kind]);
  return (lastVariant[kind] = pool[Math.floor(Math.random() * pool.length)]);
}

export function createBowler(scene, { shirt = 0xcc3333 } = {}) {
  const rig = createHumanoid(scene, { shirt, pants: 0xf2f2f2, helmet: null });
  let phase = 0, TR = NEUTRAL_TRAITS, lastState = null, actId = null, left = false, quirk = null, round = false;
  let reactKind = null, reactAt = 0, lastTAfter = 0, idleT = 0;
  const blend = makeBlender(rig, 0.14);
  const handR = new THREE.Vector3();
  const handL = new THREE.Vector3();
  const footR = new THREE.Vector3();
  const footL = new THREE.Vector3();
  const mR = new THREE.Vector3(), mL = new THREE.Vector3(), mFR = new THREE.Vector3(), mFL = new THREE.Vector3();
  const look = new THREE.Vector3(0, 1.2, 10);
  const lerpTo = (v, x, y, z, w) => v.set(v.x + (x - v.x) * w, v.y + (y - v.y) * w, v.z + (z - v.z) * w);

  return {
    root: rig.root, rig,
    setKit: rig.setKit,
    /** v8.2: world position of the hand that holds the ball (the left-armer's is the mirrored one), as of the last update. */
    handWorld(out) { return out.copy(rig.joints[left ? 'armL' : 'armR'].c); },
    /** v8.20: between the two hands, where a taken throw sits. */
    heldAt(out) { return out.copy(rig.joints.armL.c).add(rig.joints.armR.c).multiplyScalar(0.5); },
    setTraits(t) { TR = t || NEUTRAL_TRAITS; },
    /** v8.6: fraction of the run-up path travelled at run progress p (slows into the delivery stride). */
    rootP(p, kind = 'pace') { const A = ACT[actId] || ACT[ACT_FOR_KIND[kind]]; return rootEase(p, A.startP); },
    /** v7.12: { id, left, quirk } from bowlstyle.actionFor; round: bowling round the wicket this over. Animation only. */
    setAction(a, rnd = false) { actId = a ? a.id : null; left = !!(a && a.left); quirk = a ? a.quirk : null; round = rnd; },
    /** Start a reaction once the follow-through is done: 'wicket' | 'four' | 'six' | 'miss' | 'drop'. */
    react(kind, style = null) {
      if (!kind) { reactKind = null; return; }
      reactKind = kind === 'wicket' ? (style && REACT[style] ? style : (TR.celebration || 'arms')) : variantOf(kind);
      reactAt = Math.max(0.6, lastTAfter);
    },
    // state: 'runup' (p = 0..1) or 'after' (tAfter = seconds since release)
    update(dt, { state, p = 1, tAfter = 0, kind = 'pace', idle = false, take = 0 }) {
      const A = ACT[actId] || ACT[ACT_FOR_KIND[kind]];
      const pace = kind === 'pace';
      const run = state === 'runup';
      if (state !== lastState) { blend.cut(); lastState = state; if (run) reactKind = null; }
      lastTAfter = run ? 0 : tAfter;
      if (run && !idle) phase += dt * A.rate * (1 + A.ramp * (p - 0.5)) * TR.runRate;
      idleT = idle ? idleT + dt : 0;

      const startP = A.startP;
      const delivering = run ? clamp((p - startP) / (1 - startP), 0, 1) : 1;
      const relA = RELEASE_A;
      let a;
      if (run) a = relA * easeIn(delivering) * 0.9 + relA * delivering * 0.1;
      else a = relA - (Math.PI - 0.35) * smooth(tAfter / A.fol);

      // gather: the hands come together before the arm goes over ('over' = above the head, 'chest' = at the chest)
      // v8.6: one slow rise into the gather (it starts in the run-up), a hold, then the hands part as the arm goes over. It used to be a
      // twitch: the hands shot up and back down within five frames (0.08 s).
      const load = run ? smooth((p - (startP - 0.14)) / (0.14 + 0.25 * (1 - startP))) * (1 - smooth((delivering - 0.3) / 0.3)) : 0;
      // quirks
      const coil = quirk === 'pause' && run ? Math.sin(Math.PI * clamp((p - (startP - 0.14)) / 0.12, 0, 1)) : 0; // a held gather
      const skip = quirk === 'hop' && run ? Math.sin(Math.PI * clamp((p - (startP - 0.2)) / 0.1, 0, 1)) : 0;       // an extra skip

      // The bound: a jump into the delivery stride (pace) or a small hop (spin).
      const bound = run ? clamp((p - (startP - 0.07)) / 0.1, 0, 1) : 0;
      const jump = Math.sin(Math.PI * bound) * A.bound * TR.boundScale + 0.5 * skip;

      const lunge = run ? 0 : smooth(tAfter / 0.25);
      let braceW = 0, braceZ = FOOT_Z;
      let hipsY = (run ? 0.88 + A.bob * Math.sin(phase * 2) + (0.1 + 0.05 * A.bound) * jump - 0.07 * coil : 0.88 - 0.1 * lunge);
      // v8.6 delivery action: lean back into the gather, then drive the chest forward through the release
      const gatherBack = run ? load * (A.load === 'over' ? 0.2 : 0.1) : 0;
      let pitch = (run ? A.lean * (1 - delivering) : 0) + (run ? 0.2 * smooth(delivering) : 0.2) * (A.drive ?? 1) - gatherBack + A.pitchF * lunge * TR.followLean + 0.08 * coil;
      // side-on in the gather, the chest opening up to the batter through the release (a pace gather is more side-on than a spinner's)
      const sideOn = run ? load * (A.load === 'over' ? SIDE_ON : SIDE_ON * 0.5) : 0;
      let yaw = -A.yawD * (run ? smooth(delivering) : 1 - smooth(tAfter / 0.5)) - (quirk === 'wide' ? 0.2 : 0) * (run ? smooth(delivering) : 0) + (round ? 0.12 : 0) + sideOn;
      // chest counter-rotates against the hips while running; a slinger leans away from the arm at release
      let roll = (run ? 0.05 * Math.sin(phase) * (1 - delivering) : 0)
        + A.rollD * (run ? smooth(delivering) : 1 - smooth(tAfter / 0.5)) + (quirk === 'pause' ? 0.07 * coil : 0);

      // legs
      const stride = A.stride * TR.strideScale;
      if (run) {
        footR.set(-0.13, Math.max(0, Math.cos(phase)) * 0.3 + 0.28 * jump, Math.sin(phase) * stride);
        footL.set(0.13, Math.max(0, -Math.cos(phase)) * 0.3 + 0.28 * jump, -Math.sin(phase) * stride);
        { // v8.6: front foot lands and stays put in the world while the body slows over it
          const kd = pace ? 'pace' : 'spin', pL = landP(A.startP, kd), w = smooth((p - (pL - 0.07)) / 0.07);
          if (w > 0) {
            const zRem = FOOT_Z + RUN_LEN[kd] * (1 - rootEase(Math.max(p, pL), A.startP));
            footL.set(0.13, footL.y * (1 - w), footL.z + (zRem - footL.z) * w);
            footR.set(-0.13, footR.y + (0.1 - footR.y) * w, footR.z + (-0.5 - footR.z) * w); // back foot trails off the ground
            braceW = w;
            braceZ = footL.z;
          }
        }
      } else {
        const f = smooth(tAfter / 0.3);
        footL.set(0.13, 0, FOOT_Z);                                  // front foot planted
        footR.set(-0.13, 0.25 * Math.sin(Math.PI * f), -0.45 + 0.9 * f); // back leg swings through
      }

      // braced front leg: the hips sit where a straight leg to the planted foot puts them (a spinner braces less)
      {
        const bw = A.brace === undefined ? 0 : A.brace, hb = Math.sqrt(Math.max(0.2, LEG * LEG - braceZ * braceZ));
        if (run) hipsY += (hb - hipsY) * braceW * bw;
        else hipsY += (hb - 0.04 * lunge - hipsY) * bw;
      }

      // arms
      const shY = hipsY + 0.6;
      const R = 0.66;
      if (run && p < startP) {
        const sw = Math.sin(phase);
        handR.set(-0.2, 1.02 + 0.05 * sw * TR.pump * TR.pump, 0.38 + A.amp * TR.pump * Math.cos(phase));
        handL.set(0.2, 1.02 - 0.05 * sw * TR.pump * TR.pump, 0.3 - A.amp * TR.pump * Math.cos(phase));
        // spinners carry the ball up near the chest before the delivery
        if (!pace) { handR.y += 0.12; handL.y += 0.12; handR.z += 0.1; }
        // the run-up ends in the gather: the hands come together with the same weight (`load`) the delivery carries on with
        if (load > 0) {
          const gy = A.load === 'over' ? 1.45 + 0.45 * load : 1.28;
          lerpTo(handR, -0.08, gy, 0.41, load); lerpTo(handL, 0.08, gy, 0.41, load);
        }
        if (idle) { // v8.2: at his mark: the ball turned over in his hands, a look around the field, a settle of the shoulders
          const k = smooth(idleT / 0.4), sw = Math.sin(idleT * 2.6);
          lerpTo(handR, -0.12, 1.05 + 0.07 * sw, 0.38, k); lerpTo(handL, 0.12, 1.05 - 0.07 * sw, 0.36, k);
          yaw += 0.5 * Math.sin(idleT * 0.55) * k;
          pitch += 0.05 * Math.sin(idleT * 1.1) * k;
        }
      } else {
        const rel = run ? 1 : 1 - smooth(tAfter / 0.4);
        const cr = run ? 0 : A.cross * smooth(tAfter / 0.3) * (1 - smooth((tAfter - 0.3) / 0.45)); // arm sweeps across or away after release
        const lat = A.side + TR.armOut + (quirk === 'wide' ? 0.3 : 0);
        const swing = Math.abs(Math.sin(a));
        handR.set(-0.28 - lat * (run ? easeIn(delivering) : rel) - A.side * swing * 0.4 + cr + A.wrist * (pace ? 0.07 : 0.16) * (run ? easeIn(delivering) : rel),
          shY - R * Math.cos(a) * (A.hScale + (1 - A.hScale) * (1 - (run ? easeIn(delivering) : rel))) - (A.hScale < 1 ? 0.25 * (run ? easeIn(delivering) : rel) : 0),
          0.05 + R * Math.sin(a));
        const lu = run ? smooth(delivering * 1.4) : 1 - smooth(tAfter / 0.4);
        // front arm reaches up and out then pulls down
        // v8.6: the front arm reaches up and out, then is pulled down into the chest as the bowling arm comes through
        const pull = run ? smooth((delivering - 0.55) / 0.45) : 1;
        handL.set(0.22 - 0.1 * pull, (run ? 1.05 + 0.55 * lu : 1.0 + 0.55 * lu) - 0.45 * pull * lu, 0.2 + 0.45 * lu - 0.2 * pull * lu);
        if (load > 0) { // the gather: ball in both hands, held together
          const gy = A.load === 'over' ? 1.45 + 0.45 * load : 1.28;
          lerpTo(handR, -0.08, gy, 0.41, load); lerpTo(handL, 0.08, gy, 0.41, load);
        }
      }

      // v8.20: taking a throw at the stumps: a slight crouch with both hands out in front
      if (!run && take > 0) {
        lerpTo(handR, -0.13, 0.85, 0.5, take); lerpTo(handL, 0.13, 0.85, 0.5, take);
        lerpTo(footR, -0.22, 0, -0.05, take); lerpTo(footL, 0.22, 0, 0.15, take);
        hipsY += (0.76 - hipsY) * take; pitch += (0.4 - pitch) * take; yaw *= 1 - take; roll *= 1 - take;
      }

      // v7.12 reactions: held once the follow-through is over, until the next run-up
      let hy = hipsY;
      if (!run && reactKind && REACT[reactKind]) {
        const Rx = REACT[reactKind];
        const w = smooth((tAfter - reactAt) / 0.35);
        if (w > 0) {
          const e = TR.energy || 1;
          const sh = (Rx.shake || 0) * Math.sin(tAfter * 7);
          hy = hipsY + (Rx.hipsY - hipsY + (Rx.bounce ? Rx.bounce * 0.05 * e * Math.abs(Math.sin(tAfter * 9)) : 0)) * w;
          pitch += (Rx.pitch - pitch) * w;
          yaw += ((Rx.yaw || 0) + sh - yaw) * w;
          roll += ((Rx.roll || 0) * Math.sin(tAfter * 6) - roll) * w;
          lerpTo(handR, Rx.hR[0], Rx.hR[1] + (Rx.bounce ? 0.06 * e * Math.sin(tAfter * 9) : 0), Rx.hR[2], w);
          lerpTo(handL, Rx.hL[0], Rx.hL[1], Rx.hL[2], w);
          lerpTo(footR, -0.22, 0, 0, w); lerpTo(footL, 0.22, 0, 0.1, w);
        }
      }

      // face: concentration through the run-up and delivery, then the reaction's expression once it starts, then a neutral face
      rig.setFace(idle ? 'neutral' : run ? 'focus' : reactKind && tAfter >= reactAt ? bowlerFaceFor(reactKind) : tAfter < 0.7 ? 'focus' : 'neutral');
      let out = { hipsY: hy, yaw, pitch, roll, handR, handL, footR, footL };
      if (left) { // mirror the whole figure across its middle; the arms and feet swap sides
        mR.set(-handL.x, handL.y, handL.z); mL.set(-handR.x, handR.y, handR.z);
        mFR.set(-footL.x, footL.y, footL.z); mFL.set(-footR.x, footR.y, footR.z);
        out = { hipsY: hy, yaw: -yaw, pitch, roll: -roll, handR: mR, handL: mL, footR: mFR, footL: mFL };
      }
      blend.emit({ dt, ...out, lookAt: look }, dt);
    },
  };
}

// ------------------------------------------------------------------ fielder / keeper / umpire
// Modes: 'ready', 'run', 'pick' (gather), 'catch', 'fumble' (a dropped catch), 'cheer', 'dive', 'throw',
// 'crouch' (slips, keeper), 'keeperTake', 'bails', 'appeal',
// umpire signals: 'out' (finger), 'four' (waves arm), 'six' (both arms up).
//
// v7.10 rewrite (the rig and IK are unchanged; only what drives them):
//  - every mode change cross-fades from the pose last drawn (no snapping, per-transition durations);
//  - the run cycle reads the speed, acceleration and turn rate from the figure's own movement, and the stance foot travels
//    back at exactly the running speed, so there is no sliding; a run that ends brakes instead of freezing;
//  - layers on top of any mode: `reach` (stooping toward a ball on the ground while still running), `alert` (set while the
//    bowler runs in) and a side shuffle for keeper and slips;
//  - catch, dive and fumble poses follow the ball height and side (setCatch / setDive); a take gives with the ball;
//  - gather: two-handed when set, one-handed scoop on the move; throw: wind-up, step, release, follow-through;
//  - keeper: take height and side, stumping sweep.
// Animation only moves limbs: it never touches the ball, the fielders' positions or any result.
const FNUM = ['hipsY', 'hipsX', 'hipsZ', 'pitch', 'yaw', 'roll'];
const FVEC = ['hR', 'hL', 'fR', 'fL'];
const mixn = (a, b, t) => a + (b - a) * t;
const fract = (x) => x - Math.floor(x);
const TAU = Math.PI * 2;
const STANCE_FRAC = 0.42; // share of a stride a foot spends on the ground
const LEAN = 1;           // sign of sideways body lean (+1 = toward the figure's left for a positive offset)

// Seconds to blend from the pose being drawn into the new mode.
function xfadeTime(a, b) {
  if (b === 'dive') return 0.09;
  if (a === 'dive') return b === 'throw' || b === 'pick' ? 0.32 : 0.5; // getting up
  if (b === 'fumble' || b === 'bails') return 0.07;
  if (b === 'catch' || b === 'keeperTake') return 0.1;
  if (b === 'throw') return 0.1;
  if (a === 'throw') return 0.3;
  if (a === 'run' && (b === 'ready' || b === 'crouch')) return 0.34; // pulling up from a sprint
  if (b === 'pick') return 0.12;
  if (b === 'run') return 0.18;
  if (b === 'groan' || b === 'hips' || b === 'shrug') return 0.18;
  return 0.22;
}

export function createFielder(scene, { shirt = 0xe8c21a, pants = 0xf2f2f2, gloves = false, pads = false, hat = null, helmet = null } = {}) {
  const rig = createHumanoid(scene, { shirt, pants, helmet, gloves, pads, hat });
  const root = rig.root;
  const turnEase = makeTurnEase(root);
  let mode = 'ready', modeT = 0, phase = Math.random() * 6, pace = 0, TR = NEUTRAL_TRAITS;
  const habit = phase < 3 ? 0 : 1; // idle habit: hands clasped in front, or on the knees
  const mk = () => ({ hipsY: 0.8, hipsX: 0, hipsZ: 0, pitch: 0.28, yaw: 0, roll: 0, hR: v3(-0.22, 0.72, 0.34), hL: v3(0.22, 0.72, 0.34), fR: v3(-0.2, 0, -0.05), fL: v3(0.2, 0, 0.18) });
  const cur = mk(), from = mk(), tgt = mk();
  let xT = 1, xD = 0.2;
  let restMode = 'ready'; // v8.0.3: where a groan or a fumble settles (slips and the keeper crouch)
  const look = new THREE.Vector3();
  const lerpV = (out, a, b, t) => out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

  // motion read from the figure itself (so the legs always match what the game is doing)
  let lastX = NaN, lastZ = 0, lastH = 0, spd = 0, prevSpd = 0, latV = 0, acc = 0, turn = 0, haveMotion = false, shufflePh = 0;
  // layers and specs
  let alertT = 0, alertS = 0, reachT = 0, reachS = 0, reachLat = 0;
  let cheerV = null; // v8.2: this event's celebration (otherwise the player's own)
  let stepV = 0; // v8.18: -1..1, how far the keeper has stepped across to a take (+ = his left)
  let cH = 1.75, cSide = 0, dH = 0.25, dSide = 0, dHeld = false, dExt = 1, entrySpd = 0;

  const footPose = (out, x, u, S, H, lead) => {
    if (u < STANCE_FRAC) out.set(x, 0, lead + S * (0.5 - u / STANCE_FRAC)); // on the ground, travelling back at running speed
    else {
      const w = (u - STANCE_FRAC) / (1 - STANCE_FRAC);
      out.set(x, H * Math.sin(Math.PI * w), lead - S * 0.5 + S * smooth(w));
    }
  };

  function pose() {
    tgt.yaw = 0; tgt.roll = 0; tgt.hipsX = 0; tgt.hipsZ = 0;
    switch (mode) {
      case 'run': {
        const v = haveMotion ? spd : pace, sp = clamp(v / 8, 0, 1);
        const T = TAU / (4 + 1.15 * v), S = clamp(v * STANCE_FRAC * T, 0.04, 0.95);
        const uR = fract(phase / TAU), uL = fract(uR + 0.5), c = Math.cos(TAU * uR);
        const H = (0.09 + 0.2 * sp) * TR.gait;
        footPose(tgt.fR, -0.13, uR, S, H, 0.05);
        footPose(tgt.fL, 0.13, uL, S, H, 0.05);
        tgt.hipsY = 0.92 - 0.05 * sp - (0.015 + 0.03 * sp) * Math.cos(2 * TAU * (uR - 0.21));
        // lean forward while speeding up, back while braking; a turn leans the body into the corner
        tgt.pitch = clamp(0.1 + 0.2 * sp + 0.018 * acc, -0.05, 0.5);
        tgt.yaw = -0.14 * sp * c;
        tgt.roll = clamp(LEAN * turn * v * 0.012, -0.28, 0.28);
        const A = (0.1 + 0.3 * sp) * TR.gait;
        tgt.hR.set(-0.25, 0.95 + 0.15 * sp * -c, 0.15 - A * c);
        tgt.hL.set(0.25, 0.95 + 0.15 * sp * c, 0.15 + A * c);
        if (reachS > 0.001) { // stooping to the ball on the move: the near hand goes to the ground in front
          const r = reachS, side = reachLat >= 0 ? 1 : -1;
          tgt.hipsY = mixn(tgt.hipsY, 0.64, r); tgt.pitch = mixn(tgt.pitch, 0.8, r);
          const hp = side > 0 ? tgt.hL : tgt.hR, ho = side > 0 ? tgt.hR : tgt.hL;
          hp.set(mixn(hp.x, clamp(reachLat, -0.7, 0.7) + side * 0.08, r), mixn(hp.y, 0.1, r), mixn(hp.z, 0.8, r));
          ho.set(mixn(ho.x, -side * 0.5, r), mixn(ho.y, 0.65, r), mixn(ho.z, -0.1, r));
        }
        break;
      }
      case 'pick': { // gather: two hands from a stop, a one-handed scoop when the fielder arrives at pace
        const u = smooth(modeT / 0.22);
        if (entrySpd > 3.5) {
          tgt.hipsY = mixn(0.62, 0.8, u); tgt.pitch = mixn(0.8, 0.3, u);
          tgt.fR.set(-0.2, 0, -0.35); tgt.fL.set(0.17, 0, 0.5);
          lerpV(tgt.hR, [-0.2, 0.1, 0.8], [-0.25, 1.35, 0.2], u);
          lerpV(tgt.hL, [0.5, 0.65, -0.1], [0.3, 1.2, 0.45], u);
          tgt.yaw = mixn(0, 0.25, u);
        } else {
          tgt.hipsY = mixn(0.55, 0.78, u); tgt.pitch = mixn(0.78, 0.32, u);
          tgt.fR.set(-0.25, 0, -0.15); tgt.fL.set(0.25, 0, 0.2);
          lerpV(tgt.hR, [-0.12, 0.1, 0.58], [-0.16, 1.0, 0.42], u);
          lerpV(tgt.hL, [0.12, 0.1, 0.58], [0.16, 1.0, 0.42], u);
        }
        break;
      }
      case 'dive': { // launch, flight, landing, then up on to the knees; the ball height and side shape the reach
        const t = modeT, fl = smooth(t / 0.14), ld = smooth((t - 0.3) / 0.2), ri = smooth((t - 0.65) / 0.3);
        const hy = clamp(dH, 0.12, 1.25), sx = clamp(dSide, -1, 1);
        // v8.2: `dExt` 0..1 is how far he has to go. A ball a stride away is a lunge (hips stay up, body tips forward,
        // feet stay near the ground behind him); only a long reach is the full flat-out dive.
        const ex = dExt, lowB = mixn(0.5, 0.34, ex), tip = mixn(0.95, 1.38, ex), tipL = mixn(1.0, 1.5, ex);
        tgt.hipsY = mixn(mixn(mixn(0.62, mixn(0.62, 0.5, ex), fl), mixn(0.56, 0.34, ex), ld), 0.52, ri);
        tgt.pitch = mixn(mixn(mixn(0.5, tip, fl), tipL, ld), 0.85, ri);
        tgt.hipsZ = mixn(0.1, 0.25, ex) * fl * (1 - ri);
        tgt.roll = LEAN * sx * 0.45 * fl * (1 - ld * 0.6);
        // a dive that took the catch keeps the ball up while he lands, then cradles it to his chest as he gets up
        const land = dHeld ? clamp(hy * 0.7, 0.14, 0.8) : 0.14, getUp = dHeld ? 0.95 : 0.3;
        const handY = mixn(mixn(mixn(hy * 0.9 + 0.1, hy, fl), land, ld), getUp, ri), handZ = mixn(mixn(0.95, 1.4, fl), 1.35, ld) - (dHeld ? 0.9 : 0.6) * ri;
        tgt.hR.set(-0.18 + sx * 0.6, handY, handZ); tgt.hL.set(0.18 + sx * 0.6, handY, handZ);
        tgt.fR.set(-0.15, mixn(0.06, mixn(0.1, 0.28, ex), fl) * (1 - ri), mixn(-0.15, mixn(-0.45, -0.85, ex), fl));
        tgt.fL.set(0.15, mixn(0.04, mixn(0.04, 0.14, ex), fl) * (1 - ri), mixn(0.1, mixn(-0.3, -0.95, ex), fl));
        if (ri > 0) { tgt.fR.set(-0.18, 0.1 * (1 - ri), mixn(-0.85, -0.5, ri)); tgt.fL.set(0.18, 0, mixn(-0.95, 0.15, ri)); }
        break;
      }
      case 'throw': { // wind-up (0..0.22 s, ball leaves at the end), follow-through and step through
        const u = clamp(modeT / 0.22, 0, 1), wind = smooth(u / 0.55), rel = smooth((u - 0.55) / 0.45), fol = smooth((modeT - 0.22) / 0.2);
        lerpV(tgt.hR, [-0.25, 1.1, 0.3], [-0.3, 1.75, -0.45], wind);
        if (u > 0.55) lerpV(tgt.hR, [-0.3, 1.75, -0.45], [-0.12, 1.55, 0.95], rel);
        if (modeT > 0.22) lerpV(tgt.hR, [-0.12, 1.55, 0.95], [0.08, 0.75, 0.6], fol);
        lerpV(tgt.hL, [0.2, 1.0, 0.4], [0.3, 1.4, 0.75], wind);
        if (u > 0.55) lerpV(tgt.hL, [0.3, 1.4, 0.75], [0.2, 1.05, 0.3], rel);
        tgt.yaw = mixn(0.1, 0.55, wind) - 1.0 * rel - 0.15 * fol;
        tgt.pitch = mixn(0.15, -0.05, wind) + 0.35 * rel + 0.25 * fol;
        tgt.hipsY = 0.84 - 0.04 * rel - 0.06 * fol;
        tgt.fR.set(-0.22, 0, mixn(-0.25, -0.3, wind) + 0.7 * fol);
        tgt.fL.set(0.2, 0, mixn(0.15, 0.55, wind));
        break;
      }
      case 'crouch': { // slips and keeper: deep, hands low and quiet
        const a = alertS, br = Math.sin(modeT * 2.2 + phase);
        tgt.hipsY = 0.52 - 0.03 * a + 0.008 * br; tgt.pitch = 0.55 + 0.1 * a + 0.015 * br;
        tgt.fR.set(-0.22, 0, -0.1); tgt.fL.set(0.22, 0, 0.12);
        tgt.hR.set(-0.2, 0.35 - 0.04 * a, 0.55); tgt.hL.set(0.2, 0.35 - 0.04 * a, 0.55);
        break;
      }
      case 'keeperTake':
      case 'catch': {
        const keeper = mode === 'keeperTake';
        const h = clamp(cH, 0.2, 2.1), hi = clamp((h - 1.3) / 0.7, 0, 1), lo = clamp((0.95 - h) / 0.7, 0, 1);
        const give = smooth((modeT - 0.1) / 0.22); // soft hands: the take is drawn in toward the chest
        const sx = clamp(cSide, -0.9, 0.9), one = Math.abs(sx) > 0.55;
        tgt.hipsY = (keeper ? 0.64 : 0.9) - 0.32 * lo + 0.06 * hi;
        tgt.pitch = (keeper ? 0.3 : -0.02) + 0.5 * lo - 0.14 * hi;
        tgt.roll = LEAN * -sx * 0.14;
        tgt.fR.set(-0.17 - (keeper ? 0.05 : 0), 0, -0.05 - 0.05 * lo); tgt.fL.set(0.17 + (keeper ? 0.05 : 0), 0, 0.08 + 0.1 * lo);
        const hy = mixn(h, mixn(1.15, 1.65, hi), give * 0.65), hz = mixn(0.5 + 0.1 * hi - 0.1 * lo, 0.3, give);
        tgt.hR.set(-0.14 + sx * 0.75, hy, hz); tgt.hL.set(0.14 + sx * 0.75, hy, hz);
        if (one) { const far = sx > 0 ? tgt.hR : tgt.hL; far.set(sx > 0 ? -0.28 : 0.28, 1.1, 0.3); }
        if (keeper && stepV) { // one long step across: the near foot goes out, the weight goes over it, the other stays behind
          const k = Math.abs(stepV), lead = stepV > 0 ? tgt.fL : tgt.fR;
          lead.x += stepV * 0.42; lead.y += 0.1 * Math.sin(Math.PI * k);
          tgt.hipsX += stepV * 0.2; tgt.hipsY -= 0.07 * k;
        }
        break;
      }
      case 'fumble': { // the ball pops out: hands snap open, then drop away
        const u = smooth(modeT / 0.4), h = clamp(cH, 0.25, 2.0), sx = clamp(cSide, -0.9, 0.9);
        tgt.hipsY = 0.86 - 0.3 * clamp((0.95 - h) / 0.7, 0, 1); tgt.pitch = 0.1 + 0.3 * u + 0.4 * clamp((0.95 - h) / 0.7, 0, 1);
        tgt.fR.set(-0.17, 0, -0.05); tgt.fL.set(0.17, 0, 0.1);
        const hy = mixn(h + 0.12, 0.55, u);
        tgt.hR.set(-0.14 - 0.3 * u + sx * 0.75, hy, mixn(0.6, 0.35, u)); tgt.hL.set(0.14 + 0.3 * u + sx * 0.75, hy, mixn(0.6, 0.35, u));
        break;
      }
      case 'bails': { // the take, then a lunge and sweep of the right glove across the stumps
        const sweep = smooth((modeT - 0.1) / 0.16);
        tgt.hipsY = mixn(0.64, 0.5, sweep); tgt.pitch = mixn(0.3, 0.8, sweep); tgt.yaw = 0.18 * sweep;
        tgt.hipsZ = 0.3 * sweep;
        tgt.fR.set(-0.22, 0, mixn(-0.1, -0.45, sweep)); tgt.fL.set(0.22, 0, mixn(0.12, 0.65, sweep));
        lerpV(tgt.hR, [-0.14, 0.95, 0.5], [0.02, 0.72, 1.25], sweep);
        lerpV(tgt.hL, [0.14, 0.95, 0.5], [0.22, 0.95, 0.7], sweep);
        break;
      }
      case 'appeal': {
        const b = Math.abs(Math.sin(modeT * 6));
        tgt.hipsY = 0.9 + 0.05 * b; tgt.pitch = -0.18;
        tgt.fR.set(-0.2, 0.04 * b, 0); tgt.fL.set(0.2, 0.04 * b, 0);
        tgt.hR.set(-0.12, 2.05, 0.15); tgt.hL.set(0.42, 1.1, 0.3);
        break;
      }
      case 'cheer': { // v7.3: four celebrations, one per player, scaled by how animated he is
        const e = TR.energy, b = Math.abs(Math.sin(modeT * 7 * e));
        tgt.hipsY = 0.88 + 0.06 * b * e; tgt.pitch = -0.1;
        tgt.fR.set(-0.2, 0.05 * b, 0); tgt.fL.set(0.2, 0.05 * b, 0);
        const cel = cheerV || TR.celebration;
        if (cel === 'jump') {                     // v8.2: both arms up, a real jump
          tgt.hipsY = 0.9 + 0.2 * b * e; tgt.hR.set(-0.35, 2.0, 0.1); tgt.hL.set(0.35, 2.0, 0.1); tgt.fR.set(-0.2, 0.2 * b * e, 0); tgt.fL.set(0.2, 0.2 * b * e, 0);
        } else if (cel === 'fist') {          // one fist pumped, the other arm swinging
          tgt.hR.set(-0.3, 1.6 + 0.4 * b, 0.25); tgt.hL.set(0.3, 0.9, 0.1 + 0.2 * Math.sin(modeT * 7));
        } else if (cel === 'sky') {    // both hands together, pointing up, head back
          tgt.hR.set(-0.08, 2.05, 0.1); tgt.hL.set(0.08, 2.05, 0.1); tgt.pitch = -0.35;
        } else if (cel === 'point') {  // points to the crowd, then a jog on the spot
          tgt.hR.set(-0.5, 1.5, 0.6); tgt.hL.set(0.3, 0.95, 0.2); tgt.yaw = 0.3 * Math.sin(modeT * 3);
        } else {                                  // arms wide
          tgt.hR.set(-0.42, 1.95, 0.1); tgt.hL.set(0.42, 1.95, 0.1);
        }
        break;
      }
      case 'pump': { // v8.0.3: a jump with both fists pulled down
        const e = TR.energy, b = Math.abs(Math.sin(modeT * 6 * e));
        tgt.hipsY = 0.9 + 0.08 * b; tgt.pitch = -0.15;
        tgt.fR.set(-0.2, 0.1 * b, 0); tgt.fL.set(0.2, 0.1 * b, 0);
        tgt.hR.set(-0.3, 1.45 + 0.45 * (1 - b), 0.25); tgt.hL.set(0.3, 1.45 + 0.45 * (1 - b), 0.25);
        break;
      }
      case 'clap': { // v8.0.3: applauds the bowler: hands meeting in front of the chest
        const c = Math.abs(Math.sin(modeT * 9));
        tgt.hipsY = 0.88; tgt.pitch = 0.04 + 0.04 * Math.sin(modeT * 3);
        tgt.fR.set(-0.2, 0, 0); tgt.fL.set(0.2, 0, 0.05);
        tgt.hR.set(-0.04 - 0.14 * c, 1.2, 0.42); tgt.hL.set(0.04 + 0.14 * c, 1.2, 0.42);
        break;
      }
      case 'hips': { // v8.2: a boundary against us: hands on hips, head down, a slow breath
        const e = smooth(modeT / 0.3);
        tgt.hipsY = 0.84; tgt.pitch = 0.25 + 0.2 * e + 0.02 * Math.sin(modeT * 2);
        tgt.fR.set(-0.2, 0, -0.05); tgt.fL.set(0.2, 0, 0.1);
        tgt.hR.set(-0.38, 1.0, 0.02); tgt.hL.set(0.38, 1.0, 0.02);
        break;
      }
      case 'shrug': { // v8.2: palms out, a shrug and a shake of the head
        const e = smooth(modeT / 0.25);
        tgt.hipsY = 0.86; tgt.pitch = 0.1; tgt.yaw = 0.22 * Math.sin(modeT * 5) * e;
        tgt.fR.set(-0.2, 0, -0.05); tgt.fL.set(0.2, 0, 0.1);
        lerpV(tgt.hR, [-0.22, 0.72, 0.34], [-0.55, 1.2, 0.3], e); lerpV(tgt.hL, [0.22, 0.72, 0.34], [0.55, 1.2, 0.3], e);
        break;
      }
      case 'groan': { // v8.0.3: a near miss or a dropped catch: both hands on the head, then a shake
        const e = smooth(modeT / 0.25);
        tgt.hipsY = 0.8; tgt.pitch = mixn(0.28, 0.22, e) + 0.03 * Math.sin(modeT * 2); tgt.yaw = 0.18 * Math.sin(modeT * 6) * e;
        tgt.fR.set(-0.2, 0, -0.05); tgt.fL.set(0.2, 0, 0.1);
        lerpV(tgt.hR, [-0.22, 0.72, 0.34], [-0.12, 1.78, 0.05], e); lerpV(tgt.hL, [0.22, 0.72, 0.34], [0.12, 1.78, 0.05], e);
        break;
      }
      case 'dejected': { // v8.0.3: the match is lost: hands on hips, head down, slow breathing
        const e = smooth(modeT / 0.5);
        tgt.hipsY = 0.82 - 0.01 * Math.sin(modeT * 1.5); tgt.pitch = 0.2 + 0.25 * e;
        tgt.fR.set(-0.2, 0, -0.05); tgt.fL.set(0.2, 0, 0.1);
        lerpV(tgt.hR, [-0.22, 0.72, 0.34], [-0.38, 1.0, 0.02], e); lerpV(tgt.hL, [0.22, 0.72, 0.34], [0.38, 1.0, 0.02], e);
        break;
      }
      case 'stand': // umpire at rest
        tgt.hipsY = 0.9; tgt.pitch = 0.02;
        tgt.fR.set(-0.12, 0, 0); tgt.fL.set(0.12, 0, 0.02);
        tgt.hR.set(-0.14, 0.85, 0.25); tgt.hL.set(0.14, 0.85, 0.25);
        break;
      case 'out': // umpire's raised finger
        tgt.hipsY = 0.9; tgt.pitch = 0;
        tgt.fR.set(-0.12, 0, 0); tgt.fL.set(0.12, 0, 0.02);
        tgt.hR.set(-0.12, 2.1, 0.12); tgt.hL.set(0.2, 0.7, 0.05);
        break;
      case 'four': {
        tgt.hipsY = 0.9; tgt.pitch = 0;
        tgt.fR.set(-0.12, 0, 0); tgt.fL.set(0.12, 0, 0.02);
        tgt.hR.set(-0.05 - 0.5 * Math.sin(modeT * 6), 1.25, 0.25); tgt.hL.set(0.2, 0.7, 0.05);
        break;
      }
      case 'six':
        tgt.hipsY = 0.9; tgt.pitch = 0;
        tgt.fR.set(-0.12, 0, 0); tgt.fL.set(0.12, 0, 0.02);
        tgt.hR.set(-0.2, 2.05, 0.1); tgt.hL.set(0.2, 2.05, 0.1);
        break;
      default: { // ready: breathing, a slow shift of weight, hands clasped or on the knees; alert while the bowler runs in
        const a = alertS, sw = Math.sin(modeT * 1.8 + phase), shift = Math.sin(modeT * 0.7 + phase * 1.7);
        const knees = habit === 1 ? 1 - a : 0; // hands-on-knees habit gives way to the ready position
        tgt.hipsY = mixn(0.8, 0.7, knees) - 0.06 * a + 0.012 * sw + 0.012 * a * Math.sin(modeT * 9 + phase);
        tgt.pitch = mixn(0.28, 0.55, knees) + 0.12 * a + 0.02 * sw;
        tgt.roll = 0.03 * shift * (1 - a);
        tgt.fR.set(-0.2 - 0.04 * a, 0, -0.05 + 0.03 * shift); tgt.fL.set(0.2 + 0.04 * a, 0, 0.18 - 0.03 * shift - 0.08 * a);
        tgt.hR.set(mixn(-0.22, -0.2, knees) - 0.05 * a, mixn(0.72, 0.5, knees) - 0.14 * a, mixn(0.34, 0.3, knees) + 0.08 * a);
        tgt.hL.set(mixn(0.22, 0.2, knees) + 0.05 * a, mixn(0.72, 0.5, knees) - 0.14 * a, mixn(0.34, 0.3, knees) + 0.08 * a);
      }
    }
    // keeper and slips move along the line with short side steps (any grounded mode)
    if ((mode === 'ready' || mode === 'crouch') && haveMotion) { // v8.18: not while taking: pedalling on a slide read as a crab walk
      const sh = clamp(Math.abs(latV) / 2.5, 0, 1);
      if (sh > 0.01) {
        const s1 = Math.sin(shufflePh), c1 = Math.cos(shufflePh);
        tgt.fR.x += sh * 0.1 * s1; tgt.fR.y += sh * 0.07 * Math.max(0, c1);
        tgt.fL.x -= sh * 0.1 * s1; tgt.fL.y += sh * 0.07 * Math.max(0, -c1);
      }
    }
  }

  const api = {
    root, rig,
    setKit: rig.setKit,
    get mode() { return mode; },
    get modeTime() { return modeT; },
    setMode(m) {
      if (m === mode) return;
      for (const k of FNUM) from[k] = cur[k];
      for (const k of FVEC) from[k].copy(cur[k]);
      xD = xfadeTime(mode, m); xT = 0;
      if (m === 'pick') entrySpd = haveMotion ? spd : pace;
      mode = m; modeT = 0;
      rig.setFace(FACE_FIELD[m] || 'neutral');
    },
    setTraits(t) { TR = t || NEUTRAL_TRAITS; },
    setRest(m) { restMode = m === 'crouch' ? 'crouch' : 'ready'; },
    // a hint used only until the figure's own movement has been seen
    setPace(v) { pace = Number.isFinite(v) ? v : 0; },
    /** v8.9: take the current root heading at once instead of easing round to it */
    snapTurn() { turnEase.snap(); },
    // ball height (m) and sideways offset from the body (m, + = his left) where a catch is taken; set before setMode('catch' | 'keeperTake' | 'fumble')
    setCheer(v) { cheerV = v || null; },
    /** v8.19: where a ball he has taken sits, as of the last update: between the hands when they are together, else in one. */
    heldAt(out) {
      const l = rig.joints.armL.c, r = rig.joints.armR.c;
      if (l.distanceTo(r) < 0.45) return out.addVectors(l, r).multiplyScalar(0.5);
      return out.copy((mode === 'catch' || mode === 'keeperTake') && cSide > 0 ? l : r);
    },
    setStep(v) { stepV = Number.isFinite(v) ? clamp(v, -1, 1) : 0; },
    cheerNow() { return cheerV; },
    ownCheer() { return TR.celebration; },
    setCatch(h, side) { cH = Number.isFinite(h) ? h : 1.75; cSide = Number.isFinite(side) ? side : 0; },
    // the same for a dive; `held` = the dive took the catch, so he gets up and celebrates
    setDive(h, side, held = false, ext = 1) { dH = Number.isFinite(h) ? h : 0.25; dSide = Number.isFinite(side) ? side : 0; dHeld = !!held; dExt = Number.isFinite(ext) ? clamp(ext, 0, 1) : 1; },
    // 0..1 how far he has stooped to a ball on the ground ahead of him while running; lat = its sideways offset
    setReach(r, lat = 0) { reachT = Number.isFinite(r) ? clamp(r, 0, 1) : 0; if (Number.isFinite(lat)) reachLat = lat; },
    // 0..1 ready on his toes (the bowler is running in)
    setAlert(a) { alertT = a ? 1 : 0; },
    // lookPt: world-space point to look at (or null)
    update(dt, lookPt) {
      modeT += dt; xT += dt;
      if (TURN_ON) turnEase.step(dt);
      // read the figure's own movement
      const p = root.position, hd = root.rotation.y;
      if (dt > 1e-5) {
        if (lastX === lastX) {
          const dx = p.x - lastX, dz = p.z - lastZ;
          let v = Math.hypot(dx, dz) / dt, lv = (dx * Math.cos(hd) - dz * Math.sin(hd)) / dt;
          let dh = Math.atan2(Math.sin(hd - lastH), Math.cos(hd - lastH)) / dt;
          if (!(v < 14) || !Number.isFinite(dh)) { v = 0; lv = 0; dh = 0; } // placed by the game (a reset), not running
          const ks = 1 - Math.exp(-dt * 16);
          prevSpd = spd; spd += (v - spd) * ks;
          latV += (lv - latV) * ks;
          acc += (clamp((spd - prevSpd) / dt, -14, 14) - acc) * (1 - Math.exp(-dt * 8));
          turn += (clamp(dh, -12, 12) - turn) * (1 - Math.exp(-dt * 10));
          haveMotion = true;
        }
        lastX = p.x; lastZ = p.z; lastH = hd;
      }
      if (mode === 'run') phase += dt * (4 + 1.15 * (haveMotion ? spd : pace));
      shufflePh += dt * (7 + 1.2 * Math.abs(latV));
      alertS = approach(alertS, alertT, 1 - Math.exp(-dt * 6));
      reachS = approach(reachS, reachT, 1 - Math.exp(-dt * (reachT > reachS ? 14 : 8)));
      // a pose that finishes by itself
      if (mode === 'fumble' && modeT > 0.55) api.setMode(restMode);
      else if (mode === 'groan' && modeT > 1.3) api.setMode(restMode);
      else if ((mode === 'hips' || mode === 'shrug') && modeT > 1.6) api.setMode(restMode);
      else if (mode === 'appeal' && modeT > 0.9) api.setMode('cheer'); // the finger goes up: the appeal becomes a celebration
      else if (mode === 'catch' && modeT > 0.75) api.setMode('cheer');
      else if (mode === 'dive' && dHeld && modeT > 0.95) api.setMode('cheer');

      pose();
      const w = xD > 0 ? smooth(xT / xD) : 1;
      for (const k of FNUM) cur[k] = approach(w >= 1 ? tgt[k] : from[k], tgt[k], w >= 1 ? 1 : w);
      for (const v of FVEC) {
        if (!Number.isFinite(cur[v].x + cur[v].y + cur[v].z)) cur[v].copy(tgt[v]); // heal a poisoned limb target
        if (w >= 1) cur[v].copy(tgt[v]); else cur[v].copy(from[v]).lerp(tgt[v], w);
      }
      if (lookPt) look.copy(lookPt);
      rig.update({
        dt, hipsY: cur.hipsY, hipsX: cur.hipsX, hipsZ: cur.hipsZ, pitch: cur.pitch, yaw: cur.yaw, roll: cur.roll,
        handR: cur.hR, handL: cur.hL, footR: cur.fR, footL: cur.fL,
        lookAt: lookPt ? look : null,
      });
    },
  };
  return api;
}
