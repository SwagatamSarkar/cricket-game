// v8.28: a tiny handheld sway for the Broadcast camera, applied only while the frame is drawn and undone straight after, so nothing that
// reads the camera (the sim, the replay, the framing code) ever sees it. A pure function of the sim clock: no wall clock, no `rand`.
export const SWAY_POS = 0.035; // metres
export const SWAY_ROT = 0.0006; // radians

/** The sway at sim time `t` seconds: { x, y, z, roll }. All zero when `on` is false. */
export function swayAt(t, on) {
  if (!on) return { x: 0, y: 0, z: 0, roll: 0 };
  return {
    x: SWAY_POS * (Math.sin(t * 0.53) * 0.7 + Math.sin(t * 1.31 + 1.7) * 0.3),
    y: SWAY_POS * (Math.sin(t * 0.41 + 0.6) * 0.7 + Math.sin(t * 1.07 + 2.9) * 0.3),
    z: 0, roll: SWAY_ROT * Math.sin(t * 0.37 + 2.2),
  };
}
/** Moves `camera` by the sway, returns a function that puts it back. */
export function applySway(camera, t, on) {
  if (!on) return () => {};
  const s = swayAt(t, true), px = camera.position.x, py = camera.position.y, pz = camera.position.z, rz = camera.rotation.z;
  camera.position.x += s.x; camera.position.y += s.y; camera.rotation.z += s.roll;
  return () => { camera.position.set(px, py, pz); camera.rotation.z = rz; };
}
