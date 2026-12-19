/* ============================================================
   RAGA CLOCK — the river at Pataliputra
   One composed view: the camera rests low on the river. Saraswati
   floats on her lotus in the middle of the water; behind her, across
   the river, the city rises from its ghats: the market quay, the
   sal-wood wall and its gatehouse, painted townhouses, a stupa and
   an Ashokan pillar, framed by palms. Everything follows the clock's
   own solar time.

   Framing: the page marks an empty element, #sceneWindow, where
   Saraswati should be seen. The camera keeps her centred in that
   window and sized to fill most of its height, whatever the screen.
   ============================================================ */
import * as THREE from 'three';
import { buildSky } from './sky.js';
import { buildWater } from './water.js';
import { buildCity } from './city.js';
import { buildQuarters } from './quarters.js';
import { buildCityLife } from './citylife.js';
import { buildDistance } from './distance.js';
import { buildShrine, IDOL } from './shrine.js';
import { buildPeople } from './people.js';
import { buildEffects } from './effects.js';

const host = document.getElementById('stage');
/* the stage's height: on a phone the large viewport (see app.css), so the picture
   runs on under the browser's toolbars instead of resizing as they move */
const stageH = () => Math.max(window.innerHeight, host ? host.clientHeight : 0);
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

/* the camera rests on the water, a little above eye level, facing the city */
export const VIEW = {
  pos: new THREE.Vector3(0, 3.2, 16),
  fov: { wide: 50, tall: 60 },   // a natural lens, so the city keeps its distance
  fill: 0.8,          // how much of the window's height she fills
  drift: 0.35,        // metres the camera breathes
  lean: 1.6           // metres it leans with the pointer or tilt
};

/* the wide view over the river: the whole city laid out behind her */
export const WIDE = {
  wide: { pos: new THREE.Vector3(0, 150, 205), look: new THREE.Vector3(0, 0, -185), fov: 50 },
  tall: { pos: new THREE.Vector3(0, 250, 230), look: new THREE.Vector3(0, 0, -170), fov: 64 },
  seconds: 5.2
};

const R = { pointer: { x: 0, y: 0, sx: 0, sy: 0 }, focus: { x: 0.5, y: 0.45, h: 0.6 },
            view: { t: 0, from: 0, to: 0, start: 0 } };
const ease = x => x * x * x * (x * (x * 6 - 15) + 10);     // smootherstep: a slow start and a slow arrival

function fallback(){
  host.classList.add('fallback');
}

/* where the page wants her: the centre and height of #sceneWindow, as fractions
   of the viewport, measured as if the page were scrolled to the top */
function readFocus(){
  const el = document.getElementById('sceneWindow');
  const W = window.innerWidth, H = stageH();
  if (!el){ R.focus = { x: 0.5, y: 0.42, h: 0.55 }; return; }
  const r = el.getBoundingClientRect();
  const top = r.top + window.scrollY;
  if (r.width < 4 || r.height < 4){ R.focus = { x: 0.5, y: 0.42, h: 0.55 }; return; }
  R.focus = {
    x: (r.left + r.width / 2) / W,
    y: Math.min(0.8, (top + r.height / 2) / H),
    h: Math.min(0.95, r.height / H)
  };
}

