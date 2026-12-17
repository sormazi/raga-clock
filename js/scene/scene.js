/* ============================================================
   RAGA CLOCK — the 3D city
   Mauryan Pataliputra on the river Saraswati, seen from a fixed
   elevated camera. The scene is driven by the clock's own solar time:
   sun, sky, fog, lamps and the crowd all follow the moment shown.
   ============================================================ */
import * as THREE from 'three';
import { buildCity } from './city.js';
import { buildSky } from './sky.js';
import { buildWater } from './water.js';
import { buildShrine } from './shrine.js';
import { buildPeople } from './people.js';
import { buildEffects } from './effects.js';

const host = document.getElementById('stage');

/* camera: fixed, elevated about 35 degrees, looking across the city to the river */
export const VIEW = {
  fov: 38,
  near: 0.5,
  far: 900,
  pos: new THREE.Vector3(18, 34, 100),
  look: new THREE.Vector3(-55, 2, 9),      // the ghat and the shrine, between the clock and the panel
  drift: 0.7,            // metres the camera breathes from its rest
  pointer: 1.8            // metres it leans with the pointer
};

const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

const R3D = {
  ready: false, renderer: null, scene: null, camera: null,
  clock: null, pointer: { x: 0, y: 0, sx: 0, sy: 0 },
  state: { now: null, frac: 0, isDay: true, cyc: null },
  failed: false, resize: null, update: null
};

/* a simple gradient if WebGL is unavailable, so the page still works */
function fallback(){
  R3D.failed = true;
  host.classList.add('fallback');
  const css = document.createElement('canvas');
  host.appendChild(css);
}

export function initWorld(builders){
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance',
                                          stencil: false });
    if (!renderer.getContext()) throw new Error('no context');
  } catch (e){ fallback(); return; }

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700 ||
                /Mobi|Android/i.test(navigator.userAgent || '');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VIEW.fov, window.innerWidth / window.innerHeight,
                                            VIEW.near, VIEW.far);
  camera.position.copy(VIEW.pos);
  camera.lookAt(VIEW.look);

  R3D.renderer = renderer;
  R3D.scene = scene;
  R3D.camera = camera;
  R3D.phone = phone;

  const ctx = {
    renderer, scene, camera, phone, onTick: [],
    now: null, frac: 0, isDay: true, cyc: null, time: 0
  };
  R3D.ctx = ctx;
  for (const b of builders) b(ctx);

  /* the painted look: bloom, the Kuwahara brush and a vignette */
  R3D.fx = buildEffects(ctx);
  if (window.RC && window.RC.state) R3D.fx.setPainted(window.RC.state.painted !== false);

  R3D.resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5));
    renderer.setSize(w, h);
    if (R3D.fx) R3D.fx.resize(w, h);
    if (R3D.onResize) R3D.onResize(w, h);
  };
  window.addEventListener('resize', R3D.resize, { passive: true });

  R3D.ready = true;
  window.RC3D = {
    tick(now, frac, isDay, cyc, t){
      ctx.now = now; ctx.frac = frac; ctx.isDay = isDay; ctx.cyc = cyc; ctx.time = t;
      R3D.state.now = now; R3D.state.frac = frac; R3D.state.isDay = isDay; R3D.state.cyc = cyc;
      /* ease the lean so the view never snaps */
      R3D.pointer.sx += (R3D.pointer.x - R3D.pointer.sx) * 0.06;
      R3D.pointer.sy += (R3D.pointer.y - R3D.pointer.sy) * 0.06;
      for (let i = 0; i < ctx.onTick.length; i++) ctx.onTick[i](ctx);
      moveCamera(camera);
      if (R3D.fx){ R3D.fx.tick(t); R3D.fx.render(); }
      else renderer.render(scene, camera);
    },
    setPointer(x, y){ R3D.pointer.x = x; R3D.pointer.y = y; },
    setPainted(on){
      if (R3D.fx) R3D.fx.setPainted(on);
      if (R3D.setPainted) R3D.setPainted(on);
    },
    get painted(){ return !!(R3D.fx && R3D.fx.painted); },
    setPaintedState: null,
    get ctx(){ return ctx; },
    get fx(){ return R3D.fx; },
    get phone(){ return phone; },
    setUpdate(fn){ R3D.update = fn; },
    setResize(fn){ R3D.onResize = fn; },
    setPaintedFn(fn){ R3D.setPainted = fn; }
  };

  /* start the first render straight away so there is no empty frame */
  ctx.now = new Date(); ctx.cyc = window.RC && window.RC.cycleAt ? window.RC.cycleAt(ctx.now) : null;
  for (let i = 0; i < ctx.onTick.length; i++) ctx.onTick[i](ctx);
  moveCamera(camera);
  if (R3D.fx) R3D.fx.render();
  else renderer.render(scene, camera);
}

/* the camera drifts very slowly; pointer and tilt lean it a little */
export function moveCamera(camera){
  const t = (performance.now() / 1000);
  const still = reduceMQ.matches;
  const dx = still ? 0 : Math.sin(t * 0.07) * VIEW.drift;
  const dz = still ? 0 : Math.cos(t * 0.05) * VIEW.drift * 0.6;
  const px = still ? 0 : R3D.pointer.sx * VIEW.pointer;
  const py = still ? 0 : R3D.pointer.sy * VIEW.pointer * 0.5;
  camera.position.set(VIEW.pos.x + dx + px, VIEW.pos.y - py * 0.6, VIEW.pos.z + dz);
  camera.lookAt(VIEW.look.x + px * 0.35, VIEW.look.y, VIEW.look.z);
}

/* the scene is built as soon as this module (and its builders) have loaded */
initWorld([buildSky, buildWater, buildCity, buildShrine, buildPeople]);
