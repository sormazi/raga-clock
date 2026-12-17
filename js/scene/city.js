/* ============================================================
   RAGA CLOCK — the city of Pataliputra
   Mauryan town on the bank of the Saraswati, built from Three.js
   geometry with textures painted on canvas: a timber palisade with
   square gate towers, plastered brick houses and halls with
   overhanging balconies and barrel-vaulted roofs whose gable ends
   carry the horseshoe chaitya arch, a bazaar street of cloth
   awnings and stalls, a plaza with a polished Mauryan pillar and
   its chakra, a carved torana at the river steps, and trees.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, rng, courtTex } from './util.js';

/* the plan, in metres. x runs west (−, the river) to east (+); z north (−) to south (+) */
export const PLAN = {
  gnd: 2.2,                       // the city ground stands this high above the water
  riverEdge: -52,                  // where the ghat steps meet the river
  bank: -44,                       // the top of the ghat steps
  walls: { x0: -42, x1: 110, z0: -102, z1: 86, h: 4.6 },
  bazaar: { x0: 0, x1: 14, z0: -98, z1: 86 },      // the main bazaar street, north to south
  lanes: [
    { x0: 12, x1: 110, z0: 54, z1: 63 },
    { x0: 72, x1: 82, z0: -98, z1: 86 }
  ],
  ghatPath: { x0: -44, x1: 14, z0: 4, z1: 20 },       // the way down to the river
  shrine: { x0: -44, x1: -25, z0: 27, z1: 47 },
  plaza: { x: 38, z: 34, r: 12 },
  torana: { x: -42, z: 12, half: 6.4 },
  shrineSite: { x: -49.9, z: 26 },   // the shrine of Saraswati, on the landing at the water's edge
  ghat: { x0: -52, x1: -44, z0: -74, z1: 78 }
};

const rnd = rng(20260117);
const R = (a, b) => a + (b - a) * rnd();
const pick = arr => arr[Math.floor(rnd() * arr.length)];

function inst(geo, mat, n, cast, recv){
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  m.count = n;
  m.frustumCulled = false;
  m.castShadow = !!cast;
  m.receiveShadow = !!recv;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return m;
}
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const X_AXIS = new THREE.Vector3(1, 0, 0);
function put(mesh, i, x, y, z, sx, sy, sz, rotY, rotAxis, rotAng){
  if (rotAxis) Q0.setFromAxisAngle(rotAxis, rotAng || 0);
  else Q0.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rotY || 0);
  V3.set(x, y, z); S3.set(sx, sy, sz);
  M4.compose(V3, Q0, S3);
  mesh.setMatrixAt(i, M4);
}

/* the horseshoe chaitya arch, as a 2D shape to extrude for the gable ends */
function chaityaShape(){
  const s = new THREE.Shape();
  const w = 0.5, h = 0.42;
  s.moveTo(-w, 0);
  s.lineTo(-w, h * 0.5);
  s.quadraticCurveTo(-w * 1.08, -h * 0.24, 0, -h * 0.36);   // the ogee sweeps out and in
  s.quadraticCurveTo(w * 1.08, -h * 0.24, w, h * 0.5);
  s.lineTo(w, 0);
  s.closePath();
  return s;
}

