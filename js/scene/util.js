/* ============================================================
   RAGA CLOCK — shared tools for the 3D city
   Every texture here is drawn on a canvas in code: plaster, brick,
   timber, stone and dyed cloth, the materials of a Mauryan town.
   ============================================================ */
import * as THREE from 'three';

/* a small seeded random: the city is the same each time it is built */
export function rng(seed){
  let a = seed >>> 0;
  return function (){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size){
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  return cv;
}

/* one texture from a painter: the canvas is used as-is */
export function canvasTex(size, paint, repX, repY){
  const cv = makeCanvas(size);
  const c = cv.getContext('2d');
  paint(c, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX || 1, repY || 1);
  t.anisotropy = 4;
  return t;
}

/* helpers that speckle and streak, shared by the painters below */
function speckle(c, s, r, n, colors, min, max){
  for (let i = 0; i < n; i++){
    c.fillStyle = colors[Math.floor(r() * colors.length)];
    const x = r() * s, y = r() * s, rad = min + r() * (max - min);
    c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.fill();
  }
}

export function plasterTex(base, light, dark, seed){
  return canvasTex(256, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    const r = rng(seed || 7);
    speckle(c, s, r, 700, [light, dark], 1, 5);
    c.globalAlpha = 0.25;
    speckle(c, s, r, 260, [light], 3, 10);
    c.globalAlpha = 1;
    /* trowel sweeps left by the plasterer */
    c.strokeStyle = dark; c.lineWidth = 1; c.globalAlpha = 0.18;
    for (let i = 0; i < 26; i++){
      const x = r() * s, y = r() * s;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + 26, y - 10 + r() * 20, x + 60, y + 8 - r() * 16); c.stroke();
    }
    c.globalAlpha = 1;
  }, 2, 2);
}

export function brickTex(brick, mortar, seed){
  return canvasTex(256, (c, s) => {
    c.fillStyle = mortar; c.fillRect(0, 0, s, s);
    const r = rng(seed || 3);
    const rows = 8, cols = 4, bh = s / rows, bw = s / cols;
    for (let y = 0; y < rows; y++){
      for (let x = 0; x < cols; x++){
        const off = (y % 2) ? bw / 2 : 0;
        const bx = (x * bw + off) % s;
        const shade = 0.86 + r() * 0.2;
        c.fillStyle = brick;
        c.globalAlpha = Math.min(1, shade);
        c.fillRect(bx + 1.2, y * bh + 1.2, bw - 2.4, bh - 2.4);
        if (bx + bw > s) c.fillRect(bx - s + 1.2, y * bh + 1.2, bw - 2.4, bh - 2.4);
        c.globalAlpha = 0.18;
        c.fillStyle = '#000';
        c.fillRect(bx + 1.2, y * bh + bh - 2.6, bw - 2.4, 1.6);
        c.globalAlpha = 1;
      }
    }
  }, 2, 2);
}

export function timberTex(base, dark, seed){
  return canvasTex(256, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    const r = rng(seed || 11);
    c.strokeStyle = dark; c.globalAlpha = 0.42;
    for (let i = 0; i < 70; i++){
      const x = r() * s;
      c.lineWidth = 0.6 + r() * 1.8;
      c.beginPath(); c.moveTo(x, 0);
      c.bezierCurveTo(x + (r() - 0.5) * 10, s * 0.33, x + (r() - 0.5) * 10, s * 0.66, x + (r() - 0.5) * 6, s);
      c.stroke();
    }
    c.globalAlpha = 1;
  }, 1, 2);
}

export function stoneTex(base, light, dark, seed){
  return canvasTex(256, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    const r = rng(seed || 19);
    speckle(c, s, r, 900, [light, dark], 0.6, 2.6);
    /* chisel marks, shallow diagonal cuts */
    c.strokeStyle = dark; c.globalAlpha = 0.22; c.lineWidth = 1;
    for (let i = 0; i < 60; i++){
      const x = r() * s, y = r() * s, l = 3 + r() * 7;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + l * 0.5); c.stroke();
    }
    c.globalAlpha = 1;
  }, 1, 1);
}

export function clothTex(base, stripe, seed){
  return canvasTex(128, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    const r = rng(seed || 23);
    c.fillStyle = stripe;
    for (let i = 0; i < 8; i++) c.fillRect(i * s / 8, 0, s / 16, s);
    c.globalAlpha = 0.25;
    speckle(c, s, r, 120, ['#000', '#ffffff'], 0.6, 2);
    c.globalAlpha = 1;
  }, 2, 1);
}

/* a soft round glow, used for halos, lamp light and the sun's bloom */
export function glowTex(inner, outer){
  return canvasTex(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.42, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
  }, 1, 1);
}

