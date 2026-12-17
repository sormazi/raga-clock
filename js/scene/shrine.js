/* ============================================================
   RAGA CLOCK — the shrine of Saraswati
   The visual heart of the city, at the foot of the ghat steps: a
   white lotus throne on a carved stone platform at the water's
   edge, a veena resting across it, a palm-leaf manuscript beside
   it, a soft halo that is strongest at night, oil lamps (diyas)
   flickering along the steps, and the hamsa, the white swan,
   gliding slowly on the river near the shrine. Touching the
   shrine opens a card that tells who she is and why she stands
   at the heart of this page.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, glowTex } from './util.js';
import { PLAN } from './city.js';

/* where the shrine stands, in the plan's metres (see city.js PLAN) */
export const SHRINE = {
  x: PLAN.shrineSite.x,      // the platform at the water's edge, at the foot of the ghat
  z: PLAN.shrineSite.z,
  top: 0.85,                 // the top of the carved platform, above the water
  seat: 1.45,                // where the figure sits upon the lotus
  reach: 5.8                 // how near a touch counts as touching the shrine
};

/* Saraswati on the lotus: how tall she stands, in metres, from the seat. The
   model files are 1 unit tall with the base at y = 0, centred, facing +Z. */
export const SARASWATI_HEIGHT = 3.4;
/* the desktop model for wide screens and many cores, the mobile one for phones */
const SARASWATI_MODELS = {
  full: 'assets/models/saraswati.glb',
  mobile: 'assets/models/saraswati-mobile.glb'
};