function buildGeometry(){
  const g = {};
  g.box = new THREE.BoxGeometry(1, 1, 1);
  g.boxUp = new THREE.BoxGeometry(1, 1, 1); g.boxUp.translate(0, 0.5, 0);

  /* barrel vault: a half cylinder with its ridge along z, crown up */
  g.vault = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, Math.PI / 2, Math.PI);
  g.vault.rotateX(Math.PI / 2);

  /* chaitya gable, extruded */
  g.gable = new THREE.ExtrudeGeometry(chaityaShape(), { depth: 1, bevelEnabled: false, curveSegments: 6 });
  g.gable.translate(0, 0, -0.5);

  /* the Mauryan pillar: a polished shaft, a bell capital and the chakra on top */
  const pts = [];
  const col = [[1.05, 0], [1.06, 0.16], [1.0, 3.6], [0.92, 7.2], [0.84, 10.2], [0.8, 11.4],
               [0.86, 11.62], [1.26, 12.1], [1.5, 12.6], [1.36, 13.0], [0.92, 13.15], [0.86, 13.3]];
  col.forEach(p => pts.push(new THREE.Vector2(p[0], p[1])));
  g.pillarShaft = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x, p.y)), 24);
  g.pillarShaft.computeVertexNormals();

  g.abacus = new THREE.BoxGeometry(2.5, 0.34, 2.5);
  g.chakraRim = new THREE.TorusGeometry(1.28, 0.17, 8, 28);
  g.chakraSpoke = new THREE.BoxGeometry(1.16, 0.13, 0.12);
  g.chakraHub = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12);
  g.chakraHub.rotateX(Math.PI / 2);

  g.disc = new THREE.CylinderGeometry(1, 1, 1, 48);
  g.post = mergeGeometries([
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.ConeGeometry(0.72, 0.5, 4, 1).rotateY(Math.PI / 4).translate(0, 1.25, 0)
  ], false);

  g.treeTunk = new THREE.CylinderGeometry(0.2, 0.3, 1, 6);
  g.treeTunk.translate(0, 0.5, 0);
  g.canopy = new THREE.IcosahedronGeometry(1, 1);

  g.lampPost = new THREE.CylinderGeometry(0.08, 0.13, 1, 6); g.lampPost.translate(0, 0.5, 0);
  g.lampHead = new THREE.CylinderGeometry(0.34, 0.2, 0.4, 8);

  g.petals = courtTex ? new THREE.PlaneGeometry(1, 1) : new THREE.PlaneGeometry(1, 1); g.petals.rotateX(-Math.PI / 2);
  return g;
}

/* ---------------- where a building may stand ---------------- */
/* The sight line from the camera (VIEW.pos in scene.js) down to the shrine at
   the water's edge. Nothing tall may stand in it, so the shrine, the ghat and
   the river stay in view. Toward the camera, metres along the line. */
const SIGHT = { dx: 0.66, dz: 0.75, len: 52, half: 4.6, spread: 0.04 };
function inSight(x, z, w, d){
  const X = PLAN.shrineSite.x, Z = PLAN.shrineSite.z;
  const px = x - X, pz = z - Z;
  const s = px * SIGHT.dx + pz * SIGHT.dz;
  if (s < -10 || s > SIGHT.len) return false;
  const l = Math.abs(-px * SIGHT.dz + pz * SIGHT.dx);
  return l - Math.max(w, d) / 2 < SIGHT.half + Math.max(0, s) * SIGHT.spread;
}

function blocked(x, z, w, d){
  const P = PLAN;
  if (inSight(x, z, w, d)) return true;
  const R_ = [...P.lanes, P.ghatPath, P.bazaar, P.shrine];
  for (const r of R_){
    if (x + w / 2 > r.x0 - 0.9 && x - w / 2 < r.x1 + 0.9 &&
        z + d / 2 > r.z0 - 0.9 && z - d / 2 < r.z1 + 0.9) return true;
  }
  if (Math.hypot(x - P.plaza.x, z - P.plaza.z) < P.plaza.r + Math.max(w, d) / 2 + 0.6) return true;
  const W = P.walls;
  if (x - w / 2 < W.x0 + 1.4 || x + w / 2 > W.x1 - 1.4 ||
      z - d / 2 < W.z0 + 1.4 || z + d / 2 > W.z1 - 1.4) return true;
  return false;
}

function overlaps(x, z, w, d, placed){
  for (let i = 0; i < placed.length; i++){
    const p = placed[i];
    if (Math.abs(x - p.x) < (w + p.w) / 2 + 0.55 && Math.abs(z - p.z) < (d + p.d) / 2 + 0.55) return true;
  }
  return false;
}

