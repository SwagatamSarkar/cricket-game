// v8.10 post-processing: HDR scene -> light bloom -> grade (contrast, saturation, vignette) -> tone map + sRGB (OutputPass).
// Pure look, no sim. `?flat` and V8OFF=post turn it off; the Low tier skips it.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/** Bloom and grade numbers per time of day: bloom threshold is in linear light (floodlights and the sun glint only). */
export const POST_LOOK = {
  day:   { threshold: 1.05, strength: 0.16, radius: 0.55, contrast: 1.06, saturation: 1.10, vignette: 0.26 },
  dusk:  { threshold: 0.85, strength: 0.30, radius: 0.65, contrast: 1.07, saturation: 1.12, vignette: 0.32 },
  night: { threshold: 0.70, strength: 0.42, radius: 0.70, contrast: 1.08, saturation: 1.06, vignette: 0.38 },
};

// The post chain draws at most this many pixels per CSS pixel: a retina screen at 2x would cost 4x the fill for a soft effect.
const POST_MAX_RATIO = 1.0; // v8.10 perf step 1 (was 1.5); UnrealBloomPass already starts its mips at half this size

const GRADE = {
  uniforms: { tDiffuse: { value: null }, contrast: { value: 1.05 }, saturation: { value: 1.08 }, vignette: { value: 0.3 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float contrast; uniform float saturation; uniform float vignette; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, saturation);
      c.rgb = (c.rgb - 0.18) * contrast + 0.18;           // contrast about mid grey (linear)
      vec2 d = vUv - 0.5; float v = smoothstep(0.35, 0.95, length(d * vec2(1.0, 0.85)) * 1.25);
      c.rgb *= 1.0 - vignette * v;
      gl_FragColor = vec4(max(c.rgb, 0.0), c.a);
    }`,
};

export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(Math.min(renderer.getPixelRatio(), POST_MAX_RATIO));
  composer.setSize(size.x, size.y);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.2, 0.6, 1.0);
  composer.addPass(bloom);
  const grade = new ShaderPass(GRADE);
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  let on = true;
  return {
    get on() { return on; },
    setOn(v) { on = !!v; },
    setSize(w, h) { composer.setPixelRatio(Math.min(renderer.getPixelRatio(), POST_MAX_RATIO)); composer.setSize(w, h); },
    setLook(name, name2 = name, t = 0) {
      const A = POST_LOOK[name] || POST_LOOK.day, B = POST_LOOK[name2] || POST_LOOK.day, L = {};
      for (const k of Object.keys(A)) L[k] = A[k] + (B[k] - A[k]) * t;
      bloom.threshold = L.threshold; bloom.strength = L.strength; bloom.radius = L.radius;
      grade.uniforms.contrast.value = L.contrast; grade.uniforms.saturation.value = L.saturation; grade.uniforms.vignette.value = L.vignette;
    },
    render(dt) { composer.render(dt); },
  };
}

/** A small sky-colour environment map (top, horizon, ground), for reflections on glossy things. Regenerated when the time of day changes. */
export function makeSkyEnv(renderer, { top, horizon, ground }) {
  const s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) }, gnd: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.5)) : mix(hor, gnd, pow(-y, 0.4)); gl_FragColor = vec4(c, 1.0); }',
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), m));
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.04);
  pm.dispose(); m.dispose(); s.children[0].geometry.dispose();
  return rt;
}
