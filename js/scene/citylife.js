/* ============================================================
   RAGA CLOCK — the life of the city, seen from the air
   Crowds in the lanes, on the avenue and in the market squares, traders
   at the stalls, bullock carts, elephants, horses, cows, dogs, and
   peacocks in the gardens. Every kind is one InstancedMesh; they walk the
   lanes city.js leaves (LIFE.paths), turning back at each end, and thin
   out by night as the riverfront crowd does. Phones get fewer, and the
   low-quality mode fewer still.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';
import { PLAN, LIFE } from './city.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* how much of each kind is out at local hour h */
const LEVEL = {
  walk: h => 0.08 + 0.92 * sm(6, 9, h) * (1 - sm(19.5, 23, h)),
  trade: h => sm(7, 9, h) * (1 - sm(20, 21.5, h)),
  beast: h => 0.04 + 0.96 * sm(6.5, 9, h) * (1 - sm(18.5, 21, h)),
  stray: h => 0.45 + 0.55 * sm(6, 8, h) * (1 - sm(21, 23, h)),
  bird: h => sm(6, 8, h) * (1 - sm(17.5, 19, h))
};

/* ---------- geometry, each part tinted by vertex colour, merged ---------- */
function tinted(g, hex){
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){ a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (r0, r1, h, n = 6) => new THREE.CylinderGeometry(r0, r1, h, n);
const S = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
const merge = parts => mergeGeometries(parts.map(([g, c]) => tinted(g, c)));

/* a person, facing +x; the colour of the cloth comes per instance */
function personGeo(){
  return mergeGeometries([
    tinted(at(C(0.2, 0.34, 1.3, 7), 0, 0.65, 0), '#ffffff'),
    tinted(at(S(0.17, 7, 5), 0, 1.5, 0), '#8a5a3a')
  ]);
}
function bullockCartGeo(){
  const p = [];
  for (const z of [-0.45, 0.45]){
    p.push([at(B(1.7, 0.8, 0.62), 1.9, 1.05, z), '#e9e2d4']);           // the bullocks, white
    p.push([at(B(0.5, 0.45, 0.4), 2.95, 1.25, z), '#ddd4c2']);
    p.push([at(C(0.04, 0.08, 0.35, 4).rotateZ(-0.6), 3.15, 1.55, z), '#3a2a1c']);
    for (const dx of [1.3, 2.5]) p.push([at(B(0.16, 0.7, 0.16), dx, 0.35, z), '#cfc6b4']);
  }
  p.push([at(B(1.8, 0.1, 0.1), 2.0, 1.35, 0), '#5a3a22']);                // the yoke-pole
  p.push([at(B(2.4, 0.5, 1.6), -0.4, 1.0, 0), '#8a6040']);                // the cart
  p.push([at(B(1.6, 0.6, 1.2), -0.5, 1.5, 0), '#c9a27a']);                // its load
  for (const z of [-0.88, 0.88]) p.push([at(C(0.6, 0.6, 0.12, 10).rotateX(Math.PI / 2), -0.4, 0.6, z), '#4a3020']);
  return merge(p);
}
function elephantGeo(){
  const g = '#6f6a66', p = [];
  p.push([at(S(1.25, 10, 7).scale(1.35, 1, 0.95), 0, 2.4, 0), g]);
  for (const [x, z] of [[-1, -0.55], [-1, 0.55], [1, -0.55], [1, 0.55]]) p.push([at(C(0.32, 0.34, 1.8, 7), x, 0.9, z), g]);
  p.push([at(S(0.75, 9, 6), 1.85, 2.9, 0), g]);
  p.push([at(C(0.12, 0.25, 1.9, 6).rotateZ(0.25), 2.35, 1.9, 0), g]);
  for (const z of [-0.6, 0.6]) p.push([at(B(0.1, 0.9, 0.7), 1.6, 2.95, z), '#625d59']);
  p.push([at(B(1.8, 0.25, 1.9), -0.1, 3.55, 0), '#a8302c']);              // the caparison
  p.push([at(B(1.3, 0.7, 1.1), -0.2, 4.0, 0), '#d4a43a']);                // the howdah
  p.push([at(C(0.05, 0.05, 1.2, 4), -0.2, 4.9, 0), '#5a3a22']);
  p.push([at(C(0.0, 0.85, 0.5, 8), -0.2, 5.6, 0), '#d9822b']);            // its parasol
  return merge(p);
}
function horseGeo(){
  const p = [], c = '#7a4a2a';
  p.push([at(B(1.5, 0.6, 0.48), 0, 1.25, 0), c]);
  for (const [x, z] of [[-0.6, -0.17], [-0.6, 0.17], [0.6, -0.17], [0.6, 0.17]]) p.push([at(C(0.07, 0.07, 1.0, 4), x, 0.5, z), '#5a361e']);
  p.push([at(B(0.3, 0.75, 0.28).rotateZ(-0.5), 0.85, 1.65, 0), c]);
  p.push([at(B(0.5, 0.24, 0.24), 1.12, 1.95, 0), c]);
  p.push([at(B(0.6, 0.12, 0.55), 0, 1.6, 0), '#a8302c']);                 // the saddle cloth
  p.push([at(C(0.14, 0.2, 0.7, 6), -0.05, 2.0, 0), '#f0e2c4']);           // the rider
  p.push([at(S(0.13, 6, 4), -0.05, 2.45, 0), '#8a5a3a']);
  p.push([at(C(0.15, 0.15, 0.12, 6), -0.05, 2.58, 0), '#d9822b']);        // his turban
  return merge(p);
}
function cowGeo(){
  const p = [];
  p.push([at(B(1.3, 0.62, 0.55), 0, 0.95, 0), '#f1ece0']);
  for (const [x, z] of [[-0.48, -0.2], [-0.48, 0.2], [0.48, -0.2], [0.48, 0.2]]) p.push([at(B(0.13, 0.65, 0.13), x, 0.33, z), '#e2dbcb']);
  p.push([at(B(0.42, 0.35, 0.3), 0.82, 1.05, 0), '#e8e2d4']);
  p.push([at(B(0.3, 0.26, 0.28), 0.3, 1.35, 0), '#e8e2d4']);              // the hump
  for (const z of [-0.12, 0.12]) p.push([at(C(0.02, 0.05, 0.3, 4).rotateX(z > 0 ? -0.5 : 0.5), 0.88, 1.33, z), '#3a2a1c']);
  return merge(p);
}
function dogGeo(){
  const p = [], c = '#b78a52';
  p.push([at(B(0.7, 0.3, 0.26), 0, 0.5, 0), c]);
  for (const [x, z] of [[-0.25, -0.09], [-0.25, 0.09], [0.25, -0.09], [0.25, 0.09]]) p.push([at(B(0.07, 0.36, 0.07), x, 0.18, z), c]);
  p.push([at(B(0.26, 0.22, 0.2), 0.42, 0.7, 0), c]);
  p.push([at(B(0.24, 0.06, 0.06).rotateZ(0.6), -0.42, 0.66, 0), c]);
  return merge(p);
}
function peacockGeo(){
  const p = [];
  p.push([at(S(0.24, 7, 5).scale(1.4, 1, 0.9), 0, 0.6, 0), '#1f4f9a']);
  p.push([at(C(0.06, 0.08, 0.5, 5).rotateZ(-0.25), 0.3, 0.95, 0), '#1f63b5']);
  p.push([at(S(0.09, 6, 4), 0.38, 1.22, 0), '#1f63b5']);
  for (const z of [-0.05, 0.05]) p.push([at(C(0.02, 0.02, 0.45, 3), 0, 0.22, z), '#8a7a5a']);
  /* the train, raised in a fan */
  const fan = new THREE.CircleGeometry(1.0, 12, Math.PI * 0.08, Math.PI * 0.84);
  fan.rotateY(Math.PI / 2); fan.translate(-0.35, 0.75, 0);
  p.push([fan, '#2f7a4a']);
  const eyes = new THREE.CircleGeometry(0.75, 10, Math.PI * 0.12, Math.PI * 0.76);
  eyes.rotateY(Math.PI / 2); eyes.translate(-0.33, 0.75, 0);
  p.push([eyes, '#c9a23a']);
  return merge(p);
}

export function buildCityLife(ctx){
  const { scene, phone } = ctx;
  const r = rng(2024);
  const paths = LIFE.paths;
  if (!paths.length) return;
  const mainPaths = paths.filter(p => p.main), lanePaths = paths.filter(p => !p.main);
  const pick = list => list[Math.floor(r() * list.length)];
  const F = phone ? 0.4 : 1;
  const y0 = PLAN.quay.y;

  /* an agent walks a path, back and forth, or stands in a square */
  function walker(list, speed){
    const p = pick(list), L = p.b - p.a;
    return { p, L, s0: r() * 2 * L, v: speed * (0.75 + r() * 0.5), off: (r() - 0.5) * (p.main ? 1 : 2.2), u: r(), ph: r() * 6.28 };
  }
  function stander(area, spread){
    return { x: area.x + (r() - 0.5) * area.w * spread, z: area.z + (r() - 0.5) * area.d * spread, yaw: r() * 6.28, u: r(), ph: r() * 6.28 };
  }

  const kinds = [];
  function kind(geo, mat, agents, level, opts = {}){
    const mesh = new THREE.InstancedMesh(geo, mat, agents.length);
    mesh.frustumCulled = false;
    mesh.castShadow = !phone && !!opts.shadow;
    if (opts.colors) for (let i = 0; i < agents.length; i++) mesh.setColorAt(i, opts.colors[Math.floor(r() * opts.colors.length)]);
    scene.add(mesh);
    kinds.push({ mesh, agents, level, gait: opts.gait || 0, scale: opts.scale || 1 });
  }
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const cloth = ['#f4efe4', '#f4efe4', '#f0e2c4', '#d9822b', '#a8302c', '#2f4f8f', '#e0b040', '#6a8f3a', '#c45a7a', '#d97724']
    .map(h => new THREE.Color(h));

  /* people: walkers in the lanes and on the avenue, traders and shoppers in the squares */
  const people = [];
  for (let i = 0; i < Math.round(360 * F); i++) people.push(walker(r() < 0.35 ? mainPaths : lanePaths, 1.1));
  for (const m of LIFE.markets) for (let i = 0; i < Math.round(26 * F); i++) people.push(stander(m, 1));
  for (const g of LIFE.gardens) for (let i = 0; i < Math.round(8 * F); i++) people.push(stander(g, 0.8));
  kind(personGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), people, LEVEL.walk, { colors: cloth, gait: 0.06 });

  const nCart = Math.round(18 * F), nEle = Math.max(2, Math.round(5 * F)), nHorse = Math.round(12 * F);
  kind(bullockCartGeo(), vc, Array.from({ length: nCart }, () => walker(r() < 0.4 ? mainPaths : lanePaths, 0.7)), LEVEL.beast, { shadow: true, gait: 0.02 });
  kind(elephantGeo(), vc, Array.from({ length: nEle }, () => walker(mainPaths, 0.55)), LEVEL.beast, { shadow: true, gait: 0.03 });
  kind(horseGeo(), vc, Array.from({ length: nHorse }, () => walker(r() < 0.5 ? mainPaths : lanePaths, 2.2)), LEVEL.beast, { gait: 0.05 });
  const cows = [];
  for (let i = 0; i < Math.round(16 * F); i++) cows.push(r() < 0.6 ? walker(lanePaths, 0.25) : stander(pick(LIFE.gardens.concat(LIFE.markets)), 0.9));
  kind(cowGeo(), vc, cows, LEVEL.stray, { gait: 0.01 });
  kind(dogGeo(), vc, Array.from({ length: Math.round(14 * F) }, () => walker(lanePaths, 1.6)), LEVEL.stray, { gait: 0.04 });
  const birds = [];
  for (const g of LIFE.gardens) for (let i = 0; i < Math.round(7 * F); i++) birds.push(stander(g, 0.8));
  kind(peacockGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), birds, LEVEL.bird, { gait: 0.01 });

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  ctx.onTick.push(c => {
    const t = c.time / 1000;
    const h = c.now.getUTCHours() + c.now.getUTCMinutes() / 60;
    const low = ctx.quality === 'low';
    for (const K of kinds){
      const lv = K.level(h), n = low ? Math.ceil(K.agents.length * 0.6) : K.agents.length;
      K.mesh.count = n;
      for (let i = 0; i < n; i++){
        const a = K.agents[i];
        const k = sm(a.u - 0.06, a.u, lv) * K.scale;
        let x, z, yaw;
        if (a.p){
          const d = ((a.s0 + a.v * t) % (2 * a.L) + 2 * a.L) % (2 * a.L);
          const back = d > a.L, along = a.p.a + (back ? 2 * a.L - d : d);
          const side = a.off + (back ? 1.2 : -1.2) * (a.p.main ? 1 : 0.5);
          if (a.p.ax === 'x'){ x = along; z = a.p.c + side; yaw = back ? Math.PI : 0; }
          else { x = a.p.c + side; z = along; yaw = back ? Math.PI / 2 : -Math.PI / 2; }
        } else {
          x = a.x + Math.sin(t * 0.13 + a.ph) * 0.8; z = a.z + Math.cos(t * 0.11 + a.ph) * 0.8;
          yaw = a.yaw + Math.sin(t * 0.2 + a.ph) * 0.6;
        }
        const bob = K.gait ? Math.abs(Math.sin(t * 6 + a.ph)) * K.gait : 0;
        q.setFromAxisAngle(up, yaw);
        v.set(x, y0 + 0.14 + bob, z); s.set(k, k, k);
        m.compose(v, q, s);
        K.mesh.setMatrixAt(i, m);
      }
      K.mesh.instanceMatrix.needsUpdate = true;
    }
  });
}
