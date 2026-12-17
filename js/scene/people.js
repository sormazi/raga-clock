/* ============================================================
   RAGA CLOCK — the people of Pataliputra
   Stylized figures walk the bazaar, the lanes, the plaza and the
   ghat. They are plain — a draped capsule, a cloth and a head —
   and many, so they are instanced. The crowd follows the hour:
   bathers at the ghat at dawn, building through the morning, the
   busiest market at midday, thinning at dusk, and only a watchman
   with a torch in the late night. Bullock carts and an elephant
   go slowly along the main street; birds circle at dawn and dusk.
   Every figure fades in and out through the mist, never popping.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLAN } from './city.js';
import { rng, glowTex } from './util.js';

export const CROWD = {
  count: 150,              // walkers and bathers together; halved on phones
  shareBathers: 0.26,      // of the figures, how many go to the ghat at dawn
  bob: 0.05,               // how much a walker bobs with each step
  speed: [0.62, 1.15],     // walking pace, metres a second
  fade: 0.07,              // how quickly a figure comes through the mist
  carts: 3,
  cartSpeed: 0.5,
  elephantSpeed: 0.48,
  watchSpeed: 0.5,
  birds: 24
};

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = t => t * t * (3 - 2 * t);

/* a material whose alpha is multiplied by a per-instance aFade, so the
   figures and the birds come and go instead of popping */
function fading(mat){
  mat.transparent = true;
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float aFade;\nvarying float vFade;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFade = aFade;');
    sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader
      .replace('#include <opaque_fragment>',
               'gl_FragColor = vec4( outgoingLight, diffuseColor.a * vFade );');
  };
  mat.customProgramCacheKey = () => 'rc-fade';
  return mat;
}

/* the watchman's beat: the landing north of the shrine, back and forth */
const watchRoute = { x1: -51.0, z1: 19.5, x2: -51.0, z2: -70, y: 0.5, len: 89.5 };
let ws = 20;

/* the crowd through the day: 0 is an empty street, 1 the midday market */
function levels(c){
  const now = c.now.getTime();
  const ds = c.cyc.sunrise.getTime(), de = c.cyc.sunset.getTime(), en = c.cyc.end.getTime();
  const dayLen = Math.max(1, de - ds), nightLen = Math.max(1, en - de);
  let crowd, bather, birds;
  if (now >= ds && now < de){
    const p = (now - ds) / dayLen;
    crowd = p < 0.5 ? 0.18 + 0.82 * smooth(Math.min(1, p / 0.46))
                    : 1 - 0.70 * Math.pow((p - 0.5) / 0.5, 1.5);
    bather = Math.max(0, 1 - p / 0.17);
    birds = Math.max(0, 1 - p / 0.16) + Math.max(0, (p - 0.84) / 0.16);
  } else {
    const q = clamp01((now - de) / nightLen);
    const low = 0.02;
    if (q < 0.24) crowd = low + 0.28 * Math.pow(1 - q / 0.24, 1.5);
    else crowd = low + 0.16 * Math.pow(Math.max(0, q - 0.86) / 0.14, 2);
    bather = Math.pow(Math.max(0, (q - 0.72) / 0.28), 1.5);
    birds = Math.max(0.9 * Math.max(0, 1 - q / 0.12), 0.9 * Math.max(0, (q - 0.86) / 0.14));
  }
  return { crowd: clamp01(crowd), bather: clamp01(bather), birds: clamp01(birds) };
}

const Y_UP = new THREE.Vector3(0, 1, 0);
const MA = new THREE.Matrix4(), QA = new THREE.Quaternion();
const PA = new THREE.Vector3(), SC = new THREE.Vector3();
const COL = new THREE.Color();
const Q0 = new THREE.Quaternion(), E0 = new THREE.Euler();

/* one geometry moved into place: scaled, turned, then translated */
function xf(g, x, y, z, rx, ry, rz, sx, sy, sz){
  const c = g.clone();
  if (sx !== undefined) c.scale(sx, sy, sz);
  if (rx || ry || rz){
    E0.set(rx || 0, ry || 0, rz || 0);
    c.applyQuaternion(Q0.setFromEuler(E0));
  }
  c.translate(x, y, z);
  return c;
}

function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }

