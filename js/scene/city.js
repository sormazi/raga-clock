/* ============================================================
   RAGA CLOCK — Pataliputra across the river
   One composed riverfront, after the reconstructions in the project's
   handoff pack and the archaeology behind them:
   - stone ghats down to the water, and a market quay with striped
     cotton awnings, pots, baskets and spice heaps;
   - the sal-wood palisade on a battered stone plinth, with angled
     raker buttresses, terracotta eaves and square watchtowers
     (attalakas) under barrel-vaulted chaitya roofs;
   - a gatehouse of twin towers joined by a covered gallery, with
     carved lintels and saffron and crimson banners;
   - two to four storey townhouses of lime plaster in cream, ochre,
     rose and pale green, with terracotta friezes, horseshoe gavaksha
     windows behind wooden lattice, teak balconies and tiled roofs;
   - a whitewashed stupa with its railing and torana, and a polished
     Chunar sandstone Ashokan pillar with a lion capital;
   - palms along the river, flowering ashoka trees, a banyan.
   No domes, minarets or pointed arches; no glass. Windows glow at
   night.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex, glowTex } from './util.js';

/* the plan, in metres. The river's far edge is at z = -50. */
export const PLAN = {
  water: -50,
  ghat: { x0: -46, x1: 30, steps: 9, top: 3, depth: 6.4 },
  quay: { y: 3, z0: -56.4, z1: -68 },
  wall: { z: -71, base: 6, top: 13.5 },
  gate: { x: -28, half: 3.6 },
  stalls: { x0: -42, x1: 24, z: -62 },
  pillar: { x: 60, z: -116 },               // in the plaza before the monastery's gate
  stupa: { x: 80, z: -174 },
  palace: { x: -28, z: -352, gateZ: -300 },   // the royal precinct, closing the avenue
  well: { x: 232, z: -338 }                    // Agam Kuan, in the eastern quarter
};

/* what the city's life (citylife.js) walks along, filled in by buildCity:
   paths {ax:'x'|'z', c, a, b} (ax 'x' runs along x at z = c, from x = a to b),
   markets [{x, z, w, d}], gardens [{x, z, w, d}] */
export const LIFE = { paths: [], markets: [], gardens: [] };
/* the long city: the walled city runs on along the river, east to the haze
   and west to the bank of the Son (the part built in detail is its inner city) */
export const LONG = { x0: -950, x1: 1720, sonX: -1110 };
/* materials shared with the far city (distance.js), filled in by buildCity */
export const SHARED = {};
/* the building tools and records that quarters.js borrows (filled in by buildCity):
   add, box, extrude, vault, vaultShape, vaultRing, tint, T, col, WHITE, free, reserved,
   CITY, P, LIT, lampField, palaceFlags, ashokaTrees, innerTrees, canopy, pond, M, tints,
   awnings, awnG, lr, phone, houseSpots (footprints built), courtWells (court spots) */
export const QUARTERS = {};
const MARKETS = [[-230, -160, 18, 13], [180, -300, 17, 13], [-80, -150, 15, 11]];

/* ---------------- textures, all painted here ---------------- */
function mottle(c, s, r, n, cols, a, min, max){
  c.globalAlpha = a;
  for (let i = 0; i < n; i++){
    c.fillStyle = cols[Math.floor(r() * cols.length)];
    c.beginPath(); c.arc(r() * s, r() * s, min + r() * (max - min), 0, 6.283); c.fill();
  }
  c.globalAlpha = 1;
}

/* the gavaksha: a horseshoe arch, wider above its springing than at its base */
function horseshoe(c, cx, base, w, h){
  const R = w * 0.6, cy = base - h + R;
  const sdy = Math.sqrt(Math.max(0, R * R - (w / 2) * (w / 2)));
  const a1 = Math.atan2(sdy, -w / 2), a2 = Math.atan2(sdy, w / 2);
  c.beginPath();
  c.moveTo(cx - w / 2, base);
  c.lineTo(cx - w / 2, cy + sdy);
  c.arc(cx, cy, R, a1, a2 + Math.PI * 2, false);
  c.lineTo(cx + w / 2, base);
  c.closePath();
}

/* one bay of one floor: plaster, a terracotta frieze, a cornice, and a lattice window */
function facadeTextures(){
  const W = 256, Hh = 320;
  const paint = (glow) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
    const c = cv.getContext('2d'); const r = rng(5);
    if (!glow){
      c.fillStyle = '#f3ede2'; c.fillRect(0, 0, W, Hh);
      mottle(c, W, r, 500, ['#ffffff', '#d9ccb4', '#e8dcc6'], 0.35, 1, 6);
      /* the frieze at the floor line */
      c.fillStyle = '#b4573a'; c.fillRect(0, Hh - 34, W, 34);
      c.fillStyle = '#d98a5f';
      for (let x = 10; x < W; x += 28){ c.beginPath(); c.arc(x, Hh - 17, 8, 0, 6.283); c.fill(); }
      c.fillStyle = '#8e3c25'; c.fillRect(0, Hh - 36, W, 3); c.fillRect(0, Hh - 3, W, 3);
      /* a cornice under the next floor */
      c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, W, 12);
      c.fillStyle = '#c9b89a'; c.fillRect(0, 12, W, 3);
      /* pilasters at the edges of the bay */
      c.fillStyle = 'rgba(160,130,95,0.35)'; c.fillRect(0, 15, 8, Hh - 51); c.fillRect(W - 8, 15, 8, Hh - 51);
    } else {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, Hh);
    }
    /* the window */
    const cx = W / 2, base = Hh - 62, w = 92, h = 170;
    if (!glow){
      c.lineWidth = 16; c.strokeStyle = '#5a3a22'; horseshoe(c, cx, base, w + 12, h + 10); c.stroke();
      c.lineWidth = 5; c.strokeStyle = '#2e1d10'; horseshoe(c, cx, base, w + 26, h + 22); c.stroke();
    }
    horseshoe(c, cx, base, w, h);
    c.save(); c.clip();
    c.fillStyle = glow ? '#ffae42' : '#1d140d'; c.fillRect(0, 0, W, Hh);
    /* an oil lamp low in the room: warm at the sill, falling off to the arch */
    if (glow){ const g = c.createRadialGradient(cx, base - 30, 4, cx, base - 40, 120); g.addColorStop(0, '#ffd38a'); g.addColorStop(0.45, '#ffae42'); g.addColorStop(1, '#d96b27'); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }
    /* the jali: a diagonal lattice */
    c.strokeStyle = glow ? '#2a1606' : '#6b4a2c'; c.lineWidth = 4;
    for (let k = -Hh; k < W + Hh; k += 18){
      c.beginPath(); c.moveTo(k, 0); c.lineTo(k + Hh, Hh); c.stroke();
      c.beginPath(); c.moveTo(k, Hh); c.lineTo(k + Hh, 0); c.stroke();
    }
    c.restore();
    /* the sill */
    if (!glow){ c.fillStyle = '#5a3a22'; c.fillRect(cx - w / 2 - 14, base, w + 28, 9); }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  };
  return { map: paint(false), glow: paint(true) };
}

/* sal-wood planking: horizontal boards with dark seams, grain and iron pins */
function plankTex(){
  return canvasTex(256, (c, S) => {
    const r = rng(31);
    c.fillStyle = '#7a5434'; c.fillRect(0, 0, S, S);
    const n = 8, bh = S / n;
    for (let i = 0; i < n; i++){
      const y = i * bh, tone = 0.82 + r() * 0.3;
      c.fillStyle = 'rgb(' + Math.round(118 * tone) + ',' + Math.round(82 * tone) + ',' + Math.round(52 * tone) + ')';
      c.fillRect(0, y + 1, S, bh - 2);
      c.strokeStyle = 'rgba(40,24,12,0.35)'; c.lineWidth = 1;
      for (let k = 0; k < 5; k++){ const yy = y + 4 + r() * (bh - 8); c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(S * 0.3, yy + r() * 3 - 1.5, S * 0.7, yy + r() * 3 - 1.5, S, yy); c.stroke(); }
      c.fillStyle = '#2a190c'; c.fillRect(0, y, S, 2);
      const jx = r() * S; c.fillRect(jx, y, 2, bh);
    }
    c.fillStyle = '#3a2a1c';
    for (let x = 16; x < S; x += 64) for (let i = 0; i < n; i++){ c.beginPath(); c.arc(x, i * bh + bh / 2, 2.2, 0, 6.283); c.fill(); }
  });
}

/* terracotta tiles: courses of half-round tiles, warm and uneven */
function tileTex(){
  return canvasTex(256, (c, s) => {
    const r = rng(8);
    c.fillStyle = '#a84a2e'; c.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 16){
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#7a2f1c'); g.addColorStop(0.45, '#d0784e'); g.addColorStop(1, '#7f321e');
      c.fillStyle = g; c.fillRect(x, 0, 16, s);
    }
    c.fillStyle = 'rgba(70,24,12,0.55)';
    for (let y = 0; y < s; y += 32) c.fillRect(0, y, s, 3);
    mottle(c, s, r, 260, ['#e39a6c', '#6e2a16', '#b85a38'], 0.3, 1, 5);
  }, 1, 1);
}

function woodTex(base, dark){
  return canvasTex(256, (c, s) => {
    const r = rng(19);
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    c.strokeStyle = dark; c.lineWidth = 2;
    for (let x = 0; x < s; x += 21){ c.globalAlpha = 0.9; c.fillStyle = dark; c.fillRect(x, 0, 2, s); }
    c.globalAlpha = 0.25;
    for (let i = 0; i < 90; i++){ const x = r() * s; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 4, s * 0.3, x - 4, s * 0.6, x + 2, s); c.stroke(); }
    c.globalAlpha = 1;
  }, 1, 1);
}

function stoneTex(){
  return canvasTex(256, (c, s) => {
    const r = rng(23);
    c.fillStyle = '#cdb48c'; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(120,92,60,0.6)'; c.lineWidth = 2;
    for (let y = 0; y < s; y += 32){
      c.beginPath(); c.moveTo(0, y); c.lineTo(s, y); c.stroke();
      const off = (y / 32) % 2 ? 0 : 32;
      for (let x = off; x < s; x += 64){ c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); }
    }
    mottle(c, s, r, 600, ['#e8d6b4', '#a88c64', '#bfa479'], 0.35, 1, 4);
  }, 1, 1);
}

function groundTex(base, spots){
  return canvasTex(256, (c, s) => {
    const r = rng(29);
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    mottle(c, s, r, 900, spots, 0.3, 1, 6);
  }, 1, 1);
}

/* a palm frond: a midrib with many leaflets, drawn on a transparent canvas */
function frondTex(){
  const t = canvasTex(256, (c, s) => {
    c.clearRect(0, 0, s, s);
    c.strokeStyle = '#3f6a26'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, 0); c.stroke();
    for (let y = 8; y < s; y += 7){
      const len = (s / 2 - 8) * Math.sin(Math.PI * (1 - y / s) * 0.95 + 0.1);
      c.strokeStyle = y % 14 ? '#4f8a2e' : '#3c6f22'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(s / 2, y + 6); c.lineTo(s / 2 - len, y - 10); c.stroke();
      c.beginPath(); c.moveTo(s / 2, y + 6); c.lineTo(s / 2 + len, y - 10); c.stroke();
    }
  }, 1, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function stripeTex(a, b){
  const t = canvasTex(128, (c, s) => {
    for (let i = 0; i < 8; i++){ c.fillStyle = i % 2 ? b : a; c.fillRect(i * s / 8, 0, s / 8, s); }
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, s - 10, s, 10);
  }, 1, 1);
  return t;
}

/* ---------------- geometry helpers ---------------- */
/* every geometry gets a colour attribute (its tint), so a whole material's worth merges into one */
function tint(geo, color){
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){ col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (geo.index) return geo.toNonIndexed();
  return geo;
}

/* a box whose texture repeats by size: u every `bu` metres, v every `bv` metres */
function box(w, h, d, bu, bv){
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++){
    const f = Math.floor(i / 4);
    const su = f < 2 ? d : w, sv = f === 2 || f === 3 ? d : h;
    uv.setXY(i, uv.getX(i) * su / bu, uv.getY(i) * sv / bv);
  }
  return g;
}

/* slice part of a non-indexed geometry (a draw group) into a geometry of its own */
function slice(geo, start, count){
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']){
    const a = geo.attributes[k]; if (!a) continue;
    out.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize));
  }
  return out;
}
/* extrude a shape and return its caps and its sides separately (they take different materials) */
function extrude(shape, depth, uvScale, cs){
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: cs || 14 });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
  const gr = g.groups;
  return { caps: slice(g, gr[0].start, gr[0].count), sides: slice(g, gr[1].start, gr[1].count) };
}

/* the chaitya vault's cross-section: a horseshoe arch with a small point at the crown */
function vaultShape(w, h){
  const s = new THREE.Shape();
  const R = w * 0.5, cy = h - R;
  const half = w / 2;
  const a0 = Math.asin(Math.max(-1, Math.min(1, (0 - cy) / R)));
  s.moveTo(-half, 0);
  s.absarc(0, cy, R, Math.PI - a0, a0, true);
  s.lineTo(half, 0);
  s.lineTo(-half, 0);
  return s;
}
function vaultRing(w, h, t, n){
  const outer = vaultShape(w, h);
  const inner = vaultShape(w - t * 2, h - t);
  const hole = new THREE.Path(inner.getPoints(n || 24).map(p => new THREE.Vector2(p.x, p.y + 0.001)));
  outer.holes.push(hole);
  return outer;
}