/* the moon's face, drawn as a soft disc with its darker maria */
export function moonTex(){
  return canvasTex(256, (c, s) => {
    const g = c.createRadialGradient(s * 0.42, s * 0.4, s * 0.05, s * 0.5, s * 0.5, s * 0.52);
    g.addColorStop(0, '#fffdf2'); g.addColorStop(0.7, '#efe6cc'); g.addColorStop(1, '#cfc4a8');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    const r = rng(5);
    c.globalAlpha = 0.14; c.fillStyle = '#8b8570';
    for (let i = 0; i < 14; i++){
      c.beginPath();
      c.ellipse(r() * s, r() * s, 12 + r() * 26, 8 + r() * 20, r() * 3, 0, 6.2832);
      c.fill();
    }
    c.globalAlpha = 1;
  }, 1, 1);
}

/* the paved court of the plaza, radial slabs around a centre */
export function courtTex(base, line, seed){
  return canvasTex(512, (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    const r = rng(seed || 31);
    const cx = s / 2, cy = s / 2;
    c.strokeStyle = line; c.globalAlpha = 0.5; c.lineWidth = 1.4;
    for (let ring = 1; ring <= 6; ring++){
      c.beginPath(); c.arc(cx, cy, ring * s / 13, 0, 6.2832); c.stroke();
      const seg = 6 + ring * 4;
      for (let k = 0; k < seg; k++){
        const a = (k / seg) * Math.PI * 2 + ring * 0.2;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * ring * s / 13, cy + Math.sin(a) * ring * s / 13);
        c.lineTo(cx + Math.cos(a) * (ring + 1) * s / 13, cy + Math.sin(a) * (ring + 1) * s / 13);
        c.stroke();
      }
    }
    c.globalAlpha = 0.2;
    speckle(c, s, r, 400, ['#ffffff', '#000000'], 0.6, 2.4);
    c.globalAlpha = 1;
  }, 1, 1);
}

/* one set of textures is shared by every material that wants it */
let shared = null;
export function materials(){
  if (shared) return shared;
  shared = {
    plasterCream: new THREE.MeshLambertMaterial({ map: plasterTex('#d8c29a', '#efe2c4', '#b09468', 2) }),
    plasterOchre: new THREE.MeshLambertMaterial({ map: plasterTex('#c79a62', '#e0bb85', '#96683a', 3) }),
    plasterRose: new THREE.MeshLambertMaterial({ map: plasterTex('#b9765c', '#d5957c', '#8a4f38', 4) }),
    plasterPale: new THREE.MeshLambertMaterial({ map: plasterTex('#e6d7b8', '#f5ecd6', '#c4ae86', 5) }),
    brick: new THREE.MeshLambertMaterial({ map: brickTex('#b1664a', '#c9a98c', 6) }),
    brickOchre: new THREE.MeshLambertMaterial({ map: brickTex('#a2733f', '#c0a482', 7) }),
    timber: new THREE.MeshLambertMaterial({ map: timberTex('#7a5434', '#4a2e18', 8) }),
    timberDark: new THREE.MeshLambertMaterial({ map: timberTex('#56381f', '#2e1c0e', 9) }),
    stone: new THREE.MeshLambertMaterial({ map: stoneTex('#c8ad84', '#e3d2b0', '#96795a', 10) }),
    stoneDark: new THREE.MeshLambertMaterial({ map: stoneTex('#8d7355', '#ab9070', '#5e4832', 11) }),
    sandstone: new THREE.MeshLambertMaterial({ map: stoneTex('#e0c48e', '#f6e6bc', '#b0905f', 12) }),
    clothSaffron: new THREE.MeshLambertMaterial({ map: clothTex('#d98a2e', '#b5651a', 13) }),
    clothIndigo: new THREE.MeshLambertMaterial({ map: clothTex('#2f4d86', '#1d3160', 14) }),
    clothRed: new THREE.MeshLambertMaterial({ map: clothTex('#a83a2c', '#7e2418', 15) }),
    clothCream: new THREE.MeshLambertMaterial({ map: clothTex('#e3d3ae', '#c9b687', 16) }),
    roofThatch: new THREE.MeshLambertMaterial({ map: stoneTex('#b89a5e', '#d4bb84', '#8a6f3c', 17) }),
    water: null,
    glow: new THREE.SpriteMaterial({ map: glowTex('rgba(255,232,170,0.95)', 'rgba(255,190,90,0.4)'),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    moonDisc: new THREE.MeshBasicMaterial({ map: moonTex() }),
    lampGlow: new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.9 })
  };
  shared.plaster = [shared.plasterCream, shared.plasterOchre, shared.plasterRose, shared.plasterPale];
  shared.brickAll = [shared.brick, shared.brickOchre];
  return shared;
}