/* ---------------- the city ---------------- */
export function buildCity(ctx){
  const { scene, phone } = ctx;
  const mats = materials();
  const G = buildGeometry();
  const P = PLAN;
  const gy = P.gnd;

  const group = new THREE.Group();
  group.name = 'pataliputra';
  scene.add(group);

  /* ---------- the ground and the river court ---------- */
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(P.walls.x1 - P.bank, gy + 2.4, P.walls.z1 - P.walls.z0 + 8),
    new THREE.MeshLambertMaterial({ map: courtTex('#b48d5c', '#8a6a42', 41) }));
  ground.position.set((P.walls.x1 + P.bank) / 2, (gy - 2.4) / 2, (P.walls.z0 + P.walls.z1) / 2);
  ground.receiveShadow = true;
  group.add(ground);

  /* the far bank, low and hazy across the water: the rest of the city */
  const farMat = new THREE.MeshLambertMaterial({ color: '#6e5c4c' });
  const far = inst(G.boxUp, farMat, phone ? 22 : 44, false, false);
  for (let i = 0; i < far.count; i++){
    const z = -150 + i * (300 / far.count) + R(-4, 4);
    const w = R(7, 15), d = R(7, 12), h = R(3.5, 9.5) + (i % 7 === 0 ? 5 : 0);
    put(far, i, R(-186, -156), 0.4, z, w, h, d);
  }
  const farBank = new THREE.Mesh(new THREE.BoxGeometry(40, 2.4, 360), farMat);
  farBank.position.set(-170, -0.8, 0);
  group.add(farBank);
  far.instanceMatrix.needsUpdate = true;
  group.add(far);

  /* ---------- the timber palisade and its square gate towers ---------- */
  const W = P.walls;
  const wallsGroup = new THREE.Group();
  group.add(wallsGroup);
  {
    const T = 0.7, Hh = W.h;
    const segs = [
      [W.x0, W.z0, W.x1, W.z0], [W.x1, W.z0, W.x1, W.z1], [W.x0, W.z1, W.x1, W.z1],
      [W.x0, P.ghat.z0, W.x0, W.z0], [W.x0, W.z1, W.x0, P.ghat.z1]
    ];
    const posts = [];
    segs.forEach(s => {
      const dx = s[2] - s[0], dz = s[3] - s[1];
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(T, Hh, len), mats.timber);
      wall.position.set((s[0] + s[2]) / 2, gy + Hh / 2, (s[1] + s[3]) / 2);
      wall.rotation.y = ang;
      wall.castShadow = !phone; wall.receiveShadow = true;
      wallsGroup.add(wall);
      const n = Math.floor(len / 1.15);
      for (let k = 0; k <= n; k++){
        const f = k / n;
        posts.push([s[0] + dx * f, s[1] + dz * f]);
      }
    });
    const postMesh = inst(G.post, mats.timber, phone ? Math.floor(posts.length / 2) : posts.length, !phone, true);
    let pi = 0;
    for (let i = 0; i < posts.length; i++){
      if (phone && i % 2) continue;
      put(postMesh, pi++, posts[i][0], gy + Hh - 0.1, posts[i][1], 0.34, (Hh + 1.1), 0.34);
    }
    postMesh.instanceMatrix.needsUpdate = true;
    wallsGroup.add(postMesh);
    /* a rail along the top inside of the palisade */
    segs.forEach(s => {
      const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, len), mats.timberDark);
      rail.position.set((s[0] + s[2]) / 2, gy + Hh - 0.5, (s[1] + s[3]) / 2);
      rail.rotation.y = Math.atan2(dx, dz);
      wallsGroup.add(rail);
    });

    /* square gate towers: corners, the west gate and the east gate */
    const towers = [
      [W.x0, W.z0], [W.x1, W.z0], [W.x0, W.z1], [W.x1, W.z1],
      [W.x0, P.ghat.z0 - 3.4], [W.x0, P.ghat.z1 + 3.4], [W.x1, 34],
      [(W.x0 + W.x1) / 2, W.z0], [(W.x0 + W.x1) / 2, W.z1], [W.x1, -34]
    ];
    const tw = 4.6, th = 8.4;
    const towerMat = new THREE.MeshLambertMaterial({ map: mats.brick.map, color: '#c9a06a' });
    const towerBody = inst(G.boxUp, mats.brick, towers.length, !phone, true);
    const towerTop = inst(G.boxUp, mats.timberDark, towers.length, false, false);
    const merlons = [];
    towers.forEach((t, i) => {
      put(towerBody, i, t[0], gy, t[1], tw, th, tw);
      put(towerTop, i, t[0], gy + th, t[1], tw + 0.5, 0.5, tw + 0.5);
      for (let m = 0; m < 4; m++){
        const f = (m + 0.5) / 4 - 0.5;
        merlons.push([t[0] + f * tw, t[1] - tw / 2], [t[0] + f * tw, t[1] + tw / 2],
                     [t[0] - tw / 2, t[1] + f * tw], [t[0] + tw / 2, t[1] + f * tw]);
      }
    });
    towerBody.instanceMatrix.needsUpdate = true;
    towerTop.instanceMatrix.needsUpdate = true;
    group.add(towerBody, towerTop);
    const merlonMesh = inst(G.boxUp, mats.timberDark, phone ? Math.ceil(merlons.length / 2) : merlons.length, false, false);
    let mi = 0;
    for (let i = 0; i < merlons.length; i++){
      if (phone && i % 2) continue;
      put(merlonMesh, mi++, merlons[i][0], gy + th + 0.5, merlons[i][1], 0.62, 0.62, 0.62);
    }
    merlonMesh.instanceMatrix.needsUpdate = true;
    group.add(merlonMesh);
  }

  /* ---------- the houses and halls ---------- */
  const placed = [];
  const walls = [[], [], [], [], [], []];          // plaster ×4, brick ×2
  const vaults = [];                               // [x, y, z, halfW, rise, len]
  const halls = [];
  const balconies = [];
  const finials = [];
  const windows = [];
  const slabs = [];

  const target = phone ? 58 : 112;
  let tries = 0;
  while (placed.length < target && tries < 9000){
    tries++;
    const kind = rnd();
    let w, d, storeys;
    if (kind < 0.62){ w = R(7, 11.5); d = R(7, 11.5); storeys = 2 + Math.floor(rnd() * 3); }
    else if (kind < 0.86){ w = R(10, 15); d = R(8, 13); storeys = 1 + Math.floor(rnd() * 2); }
    else { w = R(5, 6.6); d = R(5, 6.6); storeys = 3 + Math.floor(rnd() * 2); }
    const x = R(P.walls.x0 + 3, P.walls.x1 - 3), z = R(P.walls.z0 + 3, P.walls.z1 - 3);
    if (blocked(x, z, w, d) || overlaps(x, z, w, d, placed)) continue;

    const h = storeys * 2.75 + 0.3;
    const roofKind = kind < 0.38 ? 'vault' : kind < 0.62 ? 'vault' : kind < 0.86 ? 'flat' : 'vault';
    const long = Math.max(w, d), shortLen = Math.min(w, d);
    placed.push({ x, z, w, d });

    const bucket = Math.floor(rnd() * 6);
    walls[bucket].push([x, z, w, h, d]);

    if (roofKind === 'vault'){
      const along = w >= d ? 'x' : 'z';
      const rise = R(1.5, 2.4);
      if (along === 'z'){
        vaults.push({ x, y: gy + h, z, r: w / 2, rise, len: d, swap: 0 });
        halls.push({ x: x - w / 2, x2: x + w / 2, z, gy: gy + h, w, rise });
      } else {
        vaults.push({ x, y: gy + h, z, r: d / 2, rise, len: w, swap: Math.PI / 2 });
        halls.push({ x, x2: null, z, z0: z - d / 2, z1: z + d / 2, gy: gy + h, d, rise });
      }
    } else {
      slabs.push([x, gy + h + 0.28, z, w + 0.5, 0.56, d + 0.5]);
      for (let k = 0; k < 2; k++){
        const fx = x + (k ? 1 : -1) * (w / 2 - 0.4);
        finials.push([fx, gy + h + 0.56, z + (k ? 1 : -1) * (d / 2 - 0.4)]);
      }
    }

    /* balconies overhanging the lanes, and windows looking onto them */
    const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let faces = 0;
    for (let s = 0; s < 4 && faces < 2; s++){
      const sx = sides[s][0], sz = sides[s][1];
      const fx = x + sx * (w / 2), fz = z + sz * (d / 2);
      if (nearStreet(fx, fz, 1.3, sx, sz)){
        faces++;
        const span = sx ? d : w;
        const bw = Math.min(span * 0.7, 6.4);
        const by = gy + storeys * 2.75 - 0.55;
        balconies.push({ x: x + sx * (w / 2 + 0.55), y: by, z: z + sz * (d / 2 + 0.55), bw, bd: 1.1, sx, sz });
        for (let f = 0; f < storeys; f++){
          const wy = gy + 1.55 + f * 2.75;
          if (f === storeys - 1 && roofKind !== 'flat') continue;
          const n = Math.max(1, Math.round(span / 3.4));
          for (let k = 0; k < n; k++){
            const off = (k - (n - 1) / 2) * (span / n) * 0.82;
            windows.push([x + sx * (w / 2 + 0.03) + (sx ? 0 : off),
                           wy,
                           z + sz * (d / 2 + 0.03) + (sz ? 0 : off), sx, sz]);
          }
        }
      }
    }
  }

  /* walls: one InstancedMesh for each stone colour */
  walls.forEach((list, bi) => {
    if (!list.length) return;
    const mesh = inst(G.boxUp, mats.plaster[bi % 4], list.length, !phone, true);
    list.forEach((b, i) => {
      put(mesh, i, b[0], gy, b[1], b[2], b[3], b[4]);
      const c = (0.86 + rnd() * 0.2);
      mesh.setColorAt(i, new THREE.Color(c, c * 0.97, c * 0.93));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
  });

  /* barrel vaulted roofs with their chaitya gables */
  if (vaults.length){
    const vm = inst(G.vault, mats.roofThatch, vaults.length, !phone, false);
    vaults.forEach((v, i) => {
      put(vm, i, v.x, v.y, v.z, v.r, v.rise, v.len, v.swap);
      const c = 0.86 + rnd() * 0.2;
      vm.setColorAt(i, new THREE.Color(c, c, c * 0.96));
      finials.push([v.x - (v.swap ? v.len / 2 : 0), v.y + v.rise, v.z - (v.swap ? 0 : v.len / 2)]);
      finials.push([v.x + (v.swap ? v.len / 2 : 0), v.y + v.rise, v.z + (v.swap ? 0 : v.len / 2)]);
    });
    vm.instanceMatrix.needsUpdate = true;
    if (vm.instanceColor) vm.instanceColor.needsUpdate = true;
    group.add(vm);

    const gm = inst(G.gable, mats.brickOchre, vaults.length * 2, !phone, false);
    vaults.forEach((v, i) => {
      /* the gable ends face along the ridge */
      for (let k = 0; k < 2; k++){
        const off = (k ? 1 : -1) * (v.len / 2);
        const gx = v.x + (v.swap ? off : 0), gz = v.z + (v.swap ? 0 : off);
        put(gm, i * 2 + k, gx, v.y, gz, v.r * 2, v.rise, 0.5, v.swap);
      }
    });
    gm.instanceMatrix.needsUpdate = true;
    group.add(gm);
  }
  if (slabs.length){
    const sm = inst(G.boxUp, mats.plasterOchre, slabs.length, false, true);
    slabs.forEach((s, i) => put(sm, i, s[0], s[1], s[2], s[3], s[4], s[5]));
    sm.instanceMatrix.needsUpdate = true;
    group.add(sm);
  }

  /* the timber of the balconies and their rails */
  if (balconies.length){
    const bm = inst(G.box, mats.timber, balconies.length, !phone, false);
    const rm = inst(G.box, mats.timberDark, balconies.length * 2, false, false);
    balconies.forEach((b, i) => {
      const sx = b.sx, sz = b.sz;
      put(bm, i, b.x, b.y, b.z, sx ? b.bd : b.bw, 0.22, sz ? b.bd : b.bw, 0);
      put(rm, i * 2, b.x, b.y + 0.62, b.z, sx ? 0.14 : b.bw, 0.2, sz ? 0.14 : b.bw, 0);
      put(rm, i * 2 + 1, b.x + sx * 0.5, b.y + 0.62, b.z + sz * 0.5, sx ? 0.1 : b.bw, 0.5, sz ? 0.1 : b.bw, 0);
    });
    bm.instanceMatrix.needsUpdate = true; rm.instanceMatrix.needsUpdate = true;
    group.add(bm, rm);
  }

  /* the windows and lamps: a warm emissive thing the sky lights at dusk */
  if (windows.length){
    const wm = new THREE.MeshBasicMaterial({ color: '#ffb347' });
    const mesh = inst(G.box, wm, windows.length, false, false);
    windows.forEach((w, i) => {
      const sx = w[3], sz = w[4];
      put(mesh, i, w[0] + sx * 0.02, w[1], w[2] + sz * 0.02, sx ? 0.12 : 1.15, 1.55, sz ? 0.12 : 1.15, 0);
    });
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    ctx.lampWindow = wm;
    (ctx.lampMats || (ctx.lampMats = [])).push(wm);
  }

  if (finials.length){
    const gf = inst(new THREE.ConeGeometry(0.16, 0.7, 4), mats.sandstone, finials.length, false, false);
    finials.forEach((f, i) => put(gf, i, f[0], f[1], f[2], 1, 1, 1, Math.PI / 4));
    gf.instanceMatrix.needsUpdate = true;
    group.add(gf);
  }

  /* ---------- the bazaar street: cloth awnings and stalls ---------- */
  bazaar(group, G, mats, gy, phone, ctx);
  /* ---------- the plaza and the Mauryan pillar ---------- */
  plaza(group, G, mats, gy, phone);
  /* ---------- the torana gateway at the river steps ---------- */
  torana(group, G, mats, gy);
  /* ---------- the ghat steps down to the river ---------- */
  ghat(group, G, mats, gy, phone);
  /* ---------- trees ---------- */
  trees(group, G, mats, gy, phone);

}

/* is (x,z) beside one of the streets, facing it: for balconies and windows */
function nearStreet(x, z, pad, sx, sz){
  const P = PLAN;
  const list = [P.bazaar, P.ghatPath, ...P.lanes];
  for (const r of list){
    if (x + pad > r.x0 && x - pad < r.x1 && z + pad > r.z0 && z - pad < r.z1) return true;
  }
  return false;
}

/* ---------------- the bazaar ---------------- */
function bazaar(group, G, mats, gy, phone, ctx){
  const P = PLAN, B = P.bazaar;
  const row = [];
  const z0 = B.z0 + 4, z1 = B.z1 - 4;
  const n = phone ? 9 : 16;
  const cloths = [mats.clothSaffron, mats.clothIndigo, mats.clothRed, mats.clothCream];
  for (let i = 0; i < n; i++){
    const z = z0 + (z1 - z0) * (i + 0.5) / n;
    for (const side of [-1, 1]){
      const x = side < 0 ? B.x0 - 0.6 : B.x1 + 0.6;
      row.push({ x, z, side });
    }
  }
  /* the awnings lean out over the street from posts at both sides */
  cloths.forEach((cm, ci) => {
    const mine = row.filter((_, i) => i % cloths.length === ci);
    if (!mine.length) return;
    const mesh = inst(G.box, cm, mine.length, !phone, false);
    const post = inst(G.lampPost, mats.timberDark, mine.length * 2, false, false);
    mine.forEach((a, i) => {
      const lean = -a.side * 0.42;              // tilt the cloth out over the street
      Q0.setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean);
      V3.set(a.x - a.side * 1.4, gy + 3.3, a.z);
      S3.set(2.9, 0.1, 3.4);
      M4.compose(V3, Q0, S3);
      mesh.setMatrixAt(i, M4);
      put(post, i * 2, a.x, gy, a.z - 1.5, 0.12, 3.2, 0.12);
      put(post, i * 2 + 1, a.x, gy, a.z + 1.5, 0.12, 3.2, 0.12);
    });
    mesh.instanceMatrix.needsUpdate = true;
    post.instanceMatrix.needsUpdate = true;
    group.add(mesh, post);
  });
  /* the stalls: low counters and their goods */
  const stalls = [];
  row.forEach((a, i) => {
    if (i % 3 === 0) return;
    stalls.push(a);
  });
  const bm = inst(G.boxUp, mats.timber, stalls.length, false, true);
  const gm = inst(G.box, [mats.clothSaffron, mats.plasterOchre, mats.clothCream][0], stalls.length, false, false);
  stalls.forEach((a, i) => {
    put(bm, i, a.x - a.side * 0.9, gy, a.z, 1.5, 0.9, 2.6);
    put(gm, i, a.x - a.side * 0.85, gy + 0.98, a.z, 0.5, 0.38, 1.0, rnd() * 3);
  });
  bm.instanceMatrix.needsUpdate = true;
  gm.instanceMatrix.needsUpdate = true;
  group.add(bm, gm);

  /* lamp posts along the bazaar, lit at night (the sky sets their light) */
  const lampPosts = [];
  for (let i = 0; i < (phone ? 4 : 8); i++){
    const z = z0 + (z1 - z0) * (i + 0.5) / (phone ? 4 : 8);
    for (const side of [-1, 1]){
      lampPosts.push([side < 0 ? B.x0 - 1.4 : B.x1 + 1.4, z]);
    }
  }
  const lp = inst(G.lampPost, mats.timber, lampPosts.length, false, false);
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffcf7a' });
  (g0 => { if (g0) g0.push(lampMat); })(ctx.lampMats || (ctx.lampMats = []));
  const lh = inst(G.lampHead, lampMat, lampPosts.length, false, false);
  lampPosts.forEach((p, i) => {
    put(lp, i, p[0], gy, p[1], 1, 3.5, 1);
    put(lh, i, p[0], gy + 3.75, p[1], 1, 1, 1);
  });
  lp.instanceMatrix.needsUpdate = true; lh.instanceMatrix.needsUpdate = true;
  group.add(lp, lh);
  group.userData.lamps = lh;
}

