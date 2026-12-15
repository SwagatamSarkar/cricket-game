// v8.25: the pitch map (where your delivery pitched against where you aimed): three flat marks on the pitch. Moved from main.js unchanged.
// It only needs the scene; nothing here reads the sim.
import * as THREE from 'three';

const PM_TONE = { great: 0x7dffa8, good: 0xd6ff7d, '': 0xffe27a, bad: 0xff8a80 };

export function createPitchMap(scene) {
  const pmMat = { target: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }), dot: new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.95, depthTest: false }) };
  const pitchMap = {
    target: new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 24).rotateX(-Math.PI / 2), pmMat.target),
    dot: new THREE.Mesh(new THREE.CircleGeometry(0.17, 20).rotateX(-Math.PI / 2), pmMat.dot),
    line: new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05).rotateX(-Math.PI / 2), pmMat.dot),
  };
  for (const m of Object.values(pitchMap)) { m.visible = false; m.renderOrder = 6; scene.add(m); }
  function showPitchMap(target, pitched, tone) {
    const dx = pitched.x - target.x, dz = pitched.z - target.z, L = Math.hypot(dx, dz);
    pitchMap.target.position.set(target.x, 0.05, target.z);
    pitchMap.dot.position.set(pitched.x, 0.055, pitched.z);
    pitchMap.line.position.set(target.x + dx / 2, 0.052, target.z + dz / 2);
    pitchMap.line.rotation.y = -Math.atan2(dz, dx);
    pitchMap.line.scale.x = Math.max(0.001, L);
    pmMat.dot.color.setHex(PM_TONE[tone] ?? PM_TONE['']);
    for (const m of Object.values(pitchMap)) m.visible = true;
    pitchMap.line.visible = L > 0.3;
  }
  function hidePitchMap() { for (const m of Object.values(pitchMap)) m.visible = false; }
  return { showPitchMap, hidePitchMap };
}
