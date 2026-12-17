/* ============================================================
   RAGA CLOCK — the sky and the light of the hour
   The Sky shader of three.js follows the sun put where the clock's
   own sunrise and sunset calculation says it is, so the light of the
   city answers the real time and follows the clock when it is turned.
   One directional sun with soft shadows, a hemisphere light, and fog
   that shifts through the day: pale rose mist at dawn, clear gold at
   midday, orange and violet at dusk, deep blue at night. By night the
   moon and stars come out and the city is lit by warm lamps, whose
   windows and torch heads are emissive things for the bloom to catch.
   ============================================================ */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { glowTex } from './util.js';

/* the sky's own settings, shared by all hours */
const SKY = {
  turbidity: [4, 8],      // dawn / midday
  rayleigh: 2.2,
  mieCoefficient: 0.004,
  mieDirectionalG: 0.82,
  maxElevation: 62,       // degrees above the horizon at noon
  minNightElevation: -26  // how far the sun dips at midnight
};

/* fog density by the hour: thickest in the dawn mist, clearest at midday,
   and rising again through the night toward the next dawn */
const FOG = { rise: 0.0070, noon: 0.0020, set: 0.0036, night: 0.0036, dawn: 0.0080 };

function fogAt(c){
  const now = c.now.getTime();
  const ds = c.cyc.sunrise.getTime(), de = c.cyc.sunset.getTime(), en = c.cyc.end.getTime();
  const sm = t => t * t * (3 - 2 * t);
  if (now >= ds && now < de){
    const p = (now - ds) / Math.max(1, de - ds);
    return p < 0.5 ? FOG.rise - (FOG.rise - FOG.noon) * sm(p / 0.5)
                   : FOG.noon + (FOG.set - FOG.noon) * Math.pow((p - 0.5) / 0.5, 1.6);
  }
  const q = Math.min(1, Math.max(0, (now - de) / Math.max(1, en - de)));
  return FOG.night + (FOG.dawn - FOG.night) * Math.pow(q, 1.3);
}

const col = (r, g, b) => new THREE.Color().setRGB(r, g, b);

/* the palette of the hour, the same one the page uses */
function paletteOf(c){
  if (!c.cyc || !window.RC || !window.RC.cycleBounds) return null;
  const b = window.RC.cycleBounds(c.cyc).b;
  let i = 7;
  for (let k = 0; k < 8; k++){ if (c.frac < b[k + 1]){ i = k; break; } }
  const within = Math.min(1, Math.max(0, (c.frac - b[i]) / Math.max(1e-6, b[i + 1] - b[i])));
  return window.RC.paletteAt((i + within) / 8);
}