/* ---------------- the plaza and the Mauryan pillar ---------------- */
function plaza(group, G, mats, gy, phone){
  const P = PLAN, Z = P.plaza;
  const court = new THREE.Mesh(
    new THREE.CircleGeometry(Z.r, 48),
    new THREE.MeshLambertMaterial({ map: courtTex('#d3b282', '#a8875a', 51) }));
  court.rotation.x = -Math.PI / 2;
  court.position.set(Z.x, gy + 0.03, Z.z);
  court.receiveShadow = true;
  group.add(court);

  /* a low kerb of stone round the plaza */
  const kerb = new THREE.Mesh(new THREE.TorusGeometry(Z.r, 0.22, 6, 48), mats.stone);
  kerb.rotation.x = Math.PI / 2;
  kerb.position.set(Z.x, gy + 0.1, Z.z);
  group.add(kerb);

  /* the pillar: a polished sandstone column, a bell capital and the chakra */
  const pil = new THREE.Group();
  pil.position.set(Z.x, gy, Z.z);
  pil.scale.setScalar(1.42);
  const shaft = new THREE.Mesh(G.pillarShaft, mats.sandstone);
  shaft.castShadow = true; shaft.receiveShadow = true;
  pil.add(shaft);
  const abacus = new THREE.Mesh(G.abacus, mats.sandstone);
  abacus.position.y = 13.47;
  pil.add(abacus);
  const wheel = new THREE.Group();
  wheel.position.y = 15.4;
  wheel.add(new THREE.Mesh(G.chakraRim, mats.goldMat || sandstoneMat(mats)));
  wheel.add(new THREE.Mesh(G.chakraHub, sandstoneMat(mats)));
  for (let i = 0; i < 8; i++){
    const sp = new THREE.Mesh(G.chakraSpoke, sandstoneMat(mats));
    sp.rotation.z = i * Math.PI / 8;
    wheel.add(sp);
  }
  pil.add(wheel);
  group.add(pil);
  group.userData.pillarWheel = wheel;

  /* a low plinth under the pillar */
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.8, 8), mats.stoneDark);
  plinth.position.set(Z.x, gy + 0.4, Z.z);
  plinth.receiveShadow = true;
  group.add(plinth);
}
function sandstoneMat(mats){ return mats.sandstone; }

