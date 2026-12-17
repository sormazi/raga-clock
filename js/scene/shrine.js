/* ============================================================
   RAGA CLOCK — Saraswati on the river
   The second hero of the page. Her murti floats on a great lotus in
   the middle of the river, facing the viewer: white marble, with the
   fine work (crown, jewellery, the veena's carving, the borders of
   her sari) gilded. The gilding is found from the sculpture itself:
   where the surface turns sharply, as in filigree and ornament, it
   is gold; where it is smooth, as in her face and drapery, it is
   marble. She keeps her own lights and a studio reflection, so she
   gleams at noon and glows at midnight. At night a ring of floating
   diyas surrounds her, and the hamsa, her swan, circles the lotus.

   Model: "Saraswati Res" by Song.Borin, CC BY 4.0 (see About).
   The files are 1 unit tall, base at y = 0, centred, facing +Z.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTex, rng } from './util.js';

/* her size and place, in metres. The lotus is built in the model's own units
   and scaled by the same height, so the two always fit. */
const H = 7.6;                      // the murti's height
const LOTUS_Y = 0.22;               // the lotus floats with its base just above the water
const SEAT = 0.125;                 // the top of the seed pod, in model units, where her base sits
export const IDOL = {
  height: H,
  z: 28,                            // how far out on the river from the scene's origin
  base: LOTUS_Y + SEAT * H,
  get mid(){ return this.base + H * 0.5; },
  get top(){ return this.base + H; },
  turn: -0.14                       // a slight three-quarter turn, so she reads as sculpture
};

const MODELS = { full: 'assets/models/saraswati.glb', mobile: 'assets/models/saraswati-mobile.glb' };
const GOLD = new THREE.Color('#e7b54a');
const MARBLE = new THREE.Color('#ebe2d2');
const ROCK = new THREE.Color('#e3d8c8');

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------------- the lotus ---------------- */
/* one petal, length along +y, cupped across its width, curling at the tip */
function petal(len, wid, cup, curl, inner){
  const g = new THREE.PlaneGeometry(1, 1, 8, 14);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color(inner ? '#fff4f0' : '#fbe6ea');
  const tip = new THREE.Color(inner ? '#f2a7c1' : '#e0608f');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++){
    const u = p.getX(i), v = p.getY(i) + 0.5;           // u in -0.5..0.5, v in 0..1
    const w = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.85) * (1 - 0.1 * v);
    const x = u * wid * w;
    const z = -Math.pow(u * 2, 2) * cup * wid * w + curl * len * v * v;
    p.setXYZ(i, x, v * len, z);
    c.copy(base).lerp(tip, Math.pow(v, 1.7));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function lotusGeometry(){
  const parts = [];
  const rings = [
    /* count, length, width, radius, open (deg from vertical), y, cup, curl, inner */
    [18, 0.36, 0.19, 0.30, 70, 0.015, 0.34, 0.10, false],
    [16, 0.31, 0.18, 0.28, 56, 0.035, 0.38, 0.14, false],
    [14, 0.25, 0.17, 0.26, 40, 0.06, 0.42, 0.18, true],
    [12, 0.18, 0.15, 0.245, 24, 0.085, 0.44, 0.2, true]
  ];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  rings.forEach(([n, len, wid, rad, open, y, cup, curl, inner], ri) => {
    for (let i = 0; i < n; i++){
      const yaw = (i + (ri % 2) * 0.5) / n * Math.PI * 2;
      const g = petal(len, wid, cup, curl, inner);
      e.set(THREE.MathUtils.degToRad(open), yaw, 0, 'YXZ');
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(Math.sin(yaw) * rad, y, Math.cos(yaw) * rad), q, new THREE.Vector3(1, 1, 1));
      g.applyMatrix4(m);
      parts.push(g);
    }
  });
  return mergeGeometries(parts);
}

/* ---------------- the gilding ---------------- */
/* for each vertex: how sharply the surface turns around it (mean 1 - n·n' over its
   neighbours), smoothed twice; the sharpest parts become gold. The lowest part of the
   sculpture is its rock seat, kept as plain stone. */
