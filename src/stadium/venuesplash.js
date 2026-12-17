// v8.30: the venue name painted on the outfield during the intro flyover, the way a TV broadcast lays a graphic on the grass.
import * as THREE from 'three';
import { playView } from '../camera/flyover.js';

export const SPLASH_END = 1.9; // seconds after SPLASH_START: v8.33 it fades out as the title card (FLY_SECONDS) arrives, since both sit at the far end of the ground
export const SPLASH_STRETCH = 2.5; // v8.31: the play view sees the grass at about 15 degrees, so the graphic is drawn longer to read
/** Where the graphic lies, facing the play view the flyover lands on: on the outfield behind the bowler, in the middle, as a TV
 * broadcast lays it (v8.33; it sat to the right of the pitch before). Narrower on a wide screen, wider on a narrow (portrait) one. */
export function splashPlacement(aspect = 16 / 9) {
  const [x, , z] = playView().pos, a = Math.atan2(x, z), wide = aspect >= 1.2;
  const right = 0, toward = wide ? -42 : -28; // metres across the screen and away from the camera, from the centre of the pitch
  return { x: Math.sin(a) * toward + Math.cos(a) * right, z: Math.cos(a) * toward - Math.sin(a) * right, rotY: a, width: wide ? 18 : 30 };
}
/** 0..1 at intro time t: fades in at once, holds through the title and line-ups, fades out. */
export const splashAlpha = (t) => Math.max(0, Math.min(1, (t - 0.15) / 0.5, (SPLASH_END - t) / 0.5));

const W = 1024, H = 384;
function paint(name, place) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const fit = (text, size, max, weight) => { do { g.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`; size -= 4; } while (g.measureText(text).width > max && size > 20); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  g.fillStyle = '#ffffff'; fit(name.toUpperCase(), 140, W - 80, 900); g.fillText(name.toUpperCase(), W / 2, 150);
  g.fillStyle = '#ffd23f'; g.fillRect(W / 2 - 260, 246, 520, 10);
  fit(place.toUpperCase(), 66, W - 160, 700); g.fillText(place.toUpperCase(), W / 2, 312);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function createVenueSplash(scene) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W).rotateX(-Math.PI / 2), mat);
  mesh.visible = false; mesh.renderOrder = 2;
  scene.add(mesh);
  return {
    mesh,
    set(venue, aspect) {
      const at = splashPlacement(aspect);
      mesh.position.set(at.x, 0.09, at.z); mesh.rotation.y = at.rotY; mesh.scale.set(at.width, 1, at.width * SPLASH_STRETCH);
      if (mat.map) mat.map.dispose(); mat.map = venue ? paint(venue.name, `${venue.city}, ${venue.country}`) : null; mat.needsUpdate = true;
    },
    update(t) { const a = mat.map ? splashAlpha(t) : 0; mat.opacity = 0.93 * a; mesh.visible = a > 0; },
    hide() { mesh.visible = false; },
  };
}