/* ---------------- the torana, the carved gateway ---------------- */
function torana(group, G, mats, gy){
  const T = PLAN.torana;
  const gate = new THREE.Group();
  gate.position.set(T.x, gy, T.z);
  group.add(gate);

  /* two posts, each with a plinth, a shaft and a capital */
  for (const side of [-1, 1]){
    const post = new THREE.Group();
    post.position.z = side * T.half;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mats.stone);
    plinth.position.y = 0.45;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.05, 6.4, 1.05), mats.sandstone);
    shaft.position.y = 0.9 + 3.2;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.3), mats.sandstone);
    band.position.y = 1.4;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 1.7), mats.stone);
    capital.position.y = 7.3;
    [plinth, shaft, band, capital].forEach(m => { m.castShadow = true; m.receiveShadow = true; post.add(m); });
    gate.add(post);
  }
  /* three curved crossbeams, the architraves of a Sanchi torana */
  const beamMat = mats.sandstone;
  const heights = [7.8, 9.15, 10.5];
  heights.forEach((hy, bi) => {
    const span = T.half + 0.7 + bi * 0.42;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, hy, -span), new THREE.Vector3(0, hy + 0.85 + bi * 0.1, 0),
      new THREE.Vector3(0, hy, span));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.26, 8, false), beamMat);
    tube.castShadow = true;
    gate.add(tube);
    /* the scrolled ends and the little lotus finial at the crown */
    for (const side of [-1, 1]){
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 6, 12), beamMat);
      curl.position.set(0, hy, side * (span + 0.1));
      curl.rotation.y = Math.PI / 2;
      gate.add(curl);
    }
  });
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 6), beamMat);
  fin.position.set(0, 10.9, 0);
  gate.add(fin);
}

