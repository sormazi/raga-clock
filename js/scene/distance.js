/* ============================================================
   RAGA CLOCK — the far world
   What lies past the inner city, drawn cheaply for the aerial view:
   - the long city: rooftops of the walled city running east along the
     river into the haze and west to the Son (instanced houses and roofs,
     their windows lit at night by the same oil-lamp mask);
   - the Son, flowing in from the south-west to meet the Ganga west of the
     city, between broad sandbanks;
   - outer villages of mud huts under thatch, mango groves and palms, and
     December fields (mustard in flower, young wheat and gram, fallow);
   - the Rajgir hills, faint on the southern horizon;
   - a haze at the horizon in the colour of the hour, so the land runs into
     the sky with no seam.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from './util.js';
import { PLAN, LONG, SHARED } from './city.js';

const Y = PLAN.quay.y;

/* December on the Gangetic plain: a patchwork of fields, bunds and channels */
function fieldsTex(size){
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d'), r = rng(77);
  const crops = ['#d9c235', '#e2cc3e', '#c9b52f', '#6f9a3a', '#7ea544', '#5f8a34', '#8aa64a', '#a48c5c', '#9a8358', '#6b8f3c'];
  c.fillStyle = '#7c8f48'; c.fillRect(0, 0, size, size);
  /* split the square into plots, again and again */
  const plot = (x, y, w, h, d) => {
    if (d > 5 || (w < size / 14 && h < size / 14) || (d > 2 && r() < 0.18)){
      c.fillStyle = crops[Math.floor(r() * crops.length)];
      c.fillRect(x, y, w, h);
      /* furrows */
      c.strokeStyle = 'rgba(40,40,10,0.12)'; c.lineWidth = 1;
      const v = r() < 0.5;
      for (let k = 3; k < (v ? w : h); k += 4){ c.beginPath(); v ? (c.moveTo(x + k, y), c.lineTo(x + k, y + h)) : (c.moveTo(x, y + k), c.lineTo(x + w, y + k)); c.stroke(); }
      /* the bund round it */
      c.strokeStyle = 'rgba(150,125,80,0.75)'; c.lineWidth = size / 512; c.strokeRect(x, y, w, h);
      return;
    }
    if (w > h ? r() < 0.8 : r() < 0.2){ const k = w * (0.3 + r() * 0.4); plot(x, y, k, h, d + 1); plot(x + k, y, w - k, h, d + 1); }
    else { const k = h * (0.3 + r() * 0.4); plot(x, y, w, k, d + 1); plot(x, y + k, w, h - k, d + 1); }
  };
  plot(0, 0, size, size, 0);
  /* irrigation channels and a cart track, tiling across the edges */
  c.strokeStyle = 'rgba(70,110,120,0.8)'; c.lineWidth = size / 340;
  c.beginPath(); c.moveTo(0, size * 0.37); c.bezierCurveTo(size * 0.3, size * 0.3, size * 0.6, size * 0.45, size, size * 0.37); c.stroke();
  c.beginPath(); c.moveTo(size * 0.71, 0); c.lineTo(size * 0.69, size); c.stroke();
  c.strokeStyle = 'rgba(190,165,120,0.9)'; c.lineWidth = size / 260;
  c.beginPath(); c.moveTo(size * 0.18, 0); c.bezierCurveTo(size * 0.25, size * 0.4, size * 0.1, size * 0.7, size * 0.18, size); c.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function buildDistance(ctx){
  const { scene, phone, camera } = ctx;
  const first = scene.children.length;
  const r = rng(9090);
  const M = SHARED.M;
  const D = phone ? 0.45 : 1;
  const mats = [];
  const col = h => new THREE.Color(h);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const inst = (geo, mat, list, colors, shadow) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => {
      q.setFromAxisAngle(up, p.ry || 0); v.set(p.x, p.y, p.z); s.set(p.sx, p.sy, p.sz);
      m4.compose(v, q, s); im.setMatrixAt(i, m4);
      if (colors) im.setColorAt(i, colors[i]);
    });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = !!shadow;
    scene.add(im);
    return im;
  };

  /* ---------- the fields, behind the moat ---------- */
  {
    const tex = fieldsTex(phone ? 1024 : 2048);
    const W = 6200, Dp = 3600, tile = 1100;
    tex.repeat.set(W / tile, Dp / tile);
    const fields = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    fields.rotation.x = -Math.PI / 2;
    fields.position.set(400, Y - 0.01, -430 - Dp / 2);
    fields.receiveShadow = true;
    scene.add(fields);
    /* the fields beside the river, east and west of the long city, to the water's edge */
    for (const [x0, x1] of [[LONG.x1 + 25, LONG.x1 + 2600], [LONG.sonX - 900, LONG.sonX - 150]]){
      const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 372), fields.material);
      g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, Y - 0.004, -58 - 186);
      scene.add(g);
    }
  }

  /* ---------- the Son, coming in from the south-west, and its sandbanks ---------- */
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2300, 0, -3400), new THREE.Vector3(-1750, 0, -1900), new THREE.Vector3(-1350, 0, -900),
      new THREE.Vector3(-1180, 0, -380), new THREE.Vector3(LONG.sonX, 0, -120), new THREE.Vector3(LONG.sonX + 20, 0, -40)
    ]);
    const ribbon = (half, yTop, yMouth) => {
      const N = 90, pos = [], idx = [];
      for (let i = 0; i <= N; i++){
        const t = i / N, p = curve.getPointAt(t), tg = curve.getTangentAt(t);
        const nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1;
        const w = half * (0.85 + 0.3 * Math.sin(t * 9.0) * Math.sin(t * 3.1));
        /* it keeps the plain's level, and falls to the Ganga's only at the mouth */
        const y = p.z > -60 ? yMouth + (yTop - yMouth) * Math.max(0, (-50 - p.z) / 10) : yTop;
        pos.push(p.x + nx / l * w, y, p.z + nz / l * w, p.x - nx / l * w, y, p.z - nz / l * w);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    /* layered on the plain, held above it in depth so they never flicker at a distance */
    const sand = new THREE.Mesh(ribbon(205, Y + 0.15, -0.4), new THREE.MeshStandardMaterial({ color: 0xd8c7a0, roughness: 1, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const water = new THREE.Mesh(ribbon(120, Y + 0.3, 0.06), new THREE.MeshStandardMaterial({ color: 0x46707a, roughness: 0.12, metalness: 0.3, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    sand.receiveShadow = water.receiveShadow = true;
    scene.add(sand, water);
    /* the Ganga's own sandbar at the confluence */
    const bar = new THREE.Mesh(new THREE.CircleGeometry(1, 28), sand.material);
    bar.rotation.x = -Math.PI / 2; bar.scale.set(260, 60, 1); bar.position.set(LONG.sonX - 60, 0.25, 40);
    scene.add(bar);
  }

  /* ---------- the long city's ground, east and west of the inner city ---------- */
  {
    const gm = M.quay.clone(); gm.map = M.quay.map.clone(); gm.map.needsUpdate = true;
    for (const [x0, x1] of [[LONG.x0, -320], [320, LONG.x1]]){
      gm.map.repeat.set(40, 22);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, PLAN.wall.z + 400), gm);
      g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, Y + 0.01, (PLAN.wall.z - 400) / 2);
      g.receiveShadow = true; scene.add(g);
    }
  }

  /* ---------- the long city: houses and roofs behind the river wall ---------- */
  const houseGeo = (() => {
    const g = new THREE.BoxGeometry(10, 12, 10);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++){
      const f = Math.floor(i / 4);
      uv.setXY(i, uv.getX(i) * (f === 2 || f === 3 ? 0 : 3), uv.getY(i) * (f === 2 || f === 3 ? 0 : 2.4));
    }
    g.translate(0, 6, 0);
    return g;
  })();
  const roofGeo = (() => {
    const sh = new THREE.Shape([new THREE.Vector2(-5.6, 0), new THREE.Vector2(5.6, 0), new THREE.Vector2(0, 3.6)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 11.2, bevelEnabled: false });
    g.translate(0, 0, -5.6);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
    return g;
  })();
  /* the facade, with each instance's windows chosen from its own number */
  const farFacade = M.facade.clone();
  const winT = { value: 0 };
  farFacade.onBeforeCompile = sh => {
    sh.uniforms.uWinT = winT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLit;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float iid = float(gl_InstanceID);
        vLit = vec3(fract(iid * 0.6180339), step(0.36, fract(iid * 0.7548777)) * (0.28 + 0.4 * fract(iid * 0.5698403)), step(0.7, fract(iid * 0.4142136)) * 0.8);`);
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
  farFacade.vertexColors = false;
  mats.push(farFacade);
  const roofMat = new THREE.MeshStandardMaterial({ map: M.tile.map, roughness: 0.8 });
  {
    const houses = [], roofs = [], hc = [], rc = [], trees = [];
    const z0 = PLAN.wall.z - 10, z1 = -392;
    const wards = [[LONG.x0 + 12, -335], [335, phone ? 1200 : LONG.x1 - 12]];
    for (const [xa, xb] of wards){
      for (let bx = xa; bx < xb - 20; bx += 46){
        for (let bz = z0; bz > z1 + 20; bz -= 36){
          if (r() < 0.07){ for (let k = 0; k < 5; k++) trees.push([bx + 8 + r() * 30, bz - 6 - r() * 24]); continue; }   // an open square with trees
          const edges = [[bx + 23, bz - 5, 0, 3], [bx + 23, bz - 29, 0, 3], [bx + 5, bz - 17, 1, 2], [bx + 41, bz - 17, 1, 2]];
          for (const [ex, ez, side, n] of edges){
            for (let k = 0; k < n; k++){
              if (r() > 0.88 * (phone ? 0.75 : 1)) continue;
              const span = side ? 22 : 34, off = -span / 2 + (k + 0.5) * span / n;
              const x = side ? ex : ex + off, z = side ? ez + off : ez;
              const w = side ? 7 + r() * 3 : span / n - 0.6, d = side ? span / n - 0.6 : 7 + r() * 3;
              const h = 7 + r() * 9;
              const c = SHARED.tints[Math.floor(r() * SHARED.tints.length)];
              houses.push({ x, y: Y, z, sx: w / 10, sy: h / 12, sz: d / 10 }); hc.push(c);
              const along = w >= d;
              roofs.push({ x, y: Y + h, z, ry: along ? Math.PI / 2 : 0, sx: (along ? d : w) / 10, sy: 0.9 + r() * 0.3, sz: (along ? w : d) / 10 });
              rc.push(new THREE.Color().setHSL(0.03 + r() * 0.02, 0.45, 0.55 + r() * 0.15));
            }
          }
          if (r() < 0.6) trees.push([bx + 23 + (r() - 0.5) * 14, bz - 17 + (r() - 0.5) * 8]);
        }
      }
    }
    inst(houseGeo, farFacade, houses, hc, true);
    inst(roofGeo, roofMat, roofs, rc, false);
    SHARED.cityTrees = trees;
  }
  ctx.onTick.push(c => {
    const L = c.light;
    farFacade.emissiveIntensity = 1.25 * Math.max(L.night, L.dusk * 0.7);
    winT.value = c.time / 1000;
  });

  /* ---------- outer villages: mud huts under thatch, round a tree and a well ---------- */
  const groveTrees = [];
  {
    const hutWall = new THREE.CylinderGeometry(2.1, 2.3, 2.4, 9); hutWall.translate(0, 1.2, 0);
    const hutRoof = new THREE.ConeGeometry(3.0, 2.4, 9); hutRoof.translate(0, 3.5, 0);
    const walls = [], roofs = [], wc = [], rcol = [];
    const nV = Math.round(70 * D);
    const villages = [];
    for (let i = 0; i < nV; i++){
      let x, z, ok = false;
      for (let tries = 0; tries < 20 && !ok; tries++){
        x = -1500 + r() * 4200; z = -470 - Math.pow(r(), 0.8) * 1500;
        ok = Math.abs(x - (-1350 + (z + 900) * 0.33)) > 260 && (z < -440);    // clear of the Son
      }
      if (ok) villages.push([x, z]);
    }
    /* hamlets along the river beyond the long city, too */
    for (let i = 0; i < Math.round(12 * D); i++) villages.push([LONG.x1 + 80 + r() * 1800, -90 - r() * 260]);
    for (let i = 0; i < Math.round(5 * D); i++) villages.push([LONG.sonX - 260 - r() * 600, -90 - r() * 240]);
    for (const [vx, vz] of villages){
      const n = 5 + Math.floor(r() * 8);
      for (let k = 0; k < n; k++){
        const a = r() * 6.28, rr = 6 + r() * 16, sc = 0.8 + r() * 0.5;
        const x = vx + Math.cos(a) * rr, z = vz + Math.sin(a) * rr;
        walls.push({ x, y: Y, z, sx: sc, sy: sc, sz: sc, ry: r() * 6 }); wc.push(col(['#b98a5e', '#a9774c', '#c69c6e', '#e6d8bf'][Math.floor(r() * 4)]));
        roofs.push({ x, y: Y, z, sx: sc, sy: sc * (0.9 + r() * 0.3), sz: sc, ry: r() * 6 }); rcol.push(col(['#b99a5c', '#a88a50', '#c4a766'][Math.floor(r() * 3)]));
      }
      for (let k = 0; k < 3 + Math.floor(r() * 4); k++) groveTrees.push([vx + (r() - 0.5) * 40, vz + (r() - 0.5) * 40, 1]);
    }
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
    inst(hutWall, mat, walls, wc, true);
    inst(hutRoof, mat, roofs, rcol, false);
  }

  /* ---------- groves: mango and jamun in clumps, palms along the water ---------- */
  {
    for (let i = 0; i < Math.round(110 * D); i++){
      const gx = -1700 + r() * 4600, gz = -450 - r() * 1700;
      if (Math.abs(gx - (-1350 + (gz + 900) * 0.33)) < 230) continue;
      const n = 6 + Math.floor(r() * 14);
      for (let k = 0; k < n; k++) groveTrees.push([gx + (r() - 0.5) * 60, gz + (r() - 0.5) * 40, 1.1]);
    }
    for (const t of SHARED.cityTrees || []) groveTrees.push([t[0], t[1], 0.8]);
    const canopy = new THREE.IcosahedronGeometry(1, 0); canopy.scale(1, 0.8, 1); canopy.translate(0, 1.1, 0);
    const list = [], cs = [];
    for (const [x, z, k] of groveTrees){
      const sz = (6 + r() * 5) * k;
      list.push({ x, y: Y, z, sx: sz, sy: sz, sz, ry: r() * 6 });
      cs.push(col(['#3b5a2a', '#46682f', '#34502a', '#55753a'][Math.floor(r() * 4)]));
    }
    inst(canopy, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), list, cs, false);
    /* palms on the banks of the Son and the Ganga */
    const palm = (() => {
      const t = new THREE.CylinderGeometry(0.25, 0.35, 12, 5); t.translate(0, 6, 0);
      const crown = new THREE.ConeGeometry(3.2, 2.2, 7); crown.rotateX(Math.PI); crown.translate(0, 12.4, 0);
      const a = t.toNonIndexed(), b = crown.toNonIndexed();
      const ca = new Float32Array(a.attributes.position.count * 3).fill(0), cb = new Float32Array(b.attributes.position.count * 3);
      for (let i = 0; i < ca.length; i += 3){ ca[i] = 0.42; ca[i + 1] = 0.32; ca[i + 2] = 0.22; }
      for (let i = 0; i < cb.length; i += 3){ cb[i] = 0.26; cb[i + 1] = 0.42; cb[i + 2] = 0.18; }
      a.setAttribute('color', new THREE.BufferAttribute(ca, 3)); b.setAttribute('color', new THREE.BufferAttribute(cb, 3));
      a.deleteAttribute('uv'); b.deleteAttribute('uv');
      return mergeGeometries([a, b]);
    })();
    const pl = [];
    for (let i = 0; i < Math.round(160 * D); i++){
      const side = r();
      let x, z;
      if (side < 0.45){ const t = r(); x = -1180 - t * 500 + (r() < 0.5 ? -1 : 1) * (230 + r() * 60); z = -150 - t * 1300; }
      else { x = (r() < 0.5 ? LONG.x1 + 30 + r() * 1800 : LONG.sonX - 200 - r() * 700); z = -60 - r() * 25; }
      const sc = 0.8 + r() * 0.4;
      pl.push({ x, y: Y, z, sx: sc, sy: sc, sz: sc, ry: r() * 6 });
    }
    inst(palm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), pl, null, false);
  }

  /* ---------- the Rajgir hills, faint in the south ---------- */
  const hillsMat = new THREE.MeshBasicMaterial({ color: 0x8090a8, fog: false });
  {
    /* the range as a sum of rounded summits, broken by gaps, a little higher to the east */
    const N = 260, W = 5200, pos = [], idx = [];
    const rr = rng(5), peaks = [];
    for (let k = 0; k < 26; k++) peaks.push([-1600 + rr() * W, 14 + rr() * 34, 90 + rr() * 260]);
    for (let i = 0; i <= N; i++){
      const x = -1600 + W * i / N;
      let hgt = 0;
      for (const [px, ph, pw] of peaks) hgt = Math.max(hgt, ph * Math.exp(-((x - px) * (x - px)) / (2 * pw * pw)));
      hgt *= 0.8 + 0.4 * ((x + 1600) / W);
      hgt += Math.sin(x * 0.05) * 0.8 + Math.sin(x * 0.013) * 1.5;
      pos.push(x, -40, 0, x, Math.max(-2, hgt), 0);
      if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const hills = new THREE.Mesh(g, hillsMat);
    hills.position.set(0, Y, -1820);
    scene.add(hills);
  }

  /* ---------- the haze: the hour's fog colour, thick at the horizon, gone a few degrees up ---------- */
  const hazeMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; varying vec3 vD;
      void main(){ float a = 1.0 - smoothstep(-0.015, 0.11, vD.y); gl_FragColor = vec4(uCol, a); }`,
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false
  });
  const haze = new THREE.Mesh(new THREE.SphereGeometry(2250, 48, 24), hazeMat);
  haze.renderOrder = 5;
  haze.frustumCulled = false;
  scene.add(haze);
  /* the far world is not drawn again in the river's mirror: it is too far off to show
     there, and it would double its cost (layer 1 is seen by the main camera only) */
  camera.layers.enable(1);
  for (let i = first; i < scene.children.length; i++) scene.children[i].layers.set(1);
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  ctx.onTick.push(c => {
    const fog = c.light.fog || scene.fog.color;
    hazeMat.uniforms.uCol.value.copy(fog);
    haze.position.copy(c.camera.position);
    /* the hills take the haze's colour, a little darker and bluer */
    /* by day a blue-grey range in the haze; by night a dark line against the sky */
    tmp.set(0x0c1124).lerp(tmp2.set(0x5d6c8a), Math.max(c.light.day, 0.15)).lerp(fog, 0.74 * c.light.day + 0.6 * (1 - c.light.day));
    hillsMat.color.copy(tmp);
  });
}
