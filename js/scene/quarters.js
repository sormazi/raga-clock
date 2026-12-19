/* ============================================================
   RAGA CLOCK — the city's quarters: the set pieces
   Built right after city.js, in the same materials and the same merged
   meshes' style, for the view from over the city:
   - the second torana, where the avenue meets the palace precinct:
     two posts and three curved crossbars with scrolled ends;
   - the granaries by the river warehouses: rows of tall round mud bins
     under conical thatch lids, inside a low stone wall;
   - the tree shrines (caitya-vriksha): a big tree in a square railing
     (vedika) with a small altar before it;
   - the chaitya hall: a small apsidal timber shrine, a rectangular hall
     with a rounded end under a barrel roof whose horseshoe gable faces
     the lane (no dome, no spire);
   - the elephant stables by the palace precinct: a long open shed of
     heavy timber posts;
   - the terracotta ring wells in the house courts, and the granary bins,
     each kind one InstancedMesh.
   Everything here lies farther than about 150 m from Saraswati, so it is
   put on layer 1 (the city view only) and not drawn in the river's mirror.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';
import { PLAN, QUARTERS } from './city.js';

export function buildQuarters(ctx){
  const { scene } = ctx;
  const Q = QUARTERS;
  if (!Q.add) return;
  const y0 = Q.y0, P0 = PLAN;
  const { box, extrude, tint, vault, col, WHITE, M, reserved, free, houseSpots, courtWells, lampField, canopy, lr, low } = Q;
  const r = rng(777);
  /* this module's own merge groups: one mesh per material, all on layer 1 */
  const GQ = {};
  const qadd = (k, geo, color) => {
    if (!GQ[k]) GQ[k] = [];
    GQ[k].push(tint(geo, color || WHITE));
  };

  /* ---------- the second torana, where the avenue meets the palace precinct ----------
     Two posts on stone feet with capitals, three curved architraves lifted at
     their ends and closed with scrolled terminals, small uprights between
     them and a finial on the crown, after Sanchi's. */
  {
    const tx = P0.gate.x, tz = -289.5;
    const c1 = col('#e4cfa8'), c2 = col('#e3cda4'), c3 = col('#d6bf96');
    reserved.push([tx, tz, 7.6, 1.4]);
    const tg = [];
    const push = (g, c) => tg.push([g, c]);
    for (const s of [-1, 1]){
      push(box(1.15, 10.8, 1.15, 1, 3).translate(s * 4.5, 5.4, 0), c1);
      push(box(1.65, 1.2, 1.65, 1, 1).translate(s * 4.5, 11.2, 0), c2);
      push(box(1.5, 0.5, 1.5, 1, 1).translate(s * 4.5, 0.25, 0), c3);
    }
    for (let k = 0; k < 3; k++){
      const y = 12.3 + k * 1.75, L = 13.0 - k * 0.5;
      const arch = box(L, 0.8, 0.95, 3, 1);
      const pa = arch.attributes.position;
      for (let v = 0; v < pa.count; v++) pa.setY(v, pa.getY(v) + 0.35 * Math.pow(Math.abs(pa.getX(v)) / (L / 2), 2));
      push(arch.translate(0, y, 0), c2);
      for (const s of [-1, 1])
        push(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 8, 1, true).rotateX(Math.PI / 2).translate(s * (L / 2 + 0.25), y + 0.35, 0), c3);
      if (k < 2) for (const xx of [-2.2, 0, 2.2]) push(box(0.34, 1.1, 0.34, 1, 1).translate(xx, y + 0.87, 0), c1);
    }
    push(new THREE.CylinderGeometry(0.36, 0.62, 1.3, 8).translate(0, 17.15, 0), c3);
    for (const [g, c] of tg){ g.translate(tx, y0, tz); qadd('stone', g, c); }
    lampField.push([tx - 4.5, y0 + 12.0, tz, 1.6], [tx + 4.5, y0 + 12.0, tz, 1.6]);
  }

  /* ---------- the granaries by the river warehouses ----------
     On the quay in the gaps between the warehouses: two rows of tall round
     mud bins under conical thatch lids, inside a low stone wall, open at the
     middle of the lane side. Every bin in the city is one InstancedMesh. */
  const bins = [];
  {
    const GR = [[-151, -64.4], [141, -64.4]];
    const binGeo = (() => {
      const body = new THREE.CylinderGeometry(0.86, 0.98, 1.9, 8, 1, true); body.translate(0, 0.95, 0);
      const lid = new THREE.ConeGeometry(1.18, 0.8, 8, 1, true); lid.translate(0, 2.3, 0);
      return mergeGeometries([tint(body, col('#b08a5c')), tint(lid, col('#b8945a'))]);
    })();
    const hw = 21.2, hd = 3.2, per = low ? 7 : 13;
    for (const [gx, gz] of GR){
      reserved.push([gx, gz, hw, hd]);
      const wc = col('#e0ceb0');
      qadd('stone', box(hw * 2, 0.7, 0.34, 2, 1).translate(gx, y0 + 0.35, gz - hd + 0.17), wc);
      qadd('stone', box(0.34, 0.7, hd * 2, 1, 2).translate(gx - hw + 0.17, y0 + 0.35, gz), wc);
      qadd('stone', box(0.34, 0.7, hd * 2, 1, 2).translate(gx + hw - 0.17, y0 + 0.35, gz), wc);
      for (const s of [-1, 1]){
        const len = hw - 1.7;
        qadd('stone', box(len, 0.7, 0.34, 2, 1).translate(gx + s * (1.7 + len / 2), y0 + 0.35, gz + hd - 0.17), wc);
        qadd('stone', box(0.62, 1.05, 0.62, 1, 1).translate(gx + s * 1.75, y0 + 0.52, gz + hd - 0.17), col('#e8d6b6'));
      }
      for (let row = 0; row < 2; row++){
        const bz = gz + (row ? -1.55 : 1.45);
        for (let k = 0; k < per; k++)
          bins.push([gx - (per - 1) * 1.5 + k * 3.0, y0, bz, 0.92 + r() * 0.12]);
      }
    }
    if (bins.length){
      const im = new THREE.InstancedMesh(binGeo, M.plaster, bins.length);
      const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const c = new THREE.Color();
      bins.forEach((b, i) => {
        qq.setFromAxisAngle(up, r() * 6.28); v.set(b[0], b[1], b[2]); sc.set(b[3], b[3] * (0.92 + r() * 0.16), b[3]);
        m4.compose(v, qq, sc); im.setMatrixAt(i, m4);
        im.setColorAt(i, c.setRGB(1, 1, 1).lerp(new THREE.Color('#e8dcc6'), r() * 0.5));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = true; im.receiveShadow = true; im.layers.set(1);
      scene.add(im);
    }
  }

  /* ---------- the tree shrines (caitya-vriksha) ----------
     A big tree in a square railing (vedika) on a stone kerb, with a small
     altar before it: a slab on a base, a pot and a heap of marigolds. */
  {
    const spots = low ? [[86, -114], [108, -114]] : [[86, -114], [108, -114], [244, -330]];
    spots.forEach(([sx, sz], i) => {
      reserved.push([sx, sz, 3.2, 4.3]);
      canopy(sx, y0, sz, 7.0 + (i % 2) * 0.8, 0, 1300 + i);
      const s = 2.35, wc = col('#e9dcc4');
      for (const [w2, d2, px, pz] of [[s * 2 + 0.5, 0.34, 0, s], [s * 2 + 0.5, 0.34, 0, -s], [0.34, s * 2 + 0.5, s, 0], [0.34, s * 2 + 0.5, -s, 0]])
        qadd('stone', box(w2, 0.42, d2, 1, 1).translate(sx + px, y0 + 0.21, sz + pz), wc);
      for (const [px, pz] of [[s, s], [-s, s], [s, -s], [-s, -s], [s, 0], [-s, 0], [0, s], [0, -s]])
        qadd('stone', box(0.24, 1.5, 0.24, 1, 1).translate(sx + px, y0 + 0.75, sz + pz), col('#eadfca'));
      for (const ry of [0.98, 1.36])
        for (const [w2, d2, px, pz] of [[s * 2, 0.14, 0, s], [s * 2, 0.14, 0, -s], [0.14, s * 2, s, 0], [0.14, s * 2, -s, 0]])
          qadd('stone', box(w2, 0.13, d2, 1, 1).translate(sx + px, y0 + ry, sz + pz), col('#e4d7bc'));
      const az = sz + s + 1.0;
      qadd('stone', box(1.5, 0.6, 1.1, 1, 1).translate(sx, y0 + 0.3, az), col('#e2d2b0'));
      qadd('stone', box(1.9, 0.18, 1.5, 1, 1).translate(sx, y0 + 0.69, az), col('#efe3c8'));
      qadd('pot', new THREE.CylinderGeometry(0.2, 0.14, 0.34, 6).translate(sx - 0.35, y0 + 0.95, az), col('#a2543a'));
      qadd('pot', new THREE.IcosahedronGeometry(0.2, 0).translate(sx + 0.3, y0 + 0.86, az), col('#f08a1a'));
    });
  }

  /* ---------- the chaitya hall at the market's edge ----------
     A small apsidal timber shrine: a stone plinth with two steps, timber
     walls with a rounded apse, a doorway with heavy posts, and a barrel roof
     whose horseshoe gable faces the lane; the apse covered by a quarter
     sphere of tiles. No dome and no spire. */
  {
    const hx = -207, zf = -130.5, za = -150, A = 3.8, wh = 3.7, pl = 0.8;
    const floorY = y0 + pl, wallTop = floorY + wh, zc = (zf + za) / 2;
    reserved.push([hx, (zf + 1.8 + za - A) / 2, A + 0.9, (zf + 1.8 - za + A) / 2]);
    /* the plinth and its rounded apse, and the two steps before it */
    qadd('stone', box(A * 2 + 0.8, pl, zf - za, 3, 1).translate(hx, y0 + pl / 2, zc), col('#e6d6b8'));
    qadd('stone', new THREE.CylinderGeometry(A + 0.25, A + 0.25, pl, 8, 1, false, Math.PI / 2, Math.PI).translate(hx, y0 + pl / 2, za), col('#e0cfaf'));
    qadd('stone', box(5.0, 0.54, 1.1, 2, 1).translate(hx, y0 + 0.27, zf + 0.55), col('#e1cfae'));
    qadd('stone', box(5.6, 0.27, 1.1, 2, 1).translate(hx, y0 + 0.135, zf + 1.1), col('#d8c6a2'));
    /* the timber walls, the apse shell and the front screen with its doorway */
    for (const s of [-1, 1]) qadd('wood', box(0.5, wh, zf - za, 2, 3).translate(hx + s * (A - 0.25), floorY + wh / 2, zc), col('#a57a52'));
    qadd('wood', new THREE.CylinderGeometry(A - 0.05, A - 0.05, wh, 8, 1, true, Math.PI / 2, Math.PI).translate(hx, floorY + wh / 2, za), col('#9a6e48'));
    for (const s of [-1, 1]){
      qadd('wood', box(2.4, wh, 0.45, 2, 3).translate(hx + s * 2.4, floorY + wh / 2, zf + 0.1), col('#a57a52'));
      qadd('wood', new THREE.CylinderGeometry(0.28, 0.32, wh + 0.5, 6, 1, true).translate(hx + s * 3.3, floorY + (wh + 0.5) / 2, zf + 0.35), col('#8a6040'));
      qadd('wood', new THREE.CylinderGeometry(0.28, 0.32, wh + 0.5, 6, 1, true).translate(hx + s * 1.35, floorY + (wh + 0.5) / 2, zf + 0.35), col('#8a6040'));
      for (let k = 0; k < 5; k++)
        qadd('wood', new THREE.CylinderGeometry(0.2, 0.22, wh, 6, 1, true).translate(hx + s * (A + 0.05), floorY + wh / 2, zf - 2.6 - k * 3.6), col('#8a6040'));
    }
    qadd('wood', box(2.2, wh - 2.8, 0.45, 2, 2).translate(hx, floorY + 2.8 + (wh - 2.8) / 2, zf + 0.1), col('#a57a52'));
    qadd('plaster', box(2.2, 2.8, 0.1, 1, 1).translate(hx, floorY + 1.4, zf + 0.02), col('#1a120c'));
    /* the barrel roof: tiled sides, a teak horseshoe gable at the front, and
       the apse covered by a quarter sphere of the same tiles */
    const dM = zf - za + 0.5;
    vault(hx, wallTop, (zf + za) / 2 - 0.25, A * 2 + 0.5, 3.0, dM, 0, true, (k, g, cc) => qadd(k, g, cc));
    const ap = new THREE.SphereGeometry(A, 8, 4, Math.PI, Math.PI, 0, Math.PI / 2);
    ap.scale(1, 3.0 / A, 1); ap.translate(hx, wallTop, za); qadd('tile', ap, WHITE);
    lampField.push([hx - 2.7, y0 + 2.1, zf + 1.7, 1.3], [hx + 2.7, y0 + 2.1, zf + 1.7, 1.3]);
  }

  /* ---------- the elephant stables by the palace precinct ----------
     Inside the compound wall's west range, beside the gate: a long open shed
     of heavy timber posts, a low brick back wall, feed mangers between the
     posts and a thatched roof over all. */
  {
    const sx = -62, sz = -307.8, L = 32, D = 7;
    reserved.push([sx, sz, L / 2 + 1, D / 2 + 1.4]);
    for (let k = 0; k < 8; k++){
      const px = sx - L / 2 + 1.2 + k * (L - 2.4) / 7;
      for (const pz of [-D / 2 + 0.6, D / 2 - 0.6])
        qadd('wood', new THREE.CylinderGeometry(0.32, 0.36, 4.2, 6, 1, true).translate(px, y0 + 2.1, sz + pz), col('#8a6040'));
      if (k % 2 === 0) qadd('wood', box(0.3, 0.3, D + 0.7, 1, 2).translate(px, y0 + 4.1, sz), col('#6b4527'));
    }
    qadd('plaster', box(L, 1.4, 0.4, 2, 1).translate(sx, y0 + 0.7, sz - D / 2 - 0.2), col('#a2543a'));
    for (let k = 0; k < 4; k++)
      qadd('stone', box(2.6, 0.5, 0.9, 2, 1).translate(sx - L / 2 + 4.3 + k * 7.8, y0 + 0.25, sz + D / 2 - 1.4), col('#dcc9a6'));
    /* the thatched roof, its ridge along the shed */
    const rs = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.7, 0), new THREE.Vector2(D / 2 + 0.7, 0), new THREE.Vector2(0, 2.3)]);
    const re = extrude(rs, L + 1.2, 0.25, 5);
    for (const g of [re.sides, re.caps]){ g.translate(0, 0, -(L + 1.2) / 2); g.rotateY(Math.PI / 2); g.translate(sx, y0 + 4.0, sz); qadd('plaster', g, col('#b08c52')); }
    qadd('wood', box(L + 1.4, 0.28, 0.28, 1, 3).translate(sx, y0 + 6.4, sz), col('#6b4527'));
    lampField.push([sx - 15, y0 + 4.6, sz + D / 2, 1.3], [sx + 15, y0 + 4.6, sz + D / 2, 1.3]);
  }

  /* ---------- terracotta ring wells in the house courts ----------
     Short stacked rings set in the court floors of the courtyard houses,
     every one in the city one InstancedMesh. */
  if (courtWells.length){
    const N = low ? Math.ceil(courtWells.length / 2) : courtWells.length;
    const ringGeo = (() => {
      const parts = [];
      const cs = ['#a2543a', '#b0603f', '#a8593d'];
      for (let k = 0; k < 3; k++){
        const g = new THREE.CylinderGeometry(0.5 + k * 0.03, 0.52 + k * 0.03, 0.26, 8, 1, true);
        g.translate(0, 0.13 + k * 0.26, 0);
        parts.push(tint(g, col(cs[k])));
      }
      const rim = new THREE.CylinderGeometry(0.6, 0.56, 0.15, 8, 1, true); rim.translate(0, 0.87, 0);
      parts.push(tint(rim, col('#c07a52')));
      const dark = new THREE.CircleGeometry(0.46, 8); dark.rotateX(-Math.PI / 2); dark.translate(0, 0.05, 0);
      parts.push(tint(dark, col('#0d1416')));
      return mergeGeometries(parts);
    })();
    const im = new THREE.InstancedMesh(ringGeo, M.plaster, N);
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++){
      const w = courtWells[i];
      const fit = Math.max(0.72, Math.min(1.12, (w[2] - 0.5) / 1.35));
      qq.setFromAxisAngle(up, r() * 6.28); v.set(w[0], y0 + 0.07, w[1]); sc.set(fit, 1, fit);
      m4.compose(v, qq, sc); im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.layers.set(1);
    scene.add(im);
  }

  /* ---------- merge this module's pieces, one mesh per material, on layer 1 ---------- */
  for (const k in GQ){
    if (!GQ[k].length) continue;
    const m = new THREE.Mesh(mergeGeometries(GQ[k]), M[k]);
    m.castShadow = k !== 'quay';
    m.receiveShadow = true;
    m.layers.set(1);
    scene.add(m);
  }
}