/* ---------------- the ghat steps ---------------- */
function ghat(group, G, mats, gy, phone){
  const P = PLAN, Gh = P.ghat;
  const steps = 7;
  const run = (P.bank - P.riverEdge) / steps;
  const rise = gy / steps;
  const mesh = inst(G.boxUp, mats.stone, steps, false, true);
  for (let i = 0; i < steps; i++){
    const x = P.bank - i * run - run / 2;
    const h = gy - i * rise;
    put(mesh, i, x, 0, (Gh.z0 + Gh.z1) / 2, run + 0.02, h, Gh.z1 - Gh.z0);
  }
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  /* the landing at the foot of the steps, where the shrine stands */
  const land = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, Gh.z1 - Gh.z0), mats.stoneDark);
  land.position.set(P.riverEdge + 0.8, 0.25, (Gh.z0 + Gh.z1) / 2);
  land.receiveShadow = true; land.castShadow = !phone;
  group.add(land);
}

/* ---------------- trees along the river and in the courts ---------------- */
function trees(group, G, mats, gy, phone){
  const P = PLAN;
  const spots = [];
  const along = phone ? 8 : 16;
  for (let i = 0; i < along; i++){
    const z = -72 + i * (144 / along) + R(-2, 2);
    const x1 = P.bank - 0.9 + R(-0.3, 0.3);
    if (!inSight(x1, z, 5, 5)) spots.push([x1, z, R(3.2, 5.4)]);
    if (i % 2 === 0){
      const x2 = P.bank + R(1.6, 3.4), z2 = z + R(-1.4, 1.4);
      if (!inSight(x2, z2, 5, 5)) spots.push([x2, z2, R(2.8, 4.2)]);
    }
  }
  const extra = phone ? 8 : 22;
  for (let i = 0; i < extra; i++){
    const x = R(P.walls.x0 + 3, P.walls.x1 - 3), z = R(P.walls.z0 + 3, P.walls.z1 - 3);
    if (blocked(x, z, 2.4, 2.4) || inSight(x, z, 5, 5)) continue;
    if (nearStreet(x, z, 1.2)) continue;
    spots.push([x, z, R(2.6, 4.6)]);
  }
  const trunks = inst(G.treeTunk, mats.timberDark, spots.length, !phone, true);
  const canopies = inst(G.canopy, new THREE.MeshLambertMaterial({ color: '#3f6b3f', flatShading: true }),
                         spots.length * 3, !phone, false);
  spots.forEach((s, i) => {
    const h = s[2];
    put(trunks, i, s[0], gy, s[1], 1, h, 1);
    for (let k = 0; k < 3; k++){
      const a = k * 2.1 + i;
      const rr = h * (0.5 - k * 0.07);
      put(canopies, i * 3 + k, s[0] + Math.cos(a) * h * 0.2, gy + h * (0.95 + k * 0.22), s[1] + Math.sin(a) * h * 0.2,
          rr, rr * 0.82, rr, a);
    }
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  group.add(trunks, canopies);
}

export { buildGeometry };
