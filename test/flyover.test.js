// v8.31: the opening flyover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flyoverCamera, playView, landmarkTarget, FLY_SECONDS, SPLASH_START } from '../src/camera/flyover.js';
import { broadcastHome, lensFov } from '../src/camera/broadcast.js';
import { screenY } from '../src/camera/framing.js';
import { BOUNDARY } from '../src/ball/physics.js';
import { VENUES } from '../src/stadium/venues.js';
import { planSkyline, hashSeed } from '../src/scenery/skyline.js';
import { splashPlacement } from '../src/stadium/venuesplash.js';

const ASPECTS = [16 / 9, 4 / 3, 9 / 19.5];
const targetFor = (v) => landmarkTarget(planSkyline(v.skyline, hashSeed(v.id)));
// Where a point lands on screen, 0..1 each way, for a camera frame on a screen of this shape.
function onScreen(p, c, aspect) {
  const vfov = lensFov(aspect, c.hfov), y = screenY(p, c.pos, c.look, vfov);
  const f = c.look.map((v, i) => v - c.pos[i]), l = Math.hypot(...f);
  const fwd = f.map((v) => v / l), rl = Math.hypot(fwd[2], fwd[0]), right = [-fwd[2] / rl, 0, fwd[0] / rl];
  const d = p.map((v, i) => v - c.pos[i]), dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const x = 0.5 + dot(right) / dot(fwd) / Math.tan((vfov * Math.PI) / 360) / aspect / 2;
  return { x, y };
}
const inFrame = ({ x, y }) => x > 0 && x < 1 && y > 0 && y < 1;

test('the flyover lasts 4 to 5 seconds', () => assert.ok(FLY_SECONDS >= 4 && FLY_SECONDS <= 5));

test('at every ground the camera stays well inside the rope and above head height, so nothing is in its way', () => {
  for (const v of VENUES) for (const role of ['bat', 'bowl']) {
    const target = targetFor(v);
    for (let t = 0; t <= FLY_SECONDS + 1; t += 0.05) {
      const c = flyoverCamera(t, { target, role });
      assert.ok(Math.hypot(c.pos[0], c.pos[2]) <= BOUNDARY - 15, `${v.id} at ${t}`);
      assert.ok(c.pos[1] >= 10 - 1e-9, `${v.id} at ${t}`);
      assert.ok([...c.pos, ...c.look, c.hfov].every(Number.isFinite), `${v.id} at ${t}`);
    }
  }
});

test('at every ground the landmark is in frame, landscape and portrait, while the camera looks past it', () => {
  for (const v of VENUES) for (const aspect of ASPECTS) {
    const target = targetFor(v);
    for (let t = 0; t <= 2.2; t += 0.1) assert.ok(inFrame(onScreen(target, flyoverCamera(t, { target }), aspect)), `${v.id} ${aspect} at ${t}`);
  }
});

test('the landmark it aims at is at the end of the ground the play view faces', () => {
  for (const v of VENUES) assert.ok(targetFor(v)[2] > 0, v.id);
});

test('it ends exactly on the view you play from, without a jump', () => {
  for (const role of ['bat', 'bowl']) {
    const h = broadcastHome(role, 'run'), end = flyoverCamera(FLY_SECONDS, { target: targetFor(VENUES[0]), role });
    assert.deepEqual([end.pos, end.look], [h.pos, h.look]);
    assert.deepEqual(end, playView(role));
    const before = flyoverCamera(FLY_SECONDS - 0.02, { target: targetFor(VENUES[0]), role });
    assert.ok(Math.hypot(...before.pos.map((x, i) => x - end.pos[i])) < 0.05);
    assert.ok(Math.abs(before.hfov - end.hfov) < 0.05);
  }
});

test('the venue name is on screen in the play view, and fades in as the camera lands', () => {
  for (const aspect of ASPECTS) {
    const p = splashPlacement(aspect);
    for (const dx of [-p.width / 2, p.width / 2]) assert.ok(inFrame(onScreen([p.x + dx, 0, p.z], playView(), aspect)), `${aspect} ${dx}`);
  }
  assert.ok(SPLASH_START > FLY_SECONDS - 1.5 && SPLASH_START < FLY_SECONDS);
});
