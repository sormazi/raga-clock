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
import { rng, glowTex } from './util.js';
import { PLAN, LIFE, LONG } from './city.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* how much of each kind is out at local hour h */
const LEVEL = {
  walk: h => 0.08 + 0.92 * sm(6, 9, h) * (1 - sm(19.5, 23, h)),
  trade: h => sm(7, 9, h) * (1 - sm(20, 21.5, h)),
  beast: h => 0.04 + 0.96 * sm(6.5, 9, h) * (1 - sm(18.5, 21, h)),
  stray: h => 0.45 + 0.55 * sm(6, 8, h) * (1 - sm(21, 23, h)),
  bird: h => sm(6, 8, h) * (1 - sm(17.5, 19, h)),
  boat: h => 0.15 + 0.85 * sm(5, 7, h) * (1 - sm(18.5, 20.5, h)),
  field: h => sm(6, 8, h) * (1 - sm(16.5, 18, h)),
  herd: h => sm(6.5, 8.5, h) * (1 - sm(17, 18.5, h)),
  torch: h => Math.max(sm(17.8, 19.2, h), 1 - sm(4.5, 6.2, h)),
  smoke: h => 0.25 + 0.75 * Math.max(Math.exp(-((h - 7.5) ** 2) / 2.5), Math.exp(-((h - 18.5) ** 2) / 2.5))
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
const C = (r0, r1, h, n = 6, hs = 1, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, hs, open);
const S = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
const merge = parts => mergeGeometries(parts.map(([g, c]) => tinted(g, c)));

/* a person, facing +x; the colour of the cloth comes per instance */
function personGeo(){
  return mergeGeometries([
    tinted(at(C(0.2, 0.34, 1.3, 5, 1, true), 0, 0.65, 0), '#ffffff'),
    tinted(at(new THREE.OctahedronGeometry(0.18, 0), 0, 1.5, 0), '#8a5a3a')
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

function dinghyGeo(){
  const p = [];
  const hull = B(4.2, 0.6, 1.3);
  const pa = hull.attributes.position;
  for (let v = 0; v < pa.count; v++) if (Math.abs(pa.getX(v)) > 1.5 && pa.getY(v) < 0) pa.setX(v, pa.getX(v) * 0.6);
  p.push([at(hull, 0, 0.25, 0), '#6b4527']);
  p.push([at(C(0.18, 0.28, 0.95, 6), -1.0, 0.95, 0), '#f0e2c4']);           // the boatman
  p.push([at(S(0.16, 6, 4), -1.0, 1.55, 0), '#8a5a3a']);
  p.push([at(B(0.07, 2.6, 0.07).rotateZ(0.5), -1.4, 1.2, 0.3), '#4a3020']);  // his pole
  p.push([at(B(1.0, 0.4, 0.9), 0.8, 0.7, 0), '#c9a27a']);                   // a net or a load
  return merge(p);
}
function ferryGeo(){
  const p = [];
  p.push([at(B(9, 0.9, 3.6), 0, 0.4, 0), '#5e3c22']);
  p.push([at(B(8.4, 0.15, 3.3), 0, 0.92, 0), '#a7835a']);
  for (let k = 0; k < 6; k++) p.push([at(C(0.17, 0.27, 1.0, 6), -3 + k * 1.2, 1.5, (k % 2 - 0.5) * 1.4), ['#f4efe4', '#d9822b', '#a8302c', '#2f4f8f', '#e0b040', '#f0e2c4'][k]]);
  p.push([at(B(1.6, 0.9, 1.0), 2.8, 1.45, 0), '#e9e2d4']);                  // a bullock aboard
  p.push([at(B(0.08, 3, 0.08).rotateZ(0.4), -4.2, 1.8, 0), '#4a3020']);
  return merge(p);
}
function kiteGeo(){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, -1.3, 0.1, -0.2, 0, 0, -0.5, 0, 0, 0.5, 0, 0, -0.5, 1.3, 0.1, -0.2], 3));
  g.computeVertexNormals();
  return g;
}

export function buildCityLife(ctx){
  const { scene, phone } = ctx;
  ctx.camera.layers.enable(1);
  const r = rng(2024);
  const paths = LIFE.paths;
  if (!paths.length) return;
  const mainPaths = paths.filter(p => p.main), lanePaths = paths.filter(p => !p.main);
  /* the long city's lanes (its blocks are laid on the same grid, see distance.js) */
  const wardPaths = [];
  for (const [xa, xb] of [[LONG.x0 + 12, -335], [335, phone ? 1200 : LONG.x1 - 12]]){
    for (let bx = xa; bx < xb - 20; bx += 46) wardPaths.push({ ax: 'z', c: bx + 44.5, a: -392, b: PLAN.wall.z - 8 });
    for (let bz = PLAN.wall.z - 10; bz > -372; bz -= 36) wardPaths.push({ ax: 'x', c: bz - 33, a: xa, b: xb });
  }
  /* the riverside road on the quay, and the country road beyond the moat */
  const quayPaths = [{ ax: 'x', c: -59.5, a: LONG.x0 + 20, b: LONG.x1 - 20 }, { ax: 'x', c: -63, a: LONG.x0 + 20, b: LONG.x1 - 20 }];
  const roadPaths = [{ ax: 'x', c: -438, a: LONG.x0 + 40, b: LONG.x1 + 600 },
                     { ax: 'seg', x0: PLAN.palace.x, z0: -440, x1: PLAN.palace.x - 120, z1: -1500 },
                     { ax: 'seg', x0: 700, z0: -440, x1: 900, z1: -1600 }];
  const pick = list => list[Math.floor(r() * list.length)];
  const F = phone ? 0.32 : 1;
  const y0 = PLAN.quay.y;

  /* an agent walks a path, back and forth, or stands in a square */
  function walker(list, speed){
    const p = pick(list), L = p.ax === 'seg' ? Math.hypot(p.x1 - p.x0, p.z1 - p.z0) : p.b - p.a;
    if (p.ax === 'seg' && p.a == null){ p.a = 0; p.b = L; }
    return { p, L, s0: r() * 2 * L, v: speed * (0.75 + r() * 0.5), off: (r() - 0.5) * (p.main ? 1 : 2.2), u: r(), ph: r() * 6.28 };
  }
  function stander(area, spread){
    return { x: area.x + (r() - 0.5) * area.w * spread, z: area.z + (r() - 0.5) * area.d * spread, yaw: r() * 6.28, u: r(), ph: r() * 6.28 };
  }

  const kinds = [];
  function kind(geo, mat, agents, level, opts = {}){
    /* the agents in order of when they come out, so the hidden ones are simply not drawn */
    agents.sort((a, b) => a.u - b.u);
    const mesh = new THREE.InstancedMesh(geo, mat, agents.length);
    mesh.frustumCulled = false;
    mesh.castShadow = !phone && !!opts.shadow;
    if (opts.colors) for (let i = 0; i < agents.length; i++) mesh.setColorAt(i, opts.colors[Math.floor(r() * opts.colors.length)]);
    if (!opts.mirror) mesh.layers.set(1);         // the crowds are not drawn again in the river's mirror
    scene.add(mesh);
    kinds.push({ mesh, agents, level, gait: opts.gait || 0, scale: opts.scale || 1, y: opts.y == null ? y0 + 0.14 : opts.y });
  }
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const cloth = ['#f4efe4', '#f4efe4', '#f0e2c4', '#d9822b', '#a8302c', '#2f4f8f', '#e0b040', '#6a8f3a', '#c45a7a', '#d97724']
    .map(h => new THREE.Color(h));

  /* people: walkers in the lanes and on the avenue, traders and shoppers in the squares */
  const people = [];
  for (let i = 0; i < Math.round(360 * F); i++) people.push(walker(r() < 0.35 ? mainPaths : lanePaths, 1.1));
  for (let i = 0; i < Math.round(420 * F); i++) people.push(walker(wardPaths, 1.1));
  for (let i = 0; i < Math.round(160 * F); i++) people.push(walker(quayPaths, 1.0));            // porters and travellers on the quay
  for (let i = 0; i < Math.round(40 * F); i++) people.push(walker(roadPaths, 1.0));
  /* farmers in the fields and herders by their cattle */
  const fieldArea = () => { let x, z; do { x = -850 + r() * 2500; z = -460 - r() * 700; } while (Math.abs(x - (-1350 + (z + 900) * 0.33)) < 240); return { x, z, w: 40, d: 30 }; };
  const herds = [];
  for (let i = 0; i < Math.round(24 * F); i++){ const f = fieldArea(); herds.push(f); for (let k = 0; k < 2; k++) people.push(stander(f, 0.6)); }
  /* bathers and washermen on every ghat */
  for (const gx of [-132, 104, -413, 348, 580, 856, 1196, -745]) for (let i = 0; i < Math.round(10 * F); i++)
    people.push({ x: gx + (r() - 0.5) * 30, z: PLAN.water - 1 - r() * 4, yaw: r() * 6.28, u: r(), ph: r() * 6.28, y: 0.4 + r() * 2.2 });
  for (const m of LIFE.markets) for (let i = 0; i < Math.round(26 * F); i++) people.push(stander(m, 1));
  for (const g of LIFE.gardens) for (let i = 0; i < Math.round(8 * F); i++) people.push(stander(g, 0.8));
  kind(personGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), people, LEVEL.walk, { colors: cloth, gait: 0.06 });

  const nCart = Math.round(18 * F), nCart2 = Math.round(30 * F), nEle = Math.max(2, Math.round(5 * F)), nHorse = Math.round(12 * F);
  kind(bullockCartGeo(), vc, Array.from({ length: nCart + nCart2 }, (_, i) => i < nCart ? walker(r() < 0.4 ? mainPaths : lanePaths, 0.7)
    : walker(i % 3 === 0 ? roadPaths : i % 3 === 1 ? quayPaths : wardPaths, 0.7)), LEVEL.beast, { shadow: true, gait: 0.02 });
  kind(elephantGeo(), vc, Array.from({ length: nEle }, () => walker(mainPaths, 0.55)), LEVEL.beast, { shadow: true, gait: 0.03 });
  kind(horseGeo(), vc, Array.from({ length: nHorse + Math.round(10 * F) }, (_, i) => walker(i >= nHorse ? (i % 2 ? roadPaths : quayPaths) : r() < 0.5 ? mainPaths : lanePaths, 2.2)), LEVEL.beast, { gait: 0.05 });
  const cows = [];
  for (let i = 0; i < Math.round(16 * F); i++) cows.push(r() < 0.6 ? walker(lanePaths, 0.25) : stander(pick(LIFE.gardens.concat(LIFE.markets)), 0.9));
  for (let i = 0; i < Math.round(20 * F); i++) cows.push(walker(wardPaths, 0.25));
  /* herds grazing in the fields, and pairs of oxen at the plough (a slow walk across a field) */
  for (const f of herds) for (let k = 0; k < 6; k++) cows.push(stander(f, 1));
  for (let i = 0; i < Math.round(14 * F); i++){
    const f = fieldArea();
    for (const dz of [-0.7, 0.7]) cows.push({ p: { ax: 'x', c: f.z + dz, a: f.x - 20, b: f.x + 20 }, L: 40, s0: i * 7, v: 0.35, off: 0, u: r(), ph: r() * 6.28 });
    people.push({ p: { ax: 'x', c: f.z, a: f.x - 22, b: f.x + 18 }, L: 40, s0: i * 7, v: 0.35, off: 0, u: r(), ph: r() * 6.28 });
  }
  kind(cowGeo(), vc, cows, LEVEL.stray, { gait: 0.01 });
  kind(dogGeo(), vc, Array.from({ length: Math.round(30 * F) }, (_, i) => walker(i % 2 ? wardPaths : lanePaths, 1.6)), LEVEL.stray, { gait: 0.04 });
  /* the river: fishing boats, ferries across the Ganga, boats on the Son */
  const water = [];
  for (let i = 0; i < Math.round(26 * F); i++){
    const z = -14 - r() * 34, x0 = -1500 + r() * 3600;
    if (z > -20 && Math.abs(x0) < 90) continue;
    water.push({ p: { ax: 'x', c: z, a: -1600, b: 2600 }, L: 4200, s0: r() * 8400, v: 0.4 + r() * 0.6, off: 0, u: r(), ph: r() * 6.28, y: 0.05 });
  }
  for (let i = 0; i < Math.round(5 * F); i++)
    water.push({ p: { ax: 'seg', a: 0, b: 1120, x0: -1180, z0: -380, x1: -1500, z1: -1450 }, L: 1120, s0: r() * 2240, v: 0.6, off: (r() - 0.5) * 60, u: r(), ph: r() * 6.28, y: PLAN.quay.y + 0.35 });
  kind(dinghyGeo(), vc, water, LEVEL.boat, { gait: 0, mirror: true });
  const ferries = [-560, 420, 980].slice(0, phone ? 2 : 3).map((x, i) => ({ p: { ax: 'z', c: x, a: -46, b: 520 }, L: 566, s0: i * 300, v: 0.9, off: 0, u: 0.01, ph: i, y: 0.05 }));
  kind(ferryGeo(), vc, ferries, LEVEL.boat, { gait: 0, mirror: true });
  const birds = [];
  for (const g of LIFE.gardens) for (let i = 0; i < Math.round(7 * F); i++) birds.push(stander(g, 0.8));
  kind(peacockGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), birds, LEVEL.bird, { gait: 0.01 });

  /* ---------- cooking fires: smoke rising over the roofs, thickest at morning and evening ---------- */
  const NP = phone ? 40 : 110, PER = 10;
  const smokePts = (() => {
    const pos = [], seed = [];
    for (let i = 0; i < NP; i++){
      const x = r() < 0.75 ? -900 + r() * 2580 : -900 + r() * 2500, z = r() < 0.75 ? -90 - r() * 300 : -470 - r() * 600;
      for (let k = 0; k < PER; k++){ pos.push(x, y0 + 10, z); seed.push(k / PER + r() * 0.05, r()); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uCol: { value: new THREE.Color(0xb9b4ad) }, uMap: { value: glowTex('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.35)') }, uScale: { value: 500 } },
      vertexShader: `attribute vec2 aSeed; uniform float uT; uniform float uScale; varying float vA;
        void main(){ float p = fract(uT * 0.025 + aSeed.x + aSeed.y * 0.3);
          vec3 q = position + vec3(p * 30.0 + sin(p * 6.0 + aSeed.y * 9.0) * 3.0, p * 46.0, -p * 8.0);
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          vA = smoothstep(0.0, 0.12, p) * (1.0 - p);
          gl_PointSize = clamp((7.0 + p * 26.0) * uScale / -mv.z, 1.0, 160.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA; uniform vec3 uCol; varying float vA;
        void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA * uA; gl_FragColor = vec4(uCol, a * 0.7); }`,
      transparent: true, depthWrite: false
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.layers.set(1); scene.add(pts);
    return pts;
  })();

  /* ---------- kites (the birds) wheeling over the city by day ---------- */
  const NK = phone ? 16 : 40;
  const kites = new THREE.InstancedMesh(kiteGeo(), new THREE.MeshBasicMaterial({ color: 0x2a211a, side: THREE.DoubleSide }), NK);
  kites.frustumCulled = false; kites.layers.set(1); scene.add(kites);
  const thermals = [[-120, -200], [260, -180], [700, -250], [-560, -230], [1200, -260]];
  const flock = Array.from({ length: NK }, (_, i) => ({ c: thermals[i % thermals.length], R: 14 + r() * 30, y: 45 + r() * 50, w: (0.12 + r() * 0.1) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28 }));

  /* ---------- after dusk: lamps floated on the river, torch-bearers in the lanes ---------- */
  const lampTex = glowTex('rgba(255,236,180,1)', 'rgba(255,140,40,0.55)');
  const lightPts = (n, size) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: lampTex }, uA: { value: 0 }, uScale: { value: 500 }, uSize: { value: size } },
      vertexShader: `uniform float uScale; uniform float uSize; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uSize * uScale / -mv.z, 1.5, 30.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uA; void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(c.rgb * vec3(1.0, 0.82, 0.55), c.a * uA); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; scene.add(pts);
    return pts;
  };
  const ND = phone ? 50 : 140, NT = phone ? 30 : 80;
  const diyas = lightPts(ND, 2.2), torches = lightPts(NT, 3.2);
  const diyaSeed = Array.from({ length: ND }, () => [(r() - 0.5) * 900, -46 + r() * 30, 0.2 + r() * 0.3, r()]);
  const torchAgents = Array.from({ length: NT }, (_, i) => walker(i % 3 ? lanePaths : i % 2 ? wardPaths : mainPaths, 1.0));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const pathPos = (a, t) => {
    const d = ((a.s0 + a.v * t) % (2 * a.L) + 2 * a.L) % (2 * a.L), back = d > a.L, along = a.p.a + (back ? 2 * a.L - d : d);
    const side = a.off + (back ? 1.2 : -1.2) * (a.p.main ? 1 : 0.5);
    return a.p.ax === 'x' ? [along, a.p.c + side] : [a.p.c + side, along];
  };
  ctx.onTick.push(c => {
    const t = c.time / 1000, h = c.now.getUTCHours() + c.now.getUTCMinutes() / 60, L = c.light;
    const scale = (c.renderer ? c.renderer.domElement.height : 900) * 0.6;
    /* smoke: grey by day, a warm grey at dusk, barely there at night */
    smokePts.material.uniforms.uT.value = t;
    smokePts.material.uniforms.uA.value = LEVEL.smoke(h) * (0.35 + 0.65 * L.day + 0.4 * L.dusk);
    smokePts.material.uniforms.uCol.value.setRGB(0.6 + 0.08 * L.dusk, 0.58, 0.57).multiplyScalar(0.25 + 0.75 * Math.max(L.day, 0.3 * L.dusk));
    smokePts.material.uniforms.uScale.value = scale;
    /* kites */
    const kl = LEVEL.bird(h);
    kites.visible = kl > 0.05;
    if (kites.visible){
      flock.forEach((f, i) => {
        const a = f.ph + t * f.w;
        q.setFromAxisAngle(up, -a + (f.w > 0 ? 0 : Math.PI));
        v.set(f.c[0] + Math.cos(a) * f.R, y0 + f.y + Math.sin(t * 0.3 + f.ph) * 4, f.c[1] + Math.sin(a) * f.R);
        s.set(1.6 * kl, 1.6 * kl, 1.6 * kl); m.compose(v, q, s); kites.setMatrixAt(i, m);
      });
      kites.instanceMatrix.needsUpdate = true;
    }
    /* floating lamps drift downstream from the ghats */
    const glow = Math.max(L.night, L.dusk * 0.8);
    const dp = diyas.geometry.attributes.position;
    diyaSeed.forEach(([x0, z0, sp, ph], i) => {
      const x = ((x0 + t * sp + 500) % 1400 + 1400) % 1400 - 500;
      dp.setXYZ(i, x, 0.15, z0 + Math.sin(t * 0.2 + ph * 6) * 0.6);
    });
    dp.needsUpdate = true;
    diyas.material.uniforms.uA.value = glow * (0.6 + 0.4 * Math.sin(t * 3));
    diyas.material.uniforms.uScale.value = scale;
    /* torches walk with their bearers */
    const tl = LEVEL.torch(h) * glow;
    const tp = torches.geometry.attributes.position;
    torchAgents.forEach((a, i) => { const [x, z] = pathPos(a, t); tp.setXYZ(i, x, y0 + 2.3, z); });
    tp.needsUpdate = true;
    torches.material.uniforms.uA.value = tl;
    torches.material.uniforms.uScale.value = scale;
  });
  ctx.onTick.push(c => {
    const t = c.time / 1000;
    const h = c.now.getUTCHours() + c.now.getUTCMinutes() / 60;
    const low = ctx.quality === 'low';
    for (const K of kinds){
      const lv = K.level(h);
      let n = low ? Math.ceil(K.agents.length * 0.6) : K.agents.length;
      while (n > 0 && K.agents[n - 1].u - 0.06 > lv) n--;
      K.mesh.count = n;
      K.mesh.visible = n > 0;
      if (!n) continue;
      for (let i = 0; i < n; i++){
        const a = K.agents[i];
        const k = sm(a.u - 0.06, a.u, lv) * K.scale;
        let x, z, yaw;
        if (a.p){
          const d = ((a.s0 + a.v * t) % (2 * a.L) + 2 * a.L) % (2 * a.L);
          const back = d > a.L, along = a.p.a + (back ? 2 * a.L - d : d);
          const side = a.off + (back ? 1.2 : -1.2) * (a.p.main ? 1 : 0.5);
          if (a.p.ax === 'seg'){
            const f = (along - a.p.a) / a.L, dx = a.p.x1 - a.p.x0, dz = a.p.z1 - a.p.z0;
            x = a.p.x0 + dx * f - dz / a.L * side; z = a.p.z0 + dz * f + dx / a.L * side;
            yaw = Math.atan2(-(back ? -dz : dz), back ? -dx : dx);
          }
          else if (a.p.ax === 'x'){ x = along; z = a.p.c + side; yaw = back ? Math.PI : 0; }
          else { x = a.p.c + side; z = along; yaw = back ? Math.PI / 2 : -Math.PI / 2; }
        } else {
          x = a.x + Math.sin(t * 0.13 + a.ph) * 0.8; z = a.z + Math.cos(t * 0.11 + a.ph) * 0.8;
          yaw = a.yaw + Math.sin(t * 0.2 + a.ph) * 0.6;
        }
        const bob = K.gait ? Math.abs(Math.sin(t * 6 + a.ph)) * K.gait : 0;
        q.setFromAxisAngle(up, yaw);
        v.set(x, (a.y == null ? K.y : a.y) + bob, z); s.set(k, k, k);
        m.compose(v, q, s);
        K.mesh.setMatrixAt(i, m);
      }
      K.mesh.instanceMatrix.needsUpdate = true;
    }
  });
}
