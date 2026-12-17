/* ============================================================
   RAGA CLOCK — the river Saraswati
   A gently moving water surface that reflects the colour of the sky
   and sparkles in sunlight and moonlight. The waves are summed in the
   shader; the sky, the orb (sun by day, moon by night) and the fog
   come from the hour of the clock, so the river follows the light.
   ============================================================ */
import * as THREE from 'three';

export const WATER = {
  x0: -148, x1: -52, z0: -180, z1: 180,
  deep: '#0d2a30',
  wave: 0.42,          // how tall the little waves stand
  chop: 0.9,            // their pace
  sparkle: 1.0
};

export function buildWater(ctx){
  const { scene } = ctx;
  const w = WATER.x1 - WATER.x0, d = WATER.z1 - WATER.z0;
  const geo = new THREE.PlaneGeometry(w, d, 1, 1);

  const uniforms = {
    uTime:   { value: 0 },
    uOrb:    { value: new THREE.Vector3(0.3, 0.9, 0.2) },
    uOrbCol: { value: new THREE.Color(1, 0.9, 0.7) },
    uSky:    { value: new THREE.Color(0.4, 0.5, 0.7) },
    uDeep:   { value: new THREE.Color(WATER.deep) },
    uFogCol: { value: new THREE.Color(0.3, 0.3, 0.35) },
    uFogDen: { value: 0.003 },
    uSparkle:{ value: WATER.sparkle }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vDist;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uOrb;
      uniform vec3 uOrbCol;
      uniform vec3 uSky;
      uniform vec3 uDeep;
      uniform vec3 uFogCol;
      uniform float uFogDen;
      uniform float uSparkle;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vDist;

      float wave(vec2 p, float t){
        return sin(p.x * 0.9 + t * 0.9) * 0.5
             + sin(p.y * 1.3 - t * 0.7) * 0.5
             + sin((p.x + p.y) * 0.6 + t * 1.1) * 0.35
             + sin((p.x - p.y * 1.7) * 1.9 - t * 1.7) * 0.16;
      }
      void main(){
        vec2 p = vWorld.xz * 0.09;
        float t = uTime * ${WATER.chop.toFixed(2)};
        float e = 0.35;
        float h = wave(p, t);
        float hx = wave(p + vec2(e, 0.0), t);
        float hz = wave(p + vec2(0.0, e), t);
        vec3 n = normalize(vec3(h - hx, 1.571, h - hz));
        vec3 viewDir = normalize(cameraPosition - vWorld);
        vec3 r = reflect(-viewDir, n);
        float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
        vec3 col = mix(uDeep, uSky, clamp(0.22 + fres * 1.1, 0.0, 1.0));
        float sd = max(dot(r, normalize(uOrb)), 0.0);
        float spec = pow(sd, 120.0) * 2.4 + pow(sd, 14.0) * 0.22;
        float shimmer = 0.5 + 0.5 * sin(vWorld.x * 1.7 + vWorld.z * 1.3 + uTime * 2.2);
        col += uOrbCol * uSparkle * (spec * (0.65 + 0.35 * shimmer) + 0.02 * sd);
        /* a little foam where the surface rolls */
        col += vec3(0.9, 0.95, 1.0) * smoothstep(0.95, 1.4, h) * 0.05;
        float f = 1.0 - exp(-uFogDen * uFogDen * vDist * vDist);
        col = mix(col, uFogCol, clamp(f, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((WATER.x0 + WATER.x1) / 2, 0.02, (WATER.z0 + WATER.z1) / 2);
  scene.add(mesh);

  /* a darker riverbed under the water, so the depths are not empty */
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ color: '#08202a' }));
  bed.rotation.x = -Math.PI / 2;
  bed.position.set((WATER.x0 + WATER.x1) / 2, -0.4, (WATER.z0 + WATER.z1) / 2);
  scene.add(bed);

  ctx.onTick.push(c => {
    if (!c.cyc) return;
    uniforms.uTime.value = c.time / 1000;
    if (c.orbDir) uniforms.uOrb.value.copy(c.orbDir);
    if (c.orbCol) uniforms.uOrbCol.value.copy(c.orbCol);
    if (c.skyTint) uniforms.uSky.value.copy(c.skyTint);
    if (scene.fog){
      uniforms.uFogCol.value.copy(scene.fog.color);
      uniforms.uFogDen.value = scene.fog.density;
    }
  });
}
