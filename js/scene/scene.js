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
import { buildShrine, IDOL } from './shrine.js';
import { buildPeople } from './people.js';
import { buildEffects } from './effects.js';

const host = document.getElementById('stage');
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

/* the camera rests on the water, a little above eye level, facing the city */
export const VIEW = {
  pos: new THREE.Vector3(0, 3.2, 16),
  fov: { wide: 50, tall: 60 },   // a natural lens, so the city keeps its distance
  fill: 0.8,          // how much of the window's height she fills
  drift: 0.35,        // metres the camera breathes
  lean: 1.6           // metres it leans with the pointer or tilt
};

const R = { pointer: { x: 0, y: 0, sx: 0, sy: 0 }, focus: { x: 0.5, y: 0.45, h: 0.6 } };

function fallback(){
  host.classList.add('fallback');
}

/* where the page wants her: the centre and height of #sceneWindow, as fractions
   of the viewport, measured as if the page were scrolled to the top */
function readFocus(){
  const el = document.getElementById('sceneWindow');
  const W = window.innerWidth, H = window.innerHeight;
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
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.5, 2400);
  camera.position.copy(VIEW.pos);

  const ctx = {
    renderer, scene, camera, phone, onTick: [],
    now: new Date(), frac: 0, isDay: true, cyc: null, time: 0,
    light: null              // filled by the sky each frame: sun, dayness, nightness, dusk
  };
  for (const b of builders) b(ctx);

  const fx = buildEffects(ctx);
  fx.setPainted(!!(window.RC && window.RC.state && window.RC.state.painted));

  /* the camera: looks at her middle, with the lens shifted so she lands in the window */
  const look = new THREE.Vector3();
  function frameCamera(){
    const W = window.innerWidth, H = window.innerHeight;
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

  function moveCamera(){
    const t = performance.now() / 1000;
    const still = reduceMQ.matches;
    R.pointer.sx += (R.pointer.x - R.pointer.sx) * 0.05;
    R.pointer.sy += (R.pointer.y - R.pointer.sy) * 0.05;
    const dx = still ? 0 : Math.sin(t * 0.09) * VIEW.drift + R.pointer.sx * VIEW.lean;
    const dy = still ? 0 : Math.sin(t * 0.13) * VIEW.drift * 0.4 - R.pointer.sy * VIEW.lean * 0.3;
    camera.position.set(VIEW.pos.x + dx, VIEW.pos.y + dy, VIEW.pos.z);
    look.set(dx * 0.4, IDOL.mid, IDOL.z);
    camera.lookAt(look);
  }

  function resize(){
    renderer.setPixelRatio(ratio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    fx.resize(window.innerWidth, window.innerHeight);
    readFocus();
    frameCamera();
  }
  window.addEventListener('resize', () => requestAnimationFrame(resize), { passive: true });

  function draw(){
    moveCamera();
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
    reframe(){ readFocus(); frameCamera(); },
    /* the screen position of a point near her, for hit-testing a tap */
    hitIdol(clientX, clientY){
      const v = new THREE.Vector3(0, IDOL.mid, IDOL.z).project(camera);
      const sx = (v.x + 1) / 2 * window.innerWidth, sy = (1 - v.y) / 2 * window.innerHeight;
      const top = new THREE.Vector3(0, IDOL.top, IDOL.z).project(camera);
      const r = Math.abs((1 - top.y) / 2 * window.innerHeight - sy) * 1.05;
      return Math.hypot(clientX - sx, (clientY - sy) * 0.8) < r;
    },
    get ctx(){ return ctx; },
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

initWorld([buildSky, buildWater, buildCity, buildShrine, buildPeople]);
