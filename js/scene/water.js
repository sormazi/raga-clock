/* ============================================================
   RAGA CLOCK — the river
   A mirrored river (three.js Water) that reflects Saraswati, the
   city, the sky and, at night, every lamp. Its ripples come from a
   normal map drawn in code. Lotus leaves float near the idol.
   ============================================================ */
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { rng } from './util.js';
import { IDOL } from './shrine.js';

export const RIVER = { width: 4000, depth: 4000, farBank: -52 };

/* a tileable ripple normal map: a sum of waves with whole-number frequencies */
function rippleNormals(size){
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  const img = c.createImageData(size, size);
  const r = rng(17);
  const waves = [];
  for (let i = 0; i < 14; i++){
    waves.push({ kx: Math.round((r() - 0.5) * 16), ky: Math.round((r() - 0.5) * 16) || 1,
                 a: 0.6 / (1 + i * 0.35), p: r() * 6.283 });
  }
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++){
    let v = 0;
    for (const w of waves) v += w.a * Math.sin(6.2832 * (w.kx * x + w.ky * y) / size + w.p);
    h[y * size + x] = v;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++){
    const xl = h[y * size + ((x - 1 + size) % size)], xr = h[y * size + ((x + 1) % size)];
    const yu = h[((y - 1 + size) % size) * size + x], yd = h[((y + 1) % size) * size + x];
    let nx = (xl - xr) * 0.9, ny = (yu - yd) * 0.9, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4;
    img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
    img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* a lotus leaf: a disc with a notch, its rim lifted a little */
function leafGeometry(){
  const g = new THREE.CircleGeometry(1, 28, 0.18, Math.PI * 2 - 0.36);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
    p.setY(i, Math.pow(d, 3) * 0.08);
  }
  g.computeVertexNormals();
  return g;
}

export function buildWater(ctx){
  const { scene, phone } = ctx;
  const res = phone ? 384 : 1024;
  const water = new Water(new THREE.PlaneGeometry(RIVER.width, RIVER.depth), {
    textureWidth: res, textureHeight: res,
    waterNormals: rippleNormals(256),
    sunDirection: new THREE.Vector3(0, 1, 0),
    sunColor: 0xffffff,
    waterColor: 0x1d4650,
    distortionScale: 1.6,
    fog: true
  });
  water.rotation.x = -Math.PI / 2;
  water.position.z = -RIVER.depth / 2 + 200;
  water.material.uniforms.size.value = 3.2;
  scene.add(water);

  /* lotus leaves near her, kept off the line between the camera and the idol */
  const r = rng(44);
  const leaves = new THREE.InstancedMesh(leafGeometry(),
    new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }), 34);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  let n = 0;
  while (n < 34){
    const a = r() * Math.PI * 2, d = 6.5 + r() * 16;
    const x = Math.cos(a) * d * 1.5, z = Math.sin(a) * d * 0.7 - 2;
    if (Math.abs(x) < 5 && z > 2) continue;               // keep the view to her clear
    const k = 0.5 + r() * 0.9;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    v.set(x, 0.04 + r() * 0.02, z + IDOL.z); s.set(k, k, k);
    m.compose(v, q, s); leaves.setMatrixAt(n++, m);
  }
  leaves.receiveShadow = true;
  scene.add(leaves);

  const deep = new THREE.Color(), tmp = new THREE.Color();
  ctx.onTick.push(c => {
    const L = c.light;
    const u = water.material.uniforms;
    u.time.value = c.time / 1000 * 0.35;
    u.sunDirection.value.copy(L.dir);
    u.sunColor.value.setRGB(1, 0.92, 0.78).multiplyScalar(L.day * 0.9);
    deep.set(0x1f4b52).lerp(tmp.set(0x3a2f3c), L.dusk * 0.5).lerp(tmp.set(0x050a18), L.night);
    u.waterColor.value.copy(deep);
  });
}