function markGilding(geo, quat){
  const raw = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index;
  const n = raw.count;
  /* the compressed file stores her turned on her side; measure her upright */
  const P = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++){
    v.set(raw.getX(i), raw.getY(i), raw.getZ(i));
    if (quat) v.applyQuaternion(quat);
    P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
  }
  const pos = { getX: i => P[i * 3], getY: i => P[i * 3 + 1], getZ: i => P[i * 3 + 2] };
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < n; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const H0 = maxY - minY;
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){
    const x = nor.getX(i), y = nor.getY(i), z = nor.getZ(i), l = Math.hypot(x, y, z) || 1;
    N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
  }
  const sum = new Float32Array(n), cnt = new Float32Array(n);
  const I = idx ? idx.array : null, T = I ? I.length : n;
  const edge = (a, b) => {
    const d = 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]);
    sum[a] += d; sum[b] += d; cnt[a]++; cnt[b]++;
  };
  for (let t = 0; t < T; t += 3){
    const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
    edge(a, b); edge(b, c); edge(c, a);
  }
  let k = new Float32Array(n);
  for (let i = 0; i < n; i++) k[i] = cnt[i] ? sum[i] / cnt[i] : 0;
  for (let pass = 0; pass < 2; pass++){
    const s2 = new Float32Array(n), c2 = new Float32Array(n);
    for (let t = 0; t < T; t += 3){
      const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
      s2[a] += k[b] + k[c]; c2[a] += 2; s2[b] += k[a] + k[c]; c2[b] += 2; s2[c] += k[a] + k[b]; c2[c] += 2;
    }
    const k2 = new Float32Array(n);
    for (let i = 0; i < n; i++) k2[i] = (k[i] + (c2[i] ? s2[i] / c2[i] : k[i])) * 0.5;
    k = k2;
  }
  const sorted = Float32Array.from(k).sort();
  const lo = sorted[Math.floor(n * 0.56)], hi = sorted[Math.floor(n * 0.8)];
  const mark = new Float32Array(n * 3);
  /* her face, and the locks of hair that frame it, are never gilded. Measured on the
     model, as fractions of its extent: the face is about 46% across, 73-87% up, at the front. */
  const W0 = maxX - minX, D0 = maxZ - minZ;
  for (let i = 0; i < n; i++){
    const h = (pos.getY(i) - minY) / H0;
    const rock = 1 - sm(0.15, 0.23, h);
    const fx = ((pos.getX(i) - minX) / W0 - 0.46) / 0.085, fy = (h - 0.80) / 0.078;
    const front = sm(0.46, 0.56, (pos.getZ(i) - minZ) / D0);
    const face = (1 - sm(0.8, 1.1, Math.hypot(fx, fy))) * front;
    mark[i * 3] = sm(lo, hi, k[i]) * (1 - rock) * (1 - face);
    mark[i * 3 + 1] = rock;
    mark[i * 3 + 2] = face;
  }
  geo.setAttribute('aMark', new THREE.BufferAttribute(mark, 3));
}

function idolMaterial(env){
  const mat = new THREE.MeshPhysicalMaterial({
    color: MARBLE, roughness: 0.42, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.25,
    envMap: env, envMapIntensity: 1.0
  });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uGold = { value: GOLD };
    sh.uniforms.uRock = { value: ROCK };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMark;\nvarying vec3 vMark;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = aMark;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGold;\nuniform vec3 uRock;\nvarying vec3 vMark;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uRock, vMark.y);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uGold, vMark.x);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, vMark.x);\nroughnessFactor = mix(roughnessFactor, 0.72, vMark.z);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1.0, vMark.x);')
      /* marble takes little from the studio, gold takes a great deal: contrast, and a gleam */
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectSpecular )\nradiance *= mix(0.55, 1.7, vMark.x) * (1.0 - 0.6 * vMark.z);\nclearcoatRadiance *= 1.0 - vMark.z;\n#endif\niblIrradiance *= mix(0.5, 0.35, vMark.x);');
  };
  return mat;
}

