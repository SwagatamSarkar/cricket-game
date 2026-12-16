// Split out of main.js (v8.32): the scene, the ground, the stripes, the pitch and the rope. Imports libraries and state only, so it runs first.
import * as THREE from 'three';
import { makeGrass, makePitch } from '../../stadium/turf.js';
import { BAT_Z, BOUNDARY, BOWL_Z } from '../../ball/physics.js';
import { bandAt, stripePlan } from '../../stadium/stripes.js';
import { DEFAULT_VENUE } from '../../stadium/venues.js';
import { hashSeed, planSkyline } from '../../scenery/skyline.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec9f0);
scene.fog = new THREE.Fog(0x8ec9f0, 90, 220);
export const flatLook = /[?&]flat\b/.test(location.search); // v8.10: ?flat turns off every v8.10 look change (post, shadows, textures) for A/B
export const RIM = { day: [0xfff0d8, 0.35], dusk: [0xffa060, 0.7], night: [0xb8d0ff, 0.55] };
// Ground, mowing stripes, pitch, boundary rope
// v8.10: grass tile (colour + normal map) mapped by world position, so every ring and the field share one scale; the stripes use the same
// blades turned a quarter, which catches the sun differently (the nap of a real mown stripe). ?flat keeps the plain colours.
const turf = flatLook ? null : makeGrass(THREE);
const GRASS_TILE = 3.2;
function worldUV(geo, swap) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / GRASS_TILE, b = p.getZ(i) / GRASS_TILE; uv.setXY(i, swap ? b : a, swap ? a : b); } return geo; }
const grassMat = (color, extra = {}) => new THREE.MeshLambertMaterial(turf ? { color, map: turf.map, normalMap: turf.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), ...extra } : { color, ...extra });
const ground = new THREE.Mesh(
  worldUV(new THREE.CircleGeometry(BOUNDARY + 50, 96).rotateX(-Math.PI / 2), false),
  grassMat(turf ? 0x4b9f50 : 0x3f8f45)
);
ground.receiveShadow = true;
scene.add(ground);
const farGround = new THREE.Mesh(
  new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0x24402a, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 })
);
farGround.position.y = -0.8; // well below the backdrop skirt (-0.2): at 300 m the depth buffer cannot separate surfaces 5 cm apart, which showed as flashing pixels
scene.add(farGround);
if (flatLook) for (let i = 0; i < 14; i++) { // the old bold concentric rings (?flat only)
  const r0 = 4 + i * 4.5;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r0, r0 + 2.25, 96).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x439548 })
  );
  ring.position.y = 0.005;
  ring.receiveShadow = true;
  scene.add(ring);
}
// v8.10 mowing stripes: one faint transparent overlay on the grass texture, drawn from the ground's own pattern (src/stadium/stripes.js), so every
// ground is striped differently and the stripes stay subtle (light and dark bands of a few percent). Redrawn when the ground changes.
const stripeMesh = (() => {
  if (flatLook) return null;
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((BOUNDARY + 3) * 2, (BOUNDARY + 3) * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 }));
  m.position.y = 0.004; m.receiveShadow = true; m.userData.canvas = c; m.userData.tex = tex;
  scene.add(m);
  return m;
})();
export function drawStripes(venueId) {
  if (!stripeMesh) return;
  const c = stripeMesh.userData.canvas, S = c.width, g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const plan = stripePlan(venueId), half = BOUNDARY + 3, mpp = (half * 2) / S, a = 0.048 * plan.contrast; // alpha of one band (subtle)
  stripeMesh.userData.plan = plan;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const x = (px + 0.5) * mpp - half, z = (py + 0.5) * mpp - half, i = (py * S + px) * 4;
    if (Math.hypot(x, z) > BOUNDARY + 2.5) { d[i + 3] = 0; continue; }
    if (bandAt(plan, x, z)) { d[i] = 190; d[i + 1] = 235; d[i + 2] = 130; d[i + 3] = a * 255; } else { d[i] = 14; d[i + 1] = 50; d[i + 2] = 22; d[i + 3] = a * 255 * 0.9; }
  }
  g.putImageData(img, 0, 0); stripeMesh.userData.tex.needsUpdate = true;
}
drawStripes(DEFAULT_VENUE);
// v8.7.2 outfield wear: one soft transparent texture over the grass: faint light and dark mottling, and dusty worn ground around the square
// and the creases. Pure look (no sim); fixed seed, so every ground gets the same pattern.
if (!/[?&]plain\b/.test(location.search)) {
  const S = 1024, mpp = S / (BOUNDARY * 2), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  let sd = 11; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const blob = (x, y, rx, ry, rgb, a) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (let i = 0; i < 160; i++) { // mottling
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (BOUNDARY - 2) * mpp, light = r() < 0.5;
    blob(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, (10 + r() * 26) * mpp, (6 + r() * 18) * mpp, light ? '120,170,80' : '30,70,35', 0.07 + r() * 0.05);
  }
  if (!flatLook) { blob(S / 2, S / 2, 15 * mpp, 26 * mpp, '150,160,80', 0.2); blob(S / 2, S / 2, 12 * mpp, 21 * mpp, '160,150,85', 0.16); } // v8.10: dry, thinned grass in a wide patch around the square
  blob(S / 2, S / 2, 9 * mpp, 17 * mpp, '150,125,80', flatLook ? 0.34 : 0.4); // dusty square around the pitch
  for (const sgn of [-1, 1]) { blob(S / 2, S / 2 + sgn * 12 * mpp, 5 * mpp, 3.4 * mpp, '140,112,70', 0.42); blob(S / 2 + 1.4 * mpp, S / 2 + sgn * 15.5 * mpp, 2.6 * mpp, 2 * mpp, '120,95,60', 0.3); } // creases and bowlers' follow-through
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const wearOut = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDARY * 2, BOUNDARY * 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  wearOut.position.y = 0.007; wearOut.receiveShadow = true;
  scene.add(wearOut);
}
const pitchTex = flatLook ? null : makePitch(THREE);
const pitch = new THREE.Mesh(
  new THREE.PlaneGeometry(3.05, 22).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial(pitchTex ? { color: 0xffffff, map: pitchTex.map, normalMap: pitchTex.normalMap, normalScale: new THREE.Vector2(0.7, 0.7) } : { color: 0xc9b27a })
);
pitch.position.set(0, 0.01, 0);
pitch.receiveShadow = true;
scene.add(pitch);
// v8.6 pitch wear: a dark, cracked overlay on the pitch whose opacity follows the wear level (src/ball/wear.js). Drawn once, symmetrical about the
// middle of the pitch (worn patches on a good length at both ends and the bowlers' footmarks), so it does not matter which way up it maps.
export const wearMesh = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const patch = (cx, cy, rx, ry, a) => { // a dust-brown worn patch with a soft edge
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(96,66,40,${a})`); gr.addColorStop(0.6, `rgba(112,80,50,${a * 0.6})`); gr.addColorStop(1, 'rgba(120,90,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (const side of [0, 1]) {
    const y = (v) => (side ? 512 - v : v);
    patch(64, y(150), 58, 90, 0.8);   // good-length wear (about 3 to 6 m from the stumps)
    patch(52, y(60), 36, 40, 0.7); patch(80, y(70), 34, 36, 0.7); // the bowlers' footmarks, left and right of the middle
    patch(64, y(230), 40, 60, 0.45);  // lighter wear toward the middle
    g.strokeStyle = 'rgba(40,26,14,0.55)'; g.lineWidth = 1.2;
    for (let k = 0; k < 16; k++) { // cracks: short jagged lines in the worn patches
      let x = 30 + r() * 68, yy = y(40 + r() * 230); g.beginPath(); g.moveTo(x, yy);
      for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 16; yy += (side ? -1 : 1) * (4 + r() * 12); g.lineTo(x, yy); }
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 22).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.position.set(0, 0.013, 0); m.receiveShadow = true; m.visible = false;
  scene.add(m);
  return m;
})();
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (const z of [BAT_Z - 1.22, BOWL_Z + 1.22]) {
  const crease = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.06).rotateX(-Math.PI / 2), lineMat);
  crease.position.set(0, 0.02, z);
  scene.add(crease);
}
const rope = new THREE.Mesh(
  new THREE.TorusGeometry(BOUNDARY, 0.15, 8, 128).rotateX(Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0xffffff })
);
rope.position.y = 0.15;
scene.add(rope);
// Stadium: stands, crowd, roof, towers, big screen, ad boards, sky
export const skylineFor = (v) => planSkyline(v.skyline, hashSeed(v.id));
