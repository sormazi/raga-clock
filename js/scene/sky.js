/* ============================================================
   RAGA CLOCK — the sky and the light of the hour
   The sun is placed from the clock's own sunrise and sunset, so the
   river's light answers the real time and follows the wheel when it
   is turned. The Sky shader paints the day; a deep indigo dome and
   stars take over at night, with the moon above the city. The sky
   is also rendered into an environment map, so every polished
   surface (the gilding on Saraswati, the Mauryan pillar, the water)
   reflects the colour of the hour.

   Every other part of the scene reads ctx.light, set here first:
   { dir, el, day, night, dusk } with day/night/dusk in 0..1.
   ============================================================ */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { glowTex, moonTex, rng } from './util.js';

const SKY = { maxEl: 58, minEl: -38, turbidity: 1.6, rayleigh: 2.2, mie: 0.0028, mieG: 0.8 };
const MOON_DIR = new THREE.Vector3(0.42, 0.34, -1).normalize();

const C = (h) => new THREE.Color(h);
/* fog and ambient colours through the day */
const TONE = {
  dayFog: C('#9db8d6'), duskFog: C('#d8977a'), nightFog: C('#121a36'), dawnFog: C('#d9b6b0'),
  daySky: C('#9fc2e4'), nightSky: C('#1c2a5a'), ground: C('#4c5a2c'), nightGround: C('#10162b')
};

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildSky(ctx){
  const { scene, renderer, phone } = ctx;

  /* --- the day sky --- */
  const sky = new Sky();
  sky.scale.setScalar(2000);
  sky.renderOrder = -3;
  const u = sky.material.uniforms;
  u.turbidity.value = SKY.turbidity;
  u.rayleigh.value = SKY.rayleigh;
  u.mieCoefficient.value = SKY.mie;
  u.mieDirectionalG.value = SKY.mieG;
  scene.add(sky);

  /* --- the night dome: indigo above, a faint warm band at the horizon --- */
  const nightMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uOp: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float uOp;
      void main(){
        float h = clamp(vP.y, -0.2, 1.0);
        vec3 top = vec3(0.020, 0.030, 0.085), mid = vec3(0.050, 0.070, 0.180), low = vec3(0.13, 0.10, 0.16);
        vec3 c = mix(low, mid, smoothstep(-0.02, 0.12, h));
        c = mix(c, top, smoothstep(0.12, 0.75, h));
        gl_FragColor = vec4(c, uOp);
      }`
  });
  const night = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 16), nightMat);
  night.renderOrder = -2;
  scene.add(night);

  /* --- the day dome: a clear Gangetic blue over the pale horizon of the Sky shader --- */
  const dayMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uOp: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float uOp;
      void main(){
        float h = clamp(vP.y, -0.1, 1.0);
        vec3 low = vec3(0.62, 0.74, 0.86), mid = vec3(0.32, 0.52, 0.80), top = vec3(0.16, 0.33, 0.68);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(c, uOp * smoothstep(-0.02, 0.06, h));
      }`
  });
  const dayDome = new THREE.Mesh(new THREE.SphereGeometry(1950, 32, 16), dayMat);
  dayDome.renderOrder = -2;
  scene.add(dayDome);

  /* --- stars --- */
  const r = rng(91), N = phone ? 700 : 1400, sp = new Float32Array(N * 3), ss = new Float32Array(N);
  for (let i = 0; i < N; i++){
    const a = r() * Math.PI * 2, y = 0.06 + Math.pow(r(), 0.7) * 0.94, k = Math.sqrt(1 - y * y);
    sp[i * 3] = Math.cos(a) * k * 1700; sp[i * 3 + 1] = y * 1700; sp[i * 3 + 2] = Math.sin(a) * k * 1700;
    ss[i] = 0.6 + r() * r() * 2.6;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sg.setAttribute('size', new THREE.BufferAttribute(ss, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uOp: { value: 0 }, uT: { value: 0 } },
    vertexShader: `attribute float size; varying float vS; uniform float uT;
      void main(){ vS = size; vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = size * (0.8 + 0.2 * sin(uT * 1.7 + position.x)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOp; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(1.0, 0.96, 0.86) * a, a * uOp * min(1.0, vS * 0.5)); }`
  });
  const stars = new THREE.Points(sg, starMat);
  stars.renderOrder = -1;
  scene.add(stars);

  /* --- the moon, high over the city on the right --- */
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), transparent: true, depthWrite: false, fog: false }));
  moon.scale.setScalar(46);
  moon.position.copy(MOON_DIR).multiplyScalar(1500);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(220,228,255,0.55)', 'rgba(140,160,230,0.12)'),
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  moonGlow.scale.setScalar(260);
  moonGlow.position.copy(moon.position);
  scene.add(moon, moonGlow);

  /* --- lights --- */
  const sun = new THREE.DirectionalLight(0xfff2dc, 3);
  sun.castShadow = !phone;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 20, far: 500, left: -110, right: 110, top: 70, bottom: -50 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.target.position.set(0, 0, -40);
  scene.add(sun, sun.target);

  const moonLight = new THREE.DirectionalLight(0xa9b8ff, 0);
  moonLight.position.copy(MOON_DIR).multiplyScalar(300);
  scene.add(moonLight);

  const hemi = new THREE.HemisphereLight(0x9fc2e4, 0x4c5a2c, 0.6);
  scene.add(hemi);

  scene.fog = new THREE.Fog(0xbccbd8, 160, 1100);

  /* --- the environment map, rendered from a sky of its own --- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  envSky.material.uniforms = sky.material.uniforms;
  const envNight = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), nightMat);
  /* a broad warm floor so reflections show a riverbank, not a void */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(800, 24), new THREE.MeshBasicMaterial({ color: 0x5a5236 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -40;
  /* the Sky shader is very bright; a veil keeps the reflected light in proportion */
  const veil = new THREE.Mesh(new THREE.SphereGeometry(600, 16, 8), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0.72, depthWrite: false }));
  veil.renderOrder = 5;
  envScene.add(envSky, envNight, floor, veil);
  let envRT = null, lastEnvDir = new THREE.Vector3(9, 9, 9), lastEnvT = -1e9;
  function updateEnv(dir, force){
    const now = performance.now();
    if (!force && (dir.angleTo(lastEnvDir) < 0.01 || now - lastEnvT < 700)) return;
    lastEnvDir.copy(dir); lastEnvT = now;
    floor.material.color.copy(TONE.ground).lerp(TONE.nightGround, ctx.light ? ctx.light.night : 0).multiplyScalar(0.9);
    const rt = pmrem.fromScene(envScene, 0.02, 1, 3000);
    if (envRT) envRT.dispose();
    envRT = rt;
    scene.environment = rt.texture;
    ctx.envMap = rt.texture;
  }

  const dir = new THREE.Vector3(), warm = new THREE.Color(), tmp = new THREE.Color();
  ctx.light = { dir, el: 30, day: 1, night: 0, dusk: 0, fog: scene.fog.color };

  ctx.onTick.push(c => {
    if (!c.cyc) return;
    const now = c.now.getTime();
    const rise = c.cyc.sunrise.getTime(), set = c.cyc.sunset.getTime(), end = c.cyc.end.getTime();
    let phi, el;
    if (now >= rise && now < set){
      const p = (now - rise) / Math.max(1, set - rise);
      phi = Math.PI * p;
      el = SKY.maxEl * Math.sin(Math.PI * p);
      /* a soft start so the first and last half hour stay low and gold */
      el = el - 2;
    } else {
      const from = now >= set ? set : set - (end - rise);  // before sunrise: last night's sunset
      const q = Math.min(1, Math.max(0, (now - from) / Math.max(1, end - set)));
      phi = Math.PI + Math.PI * q;
      el = SKY.minEl * Math.sin(Math.PI * q) - 2;
    }
    const e = THREE.MathUtils.degToRad(el);
    /* east is to the left; at midday the sun stands behind the viewer, lighting the city's faces */
    dir.set(-Math.cos(phi) * Math.cos(e) * 1.2, Math.sin(e), 0.42 * Math.sin(phi) * Math.cos(e) + 0.12).normalize();

    const L = c.light;
    L.el = el;
    L.day = sm(-5, 10, el);
    L.night = 1 - sm(-12, -1, el);
    L.dusk = sm(-9, 0, el) * (1 - sm(4, 16, el));
    L.dawn = phi < Math.PI ? L.dusk : 0;

    /* the sky */
    u.sunPosition.value.copy(dir).multiplyScalar(1000);
    u.rayleigh.value = SKY.rayleigh + L.dusk * 1.6;
    u.turbidity.value = SKY.turbidity + L.dusk * 3;
    nightMat.uniforms.uOp.value = Math.min(0.96, L.night * 1.05);
    dayMat.uniforms.uOp.value = 0.7 * L.day * (1 - L.dusk);
    starMat.uniforms.uOp.value = L.night;
    starMat.uniforms.uT.value = c.time / 1000;
    moon.material.opacity = L.night;
    moonGlow.material.opacity = L.night * 0.9;
    moon.visible = moonGlow.visible = L.night > 0.01;

    /* the sun: gold low, white high */
    warm.set(0xffa860).lerp(tmp.set(0xfff4e4), sm(4, 30, el));
    sun.color.copy(warm);
    sun.intensity = 2.3 * L.day;
    sun.position.copy(sun.target.position).addScaledVector(dir, 300);
    sun.castShadow = !phone && L.day > 0.05;
    moonLight.intensity = 0.55 * L.night;

    hemi.color.copy(TONE.daySky).lerp(TONE.nightSky, L.night).lerp(tmp.set(0xffb08a), L.dusk * 0.5);
    hemi.groundColor.copy(TONE.ground).lerp(TONE.nightGround, L.night);
    hemi.intensity = 0.42 * L.day + 0.5 * L.night + 0.3 * L.dusk;

    /* fog, coloured by the hour */
    const fog = scene.fog.color;
    fog.copy(TONE.dayFog).lerp(L.dawn > L.dusk * 0.5 && phi < Math.PI ? TONE.dawnFog : TONE.duskFog, L.dusk).lerp(TONE.nightFog, L.night);
    scene.fog.near = 160 + 160 * L.day;
    scene.fog.far = 800 + 900 * L.day;

    renderer.toneMappingExposure = 0.46 + 0.06 * L.day + 0.2 * L.night;

    updateEnv(dir, false);
  });

  /* the first environment straight away */
  ctx.onTick.push(function first(c){
    updateEnv(dir, true);
    c.onTick.splice(c.onTick.indexOf(first), 1);
  });
}