const Y_AXIS = new THREE.Vector3(0, 1, 0), Z_AXIS = new THREE.Vector3(0, 0, 1);
const M4 = new THREE.Matrix4(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
const VA = new THREE.Vector3(), SA = new THREE.Vector3();

/* one instance of a petal: turned by yaw, leaning outward by lean, of the given size */
function place(mesh, i, x, y, z, size, yaw, lean){
  QA.setFromAxisAngle(Y_AXIS, yaw);
  QB.setFromAxisAngle(Z_AXIS, lean);
  QA.multiply(QB);
  VA.set(x, y, z); SA.set(size, size, size);
  M4.compose(VA, QA, SA);
  mesh.setMatrixAt(i, M4);
}

/* SARASWATI — the model loading.
   The mobile model is loaded on phones (narrower than 700px) and on machines
   with four cores or fewer; the full model otherwise. Both are meshopt-compressed
   GLBs; a failure is quiet and the veena and manuscript stand in. */
function loadSaraswati(ctx, group, onLoad){
  const cores = navigator.hardwareConcurrency || 8;
  const url = (window.innerWidth < 700 || cores <= 4) ? SARASWATI_MODELS.mobile : SARASWATI_MODELS.full;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(url, gltf => {
    try {
      placeSaraswati(gltf.scene, ctx, group);
      if (onLoad) onLoad();
    } catch (e) {}
  }, undefined, () => { /* no model: the veena and manuscript stand in */ });
}

/* THE ONE PLACE her material, facing, size and shadows are set.
   She is put on the existing lotus at the shrine, her base at the seat, centred
   on it and turned to face the camera. A plain ivory MeshStandardMaterial
   stands in for the final materials and lighting another developer will make. */
function placeSaraswati(model, ctx, group){
  const S = SHRINE, cam = ctx.camera.position;
  const mat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.35, metalness: 0 });
  model.traverse(o => {
    if (!o.isMesh) return;
    o.material = mat;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  model.rotation.set(0, Math.atan2(cam.x - S.x, cam.z - S.z), 0);    // +Z toward the camera
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const k = size.y > 0.001 ? SARASWATI_HEIGHT / size.y : 1;
  model.scale.setScalar(k);
  box.setFromObject(model);
  model.position.set(-(box.min.x + box.max.x) / 2, S.seat - box.min.y, -(box.min.z + box.max.z) / 2);
  group.add(model);
}

export function buildShrine(ctx){
  const { scene, phone } = ctx;
  const mats = materials();
  const S = SHRINE;
  const P = PLAN;

  const group = new THREE.Group();
  group.position.set(S.x, 0, S.z);
  scene.add(group);

  /* ---------- the carved stone platform at the water's edge ---------- */
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.52, 8.4), mats.sandstone);
  plinth.position.y = 0.26;
  plinth.receiveShadow = true; plinth.castShadow = !phone;
  group.add(plinth);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.33, 6.8), mats.stone);
  deck.position.y = 0.52 + 0.165;
  deck.receiveShadow = true; deck.castShadow = !phone;
  group.add(deck);

  /* ---------- one lotus petal, a carved shape extruded thin ---------- */
  const petal = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.46, 0.14, 0.56, 0.70, 0, 1);
    s.bezierCurveTo(-0.56, 0.70, -0.46, 0.14, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03,
      bevelSize: 0.028, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -0.035);
    return g;
  })();

  /* the lotus moulding carved round the shoulder of the plinth */
  const band = [];
  for (let s = 0; s < 4; s++){
    const a = -s * Math.PI / 2;
    const ox = Math.cos(a), oz = Math.sin(a), tx = -Math.sin(a), tz = Math.cos(a);
    for (let k = -2; k <= 2; k++){
      band.push([ox * 3.46 + tx * k * 1.04, 0.55, oz * 3.46 + tz * k * 1.04, -a, -1.2, 0.6]);
    }
  }
  const bandMesh = new THREE.InstancedMesh(petal, mats.stoneDark, band.length);
  bandMesh.frustumCulled = false; bandMesh.receiveShadow = true;
  band.forEach((p, i) => place(bandMesh, i, p[0], p[1], p[2], p[5], p[3], p[4]));
  bandMesh.instanceMatrix.needsUpdate = true;
  group.add(bandMesh);

  /* ---------- the white lotus throne: three rings of petals ---------- */
  const petalMat = new THREE.MeshLambertMaterial({ color: 0xf8f1e0, emissive: 0xfff2d8,
    emissiveIntensity: 0.06, side: THREE.DoubleSide });
  const rings = [
    [18, 2.10, 1.32, 0.96, 2.00, 0.00],    // count, radius, base y, lean, size, phase
    [14, 1.60, 1.32, 0.70, 1.75, 0.21],
    [10, 1.10, 1.32, 0.42, 1.45, 0.00]
  ];
  const petals = [];
  for (const [n, r, y, lean, size, phase] of rings){
    for (let i = 0; i < n; i++){
      const a = phase + (i / n) * Math.PI * 2;
      petals.push([Math.cos(a) * r, y, Math.sin(a) * r, -a, -lean, size]);
    }
  }
  const lotusMesh = new THREE.InstancedMesh(petal, petalMat, petals.length);
  lotusMesh.frustumCulled = false;
  lotusMesh.castShadow = !phone; lotusMesh.receiveShadow = true;
  petals.forEach((p, i) => place(lotusMesh, i, p[0], p[1], p[2], p[5], p[3], p[4]));
  lotusMesh.instanceMatrix.needsUpdate = true;
  group.add(lotusMesh);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.3, 0.56, 28), petalMat);
  cup.position.y = S.top + 0.28;
  cup.castShadow = !phone; cup.receiveShadow = true;
  group.add(cup);

  /* ---------- the veena resting across the throne ---------- */
  const veena = new THREE.Group();
  veena.position.set(S.x + 0.1, 2.68, S.z + 0.3);
  veena.rotation.y = 0.55;
  veena.rotation.z = 0.03;
  scene.add(veena);
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7a4a28, emissive: 0x2a1608, emissiveIntensity: 0.5 });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd9a84c, emissive: 0x4a3008, emissiveIntensity: 0.5 });
  const gourdMat = new THREE.MeshLambertMaterial({ color: 0xc08a4a, emissive: 0x3a2208, emissiveIntensity: 0.4 });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.0, 10), woodMat);
  neck.rotation.z = Math.PI / 2;
  veena.add(neck);
  const pegbox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), woodMat);
  pegbox.position.set(-2.7, 0.06, 0); pegbox.rotation.z = 0.55;
  veena.add(pegbox);
  for (const [gx, gr] of [[1.35, 0.72], [2.3, 0.6]]){
    const g = new THREE.Mesh(new THREE.SphereGeometry(gr, 16, 12), gourdMat);
    g.position.set(gx, -0.34, 0);
    veena.add(g);
  }
  const frets = [];
  for (let i = 0; i < 12; i++){
    const g = new THREE.BoxGeometry(0.055, 0.09, 0.26);
    g.translate(-2.0 + i * 0.27, 0.12, 0);
    frets.push(g);
  }
  veena.add(new THREE.Mesh(mergeGeometries(frets), goldMat));
  const strings = [];
  for (const sz of [-0.075, -0.025, 0.025, 0.075]){
    const g = new THREE.BoxGeometry(4.2, 0.016, 0.016);
    g.translate(-0.2, 0.2, sz);
    strings.push(g);
  }
  veena.add(new THREE.Mesh(mergeGeometries(strings), goldMat));
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.3), goldMat);
  bridge.position.set(1.05, 0.12, 0);
  veena.add(bridge);

  /* ---------- the palm-leaf manuscript beside the throne ---------- */
  const leaf = new THREE.Group();
  leaf.position.set(S.x + 2.55, S.top, S.z + 2.45);
  leaf.rotation.y = -0.4;
  group.add(leaf);
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xd8c184, emissive: 0x3a3018, emissiveIntensity: 0.4 });
  const leafGeo = new THREE.BoxGeometry(1.7, 0.045, 0.4);
  for (let k = 0; k < 4; k++){
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.position.y = 0.025 + k * 0.048;
    lf.rotation.y = (k - 1.5) * 0.06;
    lf.castShadow = !phone; lf.receiveShadow = true;
    leaf.add(lf);
  }
  const inkMat = new THREE.MeshLambertMaterial({ color: 0x2e1c0c });
  const marks = [];
  const ltop = 0.025 + 4 * 0.048 + 0.008;
  for (let l = 0; l < 2; l++){
    const g = new THREE.BoxGeometry(1.15, 0.012, 0.03);
    g.translate(-0.15, ltop, (l - 0.5) * 0.16);
    marks.push(g);
    for (let k = 0; k < 5; k++){
      const h = new THREE.BoxGeometry(0.05, 0.012, 0.085);
      h.translate(-0.68 + k * 0.24, ltop + 0.004, (l - 0.5) * 0.16);
      marks.push(h);
    }
  }
  leaf.add(new THREE.Mesh(mergeGeometries(marks), inkMat));
  const cord = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.45),
    new THREE.MeshLambertMaterial({ color: 0x8a3a26 }));
  cord.position.set(0.56, 0.12, 0);
  leaf.add(cord);

  /* ---------- the soft halo: always visible, strongest at night ---------- */
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex('rgba(255,244,214,0.85)', 'rgba(255,214,150,0.30)'),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.36, fog: false });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(S.x + 0.5, 3.05, S.z + 0.9);
  halo.scale.setScalar(15);
  scene.add(halo);

  /* one real warm light at the shrine: dim by day, bright by night */
  const glowLight = new THREE.PointLight(0xffc47a, 10, 36, 2);
  glowLight.position.set(S.x + 1.0, 4.0, S.z + 1.4);
  scene.add(glowLight);

  /* ---------- the diyas: oil lamps flickering along the steps ---------- */
  const spots = [];
  const landX = P.riverEdge + 0.7;                   // on the landing at the water's edge
  for (const dz of [-26, -18, -10, 8, 16, 24]) spots.push([landX, 0.5, S.z + dz]);
  spots.push([-49.5, 0.629, S.z - 9], [-49.5, 0.629, S.z + 9]);   // on the lower steps, either side
  for (const dz of [-3.1, 3.1]){                              // at the four corners of the deck
    spots.push([S.x - 3.0, S.top, S.z + dz], [S.x + 3.0, S.top, S.z + dz]);
  }
  const bowl = new THREE.LatheGeometry([
    new THREE.Vector2(0.02, 0), new THREE.Vector2(0.10, 0), new THREE.Vector2(0.17, 0.045),
    new THREE.Vector2(0.17, 0.095), new THREE.Vector2(0.13, 0.10)
  ], 10);
  const bowlMat = new THREE.MeshLambertMaterial({ color: 0xa85832, emissive: 0x4a1c0a, emissiveIntensity: 0.6 });
  const bowls = new THREE.InstancedMesh(bowl, bowlMat, spots.length);
  bowls.frustumCulled = false;
  const flameMat = new THREE.SpriteMaterial({
    map: glowTex('rgba(255,232,160,0.95)', 'rgba(255,150,50,0.45)'),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: false });
  const flames = [];
  spots.forEach((s, i) => {
    place(bowls, i, s[0], s[1], s[2], 1.5, i * 1.1, 0);
    const f = new THREE.Sprite(flameMat);
    f.position.set(s[0], s[1] + 0.36, s[2]);
    f.scale.setScalar(1.8);
    scene.add(f);
    flames.push(f);
  });
  bowls.instanceMatrix.needsUpdate = true;
  group.add(bowls);

  /* ---------- the hamsa: the white swan gliding on the river ---------- */
  const swan = new THREE.Group();
  swan.position.set(-62, 0.04, S.z);
  scene.add(swan);
  const swanMat = new THREE.MeshLambertMaterial({ color: 0xf7f3e8, emissive: 0xa8a496, emissiveIntensity: 0.45 });
  const beakMat = new THREE.MeshLambertMaterial({ color: 0xd88a3a, emissive: 0x3a1e08, emissiveIntensity: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), swanMat);
  body.scale.set(1.5, 0.72, 0.85); body.position.set(0, 0.26, 0);
  swan.add(body);
  for (const sgn of [1, -1]){
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), swanMat);
    w.scale.set(1.15, 0.5, 0.4);
    w.position.set(-0.12, 0.44, sgn * 0.24);
    w.rotation.x = -sgn * 0.32;
    swan.add(w);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), swanMat);
  tail.position.set(-0.66, 0.36, 0); tail.rotation.z = Math.PI / 2 + 0.35;
  swan.add(tail);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.4, 0), new THREE.Vector3(0.74, 0.74, 0),
    new THREE.Vector3(0.82, 1.12, 0), new THREE.Vector3(0.66, 1.42, 0),
    new THREE.Vector3(0.86, 1.56, 0)
  ]);
  swan.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.085, 6, false), swanMat));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), swanMat);
  head.position.set(0.89, 1.57, 0);
  swan.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), beakMat);
  beak.position.set(1.04, 1.54, 0); beak.rotation.z = -Math.PI / 2 - 0.25;
  swan.add(beak);
  swan.scale.setScalar(1.7);
  swan.traverse(o => { if (o.isMesh){ o.castShadow = !phone; o.receiveShadow = true; } });

  /* ---------- Saraswati on the throne ---------- */
  loadSaraswati(ctx, group, () => { veena.visible = false; });

  /* ---------- touching the shrine opens the card ---------- */
  const hot = new THREE.Mesh(new THREE.SphereGeometry(S.reach, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false }));
  hot.position.set(0, 2.6, 0);
  group.add(hot);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const el = ctx.renderer.domElement;
  let px = 0, py = 0, pt = 0, over = false;
  function pick(e){
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, ctx.camera);
    return ray.intersectObject(hot, false).length > 0;
  }
  el.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; pt = performance.now(); });
  el.addEventListener('pointerup', e => {
    if (Math.abs(e.clientX - px) > 9 || Math.abs(e.clientY - py) > 9 || performance.now() - pt > 700) return;
    if (pick(e) && window.RC && window.RC.showShrineCard) window.RC.showShrineCard();
  });
  el.addEventListener('pointermove', e => {
    if (e.buttons) return;
    const hit = pick(e);
    if (hit !== over){ over = hit; el.style.cursor = hit ? 'pointer' : ''; }
  }, { passive: true });

  /* ---------- the hour of the shrine ---------- */
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ctx.onTick.push(c => {
    if (!c.cyc) return;
    const t = c.time / 1000;
    const now = c.now, cyc = c.cyc;
    const night = (now >= cyc.sunrise && now < cyc.sunset) ? 0 : 1;

    /* the halo: always there, strongest at night */
    haloMat.opacity = 0.28 + 0.42 * night + 0.035 * Math.sin(t * 1.1);
    halo.scale.setScalar(14.5 + 0.5 * Math.sin(t * 0.9) + 1.0 * night);
    glowLight.intensity = 9 + 55 * night;
    petalMat.emissiveIntensity = 0.05 + 0.32 * night;

    /* the lamps: every flame gutters on its own rhythm */
    for (let i = 0; i < flames.length; i++){
      const ph = i * 1.7;
      const k = 0.84 + 0.18 * Math.sin(t * 7.3 + ph) + 0.08 * Math.sin(t * 13.1 + ph * 2.3);
      flames[i].scale.setScalar(1.8 * k * (0.78 + 0.26 * night));
    }

    /* the hamsa glides slowly on the river near the shrine */
    if (!still){
      const a = t * 0.052;
      const rx = 8.5, rz = 13, cx = -62.5, cz = S.z + 0.5;
      swan.position.set(cx + Math.cos(a) * rx, 0.04 + 0.035 * Math.sin(t * 0.8), cz + Math.sin(a) * rz);
      swan.rotation.y = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx);
      swan.rotation.z = 0.03 * Math.sin(t * 0.6);
    }
  });
}
