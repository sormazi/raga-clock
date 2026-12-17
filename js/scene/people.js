/* ============================================================
   RAGA CLOCK — the people and boats of the river
   Bathers on the ghat steps at dawn, merchants under the awnings
   and walkers along the quay through the day, almost no one by
   night. A cargo barge under a striped sail crosses the river; a
   royal barge with a gilded swan prow rides at the foot of the
   ghats; birds cross the sky at dawn and dusk.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';
import { PLAN } from './city.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (h, c, w) => { let d = Math.abs(h - c); d = Math.min(d, 24 - d); return Math.exp(-(d * d) / (2 * w * w)); };

/* how many of each kind are out at local hour h (0..24) */
const LEVEL = {
  bather: h => Math.min(1, bell(h, 6.4, 1.6) + 0.35 * bell(h, 17.5, 1.3)),
  walker: h => 0.06 + 0.94 * sm(6.5, 9.5, h) * (1 - sm(19, 22.5, h)),
  merchant: h => sm(7, 9, h) * (1 - sm(19.5, 21, h)),
  sitter: h => 0.1 + 0.6 * bell(h, 7, 2) + 0.7 * bell(h, 18, 2)
};

function figureGeometry(){
  const body = new THREE.CylinderGeometry(0.2, 0.36, 1.3, 8); body.translate(0, 0.65, 0);
  const cloth = new THREE.CylinderGeometry(0.38, 0.3, 0.32, 8); cloth.translate(0, 1.12, 0); cloth.rotateZ(0.25);
  const head = new THREE.SphereGeometry(0.17, 8, 6); head.translate(0, 1.5, 0);
  const g = mergeGeometries([body.toNonIndexed(), cloth.toNonIndexed(), head.toNonIndexed()]);
  return g;
}

function hull(len, w, h, color){
  const s = new THREE.Shape();
  s.moveTo(-len / 2, h); s.quadraticCurveTo(-len / 2 + 0.6, 0, -len / 2 + 2, 0);
  s.lineTo(len / 2 - 2, 0); s.quadraticCurveTo(len / 2 - 0.6, 0, len / 2, h); s.lineTo(-len / 2, h);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -w / 2);
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
}