export function initWorld(builders){
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
    if (!renderer.getContext()) throw new Error('no context');
  } catch (e){ fallback(); return; }

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700 ||
                /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
  const ratio = () => Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.5);
  renderer.setPixelRatio(ratio());
  renderer.setSize(window.innerWidth, stageH());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / stageH(), 0.5, 2400);
  camera.position.copy(VIEW.pos);

  const ctx = {
    renderer, scene, camera, phone, onTick: [],
    now: new Date(), frac: 0, isDay: true, cyc: null, time: 0,
    light: null              // filled by the sky each frame: sun, dayness, nightness, dusk
  };
  for (const b of builders) b(ctx);

  const fx = buildEffects(ctx);
  fx.setPainted(true);

  /* the camera: looks at her middle, with the lens shifted so she lands in the window */
  const look = new THREE.Vector3();
  function frameCamera(){
    const W = window.innerWidth, H = stageH();
    const f = R.focus;
    /* a fixed lens; the camera comes as near as it must for her to fill the window */
    const fov = W / H < 0.9 ? VIEW.fov.tall : VIEW.fov.wide;
    const wantPx = Math.max(120, f.h * H * VIEW.fill);
    const dist = (IDOL.height * H) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * wantPx);
    VIEW.pos.set(0, 2.6 + dist * 0.05, IDOL.z + THREE.MathUtils.clamp(dist, 9, 40));
    camera.fov = fov;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, (0.5 - f.x) * W, (0.5 - f.y) * H, W, H);
    camera.updateProjectionMatrix();
  }

  const near = new THREE.Vector3(), far = new THREE.Vector3(), lookNear = new THREE.Vector3(), lookFar = new THREE.Vector3();
  function moveCamera(){
    const now = performance.now(), t = now / 1000;
    const still = reduceMQ.matches;
    R.pointer.sx += (R.pointer.x - R.pointer.sx) * 0.05;
    R.pointer.sy += (R.pointer.y - R.pointer.sy) * 0.05;
    const dx = still ? 0 : Math.sin(t * 0.09) * VIEW.drift + R.pointer.sx * VIEW.lean;
    const dy = still ? 0 : Math.sin(t * 0.13) * VIEW.drift * 0.4 - R.pointer.sy * VIEW.lean * 0.3;
    near.set(VIEW.pos.x + dx, VIEW.pos.y + dy, VIEW.pos.z);
    lookNear.set(dx * 0.4, IDOL.mid, IDOL.z);

    /* where the move stands: 0 at her, 1 over the city */
    const v = R.view;
    if (v.t !== v.to){
      const k = Math.min(1, (now - v.start) / (WIDE.seconds * (still ? 0.15 : 1) * 1000));
      v.t = k >= 1 ? v.to : v.from + (v.to - v.from) * ease(k);
      if (k >= 1) document.body.classList.toggle('city-view-settled', v.to === 1);
    }
    const W = window.innerWidth, H = stageH();
    const pose = W / H < 0.9 ? WIDE.tall : WIDE.wide;
    if (v.t <= 0){
      camera.position.copy(near); camera.lookAt(lookNear);
      return;
    }
    const e = v.t;
    /* the camera rises a little later than it pulls back, so it seems to lift off the water */
    const lift = ease(Math.min(1, Math.max(0, (e - 0.08) / 0.92)));
    far.set(pose.pos.x + dx * 4, pose.pos.y + dy * 2, pose.pos.z);
    camera.position.set(near.x + (far.x - near.x) * e, near.y + (far.y - near.y) * lift, near.z + (far.z - near.z) * e);
    lookFar.copy(pose.look);
    look.copy(lookNear).lerp(lookFar, ease(Math.min(1, e * 1.15)));
    camera.lookAt(look);
    /* the lens widens and re-centres as she gives way to the city */
    const f = R.focus, fovNear = W / H < 0.9 ? VIEW.fov.tall : VIEW.fov.wide;
    camera.fov = fovNear + (pose.fov - fovNear) * e;
    const fx = f.x + (0.5 - f.x) * e, fy = f.y + (0.5 - f.y) * e;
    camera.setViewOffset(W, H, (0.5 - fx) * W, (0.5 - fy) * H, W, H);
    /* the near plane goes out with the camera: over the city nothing is closer
       than tens of metres, and a near plane of half a metre leaves a phone's
       depth buffer too coarse for the far roofs and ground, which then flicker */
    camera.near = 0.5 + 11.5 * e;
    camera.updateProjectionMatrix();
  }
  function setView(to){
    const v = R.view;
    if (to === v.to) return;
    v.from = v.t; v.to = to; v.start = performance.now();
    document.body.classList.toggle('city-view', to === 1);
    document.body.classList.remove('city-view-settled');
    if (to === 0) setTimeout(() => { if (R.view.to === 0) frameCamera(); }, WIDE.seconds * 1000 + 50);
  }

  function resize(){
    renderer.setPixelRatio(ratio());
    renderer.setSize(window.innerWidth, stageH());
    fx.resize(window.innerWidth, stageH());
    readFocus();
    frameCamera();
  }
  /* On a phone the browser's toolbars slide in and out as the page scrolls,
     which changes the window's height a little many times a second. Resizing
     the drawing buffer each time clears and reallocates it mid-frame (a torn,
     flashing picture), so a phone only resizes when the width changes or the
     height changes by more than a toolbar; the stage is sized to the large
     viewport in CSS, so the picture simply runs under the toolbars. */
  let lastW = window.innerWidth, lastH = window.innerHeight, resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      const w = window.innerWidth, h = window.innerHeight;
      if (phone && w === lastW && Math.abs(h - lastH) < 180) return;
      lastW = w; lastH = h;
      requestAnimationFrame(resize);
    }, phone ? 220 : 60);
  }, { passive: true });

  function draw(){
    if (R.look){ camera.position.copy(R.look.p); camera.lookAt(R.look.t); camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    else moveCamera();
    fx.tick(performance.now());
    fx.render();
  }

  window.RC3D = {
    tick(now, frac, isDay, cyc, t){
      ctx.now = now; ctx.frac = frac; ctx.isDay = isDay; ctx.cyc = cyc; ctx.time = t;
      for (let i = 0; i < ctx.onTick.length; i++) ctx.onTick[i](ctx);
      draw();
    },
    setPointer(x, y){ R.pointer.x = x; R.pointer.y = y; },
    setPainted(on){ fx.setPainted(on); },
    get painted(){ return fx.painted; },
    /* the layout calls this whenever #sceneWindow moves */
    reframe(){ readFocus(); if (R.view.t <= 0) frameCamera(); },
    /* pull back over the city (1) or return to her (0) */
    showCity(on){ setView(on ? 1 : 0); },
    get cityView(){ return R.view.to === 1; },
    /* a lighter frame for slower devices */
    setQuality(q){
      if (q !== 'low' || ctx.quality === 'low') return;
      ctx.quality = 'low';
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      renderer.setSize(window.innerWidth, stageH());
      fx.resize(window.innerWidth, stageH());
    },
    /* the screen position of a point near her, for hit-testing a tap */
    hitIdol(clientX, clientY){
      if (R.view.t > 0.05) return false;
      const v = new THREE.Vector3(0, IDOL.mid, IDOL.z).project(camera);
      const sx = (v.x + 1) / 2 * window.innerWidth, sy = (1 - v.y) / 2 * stageH();
      const top = new THREE.Vector3(0, IDOL.top, IDOL.z).project(camera);
      const r = Math.abs((1 - top.y) / 2 * stageH() - sy) * 1.05;
      return Math.hypot(clientX - sx, (clientY - sy) * 0.8) < r;
    },
    /* where she stands on screen, for placing things beside her: the centre of her
       figure and the top of her crown, in CSS pixels (null while the city is shown) */
    idolScreen(){
      if (R.view.t > 0.05) return null;
      const m = new THREE.Vector3(0, IDOL.mid, IDOL.z).project(camera);
      const t = new THREE.Vector3(0, IDOL.top, IDOL.z).project(camera);
      const W = window.innerWidth, H = stageH();
      return { x: (m.x + 1) / 2 * W, y: (1 - m.y) / 2 * H, top: (1 - t.y) / 2 * H };
    },
    get ctx(){ return ctx; },
    /* a check for development: hold the camera at p looking at t ([x, y, z]); null lets go */
    look(p, t){ R.look = p ? { p: new THREE.Vector3(...p), t: new THREE.Vector3(...t) } : null; if (!p) frameCamera(); },
    get phone(){ return phone; }
  };

  readFocus();
  frameCamera();
  ctx.cyc = window.RC && window.RC.cycleAt ? window.RC.cycleAt(window.RC.placeNow ? window.RC.placeNow(new Date()) : new Date()) : null;
  if (ctx.cyc){
    ctx.now = window.RC.placeNow(new Date());
    ctx.frac = window.RC.cycleFrac(ctx.now, ctx.cyc);
    for (let i = 0; i < ctx.onTick.length; i++) ctx.onTick[i](ctx);
  }
  draw();
  /* fonts and layout settle after the first frame */
  setTimeout(() => window.RC3D && window.RC3D.reframe(), 600);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => window.RC3D && window.RC3D.reframe());
}

initWorld([buildSky, buildWater, buildCity, buildQuarters, buildShrine, buildPeople, buildCityLife, buildDistance]);