export function buildCity(ctx){
  const { scene, phone } = ctx;
  const r = rng(1234);
  const P = PLAN;
  const T = (g, x, y, z, ry) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

  const fac = facadeTextures();
  const M = {
    facade: new THREE.MeshStandardMaterial({ map: fac.map, vertexColors: true, roughness: 0.88,
      emissive: 0xffae42, emissiveMap: fac.glow, emissiveIntensity: 0 }),
    plaster: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    tile: new THREE.MeshStandardMaterial({ map: tileTex(), vertexColors: true, roughness: 0.78 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTex('#6a4528', '#3a2412'), vertexColors: true, roughness: 0.82 }),
    plank: new THREE.MeshStandardMaterial({ map: plankTex(), vertexColors: true, roughness: 0.8 }),
    stone: new THREE.MeshStandardMaterial({ map: stoneTex(), vertexColors: true, roughness: 0.86 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7, vertexColors: true }),
    quay: new THREE.MeshStandardMaterial({ map: groundTex('#b59c74', ['#cdb48a', '#8f7652', '#a68a62']), roughness: 0.95 }),
    bank: new THREE.MeshStandardMaterial({ map: groundTex('#5d7a34', ['#6f8f3c', '#4a6328', '#7c8a42']), roughness: 1 }),
    land: new THREE.MeshStandardMaterial({ map: groundTex('#6b7f3e', ['#7a8f48', '#56692f']), roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    frond: new THREE.MeshStandardMaterial({ map: frondTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true }),
    polished: new THREE.MeshPhysicalMaterial({ color: 0xdcc497, roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
    pot: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 })
  };
  /* night windows: each house carries aLit = (seed, share of its upper windows lit,
     its ground floor's glow). A window is a cell of the facade's UV grid (one bay of
     one floor); the ground floor is the first row. Lit windows flicker a little. */
  const winT = { value: 0 };
  M.facade.onBeforeCompile = sh => {
    sh.uniforms.uWinT = winT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLit;\nvarying vec3 vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLit;\nuniform float uWinT;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec2 cell = floor(vEmissiveMapUv + 0.001);
        float hsh = fract(sin(dot(cell + vLit.x * 61.7, vec2(12.9898, 78.233))) * 43758.5453);
        float lit = cell.y < 0.5 ? vLit.z : step(hsh, vLit.y);
        float fl = 0.84 + 0.16 * sin(uWinT * 5.3 + hsh * 40.0) * sin(uWinT * 1.7 + hsh * 17.0);
        totalEmissiveRadiance *= lit * fl;
      }`);
  };
  M.quay.map.repeat.set(140, 4); M.bank.map.repeat.set(60, 3); M.land.map.repeat.set(400, 240);
  const awnings = [stripeTex('#d9822b', '#f4e4c2'), stripeTex('#a8302c', '#f1dcc0'), stripeTex('#2f4f8f', '#efe3c9'), stripeTex('#c99a2a', '#7a2a1c')]
    .map(t => new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));

  const G = {}; for (const k in M) G[k] = [];
  /* small oil lamps, drawn together as one set of points: [x, y, z, size] */
  const lampField = [];
  const palaceFlags = [];
  /* a separate stream of randomness for the lights, so the city's layout does not change */
  const lr = rng(4242);
  const LIT = {
    house: () => { const dark = lr() < 0.36; return [lr(), dark ? 0 : 0.28 + lr() * 0.4, lr() < 0.34 ? 0.55 + lr() * 0.45 : 0]; },
    shop: () => [lr(), lr() < 0.3 ? 0 : 0.3 + lr() * 0.35, lr() < 0.55 ? 0.7 + lr() * 0.3 : 0.15],
    palace: () => [lr(), 0.5, 0.9],
    gallery: () => [lr(), 0.9, 1],
    vihara: () => [lr(), 0.3, 0.75]
  };
  let ghost = false;          // true while a house is laid out but not built (the plaza)
  const add = (k, geo, color, lit) => {
    if (ghost) return;
    const g = tint(geo, color || WHITE);
    if (k === 'facade'){
      /* `lit` is a picker (LIT.house), or one already picked [seed, share, glow] */
      const v = typeof lit === 'function' ? lit() : lit || LIT.house(), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++){ a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2]; }
      g.setAttribute('aLit', new THREE.BufferAttribute(a, 3));
    }
    G[k].push(g);
  };
  const WHITE = new THREE.Color(1, 1, 1);
  const col = h => new THREE.Color(h);

  /* ---------- ground: the far land, the river bank and the quay ---------- */
  const land = new THREE.Mesh(new THREE.PlaneGeometry(7000, 4200), M.land);
  land.rotation.x = -Math.PI / 2; land.position.set(0, P.quay.y - 0.4, P.quay.z1 - 2090);
  land.receiveShadow = true;
  scene.add(land);
  const quay = new THREE.Mesh(new THREE.PlaneGeometry(LONG.x1 - LONG.x0 + 30, P.quay.z0 - P.quay.z1), M.quay);
  quay.rotation.x = -Math.PI / 2; quay.position.set((LONG.x0 + LONG.x1) / 2, P.quay.y, (P.quay.z0 + P.quay.z1) / 2);
  quay.receiveShadow = true;
  scene.add(quay);
  /* the earthen bank either side of the ghats: a slope from the water up to the quay */
  {
    const s = new THREE.Shape();
    s.moveTo(0, -1); s.lineTo(0, 0.25); s.lineTo(-(P.quay.z0 - P.water) * -1, P.quay.y); s.lineTo(-(P.quay.z0 - P.water) * -1, -1); s.lineTo(0, -1);
    const mk = (x0, x1) => {
      const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false });
      g.rotateY(-Math.PI / 2); g.translate(x1, 0, P.water);
      const m = new THREE.Mesh(g, M.bank); m.receiveShadow = true; scene.add(m);
    };
    mk(LONG.x0 - 15, P.ghat.x0); mk(P.ghat.x1, 2400); mk(-3000, LONG.sonX - 190);
  }

  /* ---------- the ghats ---------- */
  {
    const n = P.ghat.steps, rise = P.ghat.top / n, run = P.ghat.depth / n, w = P.ghat.x1 - P.ghat.x0;
    for (let i = 0; i < n; i++){
      const y = (i + 1) * rise;
      add('stone', T(box(w, y + 1, run + 0.02, 3, 1.2), (P.ghat.x0 + P.ghat.x1) / 2, (y - 1) / 2, P.water - run * (i + 0.5)), col('#efe4d0'));
    }
    /* stone side walls of the ghat, with plinths for lamps */
    for (const x of [P.ghat.x0 - 1, P.ghat.x1 + 1]){
      add('stone', T(box(2, P.ghat.top + 2, P.ghat.depth + 1.2, 2, 2), x, P.ghat.top / 2, P.water - P.ghat.depth / 2), col('#e2d2b6'));
      add('stone', T(box(2.6, 0.6, 2.6, 2, 2), x, P.ghat.top + 1.3, P.water - 0.8), col('#f1e6d2'));
    }
    /* small shrines on the ghat: two stone platforms with chhatris of timber posts */
    for (const x of [-16, 6]){
      add('stone', T(box(5, 0.6, 3.4, 2, 2), x, 0.9, P.water - 1.4), col('#f6eee0'));
    }
  }

  /* ---------- the market quay: stalls, awnings, goods ---------- */
  const lampSpots = [];
  {
    const stalls = Math.floor((P.stalls.x1 - P.stalls.x0) / 7.5);
    for (let i = 0; i < stalls; i++){
      const x = P.stalls.x0 + 3.5 + i * 7.5 + (r() - 0.5) * 1.2, z = P.stalls.z + (r() - 0.5) * 1.4;
      const w = 5.4 + r() * 1.2;
      /* posts and counter */
      for (const dx of [-w / 2, w / 2]) for (const dz of [-1.4, 1.6]) add('wood', T(box(0.18, dz > 0 ? 3.0 : 3.8, 0.18, 1, 3), x + dx, P.quay.y + (dz > 0 ? 1.5 : 1.9), z + dz), col('#c9a27a'));
      add('wood', T(box(w - 0.4, 1.0, 1.2, 2, 1), x, P.quay.y + 0.5, z + 1.1), col('#d8b38a'));
      /* the awning: a sloping striped cloth */
      const aw = new THREE.PlaneGeometry(w + 0.6, 3.6, 4, 1);
      aw.rotateX(-Math.PI / 2 + 0.28);
      aw.translate(x, P.quay.y + 3.45, z + 0.1);
      const am = new THREE.Mesh(aw, awnings[i % awnings.length]); am.castShadow = true; am.receiveShadow = true; scene.add(am);
      /* goods: pots, baskets and heaps of spice */
      for (let k = 0; k < 6; k++){
        const gx = x - w / 2 + 0.6 + k * (w - 1.2) / 5, gz = z + 1.0;
        const kind = (i + k) % 3;
        if (kind === 0){
          const pot = new THREE.SphereGeometry(0.32, 10, 8); pot.scale(1, 0.9, 1);
          add('pot', T(pot, gx, P.quay.y + 1.3, gz), col(['#b2552e', '#1d1d20', '#c58a3a'][k % 3]));
        } else if (kind === 1){
          add('pot', T(new THREE.ConeGeometry(0.38, 0.5, 10), gx, P.quay.y + 1.25, gz), col(['#e0a91e', '#c23a1d', '#d86f1a', '#7a9a2a'][k % 4]));
        } else {
          add('pot', T(new THREE.CylinderGeometry(0.4, 0.3, 0.42, 10), gx, P.quay.y + 1.2, gz), col('#c9a066'));
        }
      }
      /* pots stacked on the ground */
      for (let k = 0; k < 3; k++) add('pot', T(new THREE.SphereGeometry(0.42, 10, 8), x - w / 2 + 0.6 + k * 0.95, P.quay.y + 0.4, z - 0.9), col(k % 2 ? '#a9502c' : '#c46a3a'));
      lampSpots.push(new THREE.Vector3(x + w / 2, P.quay.y + 3.4, z + 1.7));
    }
  }

  /* ---------- the wall: battered stone plinth, sal-wood palisade, buttresses, eaves ---------- */
  const W = P.wall;
  const runs = [[LONG.x0, P.gate.x - P.gate.half], [P.gate.x + P.gate.half, LONG.x1]];
  for (const [x0, x1] of runs){
    const len = x1 - x0, cx = (x0 + x1) / 2;
    /* the plinth: a trapezoid prism, wider at its foot */
    const ps = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.2, 0), new THREE.Vector2(1.3, W.base - P.quay.y), new THREE.Vector2(-1.6, W.base - P.quay.y)]);
    const pe = extrude(ps, len, 0.5);
    for (const g of [pe.caps, pe.sides]){ g.rotateY(Math.PI / 2); g.translate(x0, P.quay.y, W.z); add('stone', g, col('#e0ceb0')); }
    /* the palisade: two rows of planked sal-wood, the inner row lower, a walk between */
    add('plank', T(box(len, W.top - W.base, 0.9, 3, 3), cx, (W.base + W.top) / 2, W.z + 0.35), col('#e2c9a8'));
    add('plank', T(box(len, W.top - W.base - 1.6, 0.8, 3, 3), cx, (W.base + W.top - 1.6) / 2, W.z - 1.9), col('#d2b896'));
    add('wood', T(box(len, 0.3, 2.2, 3, 1), cx, W.top - 1.7, W.z - 0.8), col('#5e3c22'));
    /* horizontal planking bands */
    for (const y of [W.base + 1.6, W.base + 4.6]) add('wood', T(box(len, 0.35, 1.9, 3, 1), cx, y, W.z + 0.1), col('#6e4a2c'));
    /* angled raker buttresses */
    for (let x = x0 + 1.5; x < x1 - 1; x += 3.4){
      const b = box(0.42, 6.4, 0.42, 1, 3);
      b.rotateX(-0.42); b.translate(x, W.base + 2.4, W.z + 2.2);
      add('wood', b, col('#8a6040'));
    }
    /* terracotta eaves along the top */
    const es = new THREE.Shape([new THREE.Vector2(-1.4, 0), new THREE.Vector2(1.4, 0), new THREE.Vector2(0, 0.9)]);
    const ee = extrude(es, len, 0.5);
    for (const g of [ee.sides]){ g.rotateY(Math.PI / 2); g.translate(x0, W.top, W.z); add('tile', g, col('#ffffff')); }
  }

  /* a chaitya vault: tiled sides, a plaster gable with a teak horseshoe frame and finials.
     `lite` is the house version: fewer segments in the arch and its ring, octahedral
     finials, about a quarter of the triangles, for the hundreds of roofs in the wards.
     `finish(k, geo, colour)` lets the ward houses add it in their own turned frame. */
  function vault(x, y, z, w, h, d, facing, lite, finish){
    const cs = lite ? 6 : 14;
    const sh = vaultShape(w, h);
    const e = extrude(sh, d, 0.25, cs);
    for (const [g, k, c] of [[e.sides, 'tile', '#ffffff'], [e.caps, 'wood', '#b58658']]){
      g.translate(0, 0, -d / 2); if (facing) g.rotateY(facing); g.translate(x, y, z);
      if (finish) finish(k, g, col(c)); else add(k, g, col(c));
    }
    const ring = extrude(vaultRing(w + 0.3, h + 0.2, 0.42, lite ? 4 : 24), 0.35, 0.5, lite ? 4 : 14);
    for (const g of [ring.caps, ring.sides]){
      g.translate(0, 0, d / 2 - 0.05); if (facing) g.rotateY(facing); g.translate(x, y, z);
      if (finish) finish('wood', g, col('#7a4e2c')); else add('wood', g, col('#7a4e2c'));
    }
    /* finials along the ridge (kalasha) */
    for (let k = -1; k <= 1; k++){
      const f = lite ? new THREE.OctahedronGeometry(0.2, 0) : new THREE.SphereGeometry(0.28, 8, 6);
      f.translate(0, h + 0.15, k * d * 0.33); if (facing) f.rotateY(facing); f.translate(x, y, z);
      if (finish) finish('pot', f, col('#d4a43a')); else add('pot', f, col('#d4a43a'));
    }
  }

  /* ---------- watchtowers ---------- */
  const torches = [];
  const riverTowers = [-170, -128, -88, -54, 4, 44, 86, 128, 170];
  for (let x = 212; x < LONG.x1 - 10; x += 42) riverTowers.push(x);
  for (let x = -212; x > LONG.x0 + 10; x -= 42) riverTowers.push(x);
  for (const x of riverTowers){
    const z = W.z, top = 19.5;
    add('wood', T(box(5.2, top - W.base, 5.2, 2.6, 3), x, (top + W.base) / 2, z), col('#9c714b'));
    /* the open gallery with its lattice */
    add('facade', T(box(6, 3.2, 6, 3, 3.2), x, top + 1.6, z), col('#c79a6a'), LIT.gallery);
    add('wood', T(box(6.6, 0.4, 6.6, 3, 1), x, top, z), col('#5e3c22'));
    vault(x, top + 3.2, z, 5.6, 3.2, 6.8, Math.PI / 2);
    /* arrow slits */
    for (const y of [W.base + 3, W.base + 7]) add('plaster', T(box(0.35, 1.6, 0.1, 1, 1), x, y, z + 2.62), col('#1a120c'));
    torches.push(new THREE.Vector3(x, top - 0.5, z + 3.2));
    lampField.push([x, top + 0.6, z, 3.4]);
  }

  /* the railed gallery (vedika) round the gallery of a gate tower: teak posts
     at the corners and the mid sides, two rails between them; `rot` turns it
     with a wall that runs at an angle */
  function railedGallery(x, y, z, s, rot){
    const place = (w, hh, d, px, py, pz) => {
      const g = box(w, hh, d, 1, 1);
      g.translate(px, py, pz);
      if (rot) g.rotateY(rot);
      g.translate(x, y, z);
      add('wood', g, col('#5c391f'));
    };
    for (const [px, pz] of [[s, s], [-s, s], [s, -s], [-s, -s], [s, 0], [-s, 0], [0, s], [0, -s]])
      place(0.2, 1.32, 0.2, px, 0.66, pz);
    for (const ry of [0.86, 1.24]){
      place(s * 2, 0.12, 0.14, 0, ry, s); place(s * 2, 0.12, 0.14, 0, ry, -s);
      place(0.14, 0.12, s * 2, s, ry, 0); place(0.14, 0.12, s * 2, -s, ry, 0);
    }
  }

  /* ---------- the gatehouse ---------- */
  {
    const gx = P.gate.x, z = W.z, top = 23;
    for (const s of [-1, 1]){
      const x = gx + s * (P.gate.half + 4);
      add('stone', T(box(9.5, W.base - P.quay.y + 0.5, 10, 3, 2), x, (W.base + P.quay.y) / 2, z + 0.6), col('#eadbc0'));
      add('wood', T(box(8, top - W.base, 8, 2.6, 3), x, (top + W.base) / 2, z), col('#a57a52'));
      /* two storeys: a floor band and a lit lattice band on each */
      add('wood', T(box(8.5, 0.5, 8.5, 3, 1), x, 14.6, z), col('#5e3c22'));
      for (const yy of [10.8, 19.2]) add('facade', T(box(8.25, 3.0, 8.25, 3.6, 3.0), x, yy, z), col('#c79a6a'), LIT.gallery);
      add('facade', T(box(8.6, 3.6, 8.6, 4.3, 3.6), x, top + 1.8, z), col('#e9c98f'), LIT.gallery);
      add('wood', T(box(9.2, 0.45, 9.2, 3, 1), x, top, z), col('#5e3c22'));
      railedGallery(x, top, z, 4.55, 0);
      vault(x, top + 3.6, z, 6.4, 3.4, 8.6, Math.PI / 2);
      torches.push(new THREE.Vector3(x + s * -4.2, 13, z + 4.4));
    }
    /* the covered gallery bridging the towers */
    add('facade', T(box(P.gate.half * 2 + 0.2, 4.6, 6, 3.7, 4.6), gx, 16.3, z), col('#f0d9aa'), LIT.gallery);
    add('wood', T(box(P.gate.half * 2 + 1, 0.5, 7, 3, 1), gx, 13.9, z + 0.3), col('#5e3c22'));
    const ps = new THREE.Shape([new THREE.Vector2(-P.gate.half - 0.6, 0), new THREE.Vector2(P.gate.half + 0.6, 0), new THREE.Vector2(0, 2.4)]);
    const pr = extrude(ps, 6.6, 0.25);
    for (const [g, k, c] of [[pr.sides, 'tile', '#ffffff'], [pr.caps, 'plaster', '#efe2c6']]){ g.translate(0, 0, -3.3); g.translate(gx, 18.6, z); add(k, g, col(c)); }
    /* the carved lintel and the open gate */
    add('wood', T(box(P.gate.half * 2 + 0.6, 1.4, 2.2, 1.2, 1.4), gx, 13, z + 0.8), col('#6b4426'));
    add('plaster', T(box(P.gate.half * 2, 9.6, 0.6, 1, 1), gx, P.quay.y + 4.8, z - 0.4), col('#2a1b10'));
    for (const s of [-1, 1]){
      const leaf = box(P.gate.half, 9.4, 0.4, 1.2, 2);
      leaf.translate(-s * P.gate.half / 2, 0, 0); leaf.rotateY(s * 1.1); leaf.translate(gx + s * P.gate.half, P.quay.y + 4.7, z + 0.8);
      add('wood', leaf, col('#7d5230'));
    }
  }

  /* ---------- the townhouses ---------- */
  const tints = ['#f3e8cf', '#ecc98a', '#e7a87e', '#cfe0c2', '#f6dfa6', '#e9b9a2', '#bfd3d8', '#f1d4b0'].map(col);
  const rows = [
    { z: -80, h: [10, 15], d: [8, 10] },
    { z: -93, h: [14, 21], d: [9, 11] },
    { z: -108, h: [17, 25], d: [10, 13] },
    { z: -124, h: [15, 23], d: [10, 13] }
  ];
  const treeSpots = [];
  rows.forEach((row, ri) => {
    let x = -300 + r() * 10;
    while (x < 300){
      const w = 7 + r() * 6;
      const cx = x + w / 2;
      x += w + 0.6 + r() * 2.6;
      if (ri < 2 && Math.abs(cx - P.gate.x) < 6) { treeSpots.push([cx, row.z]); continue; }   // the street behind the gate
      if (r() < 0.1){ treeSpots.push([cx, row.z - 2]); continue; }
      let h = row.h[0] + r() * (row.h[1] - row.h[0]);
      /* before the Kukkutarama the back two rows give way to its plaza, and the
         front two stay low, so the court reads from the river (the random stream
         runs on unchanged, so the rest of the city keeps its layout) */
      const plaza = cx > 36 && cx < 124;
      ghost = (plaza && ri >= 2) || (ri >= 2 && Math.abs(cx - P.gate.x) < 22);
      if (plaza && ri < 2) h = Math.min(h, 11.5);
      const d = row.d[0] + r() * (row.d[1] - row.d[0]);
      const z = row.z + (r() - 0.5) * 3;
      const c = tints[Math.floor(r() * tints.length)];
      add('facade', T(box(w, h, d, w / Math.max(1, Math.round(w / 4)), 5), cx, P.quay.y + h / 2, z), c, ri < 2 ? LIT.shop : LIT.house);
      const roofY = P.quay.y + h;
      const kind = r();
      if (kind < 0.14){
        vault(cx, roofY, z, d * 0.8, Math.min(3.6, d * 0.34), w * 0.92, Math.PI / 2);
      } else if (kind < 0.84){
        /* a pitched tiled roof, its ridge along the street */
        const rs = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.6, 0), new THREE.Vector2(d / 2 + 0.6, 0), new THREE.Vector2(0, d * 0.34)]);
        const re = extrude(rs, w + 1, 0.25);
        for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', c]]){
          g.translate(0, 0, -(w + 1) / 2); g.rotateY(Math.PI / 2); g.translate(cx, roofY, z); add(k, g, cc);
        }
      } else {
        /* a flat terrace with a whitewashed parapet and a small pavilion */
        add('white', T(box(w + 0.3, 1.1, d + 0.3, 2, 1), cx, roofY + 0.55, z), col('#f7f3ea'));
        add('quay', T(box(w - 0.4, 0.2, d - 0.4, 1, 1), cx, roofY + 0.6, z));
        const pw = Math.min(4.2, w * 0.45);
        for (const dx of [-pw / 2, pw / 2]) for (const dz of [-pw / 2, pw / 2]) add('wood', T(box(0.25, 2.6, 0.25, 1, 2), cx + dx, roofY + 1.9, z + dz), col('#8a5a34'));
        vault(cx, roofY + 3.2, z, pw + 0.8, 2.2, pw + 1.6, Math.PI / 2);
      }
      /* a teak balcony on the upper floor of some houses */
      if (r() < 0.55 && h > 11){
        const by = P.quay.y + 5 * Math.floor(h / 5 - 1) + 0.2;
        add('wood', T(box(w * 0.78, 0.35, 1.5, 2, 1), cx, by, z + d / 2 + 0.75), col('#7a4e2c'));
        add('wood', T(box(w * 0.78, 1.1, 0.16, 1.1, 1.1), cx, by + 0.7, z + d / 2 + 1.45), col('#5c391f'));
        for (let k = 0; k < 4; k++) add('wood', T(box(0.18, 2.4, 0.18, 1, 1), cx - w * 0.36 + k * w * 0.24, by + 1.3, z + d / 2 + 1.4), col('#5c391f'));
      }
      ghost = false;
    }
  });

  /* ---------- the city behind the river wall ----------
     Seen when the camera pulls back: a grid of lanes and townhouses, the main
     avenue running inland from the gate, the 80-pillared hall at Kumhrar, a royal
     precinct with its tank, gardens, and the palisade closing the city on three
     more sides, with a moat beyond it. */
  const CITY = { x0: -300, x1: 300, z0: -128, z1: -400 };
  const reserved = [
    [80, -172, 48, 45],        // the Kukkutarama: stupa, court, vihara, the pillar's plaza
    [-140, -215, 42, 33],      // the pillared hall, its ponds and trees
    [-232, -215, 72, 8],       // the ceremonial canal from the west moat to the hall
    [-28, -350, 54, 52],       // the royal precinct, on the avenue's axis
    [232, -338, 22, 19],       // Agam Kuan's courtyard
    ...MARKETS,                // the market squares
    [-205, -330, 38, 30],      // a garden
    [190, -250, 34, 30],       // a garden
    [P.gate.x, -186, 22, 116]  // the main avenue and its arcades, from the river wall to the palace gate
  ];
  const free = (x, z, pad) => !reserved.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad);
  const innerTrees = [];
  const roofP = (cx, y, z, w, d) => {
    const rs = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.5, 0), new THREE.Vector2(d / 2 + 0.5, 0), new THREE.Vector2(0, d * 0.32)]);
    const re = extrude(rs, w + 0.8, 0.25);
    for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', col('#efe2c6')]]){
      g.translate(0, 0, -(w + 0.8) / 2); g.rotateY(Math.PI / 2); g.translate(cx, y, z); add(k, g, cc);
    }
  };
  /* the ground of the city: packed earth and stone, inside the walls */
  const cityGround = new THREE.Mesh(new THREE.PlaneGeometry(CITY.x1 - CITY.x0, P.wall.z - CITY.z1), M.quay.clone());
  cityGround.material.map = M.quay.map.clone(); cityGround.material.map.repeat.set(40, 22); cityGround.material.map.needsUpdate = true;
  cityGround.rotation.x = -Math.PI / 2; cityGround.position.set(0, P.quay.y + 0.01, (P.wall.z + CITY.z1) / 2);
  cityGround.receiveShadow = true; scene.add(cityGround);
  /* ---------- the house library ----------
     The city behind the river wall was a grid of plain boxes; now each house is
     drawn from six Mauryan kinds, by a seeded draw of its own and by where it
     stands: taller and richer by the avenue and the palace, humbler thatched
     huts in clusters toward the palisade and the river. The footprints, the
     lanes and the random stream that lays out the blocks are the same as
     before. (a) two or three storeys, each upper one stepped back, under a
     chaitya vault whose horseshoe gable faces the lane; (b) a courtyard house,
     four ranges round an open court, their gables facing in, a small torana at
     the door; (c) a pillared veranda below and a railed vedika balcony above;
     (d) a flat terrace with a rooftop pavilion (kutagara); (e) a one-storey
     thatched hut; (f) a long low workshop with a ridge vent, open bays and
     stacked goods. */
  const houseSpots = [], courtWells = [], houseKinds = {};
  function wardHouse(x, z, yaw, W, D, h, c, lit, floors){
    const q = rng(Math.abs(Math.round(x * 97.3 + z * 61.7)) + 8000);
    /* every part is built in the house's own frame (the front faces +z, y = 0 is
       the ground) and then turned to face its lane and set in the ward */
    const put = (k, g, cc, l) => { if (yaw) g.rotateY(yaw); g.translate(x, P.quay.y, z); add(k, g, cc, l); };
    const boxAt = (k, w, hh, d, cx, cy, cz, cc, bu, bv) => {
      const g = box(w, hh, d, bu || 2, bv || 1); g.translate(cx, cy, cz); put(k, g, cc);
    };
    const post = (px, pz, ph, yb, cc, r0, seg) => {
      const g = new THREE.CylinderGeometry(r0, r0, ph, seg || 6, 1, true); g.translate(px, yb + ph / 2, pz); put('wood', g, cc);
    };
    /* a storey of wall: the facade's rows count floors from the ground up, so an
       upper storey is shifted by its row and glows like an upper floor */
    const wall = (w, hh, d, cx, yb, cz, cc, row) => {
      const g = box(w, hh, d, w / Math.max(1, Math.round(w / 4)), 5);
      if (row){ const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + row); }
      g.translate(cx, yb + hh / 2, cz); put('facade', g, cc, lit);
    };
    /* a pitched tiled roof: ridge along x, or along z when `alongZ` */
    const gable = (span, base, rise, cx, yb, cz, alongZ) => {
      const rs = new THREE.Shape([new THREE.Vector2(-base / 2 - 0.4, 0), new THREE.Vector2(base / 2 + 0.4, 0), new THREE.Vector2(0, rise)]);
      const re = extrude(rs, span + 0.8, 0.25);
      for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', col('#efe2c6')]]){
        g.translate(0, 0, -(span + 0.8) / 2);
        if (!alongZ) g.rotateY(Math.PI / 2);
        g.translate(cx, yb, cz); put(k, g, cc);
      }
    };
    /* a thatched half-barrel: a curved shell with its two gable ends closed */
    const thatch = (W2, D2, rise, yb) => {
      const r0 = D2 * 0.56, k = rise / r0;
      const g = new THREE.CylinderGeometry(r0, r0, W2 + 0.7, 6, 1, true, 0, Math.PI);
      g.rotateZ(Math.PI / 2); g.scale(1, k, 1); g.translate(0, yb, 0); put('plaster', g, col('#b08c52'));
      for (const s of [-1, 1]){
        const cg = new THREE.CircleGeometry(r0, 6, 0, Math.PI);
        cg.rotateY(s * Math.PI / 2); cg.scale(1, k, 1); cg.translate(s * (W2 + 0.7) / 2, yb, 0);
        put('plaster', cg, col('#a07c46'));
      }
    };
    /* the walls' tint is shifted a little and the roofs vary, so no two neighbours match */
    const tint2 = c.clone().multiplyScalar(0.9 + q() * 0.18);
    const door = (px, zf, ww) => {
      boxAt('plaster', ww, 2.2, 0.12, px, 1.05, zf + 0.02, col('#1a120c'));
      boxAt('wood', ww + 0.7, 0.28, 0.42, px, 2.36, zf + 0.12, col('#5a3a22'));
    };
    /* where it stands: by the avenue and the palace is rich, by the palisade and the river poor */
    const nearAve = Math.max(0, 1 - Math.abs(x - P.gate.x) / 46);
    const nearPal = Math.max(0, 1 - Math.hypot(x - P.palace.x, z - P.palace.z) / 90);
    const wallD = Math.min(P.wall.z - z, z - CITY.z1, CITY.x1 - Math.abs(x), Math.abs(x - CITY.x0));
    const nearWall = Math.max(0, 1 - wallD / 34);
    const rich = nearAve * 0.85 + nearPal * 0.85 - nearWall * 0.8;
    const cluster = 0.5 + 0.5 * Math.sin(x * 0.055 + 1.1) * Math.sin(z * 0.07 + 0.5);
    const hutP = Math.max(0, 0.1 + nearWall * 0.42 + cluster * 0.18 * (0.5 + nearWall) - Math.max(0, rich) * 0.3);
    const richP = Math.max(0.06, Math.min(0.92, 0.34 + rich * 0.5));
    const p = q();
    let type;
    if (p < hutP) type = 'hut';
    else {
      const u = (p - hutP) / (1 - hutP);
      if (u < richP * 0.5) type = 'stepped';
      else if (u < richP * 0.5 + 0.13) type = 'pavilion';
      else if (u < richP * 0.5 + 0.34) type = 'veranda';
      else if (u < richP * 0.5 + 0.64) type = 'court';
      else if (u < richP * 0.5 + 0.88) type = 'workshop';
      else type = floors > 1 ? 'veranda' : 'hut';
    }

    if (type === 'stepped'){
      /* two or three storeys, each upper one stepped back, topped by a barrel
         vault whose horseshoe gable faces the lane */
      const fl = Math.max(2, floors || 2), sh2 = h / fl;
      let w = W, d = D, zc = 0, yb = 0;
      for (let f = 0; f < fl; f++){
        wall(w, sh2, d, 0, yb, zc, tint2, f);
        yb += sh2;
        if (f < fl - 1){
          /* the terrace of this storey, with a tiled eave along its front */
          boxAt('tile', w - 0.5, 0.16, 0.9, 0, yb - 0.1, zc + d / 2 - 0.35, WHITE, 2, 2);
          w -= 0.7 + q() * 0.4; d -= 0.8 + q() * 0.4; zc -= 0.4 + q() * 0.2;
        }
      }
      vault(0, yb, zc, w + 0.2, 2.7 + q() * 0.9, d * 0.9, 0, true, (k, g, cc) => put(k, g, cc));
      door((q() - 0.5) * W * 0.36, D / 2, 1.5);
    } else if (type === 'court'){
      /* four ranges round an open court, their gable roofs facing in, one
         entrance with a small torana; a paved court, sometimes a ring well */
      const rw = Math.min(2.7, W * 0.3), rd = Math.min(2.7, D * 0.3);
      const cw = W - 2 * rw, cd = D - 2 * rd, hc = 4.1 + q() * 1.0;
      const hb = floors >= 3 ? Math.max(hc, Math.min(h, 2 * hc)) : floors === 2 ? Math.min(h, 2 * hc + 0.4) : hc;
      wall(W, hc, rd, 0, 0, D / 2 - rd / 2, tint2, 0);
      gable(W, rd, rd * 0.52, 0, hc, D / 2 - rd / 2, true);
      wall(W, hb, rd, 0, 0, -D / 2 + rd / 2, tint2, 0);
      if (hb > hc + 0.5) wall(W, hb - hc, rd, 0, hc, -D / 2 + rd / 2, tint2, 1);
      gable(W, rd, rd * 0.52, 0, hb, -D / 2 + rd / 2, true);
      for (const s of [-1, 1]){
        wall(rw, hc, cd, s * (W / 2 - rw / 2), 0, 0, tint2, 0);
        gable(cd, rw, rw * 0.52, s * (W / 2 - rw / 2), hc, 0, false);
      }
      boxAt('stone', cw + 0.2, 0.1, cd + 0.2, 0, 0.05, 0, col('#e2cfac'), 2, 2);
      /* the entrance: a dark doorway framed by a small torana, two posts and a
         curved architrave with lifted ends */
      door(0, D / 2, 1.3);
      for (const s of [-1, 1]) post(s * 0.95, D / 2 + 0.32, 2.9, 0, col('#b58658'), 0.13);
      const arch = box(2.5, 0.34, 0.34, 2, 1);
      const pa = arch.attributes.position;
      for (let v = 0; v < pa.count; v++) pa.setY(v, pa.getY(v) + 0.3 * Math.pow(Math.abs(pa.getX(v)) / 1.25, 2));
      arch.translate(0, 3.0, D / 2 + 0.32); put('wood', arch, col('#c9a27a'));
      if (q() < 0.55) courtWells.push([x, z, Math.min(cw, cd)]);
    } else if (type === 'veranda'){
      /* a pillared veranda on the ground floor and a railed vedika balcony above */
      const fl = Math.max(2, floors || 2), sh2 = h / fl;
      const vd = Math.min(2.0, D * 0.24), zb = -vd / 2;
      for (let f = 0; f < fl; f++) wall(W, sh2, D - vd, 0, f * sh2, zb, tint2, f);
      /* the veranda: a stone floor, posts on the lane, a beam across their heads */
      boxAt('stone', W, 0.2, vd, 0, 0.1, D / 2 - vd / 2, col('#e4d3b2'), 2, 2);
      const nx = Math.max(3, Math.round(W / 2.6) + 1);
      for (let k = 0; k < nx; k++)
        post(-W / 2 + 0.25 + k * (W - 0.5) / (nx - 1), D / 2 - 0.3, sh2 - 0.3, 0.2, col('#5a3a22'), 0.15);
      boxAt('wood', W, 0.3, 0.34, 0, sh2 - 0.12, D / 2 - 0.3, col('#3b281b'));
      /* the balcony: a teak floor on the first storey, its railing of posts and rails */
      const bw = W * 0.92, bd = vd + 0.3;
      boxAt('wood', bw, 0.24, bd, 0, sh2 + 0.12, D / 2 - bd / 2, col('#7a4e2c'), 2, 2);
      const np = Math.max(3, Math.round(bw / 2.3));
      for (let k = 0; k < np; k++)
        post(-bw / 2 + 0.12 + k * (bw - 0.24) / (np - 1), D / 2 - 0.12, 1.15, sh2 + 0.24, col('#5c391f'), 0.09);
      boxAt('wood', bw, 0.12, 0.14, 0, sh2 + 1.32, D / 2 - 0.12, col('#5c391f'));
      boxAt('wood', bw, 0.09, 0.1, 0, sh2 + 0.86, D / 2 - 0.12, col('#6b4426'));
      gable(W + 0.5, D - vd + 1.8, (D - vd) * (0.26 + q() * 0.1), 0, fl * sh2, zb + 0.6, false);
      door((q() - 0.5) * W * 0.3, D / 2 - vd, 1.4);
    } else if (type === 'pavilion'){
      /* a flat terrace with a whitewashed parapet and a kutagara on its roof:
         four posts and a small barrel vault */
      wall(W, h, D, 0, 0, 0, tint2, 0);
      boxAt('quay', W - 0.5, 0.14, D - 0.5, 0, h + 0.07, 0, WHITE, 2, 2);
      for (const [w2, d2, px, pz] of [[W + 0.3, 0.45, 0, D / 2], [W + 0.3, 0.45, 0, -D / 2], [0.45, D + 0.3, W / 2, 0], [0.45, D + 0.3, -W / 2, 0]])
        boxAt('white', w2, 0.9, d2, px, h + 0.45, pz, col('#f6f1e6'));
      const pw = Math.min(3.8, W * 0.46);
      for (const dx of [-pw / 2, pw / 2]) for (const dz of [-pw / 2, pw / 2])
        post(dx, dz, 2.5, h + 0.14, col('#8a5a34'), 0.17);
      vault(0, h + 2.64, 0, pw + 0.8, 2.0, pw + 1.5, 0, true, (k, g, cc) => put(k, g, cc));
      door((q() - 0.5) * W * 0.3, D / 2, 1.4);
    } else if (type === 'hut'){
      /* a humble one-storey house under a curved thatch, its walls a muddier tint */
      const hh = 3.8 + q() * 0.8;
      wall(W, hh, D, 0, 0, 0, tint2.clone().lerp(col('#d9c3a0'), 0.3), 0);
      thatch(W, D, D * (0.26 + q() * 0.08), hh);
      door((q() - 0.5) * W * 0.3, D / 2, 1.2);
    } else {
      /* a workshop or warehouse: a long low hall with a ridge vent, open bays on
         the lane and stacked goods before them */
      const hh = 3.8 + q() * 1.1, rise = D * (0.26 + q() * 0.08);
      wall(W, hh, D, 0, 0, 0, tint2, 0);
      gable(W, D, rise, 0, hh, 0, false);
      /* the ridge vent, raised over the ridge on short posts */
      boxAt('wood', W * 0.56, 0.36, 0.9, 0, hh + rise + 0.46, 0, col('#5a3a22'));
      for (const s of [-1, 1]) boxAt('wood', 0.18, 0.5, 0.18, s * W * 0.22, hh + rise + 0.05, 0, col('#3b281b'));
      /* the open bays: posts along the lane, a beam, dark openings and a lean-to */
      const nb = 3;
      for (let k = 0; k <= nb; k++) post(-W / 2 + 0.2 + k * (W - 0.4) / nb, D / 2 + 0.25, hh - 0.2, 0, col('#6b4527'), 0.17);
      boxAt('wood', W + 0.4, 0.32, 0.4, 0, hh - 0.15, D / 2 + 0.25, col('#3b281b'));
      for (let k = 0; k < nb; k++)
        boxAt('plaster', (W - 0.4) / nb - 0.5, 2.3, 0.1, -W / 2 + 0.2 + (k + 0.5) * (W - 0.4) / nb, 1.2, D / 2 + 0.06, col('#1a120c'));
      const le = box(W + 0.4, 0.2, 1.5, 2, 2); le.rotateX(0.26); le.translate(0, hh + 0.02, D / 2 + 0.55); put('tile', le, WHITE);
      /* stacked goods: crates of timber and jars of red and black ware */
      for (let k = 0; k < 3; k++){
        const ch = 0.5 + q() * 0.4;
        boxAt('wood', 0.7 + q() * 0.3, ch, 0.62, (q() - 0.5) * W * 0.5, ch / 2, D / 2 + 0.35, col('#c9a27a'));
      }
      for (let k = 0; k < 2; k++){
        const g = new THREE.CylinderGeometry(0.26, 0.19, 0.52, 6);
        g.translate((k ? 1 : -1) * W * 0.28, 0.26, D / 2 + 0.34); put('pot', g, col(k ? '#1c1d1f' : '#a64b32'));
      }
    }
    houseKinds[type] = (houseKinds[type] || 0) + 1;
  }

  /* blocks between lanes: houses along each block's edges, courtyards and trees inside */
  const lanesX = 46, lanesZ = 36, budget = phone ? 220 : 460;
  let built = 0;
  for (let bz = CITY.z0; bz > CITY.z1 + 20 && built < budget; bz -= lanesZ){
    for (let bx = CITY.x0 + 10; bx < CITY.x1 - 20 && built < budget; bx += lanesX){
      const cx = bx + lanesX / 2, cz = bz - lanesZ / 2;
      if (!free(cx, cz, 8)) continue;
      /* the four edges of the block, each lined with two or three houses */
      const edges = [[cx, bz - 5, 0], [cx, bz - lanesZ + 9, 0], [bx + 6, cz, 1], [bx + lanesX - 10, cz, 1]];
      for (const [ex, ez, side] of edges){
        const n = side ? 2 : 3;
        for (let k = 0; k < n; k++){
          if (r() < 0.12){ innerTrees.push([ex + (r() - 0.5) * 8, ez + (r() - 0.5) * 8]); continue; }
          const span = side ? lanesZ - 14 : lanesX - 12;
          const off = -span / 2 + (k + 0.5) * span / n;
          const x = side ? ex : ex + off, z = side ? ez + off : ez;
          if (!free(x, z, 4)) continue;
          const w = side ? 7 + r() * 3 : span / n - 0.6, d = side ? span / n - 0.6 : 7 + r() * 3;
          const h = 7 + r() * 9;
          const c = tints[Math.floor(r() * tints.length)];
          const roll = r();
          /* the front faces the lane this edge looks on: +z north, -z south, +x east, -x west */
          const yaw = side ? (ex < cx ? Math.PI / 2 : -Math.PI / 2) : (ez > cz ? 0 : Math.PI);
          const floors = h >= 13.2 ? 3 : h >= 9.2 ? 2 : 1;
          const lit = LIT.house();
          wardHouse(x, z, yaw, side ? d : w, side ? w : d, h, c, lit, floors);
          houseSpots.push([x, z, w / 2, d / 2]);
          built++;
        }
      }
      /* a tree or two in the courtyard */
      if (r() < 0.75) innerTrees.push([cx + (r() - 0.5) * 10, cz + (r() - 0.5) * 8]);
      const extra = phone ? (lr() < 0.5 ? 1 : 0) : 1 + (lr() < 0.6 ? 1 : 0);
      for (let k = 0; k < extra; k++) innerTrees.push([cx + (lr() - 0.5) * 14, cz + (lr() - 0.5) * 10]);
    }
  }
  /* ---------- the main avenue: the processional way from the water-gate to the palace ----------
     Paved, with a stone-capped drain along each side (slotted grates every few
     metres), and lined from end to end with merchants' arcades: a colonnade on
     the street, striped awnings, a teak balcony above. */
  const awnG = awnings.map(() => []);
  {
    const ax = P.gate.x, za = P.wall.z - 4, zb = P.palace.gateZ + 6, len = za - zb, zm = (za + zb) / 2, y0 = P.quay.y;
    add('stone', T(box(16, 0.14, len, 4, 4), ax, y0 + 0.07, zm), col('#e4d6ba'));
    for (const s2 of [-1, 1]){
      const dx = ax + s2 * 8.6;
      add('plaster', T(box(0.9, 0.06, len, 1, 4), dx, y0 + 0.05, zm), col('#2c2a26'));              // the channel
      for (const e of [-0.65, 0.65]) add('stone', T(box(0.42, 0.32, len, 1, 4), dx + e, y0 + 0.16, zm), col('#cbb48c'));   // the caps
      for (let z = za - 2; z > zb; z -= 4.5) add('wood', T(box(0.95, 0.08, 0.9, 1, 1), dx, y0 + 0.12, z), col('#3a2c20'));  // grates
    }
    /* the arcades, in segments between the cross lanes */
    for (const s2 of [-1, 1]){
      let z = -131;
      let n = 0;
      while (z > zb + 8){
        const L = 11 + lr() * 5;
        const zc = z - L / 2;
        z -= L + (n % 3 === 2 ? 7 : 1.2);                      // a lane every third building
        n++;
        const BD = 10, h = 9 + lr() * 5.5, bx = ax + s2 * (9.4 + 2.2 + BD / 2), fx = ax + s2 * (9.4 + 2.2);
        const c = tints[Math.floor(lr() * tints.length)];
        add('facade', T(box(BD, h, L, 4, 4.6), bx, y0 + h / 2, zc), c, LIT.shop);
        /* the roof */
        if (lr() < 0.75){
          const rs = new THREE.Shape([new THREE.Vector2(-BD / 2 - 0.6, 0), new THREE.Vector2(BD / 2 + 0.6, 0), new THREE.Vector2(0, BD * 0.32)]);
          const re = extrude(rs, L + 0.6, 0.25);
          for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', c]]){ g.translate(0, 0, -(L + 0.6) / 2); g.translate(bx, y0 + h, zc); add(k, g, cc); }
        } else {
          add('white', T(box(BD + 0.3, 1, L + 0.3, 2, 1), bx, y0 + h + 0.5, zc), col('#f6f1e6'));
        }
        /* the colonnade: posts on the street, a beam, a lean-to of tiles */
        for (let t = -L / 2 + 0.7; t <= L / 2 - 0.6; t += 2.5)
          add('wood', T(box(0.32, 3.7, 0.32, 1, 2), fx + s2 * 0.3, y0 + 1.85, zc + t), col('#5a3a22'));
        add('wood', T(box(0.4, 0.45, L, 1, 2), fx + s2 * 0.3, y0 + 3.85, zc), col('#3b281b'));
        add('tile', T(box(2.8, 0.22, L + 0.2, 1, 3).rotateZ(-s2 * 0.3), fx + s2 * 1.2, y0 + 4.4, zc), WHITE);
        /* a striped awning before the colonnade, on most shops */
        if (lr() < 0.8){
          const aw = new THREE.PlaneGeometry(L * (0.7 + lr() * 0.25), 2.4, 3, 1);
          aw.rotateX(-Math.PI / 2); aw.rotateY(s2 > 0 ? -Math.PI / 2 : Math.PI / 2);
          const g2 = aw;
          const tilt = new THREE.Matrix4().makeRotationZ(s2 * 0.32);
          g2.applyMatrix4(tilt);
          g2.translate(fx - s2 * 1.0, y0 + 3.1, zc);
          awnG[Math.floor(lr() * awnG.length)].push(g2);
        }
        /* a teak balcony on the first floor */
        if (h > 10 && lr() < 0.7){
          const by = y0 + 5.6;
          add('wood', T(box(1.4, 0.3, L * 0.7, 1, 2), fx - s2 * 0.3 + s2 * 0.4, by, zc), col('#7a4e2c'));
          add('wood', T(box(0.14, 1.0, L * 0.7, 1, 1.1), fx - s2 * 0.25, by + 0.65, zc), col('#5c391f'));
          for (let k = 0; k < 5; k++) add('wood', T(box(0.16, 2.2, 0.16, 1, 1), fx - s2 * 0.25, by + 1.2, zc - L * 0.35 + k * L * 0.175), col('#5c391f'));
        }
        /* a hanging lantern in the colonnade */
        lampField.push([fx + s2 * 0.9, y0 + 3.2, zc, 1.3]);
      }
    }
  }

  /* ---------- the 80-pillared hall at Kumhrar ----------
     An open-sided hypostyle on a raised plinth: 10 × 8 polished Chunar pillars
     at 4.57 m centres, about 7 m clear, under a coffered sal-wood ceiling, a
     hipped terracotta roof and a whitewashed cresting. Lotus ponds on either
     side, ashoka trees at the corners, and a stepped canal from the west moat
     to the landing at its entrance. */
  const pillarG = [];
  const ashokaTrees = [];
  const pondMat = new THREE.MeshStandardMaterial({ color: 0x2a5560, roughness: 0.1, metalness: 0.25 });
  /* a still pool with a stone kerb, lotus pads and a few flowers */
  function pond(x, z, w, d, y, pads){
    const wtr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pondMat);
    wtr.rotation.x = -Math.PI / 2; wtr.position.set(x, y, z); wtr.receiveShadow = true; scene.add(wtr);
    for (const [dx, dz, ww, dd] of [[0, -d / 2 - 0.4, w + 1.6, 0.8], [0, d / 2 + 0.4, w + 1.6, 0.8], [-w / 2 - 0.4, 0, 0.8, d], [w / 2 + 0.4, 0, 0.8, d]])
      add('stone', T(box(ww, 0.7, dd, 2, 1), x + dx, y + 0.1, z + dz), col('#e4d3b2'));
    for (let k = 0; k < pads; k++){
      const px = x + (lr() - 0.5) * (w - 1.5), pz = z + (lr() - 0.5) * (d - 1.2);
      add('leaf', T(new THREE.CylinderGeometry(0.55 + lr() * 0.35, 0.6, 0.06, 9), px, y + 0.04, pz), col(lr() < 0.5 ? '#3f7a34' : '#4f8a3a'));
      if (lr() < 0.35) add('pot', T(new THREE.IcosahedronGeometry(0.28, 0), px + 0.2, y + 0.3, pz), col(lr() < 0.7 ? '#e88aa6' : '#f6e7ee'));
    }
  }
  {
    const hx = -140, hz = -215, y0 = P.quay.y;
    const NX = 10, NZ = 8, SP = 4.57, H = 7;
    const spanX = (NX - 1) * SP, spanZ = (NZ - 1) * SP;           // 41.1 × 32.0 m
    const PW = spanX + 7, PD = spanZ + 7, PH = 1.6;               // the plinth
    const fy = y0 + PH;                                            // the floor
    add('stone', T(box(PW, PH, PD, 4, 1.6), hx, y0 + PH / 2, hz), col('#e6d6b8'));
    add('stone', T(box(PW + 1.2, 0.35, PD + 1.2, 4, 1), hx, y0 + 0.17, hz), col('#cdb894'));
    /* broad steps on the west (the canal) and the east */
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++){
      add('stone', T(box(1.1, PH * (k + 1) / 4, 14, 1, 1), hx + s * (PW / 2 + 4.4 - k * 1.1), y0 + PH * (k + 1) / 8, hz), col(k % 2 ? '#e1cfae' : '#d8c49f'));
    }
    /* the pillars: shaft, a polished bell at the head, a square abacus */
    const seg = phone ? 10 : 16;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++){
      const x = hx - spanX / 2 + i * SP, z = hz - spanZ / 2 + j * SP;
      pillarG.push(T(new THREE.CylinderGeometry(0.4, 0.47, H - 0.6, seg), x, fy + (H - 0.6) / 2, z));
      pillarG.push(T(new THREE.CylinderGeometry(0.62, 0.42, 0.6, seg), x, fy + H - 0.3, z));
      add('wood', T(box(1.4, 0.35, 1.4, 1, 1), x, fy + H + 0.17, z), col('#3b281b'));
    }
    /* the coffered ceiling: beams on every pillar line, a dark sal-wood soffit above */
    const by = fy + H + 0.6;
    for (let j = 0; j < NZ; j++) add('wood', T(box(spanX + 4, 0.55, 0.5, 2, 1), hx, by, hz - spanZ / 2 + j * SP), col('#3b281b'));
    for (let i = 0; i < NX; i++) add('wood', T(box(0.5, 0.55, spanZ + 4, 1, 2), hx - spanX / 2 + i * SP, by + 0.02, hz), col('#46301f'));
    add('wood', T(box(spanX + 3.4, 0.5, spanZ + 3.4, 3, 3), hx, by + 0.52, hz), col('#2f2016'));
    /* gilded bronze trim along the eaves */
    add('pot', T(box(spanX + 3.7, 0.22, spanZ + 3.7, 1, 1), hx, by + 0.88, hz), col('#c9a23a'));
    /* the hipped terracotta roof: a truncated pyramid, its flat top whitewashed */
    const ry = by + 0.95, RH = 4.4;
    const roof = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 1, RH, 4, 1, true);
    roof.rotateY(Math.PI / 4);
    {
      /* move the top ring in: the bottom covers the eaves, the top is a terrace */
      const pa = roof.attributes.position;
      for (let v = 0; v < pa.count; v++){
        const top = pa.getY(v) > 0;
        const sx = top ? (spanX - 10) / 2 : (spanX + 3) / 2, sz = top ? (spanZ - 10) / 2 : (spanZ + 3) / 2;
        pa.setX(v, Math.sign(pa.getX(v)) * sx); pa.setZ(v, Math.sign(pa.getZ(v)) * sz);
      }
      roof.computeVertexNormals();
      const uv = roof.attributes.uv;
      for (let v = 0; v < uv.count; v++) uv.setXY(v, uv.getX(v) * 22, uv.getY(v) * 3.5);
    }
    add('tile', T(roof, hx, ry + RH / 2, hz), WHITE);
    const tw = spanX - 10, td = spanZ - 10;
    add('white', T(box(tw + 0.4, 0.6, td + 0.4, 2, 1), hx, ry + RH + 0.3, hz), col('#f6f1e6'));
    /* the cresting: a whitewashed parapet of small merlons round the terrace */
    for (const [len, along, fixed, sgn] of [[tw, 'x', td / 2, 1], [tw, 'x', td / 2, -1], [td, 'z', tw / 2, 1], [td, 'z', tw / 2, -1]]){
      for (let t = -len / 2 + 0.6; t <= len / 2 - 0.5; t += 1.5){
        const x = along === 'x' ? hx + t : hx + sgn * fixed, z = along === 'x' ? hz + sgn * fixed : hz + t;
        add('white', T(box(0.7, 0.9, 0.7, 1, 1), x, ry + RH + 1.05, z), col('#fbf8f1'));
      }
    }
    for (let k = -1; k <= 1; k++) add('pot', T(new THREE.SphereGeometry(0.7, 10, 8), hx + k * 9, ry + RH + 1.3, hz), col('#d4a43a'));
    /* lamps on the plinth's edge, for the night */
    for (let t = -PW / 2 + 2; t <= PW / 2 - 2; t += 4.6) for (const s of [-1, 1]) lampField.push([hx + t, fy + 0.4, hz + s * (PD / 2 - 0.6), 1.8]);
    for (let t = -PD / 2 + 3; t <= PD / 2 - 3; t += 4.6) for (const s of [-1, 1]) lampField.push([hx + s * (PW / 2 - 0.6), fy + 0.4, hz + t, 1.8]);
    /* the lotus ponds either side, ashoka trees at the corners */
    for (const s of [-1, 1]) pond(hx, hz + s * (PD / 2 + 8.5), PW - 6, 9, y0 + 0.15, phone ? 14 : 26);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ashokaTrees.push([hx + sx * (PW / 2 + 6), hz + sz * (PD / 2 + 9)]);
    for (const sz of [-1, 1]) ashokaTrees.push([hx + 30, hz + sz * 6]);
    /* the ceremonial canal: from the west moat to a landing before the west steps,
       the water between stepped stone banks */
    const cx0 = CITY.x0 - 14, cx1 = hx - PW / 2 - 9, clen = cx1 - cx0, ccx = (cx0 + cx1) / 2, cw = 7;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(clen, cw), pondMat);
    water.rotation.x = -Math.PI / 2; water.position.set(ccx, y0 + 0.06, hz); scene.add(water);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++){
      add('stone', T(box(clen, 0.35 * (k + 1), 1.1, 4, 1), ccx, y0 + 0.17 * (k + 1), hz + s * (cw / 2 + 0.55 + k * 1.1)), col(k % 2 ? '#d9c6a2' : '#e4d3b2'));
    }
    add('stone', T(box(6, 0.5, cw + 6.6, 2, 2), cx1 + 3, y0 + 0.25, hz), col('#e1cfae'));
    for (let t = 8; t < clen - 6; t += 16) for (const s of [-1, 1]) lampField.push([cx0 + t, y0 + 1.3, hz + s * (cw / 2 + 3.4), 1.1]);
  }
  if (pillarG.length){
    const pm = new THREE.Mesh(mergeGeometries(pillarG.map(g => g.toNonIndexed())), M.polished);
    pm.castShadow = true; pm.receiveShadow = true; scene.add(pm);
  }

  /* ---------- the royal precinct: a terrace, a three-storey hall, two pavilions, a tank ---------- */
  {
    const px = P.palace.x, pz = P.palace.z, y0 = P.quay.y;
    add('stone', T(box(100, 2.4, 72, 4, 2), px, y0 + 1.2, pz), col('#eadcc0'));
    add('facade', T(box(52, 15, 26, 4.3, 5), px, y0 + 2.4 + 7.5, pz - 10), col('#f4dfae'), LIT.palace);
    for (let k = 0; k < 12; k++) lampField.push([px - 24 + k * 4.36, y0 + 3.4, pz + 3.4, 1.1]);
    for (let k = -2; k <= 2; k++) vault(px + k * 10.4, y0 + 17.4, pz - 10, 26 * 0.82, 6.2, 9.4, 0);
    for (const s of [-1, 1]){
      add('facade', T(box(16, 10, 16, 4, 5), px + s * 38, y0 + 2.4 + 5, pz - 6), col('#e9b9a2'), LIT.palace);
      vault(px + s * 38, y0 + 12.4, pz - 6, 14, 5, 16, Math.PI / 2);
    }
    /* the tank before the hall, with steps */
    add('stone', T(box(34, 0.6, 18, 2, 2), px, y0 + 2.4, pz + 20), col('#dcc9a6'));
    const tank = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ color: 0x2d5a63, roughness: 0.12, metalness: 0.2 }));
    tank.rotation.x = -Math.PI / 2; tank.position.set(px, y0 + 2.75, pz + 20); scene.add(tank);
    for (const s of [-1, 1]) for (const t of [-1, 1]) ashokaTrees.push([px + s * 44, pz + t * 28]);
    /* the compound: a plastered wall with tiled coping round the terrace */
    const gz = P.palace.gateZ, cw = 108, cd = 92, czc = gz - cd / 2;
    for (const [w, d, x, z] of [[cw, 1.2, px, gz - cd], [1.2, cd, px - cw / 2, czc], [1.2, cd, px + cw / 2, czc],
                                [cw / 2 - 11, 1.2, px - cw / 4 - 5.5, gz], [cw / 2 - 11, 1.2, px + cw / 4 + 5.5, gz]]){
      add('plaster', T(box(w, 4.2, d, 4, 4.2), x, y0 + 2.1, z), col('#e7cfa6'));
      add('tile', T(box(w + 0.5, 0.4, d + 0.5, 3, 1), x, y0 + 4.4, z), WHITE);
    }
    /* the gatehouse closing the avenue: two timber towers on stone plinths,
       a covered gallery bridging them, chaitya-vaulted roofs, banners, torches */
    const top = 16;
    for (const s2 of [-1, 1]){
      const tx = px + s2 * 8.5;
      add('stone', T(box(7.5, 3.2, 8, 3, 2), tx, y0 + 1.6, gz), col('#e6d6b8'));
      add('wood', T(box(6.2, top - 3.2, 6.6, 2.6, 3), tx, y0 + 3.2 + (top - 3.2) / 2, gz), col('#9a6c44'));
      add('facade', T(box(7, 3.6, 7.4, 3.5, 3.6), tx, y0 + top + 1.8, gz), col('#efd3a0'), LIT.gallery);
      add('wood', T(box(7.6, 0.4, 8, 3, 1), tx, y0 + top, gz), col('#5e3c22'));
      vault(tx, y0 + top + 3.6, gz, 6.2, 3.6, 8, Math.PI / 2);
      for (const y of [6, 10]) add('plaster', T(box(0.35, 1.6, 0.1, 1, 1), tx, y0 + y, gz + 3.36), col('#1a120c'));
      lampField.push([tx - s2 * 3.6, y0 + 6.5, gz + 4.2, 2.6]);
    }
    add('facade', T(box(11, 4.4, 6.4, 3.7, 4.4), px, y0 + top - 2.2, gz), col('#f0d9aa'), LIT.gallery);
    add('wood', T(box(11.6, 0.5, 7, 3, 1), px, y0 + top - 4.6, gz), col('#5e3c22'));
    vault(px, y0 + top, gz, 6, 3.2, 11.8, 0);
    /* the carved lintel over the opening, and the doors standing open */
    add('stone', T(box(11, 1.2, 1.2, 4, 1), px, y0 + top - 5.6, gz + 3.1), col('#d8c094'));
    for (const s2 of [-1, 1]){
      const leaf = box(4.2, 9, 0.4, 1.2, 2);
      leaf.translate(-s2 * 2.1, 0, 0); leaf.rotateY(s2 * 1.15); leaf.translate(px + s2 * 4.6, y0 + 4.5, gz + 0.6);
      add('wood', leaf, col('#7d5230'));
    }
    palaceFlags.push([px - 8.5, y0 + top + 7.2, gz], [px + 8.5, y0 + top + 7.2, gz]);
  }

  /* ---------- gardens ---------- */
  for (const [gx, gz, hw, hd] of [[-205, -330, 38, 30], [190, -250, 34, 30]]){
    LIFE.gardens.push({ x: gx, z: gz, w: hw * 2, d: hd * 2 });
    for (let k = 0; k < 6; k++) ashokaTrees.push([gx + (lr() - 0.5) * hw * 1.7, gz + (lr() - 0.5) * hd * 1.7]);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hd * 2), M.bank);
    g.rotation.x = -Math.PI / 2; g.position.set(gx, P.quay.y + 0.03, gz); g.receiveShadow = true; scene.add(g);
    for (let k = 0; k < 9; k++) innerTrees.push([gx + (r() - 0.5) * hw * 1.6, gz + (r() - 0.5) * hd * 1.6]);
  }

  /* ---------- the palisade on the other three sides, with towers and a moat ---------- */
  /* a run of palisade: a battered stone plinth, two rows of planked sal-wood
     with a walk between, raker buttresses outside, attalakas every 42 m with
     arrow slits, a lattice gallery, a chaitya roof and every other one a banner;
     an optional gate (at `gateAt` metres along) with a timber bridge over the moat */
  function wallRun(x0, z0, x1, z1, gateAt){
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
    const nx = -Math.sin(ang), nz = Math.cos(ang);
    const czc = (P.wall.z + CITY.z1) / 2;
    const mx0 = (x0 + x1) / 2, mz0 = (z0 + z1) / 2;
    const out = Math.sign(nx * mx0 + nz * (mz0 - czc)) || 1;    // the side away from the city's middle
    const at = t => [x0 + Math.cos(ang) * t, z0 + Math.sin(ang) * t];
    const hgt = P.wall.top - P.wall.base, ph = P.wall.base - P.quay.y;
    const GW = 9;
    const pieces = gateAt ? [[0, gateAt - GW / 2], [gateAt + GW / 2, len]] : [[0, len]];
    for (const [t0, t1] of pieces){
      const L = t1 - t0, [mx, mz] = at((t0 + t1) / 2);
      const put = (k, g, c) => { g.rotateY(-ang); g.translate(mx, 0, mz); add(k, g, c); };
      /* the battered plinth: wider at its foot, on the moat side */
      const ps = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(2.4, 0), new THREE.Vector2(1.5, ph), new THREE.Vector2(-1.8, ph)]);
      const pe = extrude(ps, L, 0.5);
      for (const g of [pe.caps, pe.sides]){
        g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2);
        if (out < 0) g.scale(1, 1, -1);
        g.translate(0, P.quay.y, 0); put('stone', g, col('#e0ceb0'));
      }
      put('plank', box(L, hgt, 0.9, 3, 3).translate(0, P.wall.base + hgt / 2, out * 0.35), col('#e2c9a8'));
      put('plank', box(L, hgt - 1.6, 0.8, 3, 3).translate(0, P.wall.base + (hgt - 1.6) / 2, -out * 1.9), col('#d2b896'));
      put('wood', box(L, 0.3, 2.2, 3, 1).translate(0, P.wall.top - 1.7, -out * 0.8), col('#5e3c22'));
      for (let t = 1.6; t < L - 1; t += 3.6){
        const b2 = box(0.42, 6.4, 0.42, 1, 3);
        b2.rotateX(-0.42 * out); b2.translate(-L / 2 + t, P.wall.base + 2.4, out * 2.3);
        put('wood', b2, col('#8a6040'));
      }
      const es = new THREE.Shape([new THREE.Vector2(-1.4, 0), new THREE.Vector2(1.4, 0), new THREE.Vector2(0, 0.9)]);
      const ee = extrude(es, L, 0.5);
      ee.sides.translate(0, 0, -L / 2); ee.sides.rotateY(Math.PI / 2); ee.sides.translate(0, P.wall.top, out * 0.35);
      put('tile', ee.sides, WHITE);
    }
    /* the attalakas */
    let n = 0;
    for (let t = 20; t < len - 10; t += 42){
      if (gateAt && Math.abs(t - gateAt) < 14) continue;
      const [tx, tz] = at(t), top = 19.5;
      add('wood', T(box(5.2, top - P.wall.base, 5.2, 2.6, 3), tx, (top + P.wall.base) / 2, tz), col('#9c714b'));
      add('facade', T(box(6, 3.2, 6, 3, 3.2), tx, top + 1.6, tz), col('#c79a6a'), LIT.gallery);
      lampField.push([tx, top + 0.6, tz, 3.4]);   // a brazier on the tower's gallery
      vault(tx, top + 3.2, tz, 5.6, 3.2, 6.8, Math.PI / 2 - ang);
      for (const y of [P.wall.base + 3, P.wall.base + 7, P.wall.base + 11])
        add('plaster', T(box(0.35, 1.5, 0.12, 1, 1).rotateY(-ang), tx + nx * out * 2.62, y, tz + nz * out * 2.62), col('#1a120c'));
      if (n++ % 2 === 0) palaceFlags.push([tx + nx * out * 1.5, top + 6.8, tz + nz * out * 1.5]);
    }
    /* a side gate: two towers, a gallery bridging them, and a timber bridge over the moat */
    if (gateAt){
      const [gx, gz] = at(gateAt);
      for (const s2 of [-1, 1]){
        const tx = gx + Math.cos(ang) * s2 * (GW / 2 + 3), tz = gz + Math.sin(ang) * s2 * (GW / 2 + 3), top = 18;
        add('stone', T(box(7, ph + 0.4, 7, 3, 2).rotateY(-ang), tx, P.quay.y + (ph + 0.4) / 2, tz), col('#e6d6b8'));
        add('wood', T(box(6, top - P.wall.base, 6, 2.6, 3).rotateY(-ang), tx, (top + P.wall.base) / 2, tz), col('#a57a52'));
        /* two storeys: a floor band and a lit lattice band on each */
        add('wood', T(box(6.5, 0.45, 6.5, 3, 1).rotateY(-ang), tx, 12, tz), col('#5e3c22'));
        for (const yy of [9.3, 14.7]) add('facade', T(box(6.25, 2.7, 6.25, 2.7, 2.7).rotateY(-ang), tx, yy, tz), col('#c79a6a'), LIT.gallery);
        add('facade', T(box(6.6, 3.4, 6.6, 3.3, 3.4).rotateY(-ang), tx, top + 1.7, tz), col('#e9c98f'), LIT.gallery);
        railedGallery(tx, top, tz, 3.55, -ang);
        vault(tx, top + 3.4, tz, 5.4, 2.8, 6.4, Math.PI / 2 - ang, true);
        lampField.push([tx + nx * out * 3.6, 12, tz + nz * out * 3.6, 2.6]);
      }
      add('facade', T(box(GW + 0.4, 4, 5, 3.5, 4).rotateY(-ang), gx, 14.2, gz), col('#f0d9aa'), LIT.gallery);
      add('wood', T(box(GW + 1, 0.5, 5.6, 3, 1).rotateY(-ang), gx, 12, gz), col('#5e3c22'));
      vault(gx, 16.2, gz, 5, 2.6, GW + 0.6, -ang);
      /* the bridge: a deck on piles from the gate across the moat, with rails */
      const BL = 26, bw = 6;
      const bcx = gx + nx * out * (BL / 2 + 2), bcz = gz + nz * out * (BL / 2 + 2);
      const deck = box(bw, 0.5, BL, 1, 4); deck.rotateY(-ang);
      add('plank', T(deck, bcx, P.quay.y + 1.1, bcz), col('#d8bb94'));
      for (const s2 of [-1, 1]){
        const rl = box(0.25, 0.25, BL, 1, 4); rl.rotateY(-ang);
        add('wood', T(rl, bcx + Math.cos(ang) * s2 * (bw / 2 - 0.2), P.quay.y + 2.2, bcz + Math.sin(ang) * s2 * (bw / 2 - 0.2)), col('#5c391f'));
        for (let k = 0; k <= 6; k++){
          const d = -BL / 2 + k * BL / 6;
          const px = bcx + Math.cos(ang) * s2 * (bw / 2 - 0.2) + nx * out * d, pz = bcz + Math.sin(ang) * s2 * (bw / 2 - 0.2) + nz * out * d;
          add('wood', T(box(0.3, 2.6, 0.3, 1, 2), px, P.quay.y + 1.0, pz), col('#4a3020'));
        }
      }
    }
    /* the moat, a band of still water outside, long enough to meet at the corners */
    const moat = new THREE.Mesh(new THREE.PlaneGeometry(len + 28, 14), new THREE.MeshStandardMaterial({ color: 0x2b4f5c, roughness: 0.15, metalness: 0.15 }));
    moat.rotation.x = -Math.PI / 2; moat.rotation.z = -ang;
    moat.position.set(mx0 + nx * 12 * out, P.quay.y + 0.04, mz0 + nz * 12 * out);
    scene.add(moat);
  }
  wallRun(CITY.x0, P.wall.z, CITY.x0, CITY.z1, 229);     // the west gate, z ≈ −300
  wallRun(LONG.x0, CITY.z1, LONG.x1, CITY.z1);            // the back wall of the long city
  wallRun(LONG.x0, P.wall.z, LONG.x0, CITY.z1);            // its west wall, on the bank of the Son
  wallRun(CITY.x1, CITY.z1, CITY.x1, P.wall.z, 150);     // the east gate, z ≈ −250

  /* ---------- the Kukkutarama (Ashokarama) ----------
     A paved court: the whitewashed stupa on a raised drum terrace with its own
     railing, a square harmika and three golden chhatras; the ground vedika with
     four carved toranas at the cardinal points; a lotus tank; small votive
     stupas; and a two-storey cloistered vihara of brick, plaster and dark
     timber on three sides. The court opens to the south, where the Ashokan
     pillar stands in its plaza. */
  {
    const sx = P.stupa.x, sz = P.stupa.z, y0 = P.quay.y, R = 16.5;
    const CW = 92, CD = 84, cz = sz + 2;                     // the court
    add('stone', T(box(CW, 0.16, CD, 3, 3), sx, y0 + 0.08, cz), col('#e6d5b4'));
    /* the drum terrace: a raised round platform with its own railing and a stair */
    const DR = R + 4.2, DH = 3.4;
    add('white', T(new THREE.CylinderGeometry(DR, DR + 0.6, DH, 56), sx, y0 + DH / 2, sz), col('#efe8da'));
    add('white', T(new THREE.CylinderGeometry(DR + 0.35, DR + 0.35, 0.35, 56), sx, y0 + DH + 0.17, sz), col('#f7f2e8'));
    for (let k = 0; k < 64; k++){
      const a = k / 64 * Math.PI * 2;
      add('stone', T(box(0.32, 1.3, 0.32, 1, 1), sx + Math.cos(a) * (DR - 0.3), y0 + DH + 0.65, sz + Math.sin(a) * (DR - 0.3)), col('#eadfca'));
    }
    { const t = new THREE.TorusGeometry(DR - 0.3, 0.12, 4, 80); t.rotateX(Math.PI / 2); add('stone', T(t, sx, y0 + DH + 1.25, sz), col('#eadfca')); }
    for (let k = 0; k < 6; k++) add('white', T(box(4, DH * (k + 1) / 6, 1.1, 1, 1), sx, y0 + DH * (k + 1) / 12, sz + DR + 0.5 + (5 - k) * 1.1), col(k % 2 ? '#ece3d3' : '#f4eee2'));
    /* the anda */
    const dome = new THREE.SphereGeometry(R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.9, 1);
    add('white', T(dome, sx, y0 + DH, sz), col('#fbf9f3'));
    /* the harmika: a railed square box on the crown */
    const hy = y0 + DH + R * 0.9;
    add('white', T(box(5.4, 1.0, 5.4, 2, 1), sx, hy + 0.3, sz), col('#f3ead8'));
    for (let i = 0; i < 4; i++) for (let k = -3; k <= 3; k++){
      const off = k * 0.8, e = 2.6;
      const x = i < 2 ? sx + off : sx + (i === 2 ? -e : e), z = i < 2 ? sz + (i === 0 ? -e : e) : sz + off;
      add('stone', T(box(0.22, 2.2, 0.22, 1, 1), x, hy + 1.9, z), col('#eadfca'));
    }
    for (const y of [1.3, 2.9]) for (const [w, d, dx, dz] of [[5.4, 0.25, 0, -2.6], [5.4, 0.25, 0, 2.6], [0.25, 5.4, -2.6, 0], [0.25, 5.4, 2.6, 0]])
      add('stone', T(box(w, 0.28, d, 1, 1), sx + dx, hy + y, sz + dz), col('#efe5cf'));
    /* the yashti and three golden chhatras */
    add('wood', T(new THREE.CylinderGeometry(0.22, 0.26, 9, 8), sx, hy + 5.5, sz), col('#7a4e2c'));
    for (let k = 0; k < 3; k++){
      const rr = 2.8 - k * 0.75, yy = hy + 4.2 + k * 2.3;
      add('pot', T(new THREE.CylinderGeometry(rr * 0.35, rr, 0.55, 24), sx, yy, sz), col('#dcae3e'));
    }
    add('pot', T(new THREE.SphereGeometry(0.45, 10, 8), sx, hy + 10.3, sz), col('#e6bb4a'));
    /* the ground vedika, broken at the four gates */
    const VR = DR + 6.5;
    for (let k = 0; k < 96; k++){
      const a = k / 96 * Math.PI * 2;
      if (Math.min(...[0, 0.5, 1, 1.5, 2].map(q => Math.abs(a - q * Math.PI))) < 0.075) continue;
      add('stone', T(box(0.55, 3.1, 0.55, 1, 2), sx + Math.cos(a) * VR, y0 + 1.55, sz + Math.sin(a) * VR), col('#e9dcc4'));
    }
    for (const y of [0.95, 1.85, 2.75]){
      const t = new THREE.TorusGeometry(VR, 0.17, 4, 120); t.rotateX(Math.PI / 2);
      add('stone', T(t, sx, y0 + y, sz), col('#e9dcc4'));
    }
    add('stone', T(new THREE.CylinderGeometry(VR - 0.3, VR - 0.3, 0.2, 64), sx, y0 + 0.2, sz), col('#ddcba8'));
    /* the four toranas, facing out at the cardinal points: two posts with
       capitals, three curved architraves with scrolled ends */
    for (let q = 0; q < 4; q++){
      const ang = q * Math.PI / 2;
      const tg = [];
      const push = (g, c) => tg.push([g, c]);
      for (const s2 of [-1, 1]){
        push(box(1.05, 9.5, 1.05, 1, 3).translate(s2 * 3.6, 4.75, 0), col('#e4cfa8'));
        push(box(1.5, 1.2, 1.5, 1, 1).translate(s2 * 3.6, 10.0, 0), col('#d9c39c'));
      }
      for (let k = 0; k < 3; k++){
        const y = 10.9 + k * 1.85, L = 11.2 - k * 0.4;
        const arch = box(L, 0.75, 0.9, 3, 1);
        const pa = arch.attributes.position;
        for (let v = 0; v < pa.count; v++) pa.setY(v, pa.getY(v) + 0.32 * Math.pow(Math.abs(pa.getX(v)) / (L / 2), 2));
        push(arch.translate(0, y, 0), col(k === 1 ? '#ead6b2' : '#e3cda4'));
        for (const s2 of [-1, 1]) push(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 12).rotateX(Math.PI / 2).translate(s2 * (L / 2 + 0.25), y + 0.32, 0), col('#d6bf96'));
        if (k < 2) for (const xx of [-1.8, 0, 1.8]) push(box(0.32, 1.1, 0.32, 1, 1).translate(xx, y + 0.92, 0), col('#e4cfa8'));
      }
      push(new THREE.CylinderGeometry(0.35, 0.6, 1.2, 10).translate(0, 16.9, 0), col('#d6bf96'));
      for (const [g, c] of tg){
        g.rotateY(Math.PI / 2 - ang);
        g.translate(sx + Math.cos(ang) * (VR + 0.2), y0, sz + Math.sin(ang) * (VR + 0.2));
        add('stone', g, c);
      }
    }
    /* oil lamps along the paths: the ground path inside the vedika, and the terrace */
    for (let k = 0; k < 44; k++){
      const a = k / 44 * Math.PI * 2;
      lampField.push([sx + Math.cos(a) * (VR - 2.2), y0 + 0.6, sz + Math.sin(a) * (VR - 2.2), 1.5]);
      if (k % 2 === 0) lampField.push([sx + Math.cos(a) * (DR - 1.4), y0 + DH + 0.6, sz + Math.sin(a) * (DR - 1.4), 1.2]);
    }
    /* votive stupas in the court */
    for (const [dx, dz] of [[-34, -26], [34, -26], [-34, 22], [34, 22], [-22, 30], [22, 30]]){
      const vx = sx + dx, vz = cz + dz;
      add('white', T(new THREE.CylinderGeometry(1.9, 2.1, 1.0, 20), vx, y0 + 0.5, vz), col('#efe8da'));
      const d2 = new THREE.SphereGeometry(1.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      add('white', T(d2, vx, y0 + 1.0, vz), col('#f8f5ee'));
      add('pot', T(new THREE.CylinderGeometry(0.15, 0.55, 0.3, 10), vx, y0 + 2.8, vz), col('#d4a43a'));
      add('wood', T(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 5), vx, y0 + 3.2, vz), col('#7a4e2c'));
    }
    /* the lotus tank, east of the stupa */
    pond(sx + 31, cz + 2, 14, 22, y0 + 0.2, phone ? 10 : 18);
    /* the vihara: two storeys of cells on the west, north and east, a timber
       veranda on posts facing the court, a tiled roof */
    const ridge = (cx, y, cz2, len, dep, alongZ) => {
      const rs = new THREE.Shape([new THREE.Vector2(-dep / 2 - 0.8, 0), new THREE.Vector2(dep / 2 + 0.8, 0), new THREE.Vector2(0, dep * 0.34)]);
      const re = extrude(rs, len + 1.2, 0.25);
      for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', col('#ead9b8')]]){
        g.translate(0, 0, -(len + 1.2) / 2);
        if (!alongZ) g.rotateY(Math.PI / 2);
        g.translate(cx, y, cz2); add(k, g, cc);
      }
    };
    const VD = 8, VH = 9.6, x0 = sx - CW / 2, x1 = sx + CW / 2, z0 = cz - CD / 2, z1 = cz + CD / 2;
    const wings = [
      { cx: x0 + VD / 2, cz: (z0 + z1) / 2 - 2, len: CD - 4, alongZ: true, inward: 1 },
      { cx: x1 - VD / 2, cz: (z0 + z1) / 2 - 2, len: CD - 4, alongZ: true, inward: -1 },
      { cx: sx, cz: z0 + VD / 2, len: CW, alongZ: false, inward: 1 }
    ];
    for (const w of wings){
      const W2 = w.alongZ ? VD : w.len, D2 = w.alongZ ? w.len : VD;
      add('facade', T(box(W2, VH, D2, w.alongZ ? 4 : W2 / Math.round(W2 / 4), 4.8), w.cx, y0 + VH / 2, w.cz), col('#e4c49a'), LIT.vihara);
      /* the veranda: posts on two storeys, a floor between, the eave above */
      const vx = w.alongZ ? w.cx + w.inward * (VD / 2 + 1.6) : null, vz = w.alongZ ? null : w.cz + w.inward * (VD / 2 + 1.6);
      for (let t = -w.len / 2 + 1.5; t <= w.len / 2 - 1.5; t += 3.6){
        const px = w.alongZ ? vx : w.cx + t, pz = w.alongZ ? w.cz + t : vz;
        add('wood', T(box(0.36, VH - 0.2, 0.36, 1, 3), px, y0 + (VH - 0.2) / 2, pz), col('#4a3020'));
      }
      const sw = w.alongZ ? 3.4 : w.len, sd = w.alongZ ? w.len : 3.4;
      const sxx = w.alongZ ? w.cx + w.inward * (VD / 2 + 1.6) : w.cx, szz = w.alongZ ? w.cz : w.cz + w.inward * (VD / 2 + 1.6);
      add('wood', T(box(sw, 0.4, sd, 2, 2), sxx, y0 + VH / 2, szz), col('#5a3a22'));
      add('wood', T(box(w.alongZ ? 0.15 : w.len, 1.0, w.alongZ ? w.len : 0.15, 1.1, 1.1),
        w.alongZ ? sxx + w.inward * 1.6 : sxx, y0 + VH / 2 + 0.7, w.alongZ ? szz : szz + w.inward * 1.6), col('#3b281b'));
      add('tile', T(box(sw + 0.6, 0.3, sd + 0.6, 2, 2).rotateZ(w.alongZ ? -w.inward * 0.22 : 0).rotateX(w.alongZ ? 0 : w.inward * 0.22),
        sxx, y0 + VH + 0.1, szz), WHITE);
      ridge(w.cx, y0 + VH, w.cz, w.len, VD, w.alongZ);
    }
    /* the south side: a low wall with the gate on the stupa's axis */
    for (const sgn of [-1, 1]){
      const len = CW / 2 - 7;
      add('plaster', T(box(len, 2.6, 1.2, 4, 2.6), sx + sgn * (7 + len / 2), y0 + 1.3, z1 - 0.6), col('#e1c7a0'));
      add('tile', T(box(len + 0.4, 0.35, 1.8, 3, 1), sx + sgn * (7 + len / 2), y0 + 2.75, z1 - 0.6), WHITE);
    }
    /* the plaza between the river houses and the gate, paved, with the pillar
       on a stepped square and trees at its edges */
    add('stone', T(box(86, 0.14, 30, 3, 3), sx, y0 + 0.07, z1 + 14), col('#e2cfac'));
    for (let t = -38; t <= 38; t += 12.6) ashokaTrees.push([sx + t, z1 + 27]);
    for (let t = -36; t <= 36; t += 9) lampField.push([sx + t, y0 + 1.2, z1 + 2.2, 1.2]);
    const { x: plx, z: plz } = P.pillar;
    for (let k = 0; k < 3; k++) add('stone', T(box(14 - k * 3, 0.35, 14 - k * 3, 3, 1), plx, y0 + 0.17 + k * 0.35, plz), col(k % 2 ? '#e2cfac' : '#ead9b8'));
    for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) lampField.push([plx + dx, y0 + 1.6, plz + dz, 1.6]);
    ashokaTrees.push([plx - 11, plz - 3]);
  }

  /* ---------- the Ashokan pillar ---------- */
  {
    const { x, z } = P.pillar, y0 = P.quay.y + 1.05, h = 19;      // on the plaza's top step
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.86, h, 32), M.polished);
    shaft.position.set(x, y0 + 0.5 + h / 2, z); shaft.castShadow = true;
    scene.add(shaft);
    add('stone', T(box(3, 1, 3, 1, 1), x, y0 + 0.5, z), col('#e6d6b6'));
    /* the bell capital: an inverted lotus */
    const pts = [];
    for (let i = 0; i <= 12; i++){ const t = i / 12; pts.push(new THREE.Vector2(0.7 + 0.75 * Math.pow(t, 1.6) - 0.15 * Math.sin(t * Math.PI), t * 2.2)); }
    pts.reverse();
    const bell = new THREE.LatheGeometry(pts, 28);
    const bm = new THREE.Mesh(bell, M.polished); bm.position.set(x, y0 + 0.5 + h - 0.1, z); scene.add(bm);
    add('stone', T(new THREE.CylinderGeometry(1.25, 1.25, 0.7, 28), x, y0 + h + 2.85, z), col('#e8d2a8'));
    /* the lion, seated, facing the river */
    const lion = col('#e3c99a');
    const body = new THREE.SphereGeometry(0.62, 14, 10); body.scale(0.9, 1.1, 1.3);
    add('stone', T(body, x, y0 + h + 3.85, z - 0.1), lion);
    const mane = new THREE.SphereGeometry(0.62, 14, 10); mane.scale(1.05, 1.05, 0.9);
    add('stone', T(mane, x, y0 + h + 4.55, z + 0.35), lion);
    const head = new THREE.SphereGeometry(0.36, 12, 8); head.scale(1, 1, 1.15);
    add('stone', T(head, x, y0 + h + 4.6, z + 0.82), lion);
    for (const s of [-1, 1]) add('stone', T(box(0.26, 1.1, 0.3, 1, 1), x + s * 0.34, y0 + h + 3.75, z + 0.68), lion);
  }

  /* ---------- trees ---------- */
  const frondG = [], trunkG = [];
  function palm(x, y, z, h, lean, seed){
    const q = rng(seed);
    const top = new THREE.Vector3(x + Math.sin(lean) * h * 0.25, y + h, z + Math.cos(lean) * h * 0.08);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y, z), new THREE.Vector3(x + Math.sin(lean) * h * 0.05, y + h * 0.55, z), top);
    trunkG.push(tint(new THREE.TubeGeometry(curve, 10, 0.32, 7), col('#8a7358')));
    const n = 11;
    for (let i = 0; i < n; i++){
      const yaw = i / n * Math.PI * 2 + q() * 0.4, droop = 0.25 + q() * 0.55, len = 4.2 + q() * 1.6;
      const g = new THREE.PlaneGeometry(1.5, len, 1, 8);
      g.translate(0, len / 2, 0);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++){ const v = p.getY(k) / len; p.setZ(k, -Math.pow(v, 2) * len * droop); }
      g.rotateX(-Math.PI / 2 + 0.55);
      g.rotateY(yaw);
      g.translate(top.x, top.y, top.z);
      g.computeVertexNormals();
      frondG.push(tint(g, col(['#ffffff', '#e8f2d6', '#d7e6c2'][i % 3])));
    }
  }
  const leafG = [];
  function canopy(x, y, z, size, flowers, seed){
    const q = rng(seed);
    trunkG.push(tint(T(new THREE.CylinderGeometry(size * 0.08, size * 0.13, size * 0.9, 7), x, y + size * 0.45, z), col('#6e5a42')));
    const greens = ['#3f6f2a', '#4e8231', '#355f25', '#5a8c36'];
    for (let i = 0; i < 6; i++){
      const g = new THREE.IcosahedronGeometry(size * (0.42 + q() * 0.25), 1);
      g.scale(1, 0.82, 1);
      leafG.push(tint(T(g, x + (q() - 0.5) * size * 0.9, y + size * (0.95 + q() * 0.5), z + (q() - 0.5) * size * 0.7), col(greens[i % 4])));
    }
    for (let i = 0; i < flowers; i++){
      const g = new THREE.IcosahedronGeometry(size * (0.12 + q() * 0.08), 0);
      const a = q() * 6.28;
      leafG.push(tint(T(g, x + Math.cos(a) * size * 0.55, y + size * (1.05 + q() * 0.45), z + Math.sin(a) * size * 0.45 + size * 0.2), col(q() < 0.6 ? '#e0552a' : '#f08a2a')));
    }
  }
  /* palms along the bank and the ghat ends */
  for (let i = 0; i < 26; i++){
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? P.ghat.x0 - 6 - r() * 150 : P.ghat.x1 + 6 + r() * 150;
    palm(x, 0.6 + r() * 1.6, P.water - 2.5 - r() * 4, 9 + r() * 6, (r() - 0.5) * 0.9, 100 + i);
  }
  for (const x of [-60, -44, 32, 46, 58]) palm(x, P.quay.y, -65 + r() * 2, 11 + r() * 4, (r() - 0.5) * 0.6, 200 + x);
  /* ashoka trees in the city, and a banyan by the left of the ghats */
  for (const [x, z] of treeSpots) canopy(x, P.quay.y, z, 4.2 + r() * 2, 5, 300 + Math.round(x));
  for (let i = 0; i < 14; i++) canopy(-280 + r() * 560, P.quay.y, -76 - r() * 50, 3.6 + r() * 2.2, 4, 400 + i);
  canopy(-58, P.quay.y, -61, 7.5, 0, 77);
  canopy(-66, P.quay.y, -59, 6.2, 0, 78);
  /* trees in the city's courtyards, along the avenue, in the gardens and the precinct */
  innerTrees.forEach(([x, z], i) => canopy(x, P.quay.y, z, 3.4 + r() * 2.4, i % 3 ? 3 : 0, 500 + i));
  /* ashoka trees in flower, in the precincts */
  ashokaTrees.forEach(([x, z], i) => canopy(x, P.quay.y, z, 4.2 + lr() * 1.4, 7, 900 + i));
  /* the far tree line, beyond the moat */
  for (let i = 0; i < (phone ? 70 : 140); i++){
    const x = (r() - 0.5) * 1400, z = -440 - r() * 120;
    const g = new THREE.IcosahedronGeometry(9 + r() * 9, 0); g.scale(1, 0.7, 1);
    leafG.push(tint(T(g, x, P.quay.y + 5, z), col(['#3d5a2a', '#4a6a30', '#35502a'][i % 3])));
  }

  /* ---------- market squares: paved, ringed with stalls under striped awnings ---------- */
  for (const [mx, mz, hw, hd] of MARKETS){
    const y0 = P.quay.y;
    add('stone', T(box(hw * 2, 0.12, hd * 2, 3, 3), mx, y0 + 0.06, mz), col('#e0cca6'));
    LIFE.markets.push({ x: mx, z: mz, w: hw * 2 - 8, d: hd * 2 - 8 });
    const spots = [];
    for (let t = -hw + 4; t <= hw - 4; t += 6.5) spots.push([mx + t, mz - hd + 2.5, 0], [mx + t, mz + hd - 2.5, Math.PI]);
    for (let t = -hd + 7; t <= hd - 7; t += 6.5) spots.push([mx - hw + 2.5, mz + t, Math.PI / 2], [mx + hw - 2.5, mz + t, -Math.PI / 2]);
    for (const [sx2, sz2, ry] of spots){
      const w = 4.4 + lr();
      for (const dx of [-w / 2, w / 2]) add('wood', T(box(0.16, 2.9, 0.16, 1, 2), sx2 + Math.cos(ry) * dx, y0 + 1.45, sz2 - Math.sin(ry) * dx), col('#c9a27a'));
      add('wood', T(box(w - 0.4, 0.9, 1.1, 2, 1).rotateY(ry), sx2, y0 + 0.45, sz2), col('#d8b38a'));
      const aw = new THREE.PlaneGeometry(w + 0.5, 3.0, 3, 1);
      aw.rotateX(-Math.PI / 2 + 0.3); aw.rotateY(ry); aw.translate(sx2, y0 + 3.0, sz2);
      awnG[Math.floor(lr() * awnG.length)].push(aw);
      for (let k = 0; k < 3; k++) add('pot', T(new THREE.SphereGeometry(0.28, 8, 6).scale(1, 0.7, 1), sx2 + (lr() - 0.5) * (w - 1), y0 + 1.0, sz2 + (lr() - 0.5) * 0.6),
        col(['#c8741f', '#e0b040', '#a8302c', '#6a8f3a', '#a64b32'][Math.floor(lr() * 5)]));
    }
    ashokaTrees.push([mx, mz]);
    for (const [dx, dz] of [[-hw + 1, -hd + 1], [hw - 1, -hd + 1], [-hw + 1, hd - 1], [hw - 1, hd - 1]]) lampField.push([mx + dx, y0 + 2.6, mz + dz, 1.6]);
  }

  /* ---------- Agam Kuan: the unfathomable well ----------
     A brick-walled court in the eastern quarter. The well is open to the sky:
     4.5 m across, ringed by a low stepped parapet of fired brick with a stone
     cap, the water dark far down. Beside it a small brick shrine under a
     chaitya roof, with offerings of pots, marigolds and lamps. */
  {
    const { x: wx, z: wz } = P.well, y0 = P.quay.y, CW = 40, CD = 34;
    add('stone', T(box(CW, 0.14, CD, 3, 3), wx, y0 + 0.07, wz), col('#d9c3a0'));
    for (const [w, d, x, z] of [[CW, 1, wx, wz - CD / 2], [1, CD, wx - CW / 2, wz], [1, CD, wx + CW / 2, wz],
                                [CW / 2 - 4, 1, wx - CW / 4 - 2, wz + CD / 2], [CW / 2 - 4, 1, wx + CW / 4 + 2, wz + CD / 2]]){
      add('plaster', T(box(w, 2.4, d, 2, 1), x, y0 + 1.2, z), col('#9c523b'));
      add('tile', T(box(w + 0.4, 0.3, d + 0.4, 2, 1), x, y0 + 2.55, z), WHITE);
    }
    /* the parapet: three brick steps up to the rim, a stone cap */
    const R = 2.25, prof = [[R, 0.25], [R, 1.25], [R + 0.7, 1.25], [R + 0.7, 0.85], [R + 1.35, 0.85], [R + 1.35, 0.45], [R + 2.0, 0.45], [R + 2.0, 0]];
    const lathe = new THREE.LatheGeometry(prof.map(([r2, y]) => new THREE.Vector2(r2, y)), 48);
    add('plaster', T(lathe, wx, y0, wz), col('#a2543a'));
    add('stone', T(new THREE.TorusGeometry(R + 0.35, 0.36, 4, 48).rotateX(Math.PI / 2).scale(1, 0.4, 1), wx, y0 + 1.3, wz), col('#d8c6a4'));
    /* the shaft's dark brick and the water far below (drawn as a deep, still disc) */
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.2, 40, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x3a1d12, roughness: 0.95, side: THREE.BackSide }));
    shaft.position.set(wx, y0 + 0.65, wz); scene.add(shaft);
    const deep = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshStandardMaterial({ color: 0x05090b, roughness: 0.04, metalness: 0.6 }));
    deep.rotation.x = -Math.PI / 2; deep.position.set(wx, y0 + 0.1, wz); scene.add(deep);
    /* a timber frame with a pulley over the well */
    for (const s2 of [-1, 1]) add('wood', T(box(0.25, 3.2, 0.25, 1, 2), wx + s2 * (R + 0.6), y0 + 2.6, wz), col('#5a3a22'));
    add('wood', T(box(2 * R + 1.6, 0.25, 0.3, 1, 1), wx, y0 + 4.15, wz), col('#4a3020'));
    add('wood', T(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10).rotateX(Math.PI / 2), wx, y0 + 3.85, wz), col('#3b281b'));
    /* the shrine: a small brick cell on a plinth under a chaitya roof, its door to the well */
    const sx = wx + 12, sz = wz - 8;
    add('stone', T(box(6, 0.6, 6, 2, 1), sx, y0 + 0.3, sz), col('#d8c6a4'));
    add('plaster', T(box(4.2, 3.4, 4.2, 2, 2), sx, y0 + 0.6 + 1.7, sz), col('#a95f44'));
    add('wood', T(box(1.2, 2.0, 0.12, 1, 1), sx - 2.11, y0 + 1.6, sz, Math.PI / 2), col('#2a1a10'));
    vault(sx, y0 + 4.0, sz, 4.6, 2.4, 5, Math.PI / 2);
    /* offerings: pots, heaps of marigolds, a lamp at the door and round the rim */
    for (let k = 0; k < 7; k++){
      const a = lr() * 6.28, rr = 0.6 + lr() * 0.6;
      add('pot', T(new THREE.SphereGeometry(0.22, 8, 6), sx - 3 + Math.cos(a) * rr, y0 + 0.75, sz + Math.sin(a) * rr), col(lr() < 0.6 ? '#a64b32' : '#c9a23a'));
      add('leaf', T(new THREE.IcosahedronGeometry(0.2, 0), sx - 3.2 + (lr() - 0.5) * 1.6, y0 + 0.7, sz + (lr() - 0.5) * 2), col(lr() < 0.6 ? '#f08a1a' : '#e8c020'));
    }
    lampField.push([sx - 2.6, y0 + 1.0, sz, 1.4]);
    for (let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2; lampField.push([wx + Math.cos(a) * (R + 0.4), y0 + 1.55, wz + Math.sin(a) * (R + 0.4), 1.0]); }
    ashokaTrees.push([wx - 13, wz - 9], [wx - 13, wz + 9]);
  }

  /* ---------- the quays: more ghats, piers, warehouses, hoists, goods ---------- */
  {
    const y0 = P.quay.y;
    /* two more flights of stepped ghats along the bank */
    for (const [gx0, gx1] of [[-152, -112], [84, 124], [-430, -396], [330, 366], [560, 600], [840, 872], [1180, 1212], [-760, -730]]){
      const n = P.ghat.steps, rise = P.ghat.top / n, run = P.ghat.depth / n, w = gx1 - gx0;
      for (let i = 0; i < n; i++){
        const y = (i + 1) * rise;
        add('stone', T(box(w, y + 1, run + 0.02, 3, 1.2), (gx0 + gx1) / 2, (y - 1) / 2, P.water - run * (i + 0.5)), col(i % 2 ? '#e8dcc4' : '#efe4d0'));
      }
      for (const x of [gx0 - 1, gx1 + 1]) add('stone', T(box(2, P.ghat.top + 1.4, P.ghat.depth + 1.2, 2, 2), x, P.ghat.top / 2, P.water - P.ghat.depth / 2), col('#e2d2b6'));
      lampSpots.push(new THREE.Vector3(gx0 - 1, P.ghat.top + 1.9, P.water - 0.8), new THREE.Vector3(gx1 + 1, P.ghat.top + 1.9, P.water - 0.8));
    }
    /* timber piers on piles, out into the river */
    const piers = [-196, -84, 66, 152, 210];
    for (const px of piers){
      add('plank', T(box(3.2, 0.35, 16, 1, 4).rotateY(Math.PI / 2).rotateY(-Math.PI / 2), px, 1.7, P.water + 6), col('#d6b48a'));
      for (let k = 0; k < 5; k++) for (const s2 of [-1, 1])
        add('wood', T(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 6), px + s2 * 1.4, 0.2, P.water - 1 + k * 3.6), col('#4a3020'));
      lampField.push([px + 1.4, 2.9, P.water + 13.5, 1.3]);
    }
    /* two-storey brick warehouses on the quay, against the wall */
    for (const wx of [-236, -212, -188, -100, 76, 104, 178, 202, 228]){
      const L = 16 + lr() * 4, D = 6.2, H = 8.4;
      const wz = P.wall.z + 2.8 + D / 2 + 1.2;
      add('plaster', T(box(L, H, D, 2, 2), wx, y0 + H / 2, wz), col(lr() < 0.5 ? '#9c523b' : '#a95f44'));
      add('stone', T(box(L + 0.3, 0.5, D + 0.3, 2, 1), wx, y0 + 0.25, wz), col('#cdb894'));
      for (let k = -1; k <= 1; k++) add('wood', T(box(2.4, 3.2, 0.2, 1, 1), wx + k * L * 0.3, y0 + 1.6, wz + D / 2 + 0.02), col('#2a1a10'));
      add('wood', T(box(L - 1, 0.3, 1.4, 2, 1), wx, y0 + 4.6, wz + D / 2 + 0.7), col('#5a3a22'));
      add('wood', T(box(L - 1, 0.9, 0.12, 2, 1), wx, y0 + 5.2, wz + D / 2 + 1.35), col('#3b281b'));
      for (let k = -2; k <= 2; k++) add('wood', T(box(1.1, 1.6, 0.15, 1, 1), wx + k * L * 0.19, y0 + 6.5, wz + D / 2 + 0.02), col('#3b281b'));
      const rs = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.7, 0), new THREE.Vector2(D / 2 + 0.7, 0), new THREE.Vector2(0, D * 0.34)]);
      const re = extrude(rs, L + 0.8, 0.25);
      for (const [g, k, cc] of [[re.sides, 'tile', WHITE], [re.caps, 'plaster', col('#9c523b')]]){ g.translate(0, 0, -(L + 0.8) / 2); g.rotateY(Math.PI / 2); g.translate(wx, y0 + H, wz); add(k, g, cc); }
      if (lr() < 0.6) lampField.push([wx, y0 + 3.4, wz + D / 2 + 0.6, 1.2]);
      /* goods before the door: pots of red ware and black polished ware, timber */
      for (let k = 0; k < 9; k++){
        const gx = wx - L / 2 + 1 + lr() * (L - 2), gz = wz + D / 2 + 1.6 + lr() * 2.6;
        add('pot', T(new THREE.SphereGeometry(0.42, 8, 6).scale(1, 1.2, 1), gx, y0 + 0.5, gz), col(lr() < 0.75 ? '#a64b32' : '#1c1d1f'));
      }
      if (lr() < 0.6) for (let k = 0; k < 6; k++)
        add('wood', T(new THREE.CylinderGeometry(0.22, 0.22, 5, 6).rotateZ(Math.PI / 2), wx + L / 2 - 3, y0 + 0.25 + Math.floor(k / 3) * 0.42, wz + D / 2 + 1.4 + (k % 3) * 0.46), col('#8a6040'));
    }
    /* cargo hoists on the piers: a post, a slanting boom, a rope and a bale */
    for (const px of [-196, -84, 66, 152]){
      const hx = px - 1.4, hz = P.water + 4;
      add('wood', T(box(0.4, 7, 0.4, 1, 3), hx, 1.7 + 3.5, hz), col('#5a3a22'));
      const boom = box(0.28, 7, 0.28, 1, 3); boom.rotateX(1.0); boom.translate(hx, 1.7 + 6.4, hz + 2.6);
      add('wood', boom, col('#6a4528'));
      add('wood', T(box(0.06, 3, 0.06, 1, 1), hx, 1.7 + 6.2, hz + 5.6), col('#2a1a10'));
      add('wood', T(box(1.2, 1, 1.2, 1, 1), hx, 1.7 + 4.2, hz + 5.6), col('#c9a27a'));
    }
  }

  /* ---------- the fleet: flat-bottomed cargo barges and swan-prowed boats ---------- */
  const fleet = [];
  {
    const boatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    function hullGeo(L, B, H, c){
      const g = box(L, H, B, 2, 1);
      const pa = g.attributes.position;
      for (let v = 0; v < pa.count; v++){
        const x = pa.getX(v), y = pa.getY(v);
        if (y > 0) pa.setX(v, x * 1.08);                         // flared sheer
        if (Math.abs(x) > L * 0.4 && y < 0) pa.setX(v, x * 0.8);  // a raked, flat-bottomed punt
      }
      g.computeVertexNormals();
      return tint(g, col(c));
    }
    function barge(seed){
      const q = rng(seed), parts = [];
      const L = 11 + q() * 5, B = 3.2 + q() * 0.6;
      parts.push(T(hullGeo(L, B, 1.2, q() < 0.5 ? '#5e3c22' : '#6b4527'), 0, 0.3, 0));
      parts.push(tint(T(box(L * 0.98, 0.12, B * 0.9, 2, 1), 0, 0.95, 0), col('#a7835a')));
      const n = 3 + Math.floor(q() * 4);
      for (let k = 0; k < n; k++){
        const kind = q();
        const x = -L * 0.32 + k * (L * 0.64 / Math.max(1, n - 1));
        if (kind < 0.4) parts.push(tint(T(box(1.3, 1.0, 1.3, 1, 1), x, 1.5, (q() - 0.5) * 1.2), col('#c9a27a')));
        else if (kind < 0.75) parts.push(tint(T(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 1.2, 1), x, 1.5, (q() - 0.5) * 1.4), col(q() < 0.7 ? '#a64b32' : '#1c1d1f')));
        else parts.push(tint(T(new THREE.SphereGeometry(0.6, 8, 6).scale(1.2, 0.7, 0.9), x, 1.35, (q() - 0.5) * 1.2), col('#e8d8b0')));
      }
      /* a thatched hood aft */
      const hood = new THREE.CylinderGeometry(1.4, 1.4, 2.6, 10, 1, true, 0, Math.PI);
      hood.rotateZ(Math.PI / 2); hood.rotateX(Math.PI / 2); hood.rotateY(Math.PI / 2);
      parts.push(tint(T(hood, L * 0.32, 1.1, 0), col('#b8945a')));
      parts.push(tint(T(box(0.12, 3.6, 0.12, 1, 1), -L * 0.45, 2.4, 0), col('#4a3020')));   // the pole
      return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
    }
    function swan(seed){
      const q = rng(seed), parts = [];
      const L = 10 + q() * 3;
      parts.push(T(hullGeo(L, 2.4, 1.0, '#7a2a1c'), 0, 0.3, 0));
      parts.push(tint(T(box(L * 0.95, 0.2, 2.6, 2, 1), 0, 0.85, 0), col('#d4a43a')));
      /* the swan's neck and head at the prow, gilded */
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(L * 0.45, 0.8, 0), new THREE.Vector3(L * 0.6, 2.2, 0), new THREE.Vector3(L * 0.55, 3.6, 0), new THREE.Vector3(L * 0.63, 4.2, 0)]);
      parts.push(tint(new THREE.TubeGeometry(curve, 10, 0.24, 6, false), col('#e0b44a')));
      parts.push(tint(T(new THREE.SphereGeometry(0.42, 8, 6), L * 0.64, 4.25, 0), col('#f1d27a')));
      parts.push(tint(T(new THREE.ConeGeometry(0.15, 0.6, 6).rotateZ(-Math.PI / 2), L * 0.72, 4.2, 0), col('#c8741f')));
      parts.push(tint(T(new THREE.ConeGeometry(0.5, 1.6, 6).rotateZ(0.6), -L * 0.52, 1.4, 0), col('#e0b44a')));   // the tail
      /* a small pavilion amidships */
      for (const dx of [-1.4, 1.4]) for (const dz of [-0.9, 0.9]) parts.push(tint(T(box(0.12, 1.8, 0.12, 1, 1), dx, 1.8, dz), col('#d4a43a')));
      parts.push(tint(T(box(3.4, 0.25, 2.4, 1, 1), 0, 2.8, 0), col('#a8302c')));
      parts.push(tint(T(new THREE.ConeGeometry(1.9, 1.0, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75), 0, 3.4, 0), col('#d4a43a')));
      return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
    }
    const moored = [[-196, -1, 'b'], [-84, 1, 'b'], [66, -1, 's'], [152, 1, 'b'], [210, -1, 'b'], [-132, 0, 'b']];
    const moving = [[-260, -26, 1, 'b', 1.4], [180, -34, -1, 's', 1.1], [40, -18, -1, 'b', 0.9], [-380, -40, 1, 'b', 1.7]];
    const list = phone ? { moored: moored.slice(0, 4), moving: moving.slice(0, 2) } : { moored, moving };
    list.moored.forEach(([x, side, kind], i) => {
      const m = new THREE.Mesh(kind === 's' ? swan(70 + i) : barge(50 + i), boatMat);
      if (side) { m.position.set(x + side * 4.2, 0, P.water + 7); m.rotation.y = Math.PI / 2 + (lr() - 0.5) * 0.1; }
      else { m.position.set(x, 0, P.water + 3.2); m.rotation.y = (lr() - 0.5) * 0.08; }
      m.castShadow = true; scene.add(m);
      fleet.push({ m, bob: lr() * 6.28 });
    });
    list.moving.forEach(([x, z, dir, kind, speed], i) => {
      const m = new THREE.Mesh(kind === 's' ? swan(90 + i) : barge(80 + i), boatMat);
      m.position.set(x, 0, z); m.rotation.y = dir > 0 ? 0 : Math.PI;
      m.castShadow = true; scene.add(m);
      fleet.push({ m, bob: lr() * 6.28, dir, speed, x0: x });
    });
  }
  ctx.onTick.push(c => {
    const t = c.time / 1000;
    for (const b of fleet){
      b.m.position.y = 0.08 * Math.sin(t * 1.3 + b.bob);
      b.m.rotation.z = 0.015 * Math.sin(t * 0.9 + b.bob);
      if (b.dir){
        let x = b.x0 + b.dir * b.speed * t;
        x = ((x + 420) % 840 + 840) % 840 - 420;          // round again past the river's bend
        b.m.position.x = x;
      }
    }
  });

  /* ---------- the lanes, for the city's life: the gaps between the blocks,
     cut where they would run through a precinct ---------- */
  {
    const step = 3;
    const cut = (ax, c, a, b) => {
      let s0 = null;
      for (let t = a; t <= b; t += step){
        const x = ax === 'x' ? t : c, z = ax === 'x' ? c : t;
        const ok = free(x, z, 1) && x > CITY.x0 + 4 && x < CITY.x1 - 4 && z < P.wall.z - 6 && z > CITY.z1 + 4;
        if (ok && s0 === null) s0 = t;
        if ((!ok || t + step > b) && s0 !== null){ if (t - s0 > 18) LIFE.paths.push({ ax, c, a: s0, b: ok ? t : t - step }); s0 = null; }
      }
    };
    for (let bx = CITY.x0 + 10; bx < CITY.x1 - 20; bx += lanesX) cut('z', bx + lanesX - 2.5, CITY.z1 + 6, CITY.z0 - 2);
    for (let bz = CITY.z0; bz > CITY.z1 + 20; bz -= lanesZ) cut('x', bz - lanesZ + 2, CITY.x0 + 6, CITY.x1 - 6);
    /* the avenue: two files each way */
    for (const dx of [-4.5, -1.5, 1.5, 4.5]) LIFE.paths.push({ ax: 'z', c: P.gate.x + dx, a: P.palace.gateZ + 8, b: P.wall.z - 6, main: true });
    /* the court of the monastery and the hall's plinth are walked as well */
    LIFE.paths.push({ ax: 'x', c: P.stupa.z + 40, a: P.stupa.x - 40, b: P.stupa.x + 40 });
  }

  SHARED.M = M; SHARED.tints = tints;
  /* what the quarters (quarters.js) borrow: the same materials, the same merged
     meshes (so its set pieces add no draw calls), the reserved ground, the vault
     and the box helpers, the lamp field and the trees' lists */
  Object.assign(QUARTERS, {
    M, G, tints, add, box, extrude, tint, vault, vaultShape, vaultRing, T, col, WHITE,
    free, reserved, CITY, P, LIT, lampField, palaceFlags, ashokaTrees, innerTrees, canopy,
    awnings, awnG, lr, r, phone, houseSpots, courtWells, houseKinds,
    y0: P.quay.y, low: phone || ctx.quality === 'low'
  });
  /* ---------- merge, one mesh per material ---------- */
  awnG.forEach((list, i) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list), awnings[i]); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  });
  for (const k in G){
    if (!G[k].length) continue;
    const m = new THREE.Mesh(mergeGeometries(G[k]), M[k]);
    m.castShadow = k !== 'quay';
    m.receiveShadow = true;
    scene.add(m);
  }
  const trunks = new THREE.Mesh(mergeGeometries(trunkG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const fronds = new THREE.Mesh(mergeGeometries(frondG), M.frond);
  const leaves = new THREE.Mesh(mergeGeometries(leafG), M.leaf);
  for (const m of [trunks, fronds, leaves]){ m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  /* ---------- banners on the gatehouse and towers ---------- */
  const bannerMat = (c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = bannerT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k = uv.x; transformed.z += sin(position.x * 2.2 - uT * 3.0 + position.y) * 0.35 * k; transformed.y -= k * k * 0.25;');
    };
    return m;
  };
  const bannerT = { value: 0 };
  const bMats = [bannerMat(0xd9822b), bannerMat(0xa62a2a), bannerMat(0xe0b040)];
  const poleG = [];
  const flags = [[P.gate.x - 11.6, 32.2], [P.gate.x + 11.6, 32.2], [P.gate.x, 23.5], [-88, 26.5], [44, 26.5], [128, 26.5], [-170, 26.5]];
  flags.map(([x, y]) => [x, y, W.z]).concat(palaceFlags).forEach(([x, y, fz], i) => {
    poleG.push(tint(T(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), x, y, fz), col('#4a2e18')));
    const g = new THREE.PlaneGeometry(2.6, 1.0, 10, 2);
    g.translate(1.3, 0, 0);
    const m = new THREE.Mesh(g, bMats[i % 3]); m.position.set(x, y + 1.4, fz); m.rotation.y = -0.4;
    scene.add(m);
  });
  scene.add(new THREE.Mesh(mergeGeometries(poleG), new THREE.MeshStandardMaterial({ vertexColors: true })));

  /* ---------- lamps for the night: quay lamps, torches, and the glow over the ghat ---------- */
  const flame = glowTex('rgba(255,236,180,1)', 'rgba(255,140,40,0.55)');
  const halo = glowTex('rgba(255,180,90,0.5)', 'rgba(255,110,30,0.08)');
  const lights = [];
  for (const p of lampSpots.concat(torches)){
    /* near the water-gate the haloes are smaller and dimmer, so its carving is not lost in glare */
    const near = Math.abs(p.x - P.gate.x) < 22;
    const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    a.scale.setScalar(near ? 0.7 : 0.9); a.position.copy(p);
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    b.scale.setScalar(near ? 3.2 : 5); b.position.copy(p);
    scene.add(a, b); lights.push({ a, b, ph: r() * 6.28, k: near ? 0.5 : 1 });
  }
  /* the lamp field: one draw call for every small lamp in the city */
  let lampPts = null;
  if (lampField.length){
    const pos = new Float32Array(lampField.length * 3), sz = new Float32Array(lampField.length), ph = new Float32Array(lampField.length);
    lampField.forEach((l, i) => { pos[i * 3] = l[0]; pos[i * 3 + 1] = l[1]; pos[i * 3 + 2] = l[2]; sz[i] = l[3]; ph[i] = lr() * 6.28; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const lampMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: flame }, uGlow: { value: 0 }, uT: { value: 0 }, uScale: { value: 300 } },
      vertexShader: `attribute float aSize; attribute float aPh; uniform float uT; uniform float uScale; varying float vF;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vF = 0.8 + 0.2 * sin(uT * 7.0 + aPh) * sin(uT * 2.9 + aPh * 3.0);
          gl_PointSize = clamp(aSize * uScale / -mv.z, 1.5, 40.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uGlow; varying float vF;
        void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(c.rgb * vec3(1.0, 0.82, 0.55), c.a * uGlow * vF); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    lampPts = new THREE.Points(g, lampMat);
    lampPts.frustumCulled = false;
    scene.add(lampPts);
  }
  /* two real lights to warm the ghat and the quay at night, held low at the gate */
  const ghatLight = new THREE.PointLight(0xffa050, 0, 80, 1.6); ghatLight.position.set(-8, 9, -58);
  const gateLight = new THREE.PointLight(0xff9a48, 0, 50, 1.8); gateLight.position.set(P.gate.x, 9, -60);
  scene.add(ghatLight, gateLight);

  ctx.onTick.push(c => {
    const L = c.light, t = c.time / 1000;
    const glow = Math.max(L.night, L.dusk * 0.7);
    M.facade.emissiveIntensity = 1.25 * glow;
    winT.value = t;
    bannerT.value = t;
    for (const l of lights){
      const f = 0.85 + 0.15 * Math.sin(t * 7 + l.ph);
      l.a.material.opacity = glow * f * (0.6 + 0.4 * l.k); l.b.material.opacity = glow * 0.7 * f * l.k;
      l.a.visible = l.b.visible = glow > 0.02;
    }
    if (lampPts){
      lampPts.visible = glow > 0.02;
      lampPts.material.uniforms.uGlow.value = glow;
      lampPts.material.uniforms.uT.value = t;
      lampPts.material.uniforms.uScale.value = (c.renderer ? c.renderer.domElement.height : 900) * 0.6;
    }
    ghatLight.intensity = 520 * glow;
    gateLight.intensity = 200 * glow;
  });
}