export function buildPeople(ctx){
  const { scene, phone } = ctx;
  const P = PLAN, r = rng(808);
  const colors = ['#f4efe4', '#f4efe4', '#d9822b', '#a8302c', '#2f4f8f', '#e0b040', '#f0e2c4', '#6a8f3a', '#c45a7a'].map(h => new THREE.Color(h));

  /* ---------- the crowd ---------- */
  const N = phone ? 70 : 140;
  const crowd = [];
  for (let i = 0; i < N; i++){
    const roll = r();
    let kind, x, y, z, speed = 0;
    if (roll < 0.22){
      kind = 'bather';
      x = P.ghat.x0 + 2 + r() * (P.ghat.x1 - P.ghat.x0 - 4);
      const step = Math.floor(r() * 3);
      if (r() < 0.45){ y = -0.7; z = P.water + 0.4 + r() * 1.6; }          // standing in the river
      else { y = (step + 1) * (P.ghat.top / P.ghat.steps); z = P.water - (step + 0.5) * (P.ghat.depth / P.ghat.steps); }
    } else if (roll < 0.36){
      kind = 'sitter';
      x = P.ghat.x0 + 2 + r() * (P.ghat.x1 - P.ghat.x0 - 4);
      const step = 3 + Math.floor(r() * 5);
      y = step * (P.ghat.top / P.ghat.steps) - 0.45; z = P.water - (step - 0.5) * (P.ghat.depth / P.ghat.steps);
    } else if (roll < 0.5){
      kind = 'merchant';
      x = P.stalls.x0 + 2 + r() * (P.stalls.x1 - P.stalls.x0 - 4);
      y = P.quay.y; z = P.stalls.z - 0.6;
    } else {
      kind = 'walker';
      x = -120 + r() * 240;
      y = P.quay.y;
      z = r() < 0.6 ? P.quay.z0 - 1.2 - r() * 1.6 : P.stalls.z + 3 + r() * 1.5;
      speed = (0.8 + r() * 0.7) * (r() < 0.5 ? -1 : 1);
    }
    crowd.push({ kind, x, y, z, speed, u: r(), ph: r() * 6.28, s: 0.92 + r() * 0.16, yaw: speed ? (speed > 0 ? Math.PI / 2 : -Math.PI / 2) : (r() - 0.5) * 1.2 });
  }
  const figMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const figs = new THREE.InstancedMesh(figureGeometry(), figMat, N);
  for (let i = 0; i < N; i++) figs.setColorAt(i, colors[Math.floor(r() * colors.length)]);
  figs.castShadow = true;
  figs.frustumCulled = false;
  scene.add(figs);

  /* ---------- the cargo barge ---------- */
  const barge = new THREE.Group();
  const bh = hull(11, 3.4, 1.3, 0x6b4527); barge.add(bh);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0x4a2e18 }));
  mast.position.set(0.5, 5, 0); barge.add(mast);
  const sc = document.createElement('canvas'); sc.width = sc.height = 64;
  const c2 = sc.getContext('2d');
  for (let i = 0; i < 8; i++){ c2.fillStyle = i % 2 ? '#d9822b' : '#f3e3c3'; c2.fillRect(i * 8, 0, 8, 64); }
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  const sailG = new THREE.PlaneGeometry(4.6, 5.2, 6, 6);
  const sp = sailG.attributes.position;
  for (let i = 0; i < sp.count; i++){ const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, (1 - (x / 2.3) ** 2) * 0.7 * (0.6 + 0.4 * (y / 2.6 + 0.5))); }
  sailG.computeVertexNormals();
  const sail = new THREE.Mesh(sailG, new THREE.MeshStandardMaterial({ map: st, side: THREE.DoubleSide, roughness: 0.9 }));
  sail.position.set(0.5, 5.4, 0.2); barge.add(sail);
  /* sacks of grain on deck */
  for (let k = 0; k < 6; k++){
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0xcdb183, roughness: 1 }));
    sack.scale.set(1.1, 0.7, 0.8); sack.position.set(-3 + k * 0.9, 1.6, (k % 2 - 0.5) * 1.1); barge.add(sack);
  }
  barge.traverse(o => { if (o.isMesh){ o.castShadow = true; } });
  scene.add(barge);

  /* ---------- the royal barge, moored at the ghats ---------- */
  const royal = new THREE.Group();
  const rh = hull(12, 2.8, 1.1, 0x7a3a22); royal.add(rh);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a640, roughness: 0.3, metalness: 0.8 });
  const neck = new THREE.CatmullRomCurve3([new THREE.Vector3(5.6, 1.0, 0), new THREE.Vector3(6.6, 2.4, 0), new THREE.Vector3(6.2, 3.6, 0), new THREE.Vector3(6.8, 4.0, 0)]);
  royal.add(new THREE.Mesh(new THREE.TubeGeometry(neck, 16, 0.26, 8), gold));
  const rhd = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), gold); rhd.position.set(6.9, 4.0, 0); royal.add(rhd);
  for (const x of [-2.6, 1.4]) for (const z of [-1, 1]){
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6), gold); post.position.set(x, 2.3, z); royal.add(post);
  }
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.6, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xa8302c, roughness: 0.7, side: THREE.DoubleSide }));
  canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2; canopy.position.set(-0.6, 3.5, 0);
  canopy.rotation.set(0, 0, Math.PI / 2); canopy.rotateX(Math.PI / 2);
  royal.add(canopy);
  royal.position.set(-36, 0.1, P.water + 3.2);
  royal.rotation.y = 0.1;
  royal.traverse(o => { if (o.isMesh){ o.castShadow = true; } });
  scene.add(royal);

  /* ---------- birds ---------- */
  const NB = phone ? 10 : 18;
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, -1, 0.1, -0.3, 0, 0, -0.4, 0, 0, 0, 1, 0.1, -0.3, 0, 0, -0.4]), 3));
  wing.computeVertexNormals();
  const birds = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: 0x1c1712, side: THREE.DoubleSide }), NB);
  birds.frustumCulled = false;
  const flock = [];
  for (let i = 0; i < NB; i++) flock.push({ dx: (r() - 0.5) * 20, dy: (r() - 0.5) * 6, dz: (r() - 0.5) * 10, ph: r() * 6.28 });
  scene.add(birds);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  ctx.onTick.push(c => {
    const t = c.time / 1000;
    const h = c.now.getUTCHours() + c.now.getUTCMinutes() / 60;
    const lv = { bather: LEVEL.bather(h), walker: LEVEL.walker(h), merchant: LEVEL.merchant(h), sitter: LEVEL.sitter(h) };
    for (let i = 0; i < N; i++){
      const p = crowd[i];
      const k = sm(p.u - 0.06, p.u, lv[p.kind]) * p.s;
      let x = p.x, y = p.y;
      if (p.speed){
        x = ((p.x + p.speed * t + 140) % 280 + 280) % 280 - 140;
        y += Math.abs(Math.sin(t * 5 * Math.abs(p.speed) + p.ph)) * 0.06;
      } else if (p.kind === 'bather' && p.y < 0){
        y += Math.sin(t * 0.8 + p.ph) * 0.05;
      }
      q.setFromAxisAngle(up, p.yaw);
      v.set(x, y, p.z); s.set(k, p.kind === 'sitter' ? k * 0.72 : k, k);
      m.compose(v, q, s);
      figs.setMatrixAt(i, m);
    }
    figs.instanceMatrix.needsUpdate = true;

    /* the barge crosses slowly, about six minutes from bank to bank of the view */
    const bx = ((t * 0.9) % 360) - 180;
    barge.position.set(bx, 0.15 + Math.sin(t * 0.7) * 0.06, -26);
    barge.rotation.z = Math.sin(t * 0.5) * 0.015;
    royal.position.y = 0.1 + Math.sin(t * 0.6 + 1) * 0.05;

    /* birds at dawn and dusk */
    const bl = Math.max(bell(h, 6.6, 1.2), bell(h, 17.8, 1.2));
    birds.visible = bl > 0.05;
    if (birds.visible){
      const fx = ((t * 3.2) % 300) - 150;
      for (let i = 0; i < NB; i++){
        const f = flock[i];
        const flap = 0.4 + 0.6 * Math.abs(Math.sin(t * 6 + f.ph));
        q.setFromAxisAngle(up, -Math.PI / 2);
        v.set(fx + f.dx, 34 + f.dy, -70 + f.dz); s.set(0.9, flap, 0.9);
        m.compose(v, q, s); birds.setMatrixAt(i, m);
      }
      birds.instanceMatrix.needsUpdate = true;
    }
  });
}