export function buildSky(ctx){
  const { scene, renderer, phone } = ctx;

  /* --- the sky dome --- */
  const sky = new Sky();
  sky.scale.setScalar(700);
  const u = sky.material.uniforms;
  u.turbidity.value = 5;
  u.rayleigh.value = SKY.rayleigh;
  u.mieCoefficient.value = SKY.mieCoefficient;
  u.mieDirectionalG.value = SKY.mieDirectionalG;
  scene.add(sky);

  /* --- one sun with soft shadows, a hemisphere light and a low fill --- */
  const sunLight = new THREE.DirectionalLight(0xfff0dc, 3.0);
  sunLight.castShadow = true;
  const ss = phone ? 1024 : 2048;
  sunLight.shadow.mapSize.set(ss, ss);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  sunLight.shadow.camera.left = -96;
  sunLight.shadow.camera.right = 96;
  sunLight.shadow.camera.top = 110;
  sunLight.shadow.camera.bottom = -52;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.45;
  sunLight.shadow.radius = phone ? 3 : 2.2;
  sunLight.shadow.blurSamples = phone ? 4 : 8;
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunLight.target.position.set(-10, 0, -4);

  const hemi = new THREE.HemisphereLight(0xbcd3ff, 0x6e5236, 0.55);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0x9fb6e8, 0.28);
  fill.position.set(60, 30, 30);
  scene.add(fill);

  /* --- the moon: a disc across the sky, out only by night --- */
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf4ecd4, fog: false, transparent: true, opacity: 0 });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 24, 18), moonMat);
  moon.frustumCulled = false;
  scene.add(moon);

  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex('rgba(210,225,255,0.55)', 'rgba(160,185,255,0.18)'),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  moonGlow.scale.setScalar(120);
  moonGlow.frustumCulled = false;
  scene.add(moonGlow);

  /* --- stars: a dome of points that shows by night --- */
  const starGeo = new THREE.BufferGeometry();
  const N = phone ? 380 : 900;
  const pos = new Float32Array(N * 3);
  let seed = 7771;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < N; i++){
    const a = rnd() * Math.PI * 2;
    const e = Math.pow(rnd(), 0.7) * Math.PI * 0.48;     // upper hemisphere only
    const r = 300 + rnd() * 120;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    pos[i * 3 + 1] = Math.sin(e) * r + 18;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff4dc, size: 2.3, sizeAttenuation: true, transparent: true, opacity: 0,
    depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  scene.fog = new THREE.FogExp2(0xc9a37a, 0.0028);
  scene.background = null;

  const sunDir = new THREE.Vector3();
  /* the orb and the sky's tint, shared with the river */
  const orbDir = new THREE.Vector3(0.3, 0.9, 0.2);
  const orbCol = new THREE.Color(1, 0.9, 0.7);
  const skyTint = new THREE.Color(0.4, 0.5, 0.7);
  ctx.orbDir = orbDir; ctx.orbCol = orbCol; ctx.skyTint = skyTint;

  ctx.onTick.push(c => {
    if (!c.cyc) return;
    const cyc = c.cyc;
    const now = c.now;
    const b = window.RC ? window.RC.cycleBounds(cyc).b : [0, .125, .25, .375, .5, .625, .75, .875, 1];
    const dayStart = cyc.sunrise.getTime(), dayEnd = cyc.sunset.getTime();
    const isDay = now >= cyc.sunrise && now < cyc.sunset;

    /* where the sun stands: its arc by day, its dip by night */
    let elev, azim;
    if (isDay){
      const p = (now - dayStart) / Math.max(1, dayEnd - dayStart);
      elev = Math.sin(p * Math.PI) * SKY.maxElevation;
      azim = 90 + p * 180;                      // rises in the east, sets in the west
    } else {
      const p = (now - dayEnd) / Math.max(1, cyc.end - dayEnd);
      elev = -6 - Math.sin(p * Math.PI) * (-SKY.minNightElevation - 6);
      azim = 270 + p * 180;
    }
    const phi = THREE.MathUtils.degToRad(90 - elev);
    const theta = THREE.MathUtils.degToRad(azim);
    sunDir.setFromSphericalCoords(1, phi, theta);
    u.sunPosition.value.copy(sunDir);

    /* the sun light: low and warm at the horizon, white at noon */
    const e01 = Math.min(1, Math.max(0, elev / SKY.maxElevation));
    const warm = 1 - e01;
    if (isDay){
      sunLight.color.setRGB(1, 0.86 + 0.12 * e01, 0.72 + 0.25 * e01);
      sunLight.intensity = 0.5 + 2.6 * Math.pow(e01, 0.7);
      fill.intensity = 0.22;
      fill.color.setRGB(0.62, 0.72, 0.9);
    } else {
      /* by night the moon is the light: cool and low */
      sunLight.color.setRGB(0.62, 0.74, 1.0);
      sunLight.intensity = 0.95;
      fill.intensity = 0.3;
      fill.color.setRGB(0.58, 0.68, 0.94);
    }
    sunLight.position.copy(sunDir).multiplyScalar(120);
    sunLight.position.y = Math.max(6, sunLight.position.y);

    /* the sky's settings through the day */
    u.turbidity.value = isDay ? 4 + 3 * e01 : 8;
    u.rayleigh.value = isDay ? 2.4 - 0.8 * e01 : 0.9;
    u.mieCoefficient.value = isDay ? 0.005 : 0.007;

    /* hemisphere and fog colours follow the page's palette */
    const pal = paletteOf(c);
    if (pal){
      const rgb = s => { const m = (s || '').match(/\d+/g); return m ? m.map(Number) : [128, 100, 80]; };
      const hor = rgb(pal.B), sky2 = rgb(pal.A), gnd = rgb(pal.D);
      const night = isDay ? 0 : 1;
      hemi.color.setRGB(sky2[0] / 255 * 0.9 + 0.1, sky2[1] / 255 * 0.9 + 0.1, sky2[2] / 255 * 0.9 + 0.12);
      hemi.groundColor.setRGB(gnd[0] / 255 * 0.8, gnd[1] / 255 * 0.8, gnd[2] / 255 * 0.8);
      hemi.intensity = isDay ? 0.5 + 0.25 * e01 : 0.42;
      scene.fog.color.setRGB(hor[0] / 255 * (0.86 + 0.14 * (1 - night)),
                             hor[1] / 255 * (0.86 + 0.08 * (1 - night)),
                             hor[2] / 255 * (0.9 + 0.06 * (1 - night)));
    }
    scene.fog.density = fogAt(c);

    /* --- night things --- */
    /* stars come out as the sun goes down */
    let starsAmt = 0;
    if (!isDay){
      const p = (now - dayEnd) / Math.max(1, cyc.end - dayEnd);
      starsAmt = Math.min(1, p * 6) * (1 - Math.max(0, (p - 0.86) / 0.14) * 0.85);
    } else {
      const p = (now - dayStart) / Math.max(1, dayEnd - dayStart);
      starsAmt = Math.max(0, 0.35 - p * 1.6);
    }
    starMat.opacity = starsAmt * 0.95;
    stars.rotation.y = c.time * 0.000002;

    /* the moon rides opposite the sun, in the night's sky */
    const melev = Math.max(8, Math.min(46, -elev * 0.8 + 6));
    const mazim = azim - 180;
    const mphi = THREE.MathUtils.degToRad(90 - melev), mtheta = THREE.MathUtils.degToRad(mazim);
    const mv = new THREE.Vector3().setFromSphericalCoords(250, mphi, mtheta);
    moon.position.copy(mv);
    moonGlow.position.copy(mv);
    const moonAmt = isDay ? 0 : Math.min(1, (now - dayEnd) / 600000 + 0.35);
    moonMat.opacity = moonAmt;
    moonGlow.material.opacity = moonAmt * 0.7;

    /* what the river reflects: the sun's colour by day, the moon's by night */
    if (isDay){
      orbDir.copy(sunDir);
      orbCol.setRGB(1, 0.86 + 0.12 * e01, 0.72 + 0.25 * e01);
    } else {
      orbDir.copy(mv).normalize();
      orbCol.setRGB(0.62, 0.74, 1.0);
    }
    skyTint.copy(hemi.color);

    /* --- the lamps: dim by day, warm and bright at dusk --- */
    let lamp = 0;
    if (!isDay) lamp = Math.min(1, (now - dayEnd) / 900000 + 0.55);
    else lamp = Math.max(0, 0.25 - ((now - dayStart) / Math.max(1, dayEnd - dayStart)) * 1.2);
    if (c.lampMats){
      for (let i = 0; i < c.lampMats.length; i++){
        const m = c.lampMats[i];
        /* lamps burn brighter than the page: over 1, so the bloom catches them */
        m.color.setRGB((0.22 + 1.0 * lamp) * 2.2, (0.15 + 0.72 * lamp) * 2.0, (0.07 + 0.36 * lamp) * 1.7);
      }
    }

    /* tone mapping: a little deeper at night */
    renderer.toneMappingExposure = isDay ? 0.68 + 0.1 * e01 : 0.9;
  });
}