export function buildPeople(ctx){
  const { scene, phone } = ctx;
  const P = PLAN, gy = P.gnd;
  const rnd = rng(424242);
  const R = (a, b) => a + (b - a) * rnd();
  const pick = arr => arr[Math.floor(rnd() * arr.length)];

  const N = phone ? Math.round(CROWD.count / 2) : CROWD.count;
  const NB = Math.round(N * CROWD.shareBathers);
  const NW = N - NB;

  /* ---------- the paths people walk ---------- */
  function makeRoute(def){
    if (def.ring){
      const r = def.ring.r;
      return { ring: true, x: def.ring.x, z: def.ring.z, r, half: def.half || 0.8, gy: def.gy,
               len: 2 * Math.PI * r };
    }
    const seg = [], acc = [0];
    let len = 0;
    for (let i = 1; i < def.pts.length; i++){
      const ax = def.pts[i - 1][0], az = def.pts[i - 1][1];
      const bx = def.pts[i][0], bz = def.pts[i][1];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-3) continue;
      seg.push({ ax, az, dx: (bx - ax) / l, dz: (bz - az) / l, l });
      len += l; acc.push(len);
    }
    return { ring: false, seg, acc, len, half: def.half, gy: def.gy };
  }
  const routes = [
    /* the bazaar street, the lanes, and the way down to the ghat */
    makeRoute({ pts: [[7.4, -94], [7.4, -40], [7.4, 20], [7.4, 82]], half: 1.8, gy }),
    makeRoute({ pts: [[16, 58.5], [106, 58.5]], half: 2.2, gy }),
    makeRoute({ pts: [[77, -96], [77, -50], [77, 0], [77, 84]], half: 2.2, gy }),
    makeRoute({ pts: [[12, 12], [-18, 12], [-41.2, 12]], half: 2.6, gy }),
    makeRoute({ ring: { x: 38, z: 34, r: 8.6 }, half: 1, gy }),
    /* the landing at the water's edge, either side of the shrine */
    makeRoute({ pts: [[-51.1, 74], [-51.1, 33]], half: 0.3, gy: 0.5 }),
    makeRoute({ pts: [[-51.1, 19.5], [-51.1, -70]], half: 0.3, gy: 0.5 })
  ];
  const routeW = [0.34, 0.10, 0.10, 0.14, 0.12, 0.10, 0.10];
  function chooseRoute(){
    let x = rnd();
    for (let i = 0; i < routeW.length; i++){ x -= routeW[i]; if (x <= 0) return i; }
    return 0;
  }
  const SAM = { x: 0, z: 0, yaw: 0 };
  function sample(route, s, off){
    if (route.ring){
      const a = s / route.r, ca = Math.cos(a), sa = Math.sin(a);
      SAM.x = route.x + ca * (route.r + off);
      SAM.z = route.z + sa * (route.r + off);
      SAM.yaw = Math.atan2(-ca, -sa);
      return SAM;
    }
    const L = route.len;
    let u = ((s % (2 * L)) + 2 * L) % (2 * L);
    let dir = 1;
    if (u > L){ u = 2 * L - u; dir = -1; }
    let i = 0;
    while (i < route.seg.length - 1 && route.acc[i + 1] < u) i++;
    const sg = route.seg[i], d = u - route.acc[i];
    SAM.x = sg.ax + sg.dx * d - sg.dz * off;
    SAM.z = sg.az + sg.dz * d + sg.dx * off;
    SAM.yaw = Math.atan2(-sg.dz * dir, sg.dx * dir);
    return SAM;
  }

  /* ---------- the walkers and the bathers ---------- */
  const cloths = ['#d98a2e', '#2f4d86', '#a83a2c', '#e3d3ae', '#b58a34', '#7a3a5a', '#3f6b5a', '#d8d6cc', '#8a5a2a'];
  const skins = ['#8a5a3a', '#6e452c', '#9c6b46', '#5a3a26', '#a87850'];
  const walkers = [];
  for (let i = 0; i < N; i++){
    if (i < NW){
      const r = chooseRoute();
      walkers.push({
        bather: false, r, off: R(-1, 1) * routes[r].half, s: R(0, 2 * routes[r].len),
        sp: R(CROWD.speed[0], CROWD.speed[1]), fr: R(3.0, 4.4), ph: R(0, 6.28),
        size: R(0.9, 1.06), thr: rnd(), cloth: pick(cloths), skin: pick(skins)
      });
    } else {
      /* a bather: on the landing, on the lowest step, or standing in the river */
      const kind = rnd();
      let x, y, z, inWater = false;
      if (kind < 0.42){
        z = R(-64, 72); if (z > 20 && z < 32) z += 14;
        x = -51.1 + R(-0.22, 0.22); y = 0.5;
      } else if (kind < 0.7){
        z = R(-58, 68); if (z > 19 && z < 33) z -= 15;
        x = -53.6 - rnd() * 2.4; y = -0.42; inWater = true;
      } else {
        z = R(-66, 74); if (z > 20 && z < 32) z += 14;
        x = -50.45 + R(-0.2, 0.2); y = 0.314;
      }
      walkers.push({
        bather: true, x, y, z, inWater, ph: R(0, 6.28), size: R(0.88, 1.0),
        thr: rnd(), cloth: pick(cloths), skin: pick(skins)
      });
    }
  }

  /* ---------- the figure: a drape, a capsule body and a head ---------- */
  const bodyGeo = new THREE.CapsuleGeometry(0.25, 0.88, 4, 8);          // 1.38 tall, centred
  const skirtGeo = new THREE.CylinderGeometry(0.27, 0.42, 0.9, 8);        // the draped cloth
  const headGeo = new THREE.SphereGeometry(0.21, 8, 6);
  const fBody = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  const fSkirt = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  const fHead = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  fBody.setUsage(THREE.DynamicDrawUsage); fSkirt.setUsage(THREE.DynamicDrawUsage);
  fHead.setUsage(THREE.DynamicDrawUsage);
  bodyGeo.setAttribute('aFade', fBody); skirtGeo.setAttribute('aFade', fSkirt);
  headGeo.setAttribute('aFade', fHead);

  const bodyMat = fading(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const skirtMat = fading(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const headMat = fading(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, N);
  const skirts = new THREE.InstancedMesh(skirtGeo, skirtMat, N);
  const heads = new THREE.InstancedMesh(headGeo, headMat, N);
  for (const m of [bodies, skirts, heads]){
    m.frustumCulled = false;
    m.castShadow = !phone; m.receiveShadow = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
  }
  walkers.forEach((w, i) => {
    COL.set(w.cloth);
    bodies.setColorAt(i, COL);
    skirts.setColorAt(i, COL);
    COL.set(w.skin);
    heads.setColorAt(i, COL);
    MA.makeScale(0, 0, 0);
    bodies.setMatrixAt(i, MA); skirts.setMatrixAt(i, MA); heads.setMatrixAt(i, MA);
  });
  for (const m of [bodies, skirts, heads]) m.instanceColor.needsUpdate = true;

  /* put figure i on the ground at x, z, turned by yaw, with the fade a */
  function setFigure(i, x, y, z, yaw, size, a){
    if (a <= 0.002){
      MA.makeScale(0, 0, 0);
      bodies.setMatrixAt(i, MA); skirts.setMatrixAt(i, MA); heads.setMatrixAt(i, MA);
      fBody.array[i] = 0; fSkirt.array[i] = 0; fHead.array[i] = 0;
      return;
    }
    QA.setFromAxisAngle(Y_UP, yaw);
    SC.set(size, size, size);
    PA.set(x, y + 0.69 * size, z);
    MA.compose(PA, QA, SC); bodies.setMatrixAt(i, MA);
    PA.set(x, y + 0.43 * size, z);
    MA.compose(PA, QA, SC); skirts.setMatrixAt(i, MA);
    PA.set(x, y + 1.53 * size, z);
    MA.compose(PA, QA, SC); heads.setMatrixAt(i, MA);
    fBody.array[i] = a; fSkirt.array[i] = a; fHead.array[i] = a;
  }

  /* ---------- bullock carts and the elephant on the main street ---------- */
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 10);
  const sphG = new THREE.SphereGeometry(1, 10, 8);
  const capG = new THREE.CapsuleGeometry(1, 1, 3, 8);
  const coneG = new THREE.ConeGeometry(1, 1, 8);

  function cartGroup(){
    const g = new THREE.Group();
    const wood = [], cloth = [], ox = [], horn = [], skin = [];
    /* the cart: bed, shafts, two solid wheels */
    wood.push(xf(boxG, 0, 1.0, 0, 0, 0, 0, 2.6, 0.22, 1.45));
    wood.push(xf(boxG, 0.99, 0.98, 0.38, 0, 0, 0, 1.9, 0.1, 0.08));
    wood.push(xf(boxG, 0.99, 0.98, -0.38, 0, 0, 0, 1.9, 0.1, 0.08));
    wood.push(xf(cylG, 0, 0.55, 0.86, Math.PI / 2, 0, 0, 0.55, 0.14, 0.55));
    wood.push(xf(cylG, 0, 0.55, -0.86, Math.PI / 2, 0, 0, 0.55, 0.14, 0.55));
    /* the load under its cloth, and the cartman on the front */
    cloth.push(xf(boxG, -0.12, 1.42, 0, 0, 0, 0, 1.9, 0.66, 1.3));
    cloth.push(xf(boxG, 0.75, 1.76, 0, 0, 0, 0, 0.5, 0.08, 1.36));
    cloth.push(xf(capG, 0.95, 1.5, 0, 0, 0, 0, 0.25, 0.32, 0.25));
    skin.push(xf(sphG, 0.95, 2.05, 0, 0, 0, 0, 0.2, 0.21, 0.2));
    /* two bullocks in the yoke */
    for (const s of [-1, 1]){
      const z = s * 0.42;
      ox.push(xf(capG, 3.45, 1.02, z, 0, 0, Math.PI / 2, 0.26, 0.62, 0.28));
      ox.push(xf(sphG, 4.18, 1.02, z, 0, 0, 0, 0.22, 0.22, 0.2));
      ox.push(xf(sphG, 3.2, 1.28, z, 0, 0, 0, 0.26, 0.26, 0.24));
      for (const lx of [3.05, 3.85]) for (const lz of [-0.13, 0.13])
        ox.push(xf(cylG, lx, 0.28, z + lz, 0, 0, 0, 0.06, 0.56, 0.06));
      horn.push(xf(coneG, 4.3, 1.12, z + s * 0.12, 0, 0, -0.9, 0.035, 0.3, 0.035));
      horn.push(xf(coneG, 4.3, 1.12, z - s * 0.12, 0, 0, -0.9, 0.035, 0.3, 0.035));
    }
    const parts = [
      [wood, 0x6a4322], [cloth, 0xd9a04a], [ox, 0x7a6248], [horn, 0xd8cfb4], [skin, 0x8a5a3a]
    ];
    const mats = [];
    for (const [list, colour] of parts){
      const m = new THREE.MeshLambertMaterial({ color: colour, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(mergeGeometries(list), m);
      mesh.castShadow = !phone; mesh.receiveShadow = false;
      g.add(mesh); mats.push(m);
    }
    return { g, mats };
  }

  const carts = [];
  for (let i = 0; i < CROWD.carts; i++){
    const cg = cartGroup();
    scene.add(cg.g);
    const zLen = 166, z0 = -88;
    carts.push({ ...cg, z0, zLen, s: (i / CROWD.carts) * 2 * zLen + R(0, 40), ph: R(0, 6.28) });
  }

  /* the elephant: one, slowly along the main street */
  function elephantGroup(){
    const g = new THREE.Group();
    const grey = [], ivory = [], cloth = [];
    grey.push(xf(sphG, 0, 1.95, 0, 0, 0, 0, 1.75, 1.35, 1.05));           // body
    grey.push(xf(sphG, 1.5, 2.1, 0, 0, 0, 0, 0.7, 0.78, 0.62));           // head
    for (const s of [-1, 1])
      grey.push(xf(sphG, 1.3, 2.05, s * 0.68, s * 0.2, 0, 0, 0.14, 0.72, 0.5));   // ears
    for (const lx of [-1.0, 1.05]) for (const lz of [-0.62, 0.62])
      grey.push(xf(cylG, lx, 0.72, lz, 0, 0, 0, 0.3, 1.45, 0.3));          // legs
    grey.push(xf(cylG, -1.75, 1.5, 0, 0, 0, 0.45, 0.07, 0.9, 0.07));       // tail
    grey.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.0, 1.95, 0), new THREE.Vector3(2.45, 1.4, 0.05),
      new THREE.Vector3(2.5, 0.75, 0), new THREE.Vector3(2.3, 0.3, 0)]), 8, 0.2, 6, false));
    for (const s of [-1, 1])
      ivory.push(xf(coneG, 2.25, 1.6, s * 0.3, 0, 0, -1.25, 0.07, 0.75, 0.07));   // tusks
    cloth.push(xf(boxG, -0.2, 3.16, 0, 0, 0, 0, 2.1, 0.12, 1.7));           // a cloth on the back
    const parts = [[grey, 0x77706a], [ivory, 0xe0d8c0], [cloth, 0xc8842c]];
    const mats = [];
    for (const [list, colour] of parts){
      const m = new THREE.MeshLambertMaterial({ color: colour, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(mergeGeometries(list), m);
      mesh.castShadow = !phone; mesh.receiveShadow = false;
      g.add(mesh); mats.push(m);
    }
    return { g, mats };
  }
  const ele = elephantGroup();
  scene.add(ele.g);
  const ELE = { z0: -86, zLen: 162, s: 60 };

  /* ping-pong along the street: d metres in from z0, dir 1 south, -1 north */
  function along(z0, zLen, s, out){
    let u = ((s % (2 * zLen)) + 2 * zLen) % (2 * zLen);
    let dir = 1;
    if (u > zLen){ u = 2 * zLen - u; dir = -1; }
    out.z = z0 + u; out.dir = dir;
    out.yaw = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    return out;
  }
  const AL = { z: 0, dir: 1, yaw: 0 };

  /* ---------- the watchman and his torch, for the late night ---------- */
  const watch = new THREE.Group();
  scene.add(watch);
  const wMats = [];
  function wMat(colour){
    const m = new THREE.MeshLambertMaterial({ color: colour, transparent: true, opacity: 0 });
    wMats.push(m); return m;
  }
  const wCloak = wMat(0x3b3c56), wSkin = wMat(0x7a5036), wWood = wMat(0x4a2e18);
  function wPart(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz){
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx !== undefined) m.scale.set(sx, sy, sz);
    watch.add(m); return m;
  }
  wPart(new THREE.CapsuleGeometry(0.26, 0.86, 4, 8), wCloak, 0, 0.74, 0);
  wPart(new THREE.CylinderGeometry(0.3, 0.44, 0.9, 8), wCloak, 0, 0.46, 0);
  wPart(new THREE.SphereGeometry(0.22, 8, 6), wSkin, 0, 1.62, 0);
  wPart(new THREE.SphereGeometry(0.24, 8, 6), wCloak, 0, 1.72, 0, 0, 0, 0, 1, 0.75, 1);   // a turban
  wPart(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 6), wWood, 0.34, 1.42, 0.12, 0, 0, -0.32);
  const torchMat = new THREE.SpriteMaterial({
    map: glowTex('rgba(255,214,140,0.95)', 'rgba(255,140,50,0.42)'),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
  const torch = new THREE.Sprite(torchMat);
  torch.position.set(0.47, 1.93, 0.12);
  torch.scale.setScalar(1.3);
  watch.add(torch);
  const torchLight = new THREE.PointLight(0xffb060, 0, 15, 2);
  torchLight.position.set(0.52, 2.05, 0.12);
  watch.add(torchLight);

  /* ---------- birds circling at dawn and dusk ---------- */
  const birdGeo = (() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0, 0, -0.1, -0.92, 0.34, 0.32, -0.34, 0.02, 0.12,
      0, 0, -0.1, 0.92, 0.34, 0.32, 0.34, 0.02, 0.12
    ]), 3));
    g.computeVertexNormals();
    return g;
  })();
  const NBIRD = phone ? Math.round(CROWD.birds / 2) : CROWD.birds;
  const fBird = new THREE.InstancedBufferAttribute(new Float32Array(NBIRD), 1);
  fBird.setUsage(THREE.DynamicDrawUsage);
  birdGeo.setAttribute('aFade', fBird);
  const birdMat = fading(new THREE.MeshBasicMaterial({ color: 0x2a2532, side: THREE.DoubleSide }));
  const birds = new THREE.InstancedMesh(birdGeo, birdMat, NBIRD);
  birds.frustumCulled = false;
  scene.add(birds);
  const flock = [];
  for (let i = 0; i < NBIRD; i++){
    flock.push({
      cx: R(-22, 34), cz: R(-30, 44), r: R(16, 42), h: R(26, 48),
      w: R(0.13, 0.24) * (rnd() < 0.5 ? -1 : 1), a: R(0, 6.28), ph: R(0, 6.28), size: R(1.1, 1.6)
    });
  }

  /* ---------- the hour of the city ---------- */
  let lastT = 0;
  ctx.onTick.push(c => {
    if (!c.cyc) return;
    const t = c.time / 1000;
    const dt = clamp(t - lastT, 0, 0.1);
    lastT = t;
    const lv = levels(c);

    /* the walkers and the bathers */
    for (let i = 0; i < N; i++){
      const w = walkers[i];
      if (!w.bather){
        const rt = routes[w.r];
        w.s += w.sp * dt;
        const a = clamp01((lv.crowd - w.thr) / CROWD.fade);
        if (a <= 0.002){ setFigure(i, 0, 0, 0, 0, 1, 0); continue; }
        const p = sample(rt, w.s, w.off);
        const bob = Math.abs(Math.sin(t * w.fr + w.ph)) * CROWD.bob * (w.sp / 0.9);
        setFigure(i, p.x, rt.gy + bob, p.z, p.yaw, w.size, a);
      } else {
        const a = clamp01((lv.bather - w.thr) / 0.12);
        if (a <= 0.002){ setFigure(i, 0, 0, 0, 0, 1, 0); continue; }
        const sway = Math.sin(t * 0.5 + w.ph) * 0.035;
        const bob = Math.max(0, Math.sin(t * 0.8 + w.ph)) * (w.inWater ? 0.05 : 0.012);
        setFigure(i, w.x + sway, w.y + bob, w.z, Math.PI * 0.5, w.size, a);
      }
    }
    bodies.instanceMatrix.needsUpdate = true;
    skirts.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    fBody.needsUpdate = true; fSkirt.needsUpdate = true; fHead.needsUpdate = true;

    /* the carts: slowly along the main street, by day */
    const vehicle = clamp01((lv.crowd - 0.18) / 0.22);
    for (const ct of carts){
      ct.s += CROWD.cartSpeed * dt;
      along(ct.z0, ct.zLen, ct.s, AL);
      ct.g.position.set(3.9, gy + Math.abs(Math.sin(t * 2.3 + ct.ph)) * 0.025, AL.z);
      ct.g.rotation.y = AL.yaw + Math.sin(t * 0.7 + ct.ph) * 0.04;
      for (const m of ct.mats) m.opacity = vehicle;
      ct.g.visible = vehicle > 0.004;
    }

    /* the elephant, one, slowly along the main street */
    ELE.s += CROWD.elephantSpeed * dt;
    along(ELE.z0, ELE.zLen, ELE.s, AL);
    ele.g.position.set(10.4, gy + Math.abs(Math.sin(t * 2.0)) * 0.03, AL.z);
    ele.g.rotation.y = AL.yaw + Math.sin(t * 0.9) * 0.045;
    for (const m of ele.mats) m.opacity = vehicle;
    ele.g.visible = vehicle > 0.004;

    /* the watchman with his torch: out once the streets have emptied at night */
    const watchAmt = c.isDay ? 0 : clamp01((0.1 - lv.crowd) / 0.05);
    watch.visible = watchAmt > 0.004;
    if (watch.visible){
      ws += CROWD.watchSpeed * dt;
      const W = watchRoute;
      const u = ((ws % (2 * W.len)) + 2 * W.len) % (2 * W.len);
      const dir = u > W.len ? -1 : 1;
      const d = dir > 0 ? u : 2 * W.len - u;
      watch.position.set(W.x1 + (W.x2 - W.x1) * (d / W.len), W.y + Math.abs(Math.sin(t * 3.1)) * 0.03, W.z1 + (W.z2 - W.z1) * (d / W.len));
      watch.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const m of wMats) m.opacity = watchAmt;
      const fl = 0.82 + 0.2 * Math.sin(t * 9.1) + 0.1 * Math.sin(t * 15.7);
      torchMat.opacity = watchAmt * 0.95;
      torch.scale.setScalar(1.3 * fl * (0.4 + 0.6 * watchAmt));
      torchLight.intensity = 26 * watchAmt * fl;
    }

    /* the birds: circling at dawn and dusk */
    const ba = lv.birds;
    let anyBird = false;
    for (let i = 0; i < NBIRD; i++){
      const b = flock[i];
      if (ba <= 0.01){ MA.makeScale(0, 0, 0); birds.setMatrixAt(i, MA); fBird.array[i] = 0; continue; }
      anyBird = true;
      const ang = b.a + t * b.w;
      const x = b.cx + Math.cos(ang) * b.r, z = b.cz + Math.sin(ang) * b.r;
      const y = b.h + Math.sin(t * 0.5 + b.ph) * 1.6;
      const fx = -Math.sin(ang) * b.w, fz = Math.cos(ang) * b.w;     // the way the bird flies
      QA.setFromAxisAngle(Y_UP, Math.atan2(-fx, -fz));
      const flap = 0.4 + 0.6 * Math.abs(Math.sin(t * 7.2 + b.ph));
      SC.set(b.size, b.size * flap, b.size);
      PA.set(x, y, z);
      MA.compose(PA, QA, SC);
      birds.setMatrixAt(i, MA);
      fBird.array[i] = clamp01(ba / 0.25);
    }
    birds.instanceMatrix.needsUpdate = true;
    fBird.needsUpdate = true;
    birds.visible = anyBird;
  });
}
