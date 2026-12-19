/* ============================================================
   RAGA CLOCK — the painted look
   After the city is drawn: bloom for the lamps, the halo and the
   sun; a Kuwahara filter written as a custom shader pass for a
   soft oil-painting texture; and a gentle vignette. A small toggle
   switches the painted look off, leaving the city plain. On phones
   the brush is smaller, and it is dropped again if the frame rate
   falls below 30.
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const FX = {
  bloom: { strength: 0.32, radius: 0.45, threshold: 0.96 },
  kuwahara: { desktop: 1, phone: 1 },     // the brush radius, in pixels
  vignette: { desktop: 0.3, phone: 0.2 },
  minFps: 30                              // on phones the brush goes below this
};

/* the Kuwahara filter: in each of four quadrants round a pixel take the
   mean and the variance of the colour, and keep the mean of the quadrant
   that is calmest. Flat patches of colour, edges kept crisp. */
const KuwaharaShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 800) },
    uRadius: { value: 2 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    uniform float uRadius;
    varying vec2 vUv;

    void quad(vec2 uv, vec2 dir, out vec3 mean, out float v){
      vec3 sum = vec3(0.0), sq = vec3(0.0);
      float k = 0.0;
      for (int y = 0; y < 3; y++){
        for (int x = 0; x < 3; x++){
          if (float(x) > uRadius || float(y) > uRadius) break;
          vec3 c = texture2D(tDiffuse, uv + dir * vec2(float(x), float(y)) * uTexel).rgb;
          sum += c; sq += c * c; k += 1.0;
        }
      }
      mean = sum / max(k, 1.0);
      v = dot(sq / max(k, 1.0) - mean * mean, vec3(0.3333));
    }
    void main(){
      vec3 m0, m1, m2, m3; float v0, v1, v2, v3;
      quad(vUv, vec2(-1.0, -1.0), m0, v0);
      quad(vUv, vec2( 1.0, -1.0), m1, v1);
      quad(vUv, vec2(-1.0,  1.0), m2, v2);
      quad(vUv, vec2( 1.0,  1.0), m3, v3);
      vec3 c = m0; float v = v0;
      if (v1 < v){ c = m1; v = v1; }
      if (v2 < v){ c = m2; v = v2; }
      if (v3 < v){ c = m3; v = v3; }
      gl_FragColor = vec4(c, 1.0);
    }`
};

/* a gentle vignette, just enough to hold the eye in the middle */
const VignetteShader = {
  uniforms: { tDiffuse: { value: null }, uAmt: { value: 0.3 } },
  vertexShader: `
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uAmt;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - 0.5) * vec2(1.12, 1.0);
      float e = smoothstep(0.4, 0.8, length(d));
      c.rgb *= 1.0 - uAmt * e;
      gl_FragColor = c;
    }`
};

export function buildEffects(ctx){
  const { renderer, scene, camera, phone } = ctx;
  const pr = renderer.getPixelRatio();
  const st = document.getElementById('stage');
  const w = window.innerWidth, h = Math.max(window.innerHeight, st ? st.clientHeight : 0);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);

  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(new THREE.Vector2(w * pr, h * pr),
    FX.bloom.strength, FX.bloom.radius, FX.bloom.threshold);
  composer.addPass(bloom);

  /* tone mapping and the colour of the screen are done here, at the end */
  composer.addPass(new OutputPass());

  const kuwahara = new ShaderPass(KuwaharaShader);
  kuwahara.uniforms.uRadius.value = phone ? FX.kuwahara.phone : FX.kuwahara.desktop;
  kuwahara.uniforms.uTexel.value.set(1 / (w * pr), 1 / (h * pr));
  composer.addPass(kuwahara);

  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.uAmt.value = phone ? FX.vignette.phone : FX.vignette.desktop;
  composer.addPass(vignette);

  let lastT = 0, acc = 0, frames = 0, dropped = false;
  const fx = {
    painted: true,
    brush: true,
    composer, bloom, kuwahara, vignette,
    render(){
      if (fx.painted) composer.render();
      else renderer.render(scene, camera);
    },
    setPainted(on){
      fx.painted = !!on;
      if (fx.painted){ fx.brush = true; kuwahara.enabled = true; dropped = false; acc = 0; frames = 0; }
    },
    resize(nw, nh){
      const p = renderer.getPixelRatio();
      composer.setPixelRatio(p);
      composer.setSize(nw, nh);
      kuwahara.uniforms.uTexel.value.set(1 / (nw * p), 1 / (nh * p));
    },
    state(){ return { painted: fx.painted, brush: fx.brush }; },
    /* on a phone the brush is dropped if the city runs under 30 frames a second */
    tick(t){
      if (!phone || !fx.painted || !fx.brush || dropped) return;
      const dt = t - lastT; lastT = t;
      if (dt <= 0 || dt > 500){ return; }
      acc += dt; frames++;
      if (acc < 2000) return;
      const fps = frames * 1000 / acc;
      acc = 0; frames = 0;
      if (fps < FX.minFps){ dropped = true; fx.brush = false; kuwahara.enabled = false; }
    }
  };
  return fx;
}