/* ---------------- the hamsa ---------------- */
function swan(){
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), white);
  body.scale.set(0.95, 0.62, 1.7);
  body.position.y = 0.2;
  const wing = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), white);
  wing.scale.set(1.05, 0.5, 1.4); wing.position.set(0, 0.42, -0.1);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.35, 0.55), new THREE.Vector3(0, 0.95, 0.75),
    new THREE.Vector3(0, 1.45, 0.62), new THREE.Vector3(0, 1.62, 0.78)]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.1, 8), white);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), white);
  head.position.set(0, 1.66, 0.82); head.scale.set(0.9, 0.9, 1.2);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xe8862c, roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.62, 1.04);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 8), white);
  tail.rotation.x = -Math.PI / 2 - 0.5; tail.position.set(0, 0.42, -0.9);
  g.add(body, wing, neck, head, beak, tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* ---------------- the diyas ---------------- */
function diyas(count, flameTex, glowT){
  const g = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({ color: 0x9a4a2a, roughness: 0.8 });
  const bowl = new THREE.CylinderGeometry(0.32, 0.18, 0.16, 12);
  const list = [];
  const r = rng(12);
  for (let i = 0; i < count; i++){
    const a = Math.PI * (0.1 + 0.8 * (i / (count - 1))) + (r() - 0.5) * 0.12;   // an arc in front of her
    const rad = 7.2 + r() * 3.2;
    const d = new THREE.Group();
    d.position.set(Math.cos(a) * rad * 1.15, 0.12, Math.sin(a) * rad * 0.62 + 1.2);
    const b = new THREE.Mesh(bowl, clay); d.add(b);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    f.scale.set(0.32, 0.55, 1); f.position.y = 0.36; d.add(f);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    h.scale.setScalar(2.6); h.position.y = 0.32; d.add(h);
    list.push({ d, f, h, ph: r() * 6.28, sp: 0.8 + r() * 0.6 });
    g.add(d);
  }
  return { group: g, list };
}

export function buildShrine(ctx){
  const { scene, renderer, phone } = ctx;
  const root = new THREE.Group();
  root.position.set(0, 0, IDOL.z);
  scene.add(root);

  /* a studio reflection of her own, so the gold always has light to give back */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = pmrem.fromScene(new RoomEnvironment(renderer), 0.03).texture;

  /* the lotus, in model units, scaled to her height */
  const lotus = new THREE.Group();
  lotus.scale.setScalar(H);
  lotus.position.y = LOTUS_Y;
  const petals = new THREE.Mesh(lotusGeometry(), new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x7a2a40, emissiveIntensity: 0.22, sheen: 0.5, sheenColor: new THREE.Color('#ffc4d6'),
    sheenRoughness: 0.6, envMap: studio, envMapIntensity: 0.2
  }));
  petals.castShadow = true; petals.receiveShadow = true;
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.07, 36),
    new THREE.MeshStandardMaterial({ color: 0xd9b24a, roughness: 0.5, metalness: 0.35, envMap: studio, envMapIntensity: 0.6 }));
  pod.position.y = SEAT - 0.035;
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ color: 0x356b30, roughness: 0.6 }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = -LOTUS_Y / H + 0.004;
  lotus.add(petals, pod, pad);
  root.add(lotus);

  /* the halo behind her head and a soft aura around the whole murti */
  const haloTex = glowTex('rgba(255,236,190,0.95)', 'rgba(255,190,90,0.22)');
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(H * 0.62);
  halo.position.set(0, IDOL.base + H * 0.86, -1.4);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,214,150,0.5)', 'rgba(255,170,80,0.08)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  aura.scale.setScalar(H * 2.3);
  aura.position.set(0, IDOL.base + H * 0.5, -2.2);
  root.add(aura, halo);

  /* her lights: a warm key from the front, a cool rim from behind, a low glow from the lamps */
  const key = new THREE.SpotLight(0xfff3e4, 0, 60, 0.42, 0.85, 1.6);
  key.position.set(-9, 15, 17);
  key.target.position.set(0, IDOL.mid, 0);
  key.castShadow = !phone;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  const rim = new THREE.SpotLight(0xbcd0ff, 0, 50, 0.5, 0.9, 1.6);
  rim.position.set(6, 14, -12);
  rim.target.position.set(0, IDOL.mid + 1, 0);
  const low = new THREE.PointLight(0xffa452, 0, 26, 1.6);
  low.position.set(0, 0.8, 7);
  root.add(key, key.target, rim, rim.target, low);

  /* the diyas */
  const lamps = diyas(phone ? 10 : 16,
    glowTex('rgba(255,250,220,1)', 'rgba(255,160,40,0.7)'),
    glowTex('rgba(255,190,90,0.55)', 'rgba(255,120,30,0.10)'));
  root.add(lamps.group);

  /* the swan */
  const hamsa = swan();
  hamsa.scale.setScalar(1.25);
  root.add(hamsa);

  /* the murti */
  let idol = null, idolMat = null;
  const cores = navigator.hardwareConcurrency || 8;
  const url = (window.innerWidth < 700 || cores <= 4 || phone) ? MODELS.mobile : MODELS.full;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(url, gltf => {
    idolMat = idolMaterial(studio);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry = o.geometry.clone();
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      markGilding(o.geometry, o.quaternion);
      o.material = idolMat;
      o.castShadow = true; o.receiveShadow = true;
    });
    idol = gltf.scene;
    idol.scale.setScalar(H);
    idol.rotation.y = IDOL.turn;
    idol.position.y = IDOL.base;
    root.add(idol);
  }, undefined, () => {});

  /* hovering her (or pressing and holding on a phone) shows a small bubble;
     a click or a tap opens the card about her */
  const blocked = el => el && el.closest && el.closest('button, a, input, select, label, .panel, .sheet, .overlay, .chakra-wrap, .keys, .more-drawer');
  const tip = document.getElementById('idolTip');
  const more = document.getElementById('idolTipMore');
  let tipTimer = 0, holdTimer = 0, held = false, downAt = null;
  const onIdol = e => !blocked(e.target) && window.RC3D && window.RC3D.hitIdol(e.clientX, e.clientY);
  function showTip(x, y, touch){
    if (!tip) return;
    if (more) more.textContent = touch ? 'Tap her to read more' : 'Click to read more';
    const w = 250, pad = 12;
    tip.style.left = Math.max(pad, Math.min(window.innerWidth - w - pad, x + 18)) + 'px';
    tip.style.top = Math.max(pad, y - 110) + 'px';
    tip.classList.add('show'); tip.setAttribute('aria-hidden', 'false');
  }
  function hideTip(){ if (tip){ tip.classList.remove('show'); tip.setAttribute('aria-hidden', 'true'); } clearTimeout(tipTimer); }
  document.addEventListener('click', e => {
    if (held){ held = false; return; }
    if (onIdol(e) && window.RC && window.RC.showShrineCard){ hideTip(); window.RC.showShrineCard(); }
  });
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse'){
      if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10){ clearTimeout(holdTimer); }
      return;
    }
    const on = onIdol(e);
    document.body.classList.toggle('over-idol', !!on);
    clearTimeout(tipTimer);
    if (on) tipTimer = setTimeout(() => showTip(e.clientX, e.clientY, false), 350);
    else hideTip();
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    held = false;
    hideTip();
    if (!onIdol(e)) return;
    downAt = { x: e.clientX, y: e.clientY };
    holdTimer = setTimeout(() => { held = true; showTip(e.clientX, e.clientY, true); }, 450);
  }, { passive: true });
  const release = () => { clearTimeout(holdTimer); downAt = null; if (held) setTimeout(hideTip, 2600); };
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  document.addEventListener('scroll', hideTip, { passive: true });

  ctx.onTick.push(c => {
    const L = c.light, t = c.time / 1000;
    const glow = Math.max(L.night, L.dusk * 0.8);
    /* the lotus rides the river */
    root.position.y = Math.sin(t * 0.6) * 0.06;
    root.rotation.z = Math.sin(t * 0.43) * 0.004;
    /* she gleams: the studio light is always there; her own lamps rise at night */
    if (idolMat){
      idolMat.envMapIntensity = 0.7 + 0.3 * L.day;
      idolMat.emissive.setRGB(1, 0.86, 0.66).multiplyScalar(0.008 * glow);
    }
    key.intensity = 45 * L.day + 150 * glow;
    rim.intensity = 40 + 170 * L.night;
    low.intensity = 12 * glow;
    halo.material.opacity = 0.18 + 0.5 * glow;
    aura.material.opacity = 0.05 + 0.22 * glow;
    halo.scale.setScalar(H * (0.62 + 0.02 * Math.sin(t * 0.9)));
    /* the lamps, lit from dusk to dawn */
    lamps.group.visible = glow > 0.02;
    lamps.group.rotation.y = t * 0.01;
    for (const l of lamps.list){
      const f = 0.85 + 0.15 * Math.sin(t * 9 * l.sp + l.ph) * Math.sin(t * 5.3 + l.ph);
      l.f.material.opacity = glow * f;
      l.h.material.opacity = glow * 0.8 * f;
      l.d.position.y = 0.1 + Math.sin(t * 0.9 + l.ph) * 0.05;
    }
    /* the swan circles slowly, never crossing in front of her face */
    const a = t * 0.045 + 0.9;
    hamsa.position.set(Math.cos(a) * 12.5, 0.05, Math.sin(a) * 5 - 5.5);
    hamsa.rotation.y = Math.atan2(-Math.sin(a) * 12.5, Math.cos(a) * 5);   // facing the way it swims
  });
}
