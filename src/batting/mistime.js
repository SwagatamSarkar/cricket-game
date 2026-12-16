// v8.2: how a badly timed shot looks. Pure data: the batter's rig (src/players/animation.js) adds these offsets to the swing from the
// moment of contact. Early: the body is ahead of the shot and the bat is out in front. Late: jammed, weight back, bat close to
// the body. Each mishit has its own shape (a leading edge rolls the wrists, an inside edge is pushed across the pad, a top edge
// is under the ball with the head thrown back, the toe end stings the hands), and a miss ends in an off-balance follow-through
// and a look round at the keeper. `sev` is 0..1.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const FLAW_KINDS = ['early', 'late', 'leading edge', 'inside edge', 'top edge', 'toe end', 'edge', 'miss-early', 'miss-late'];

/**
 * The flaw for a shot, or null for a clean one. t: timing -1 (early) .. +1 (late); mishitKind / edge come from computeShot.
 * A shot well inside the sweet window has no flaw; a mild error is a small one.
 */
export function flawFor({ t = 0, mishitKind = null, edge = false, miss = false } = {}) {
  const a = Math.abs(t);
  if (miss) return { kind: t < 0 ? 'miss-early' : 'miss-late', sev: clamp(0.5 + 0.5 * a, 0.5, 1) };
  if (mishitKind && FLAW_KINDS.includes(mishitKind)) return { kind: mishitKind, sev: clamp(0.6 + 0.4 * a, 0.6, 1) };
  if (edge) return { kind: 'edge', sev: 0.8 };
  if (a < 0.3) return null;
  return { kind: t < 0 ? 'early' : 'late', sev: clamp((a - 0.2) / 0.65, 0.1, 1) };
}

/**
 * Offsets for a flaw. `off` adds to the pose keys (gx gy gz phi psi yaw lean stride hipsY pitch hx); `cut` pulls the follow-through
 * back toward the contact pose (0 = full, 1 = stops dead); `look` turns his head round to the keeper; `up` throws his head back to
 * follow a skied ball; `sting` takes the left hand off the handle and shakes it; `shake` shakes his head; `lift` raises the back foot.
 */
export function flawPose(flaw) {
  if (!flaw) return null;
  const s = clamp(flaw.sev, 0, 1);
  const o = (off, extra = {}) => ({ off, cut: 0, look: 0, up: 0, sting: 0, shake: 0, lift: 0, ...extra });
  switch (flaw.kind) {
    case 'early': return o({ pitch: 0.35 * s, hx: 0.16 * s, stride: 0.3 * s, hipsY: -0.03 * s, gy: -0.1 * s, phi: -0.25 * s }, { cut: 0.5 * s });
    case 'late': return o({ pitch: -0.12 * s, hx: -0.2 * s, stride: -0.4 * s, hipsY: 0.04 * s, gx: -0.14 * s, yaw: -0.15 * s, lean: -0.1 * s }, { cut: 0.6 * s });
    case 'leading edge': return o({ psi: 0.5 * s, phi: -0.3 * s, pitch: -0.1 * s, hx: 0.12 * s }, { cut: 0.4 * s, up: 0.7 * s });
    case 'inside edge': return o({ psi: -0.6 * s, yaw: -0.3 * s, lean: 0.15 * s, stride: 0.25 * s, gz: 0.15 * s, hipsY: -0.03 * s }, { cut: 0.55 * s, lift: 0.1 * s });
    case 'top edge': return o({ pitch: -0.35 * s, hipsY: -0.04 * s, hx: -0.1 * s, gy: 0.1 * s, phi: 0.2 * s }, { cut: 0.5 * s, up: 1 * s });
    case 'toe end': return o({ gy: -0.25 * s, phi: -0.5 * s, pitch: 0.15 * s, hipsY: -0.02 * s }, { cut: 0.6 * s, sting: 1 * s, shake: 0.4 * s });
    case 'edge': return o({ psi: 0.3 * s, pitch: 0.1 * s, phi: -0.2 * s, hx: 0.08 * s }, { cut: 0.5 * s, look: 0.5 * s });
    case 'miss-early': return o({ pitch: 0.3 * s, hx: 0.22 * s, stride: 0.35 * s, yaw: 0.2 * s, lean: 0.12 * s, hipsY: -0.04 * s }, { lift: 0.14 * s, look: 0.9 * s, shake: 0.3 * s });
    case 'miss-late': return o({ pitch: 0.05 * s, hx: -0.12 * s, stride: -0.2 * s, yaw: 0.35 * s, lean: -0.08 * s }, { look: 0.9 * s, shake: 0.3 * s });
    default: return null;
  }
}
