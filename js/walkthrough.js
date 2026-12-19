/* ============================================================
   RAGA CLOCK — the walkthrough
   A first-visit tour: a dimmed screen, a spotlight on one thing at
   a time and a small card beside it. Each card asks for one act
   (drag the clock and come back to now, press a swara, play the
   pakad, turn the tabla on) and moves on when it is done, with Next
   as a fallback. It runs once, after Begin listening, and the "?"
   in the header replays it. All the words are in TEXT below.

   Motion: at each step the page scrolls its target into view first
   and the spotlight and card are placed only after the scroll ends.
   The card keeps one side for the whole step; between steps and when
   its words change it fades out, moves unseen, and fades back in
   with a small rise. One requestAnimationFrame loop follows the
   target while the tour is open.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

/* every word of the tour, in one place */
const TEXT = {
  help: 'How to use the clock',
  btn: '?',
  next: 'Next',
  done: 'Done',
  skip: 'Skip tour',
  raga: 'A raga is a melodic mood, made of chosen notes (swaras) and the phrases that hold them together. Each raga keeps its own hour of the day.',
  dial: 'This face is the day itself. Drag it round to travel through the hours.',
  dialAfter: 'The sky, the city and the raga all follow the hour you drag to. Press Return to now to come back.',
  keys: 'These are the swaras, the notes of Indian music: Sa Re Ga Ma Pa Dha Ni. The lit keys are this raga\'s notes. Press one to hear it.',
  way: 'Aroha is the raga\'s way up the notes, and avaroha its way down. A raga often climbs by one path and comes back by another.',
  pakad: 'The pakad is the raga\'s signature phrase: the few notes that tell a listener which raga it is. Press Pakad to hear it.',
  pakadAfter: 'Listen as the phrase plays. That is the raga saying its name.',
  listen: 'This is a recommended performance of this raga, on YouTube and Spotify. Listen and hear where its phrases go.',
  grammar: 'The vadi is a raga\'s most important note, the samvadi its second, and the thaat the scale family it belongs to. Together they help musicians tell ragas apart.',
  sound: 'The tanpura is the drone under everything, the tabla keeps the rhythm cycle (tala), and the tempo sets its pace. Turn the tabla on to hear the cycle.',
  season: 'Some ragas belong to a season, not an hour: Basant to spring, Malhar to the monsoon. When that season comes, they are offered here.',
  city: 'This button pulls the camera back to Pataliputra, the old city on the river behind her, at this hour.',
  end: 'That\'s the clock. Leave it on and let the hours sing.'
};

const KEY = 'ragaClock.walk.v1';
const PAD = 8;              // the spotlight's padding around its target
const GAP = 14;              // the card's gap from the spotlight
const EDGE = 12;             // the card's margin from the screen edge
const OUT_MS = 150;          // the card fades out
const SCROLL_MS = 700;       // the wait for a scroll where scrollend is missing
const $ = (s, r = document) => r.querySelector(s);

/* ---------- the steps ----------
   Nine steps. The second asks for the dial to be dragged and then
   returned to now; the last lights the clock after the city. A target
   is a selector, or a card's own place: the dial step grows to hold
   Return to now, the listen step looks for the listening card. */
const STEPS = [
  { id: 'raga',    text: TEXT.raga,    target: ['#ragaName'] },
  { id: 'dial',    text: TEXT.dial,    after: TEXT.dialAfter, target: ['#chakraWrap'], until: 'scrub' },
  { id: 'keys',    text: TEXT.keys,    target: ['#keys'], until: 'key' },
  { id: 'way',     text: TEXT.way,     target: ['#scalePanel'] },
  { id: 'pakad',   text: TEXT.pakad,   after: TEXT.pakadAfter, target: ['#pakadBtn'], until: 'pakad' },
  { id: 'listen',  text: TEXT.listen,  listen: true },
  { id: 'grammar', text: TEXT.grammar, target: ['#factsPanel'] },
  { id: 'sound',   text: TEXT.sound,   target: ['#soundConsole'], until: 'tabla' },
  { id: 'end',     cards: [
      { text: TEXT.season, target: ['#seasonCard'] },
      { text: TEXT.city,   target: ['#cityBtn'] },
      { text: TEXT.end,    target: ['#chakraWrap'], done: true, clock: true }
  ] }
];
STEPS.forEach((s, i) => {
  s.no = i + 1;
  if (!s.cards) s.cards = [s];
  s.cards.forEach(c => { c.step = s; });
});

/* ---------- small helpers ---------- */
const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const isPhone = () => window.innerWidth < 700;
function store(){ try { return localStorage.getItem(KEY); } catch (e) { return null; } }
function remember(){ try { localStorage.setItem(KEY, '1'); } catch (e) {} }

/* on screen and shown: in the document, not [hidden], not display or visibility none */
function shown(el){
  if (!el || !el.isConnected || el.hidden) return false;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
}
function firstEl(selectors){
  for (let i = 0; i < selectors.length; i++){
    const el = $(selectors[i]);
    if (shown(el)) return el;
  }
  return null;
}
/* #listenHalo if it is shown, else #listenPanel; otherwise there is no listen card */
function listenEls(){
  const halo = $('#listenHalo');
  if (halo && !halo.hidden && shown(halo)) return [halo];
  const panel = $('#listenPanel');
  if (shown(panel)) return [panel];
  /* asked for only once the pakad step is reached: raise the halo now rather
     than skip the step (where the halo has no room the panel card is shown) */
  if (halo && RC.halo && RC.halo.show){
    RC.halo.show();
    if (!halo.hidden && shown(halo)) return [halo];
    if (shown(panel)) return [panel];
  }
  return [];
}
/* the dial: the clock, and Return to now once the visitor is travelling */
function dialEls(){
  const wrap = $('#chakraWrap');
  if (!shown(wrap)) return [];
  const now = $('#nowBtn');
  if (RC.state && RC.state.scrub !== null && shown(now)) return [wrap, now];
  return [wrap];
}
function targetsOf(c){
  const id = c.step.id;
  if (id === 'dial') return dialEls();
  if (c.listen) return listenEls();
  if (!c.target) return [];
  const el = firstEl(c.target);
  return el ? [el] : [];
}
/* the dial step's side is chosen for its grown spotlight: measure Return to
   now where it will stand (the dial-foot with its now row), then put it back.
   The box is read while it stands there, not after. */
function planBoxFor(c){
  if (c.step.id !== 'dial') return spotBox(targetsOf(c));
  const wrap = $('#chakraWrap'), now = $('#nowBtn');
  if (!shown(wrap)) return null;
  if (shown(now)) return spotBox([wrap, now]);
  const foot = document.querySelector('.dial-foot');
  if (!foot || !now) return spotBox([wrap]);
  const had = foot.classList.contains('has-now'), hid = now.hidden;
  if (!had) foot.classList.add('has-now');
  if (hid) now.hidden = false;
  let box = spotBox([wrap]);
  if (shown(now)) box = spotBox([wrap, now]);
  if (hid) now.hidden = true;
  if (!had) foot.classList.remove('has-now');
  return box;
}
function stepHit(step){
  for (let i = 0; i < step.cards.length; i++){
    const t = targetsOf(step.cards[i]);
    if (t.length) return { card: step.cards[i], els: t };
  }
  return null;
}
function countAfter(i){
  let n = 0;
  for (let j = i + 1; j < STEPS.length; j++){
    /* the listening card comes after the pakad; count it without raising it early */
    if (STEPS[j].id === 'listen'){ if ($('#listenHalo') || $('#listenPanel')) n++; continue; }
    if (stepHit(STEPS[j])) n++;
  }
  return n;
}

/* ---------- the screen and the rects ---------- */
function view(){
  const v = window.visualViewport;
  if (v && v.width > 0 && v.height > 0) return { l: v.offsetLeft, t: v.offsetTop, w: v.width, h: v.height };
  return { l: 0, t: 0, w: window.innerWidth, h: window.innerHeight };
}
function rawRect(el){
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}
/* the part of an element that can be seen: clipped by scrolling or hidden
   ancestors and by the visible screen (the visual viewport) */
function seenRect(el){
  let r = rawRect(el);
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement){
    const cs = getComputedStyle(p);
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    const q = rawRect(p);
    r = { left: Math.max(r.left, q.left), top: Math.max(r.top, q.top),
          right: Math.min(r.right, q.right), bottom: Math.min(r.bottom, q.bottom) };
    if (r.right <= r.left || r.bottom <= r.top) return null;
  }
  const v = view();
  r = { left: Math.max(r.left, v.l), top: Math.max(r.top, v.t),
        right: Math.min(r.right, v.l + v.w), bottom: Math.min(r.bottom, v.t + v.h) };
  if (r.right <= r.left || r.bottom <= r.top) return null;
  return r;
}
function unionRect(els, seen){
  let u = null;
  for (let i = 0; i < els.length; i++){
    const r = seen ? seenRect(els[i]) : rawRect(els[i]);
    if (!r) continue;
    u = !u ? r : {
      left: Math.min(u.left, r.left), top: Math.min(u.top, r.top),
      right: Math.max(u.right, r.right), bottom: Math.max(u.bottom, r.bottom)
    };
  }
  return u;
}
function spotBox(els){
  const r = unionRect(els, true);
  if (!r) return null;
  return { left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
}
/* the spotlight is round on the clock alone */
function spotRadius(els){
  return els.length === 1 && els[0].id === 'chakraWrap' ? '50%' : '10px';
}
function overlap(a, b){
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
/* the box the card may not cover: Saraswati's figure */
function idolBox(){
  let s = null;
  try {
    if (window.RC3D && typeof window.RC3D.idolScreen === 'function') s = window.RC3D.idolScreen();
  } catch (e) { s = null; }
  if (!s || !(s.y > s.top)) return null;
  const half = (s.y - s.top) * 0.45;
  return { left: s.x - half, right: s.x + half, top: s.top, bottom: s.y + (s.y - s.top) };
}

/* ---------- placing the card ----------
   One side for the whole step: beside the spotlight where there is room,
   off the target and off Saraswati; on a phone the card docks to the top
   or bottom band, whichever is further from the target. */
function clampBox(box, v){
  const bx = {
    left: Math.max(v.l, box.left), top: Math.max(v.t, box.top),
    right: Math.min(v.l + v.w, box.right), bottom: Math.min(v.t + v.h, box.bottom)
  };
  if (!(bx.right > bx.left && bx.bottom > bx.top)){ bx.left = v.l; bx.top = v.t; bx.right = v.l + 1; bx.bottom = v.t + 1; }
  return bx;
}
function sideRect(side, box, cw, ch, v){
  const L = v.l + EDGE, T = v.t + EDGE, R = v.l + v.w - EDGE, B = v.t + v.h - EDGE;
  const bx = clampBox(box, v);
  const mx = bx.left + (bx.right - bx.left) / 2, my = bx.top + (bx.bottom - bx.top) / 2;
  let x, y;
  if (side.dock){
    x = v.l + (v.w - cw) / 2;
    y = side.off != null ? side.off : (side.k === 'top' ? T : B - ch);
  } else if (side.k === 'right'){ x = bx.right + GAP; y = side.off != null ? side.off : my - ch / 2; }
  else if (side.k === 'left'){ x = bx.left - GAP - cw; y = side.off != null ? side.off : my - ch / 2; }
  else if (side.k === 'bottom'){ y = bx.bottom + GAP; x = side.off != null ? side.off : mx - cw / 2; }
  else { y = bx.top - GAP - ch; x = side.off != null ? side.off : mx - cw / 2; }
  x = clamp(x, L, Math.max(L, R - cw));
  y = clamp(y, T, Math.max(T, B - ch));
  return { left: x, top: y, right: x + cw, bottom: y + ch };
}
function chooseSide(box, cw, ch, forb){
  const v = view(), bx = clampBox(box, v);
  return isPhone() ? choosePhone(bx, cw, ch, forb, v) : chooseWide(bx, cw, ch, forb, v);
}
function chooseWide(bx, cw, ch, forb, v){
  const L = v.l + EDGE, T = v.t + EDGE, R = v.l + v.w - EDGE, B = v.t + v.h - EDGE;
  const sides = [
    { k: 'right',  room: R - (bx.right + GAP),  fits: bx.right + GAP + cw <= R },
    { k: 'left',   room: bx.left - GAP - L,     fits: bx.left - GAP - cw >= L },
    { k: 'bottom', room: B - (bx.bottom + GAP), fits: bx.bottom + GAP + ch <= B },
    { k: 'top',    room: bx.top - GAP - T,      fits: bx.top - GAP - ch >= T }
  ].sort((a, b) => b.room - a.room);
  const fitted = sides.filter(s => s.room > 0 && s.fits);
  const roomy = sides.filter(s => s.room > 0);
  const list = fitted.length ? fitted : (roomy.length ? roomy : sides);
  let first = null;
  for (let i = 0; i < list.length; i++){
    const side = { k: list[i].k, off: null, dock: false };
    if (!first) first = side;
    if (!forb || !overlap(sideRect(side, bx, cw, ch, v), forb)) return side;
  }
  /* Saraswati is in the way: slide along a side to clear her */
  if (forb){
    for (let i = 0; i < list.length; i++){
      const k = list[i].k, across = k === 'top' || k === 'bottom';
      const ps = across ? [forb.left - GAP - cw, forb.right + GAP] : [forb.top - GAP - ch, forb.bottom + GAP];
      for (let j = 0; j < ps.length; j++){
        const side = { k: k, off: ps[j], dock: false };
        const r = sideRect(side, bx, cw, ch, v);
        const kept = across ? Math.abs(r.left - ps[j]) < 0.5 : Math.abs(r.top - ps[j]) < 0.5;
        if (kept && !overlap(r, forb)) return side;
      }
    }
  }
  return first;
}
function choosePhone(bx, cw, ch, forb, v){
  const T = v.t + EDGE, B = v.t + v.h - EDGE;
  /* the bottom band first where it fits: on a phone Saraswati stands above the clock */
  const ends = ['bottom', 'top'];
  const band = k => {
    if (k === 'top'){
      const hi = Math.min(B - ch, bx.top - GAP - ch);
      return T <= hi ? { lo: T, hi: hi } : null;
    }
    const lo = Math.max(T, bx.bottom + GAP);
    return lo <= B - ch ? { lo: lo, hi: B - ch } : null;
  };
  let first = null;
  for (let i = 0; i < ends.length; i++){
    const k = ends[i], b = band(k);
    if (!b) continue;
    const ys = [null];
    if (forb){
      const near = k === 'top' ? forb.bottom + GAP : forb.top - GAP - ch;
      const far = k === 'top' ? forb.top - GAP - ch : forb.bottom + GAP;
      if (near >= b.lo - 0.5 && near <= b.hi + 0.5) ys.push(near);
      if (far >= b.lo - 0.5 && far <= b.hi + 0.5) ys.push(far);
    }
    for (let j = 0; j < ys.length; j++){
      const side = { k: k, off: ys[j], dock: true };
      if (!first) first = side;
      if (!forb || !overlap(sideRect(side, bx, cw, ch, v), forb)) return side;
    }
  }
  return first || { k: ends[0], off: null, dock: true };
}

/* ---------- the overlay and the card ---------- */
let root = null, spot = null, card = null, countEl = null, textEl = null;
let skipBtn = null, nextBtn = null, nextTxt = null, walkBtn = null;
let running = false, pending = false, phase = 'idle';
let cur = null, curStep = null, curEls = [], curSide = null;
let stepIndex = -1, shownCount = 0;
let planBox = null, lastSpot = null, lastCard = null, lastRadius = '';
let turn = 0, raf = 0, afterT = 0, stillT = 0, gRaf = 0;
let prog = false, dirty = false, clean = [];

const hasScrollEnd = 'onscrollend' in window || 'onscrollend' in (document.documentElement || {});

function buildUI(){
  if (root) return;
  root = document.createElement('div');
  root.className = 'rcw';
  root.id = 'rcWalk';
  spot = document.createElement('div');
  spot.className = 'rcw-spot';
  spot.id = 'rcWalkSpot';
  card = document.createElement('div');
  card.className = 'rcw-card';
  card.id = 'rcWalkCard';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-live', 'polite');
  card.setAttribute('aria-label', TEXT.help);
  countEl = document.createElement('span');
  countEl.className = 'rcw-count';
  countEl.id = 'rcWalkCount';
  textEl = document.createElement('p');
  textEl.className = 'rcw-text';
  textEl.id = 'rcWalkText';
  const acts = document.createElement('div');
  acts.className = 'rcw-acts';
  skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'rcw-skip';
  skipBtn.id = 'rcWalkSkip';
  skipBtn.textContent = TEXT.skip;
  nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn rcw-next';
  nextBtn.id = 'rcWalkNext';
  nextTxt = document.createTextNode(TEXT.next);
  nextBtn.appendChild(nextTxt);
  acts.appendChild(skipBtn);
  acts.appendChild(nextBtn);
  card.appendChild(countEl);
  card.appendChild(textEl);
  card.appendChild(acts);
  root.appendChild(spot);
  root.appendChild(card);
  document.body.appendChild(root);
  skipBtn.addEventListener('click', () => stop());
  nextBtn.addEventListener('click', () => next());
}

/* the "?" in the header, beside the place button */
function addButton(){
  if (!walkBtn || !walkBtn.isConnected){
    const host = $('.top-actions') || $('.topbar');
    if (!host) return;
    walkBtn = document.getElementById('walkBtn');
    if (!walkBtn){
      walkBtn = document.createElement('button');
      walkBtn.id = 'walkBtn';
      walkBtn.type = 'button';
      walkBtn.className = 'chip walk-btn';
      walkBtn.textContent = TEXT.btn;
      const place = document.getElementById('placeBtn');
      if (place && place.parentNode === host) host.insertBefore(walkBtn, place);
      else host.insertBefore(walkBtn, host.firstChild);
    }
    walkBtn.setAttribute('aria-label', TEXT.help);
    walkBtn.title = TEXT.help;
    walkBtn.addEventListener('click', e => { e.stopPropagation(); start(); });
  }
}

/* ---------- the tour ---------- */
function stop(){
  if (!running) return;
  remember();
  teardown();
}
function teardown(){
  running = false;
  phase = 'idle';
  turn++;
  cur = null; curStep = null; curEls = []; curSide = null; planBox = null;
  clearStep();
  if (raf){ cancelAnimationFrame(raf); raf = 0; }
  if (gRaf){ cancelAnimationFrame(gRaf); gRaf = 0; }
  if (stillT){ clearTimeout(stillT); stillT = 0; }
  prog = false; dirty = false;
  document.removeEventListener('keydown', onKey, true);
  window.removeEventListener('resize', pokeSoon);
  document.removeEventListener('scroll', onScroll, true);
  if (window.visualViewport){
    window.visualViewport.removeEventListener('resize', pokeSoon);
    window.visualViewport.removeEventListener('scroll', pokeSoon);
  }
  if (root) root.classList.remove('on', 'no-anim', 'still');
  card.classList.remove('up', 'down');
  if (walkBtn && walkBtn.isConnected){
    try { walkBtn.focus({ preventScroll: true }); } catch (e) {}
  }
}
function clearStep(){
  if (afterT){ clearTimeout(afterT); afterT = 0; }
  for (let i = 0; i < clean.length; i++){ try { clean[i](); } catch (e) {} }
  clean = [];
}

function start(){
  if (running){ restart(); return; }
  if (pending) return;
  const begin = document.getElementById('beginBtn');
  const overlay = document.getElementById('overlay');
  if (begin && overlay && !overlay.classList.contains('gone')){
    pending = true;
    try { begin.click(); } catch (e) {}
    setTimeout(() => { pending = false; open(); }, 420);
    return;
  }
  open();
}
/* after Begin listening on a first visit; not again once finished or skipped */
function maybeStart(){
  if (running || pending) return;
  if (store() === '1') return;
  pending = true;
  setTimeout(() => { pending = false; open(); }, 450);
}
async function open(){
  if (running) return;
  addButton();
  buildUI();
  running = true;
  shownCount = 0; stepIndex = -1;
  cur = null; curStep = null; curEls = []; curSide = null; planBox = null;
  lastSpot = null; lastCard = null; lastRadius = '';
  phase = 'place';
  root.classList.add('no-anim');
  root.classList.remove('on', 'still');
  card.classList.remove('up', 'down');
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', pokeSoon, { passive: true });
  if (window.visualViewport){
    window.visualViewport.addEventListener('resize', pokeSoon);
    window.visualViewport.addEventListener('scroll', pokeSoon);
  }
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  loop();
  await go(0, 1);
  if (running) requestAnimationFrame(() => { if (running) root.classList.remove('no-anim'); });
}
function restart(){
  if (!running) return;
  clearStep();
  root.classList.remove('still');
  shownCount = 0; stepIndex = -1;
  cur = null; curStep = null; curEls = []; curSide = null; planBox = null;
  lastSpot = null; lastCard = null; lastRadius = '';
  go(0, 1);
}
function next(){
  if (!running) return;
  if (cur && cur.done){ stop(); return; }
  if (curStep && curStep.id === 'dial' && RC.state && RC.state.scrub !== null){
    const now = document.getElementById('nowBtn');
    if (shown(now)){ try { now.click(); } catch (e) {} }
  }
  advance();
}
async function advance(){
  if (!curStep){ go(0, 1); return; }
  const tok = ++turn;
  const cards = curStep.cards;
  for (let j = cards.indexOf(cur) + 1; j < cards.length; j++){
    const c = cards[j];
    const els = targetsOf(c);
    if (!els.length) continue;
    await show(curStep, c, els, tok);
    return;
  }
  await go(stepIndex + 1, 1, tok);
}
async function go(from, dir, tok){
  if (tok == null) tok = ++turn;
  for (let i = from; i >= 0 && i < STEPS.length; i += dir){
    const hit = stepHit(STEPS[i]);
    if (!hit) continue;
    await show(STEPS[i], hit.card, hit.els, tok);
    return;
  }
  if (tok === turn) stop();          // the end of the tour
}

/* one card of the tour: fade the last one out, scroll the target into view,
   then choose the step's side and place the spotlight and the card */
async function show(step, c, firstEls, tok){
  clearStep();
  phase = 'place';
  if (card.classList.contains('up')){
    card.classList.remove('up');
    card.classList.add('down');
    const ms = reduced() ? 0 : OUT_MS;
    if (ms) await wait(ms);
    if (tok !== turn) return;
    card.classList.remove('down');
  }
  if (tok !== turn) return;
  if (needsScroll(firstEls)){
    const sc = scrollerOf(firstEls[0]);
    if (sc){
      phase = 'scroll';
      if (reduced()){
        firstEls[0].scrollIntoView({ block: 'center', behavior: 'auto' });
      } else {
        prog = true;
        firstEls[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
        await waitScroll();
        if (tok !== turn){ prog = false; return; }
        prog = false;
      }
    }
  }
  if (tok !== turn) return;
  /* the page may have moved: read the targets again */
  const els = targetsOf(c);
  if (!els.length) return;
  if (step !== curStep || c !== cur){
    if (step !== curStep) shownCount++;
    stepIndex = STEPS.indexOf(step);
  }
  cur = c; curStep = step; curEls = els;
  c.travelling = !!(step.id === 'dial' && RC.state && RC.state.scrub !== null);
  c.heard = false;
  countEl.textContent = shownCount + ' / ' + (shownCount + countAfter(stepIndex));
  textEl.textContent = (c.travelling && c.after) ? c.after : c.text;
  nextTxt.nodeValue = c.done ? TEXT.done : TEXT.next;
  const cw = card.offsetWidth, ch = card.offsetHeight;
  planBox = planBoxFor(c) || spotBox(els);
  curSide = chooseSide(planBox, cw, ch, idolBox());
  lastSpot = null; lastCard = null; lastRadius = '';
  phase = 'shown';
  dirty = true;
  track(true);
  root.classList.add('on');
  card.classList.remove('down');
  card.classList.add('up');
  bindStep(c);
  nextBtn.focus({ preventScroll: true });
}
function bindStep(c){
  const step = c.step;
  if (step.until === 'key'){
    const keys = document.getElementById('keys');
    if (keys){
      const h = e => {
        const k = e.target && e.target.closest && e.target.closest('.key');
        if (k && keys.contains(k)) next();
      };
      keys.addEventListener('click', h, true);
      clean.push(() => keys.removeEventListener('click', h, true));
    }
  } else if (step.until === 'pakad'){
    const pk = document.getElementById('pakadBtn');
    if (pk){
      const h = () => heardPakad();
      pk.addEventListener('click', h);
      clean.push(() => pk.removeEventListener('click', h));
    }
  }
}
/* the pakad has been played: listen to it, then move on when the listening
   card shows, or after 12 seconds */
function heardPakad(){
  if (!running || !cur || cur.heard) return;
  if (cur.step.until !== 'pakad') return;
  cur.heard = true;
  if (cur.after) swapText(cur, cur.after);
  afterT = setTimeout(() => {
    afterT = 0;
    if (running && cur && cur.heard) next();
  }, 12000);
}
/* the words change in place: fade out, set them, move on the same side, fade in */
async function swapText(c, txt){
  if (!running || cur !== c || textEl.textContent === txt) return;
  const tok = turn;
  card.classList.remove('up');
  card.classList.add('down');
  const ms = reduced() ? 0 : OUT_MS;
  if (ms) await wait(ms);
  if (tok !== turn || cur !== c) return;
  card.classList.remove('down');
  textEl.textContent = txt;
  lastCard = null;
  track(true);
  card.classList.add('up');
}

/* ---------- following the target ---------- */
function loop(){
  raf = requestAnimationFrame(loop);
  if (!running || phase !== 'shown' || !cur) return;
  if (stepTick()) return;
  const f = dirty;
  dirty = false;
  track(f);
}
function stepTick(){
  if (!RC.state) return false;
  if (curStep.id === 'dial'){
    const travelling = RC.state.scrub !== null;
    if (travelling && !cur.travelling){
      cur.travelling = true;
      if (cur.after) swapText(cur, cur.after);
    } else if (!travelling && cur.travelling){
      next();
      return true;
    }
  } else if (curStep.until === 'tabla'){
    const b = document.getElementById('tablaBtn');
    if (b && b.classList.contains('on')){ next(); return true; }
  } else if (cur.heard && listenEls().length){
    cur.heard = false;
    next();
    return true;
  }
  return false;
}
function track(force){
  if (!running || phase !== 'shown' || !cur) return;
  const els = targetsOf(cur);
  if (!els.length) return;
  curEls = els;
  const sb = spotBox(els);
  if (!sb) return;
  const rad = spotRadius(els);
  if (force || !lastSpot || moved(lastSpot, sb) || rad !== lastRadius){
    spot.style.transform = 'translate(' + sb.left.toFixed(1) + 'px,' + sb.top.toFixed(1) + 'px)';
    spot.style.width = (sb.right - sb.left).toFixed(1) + 'px';
    spot.style.height = (sb.bottom - sb.top).toFixed(1) + 'px';
    spot.style.borderRadius = rad;
    lastSpot = sb;
    lastRadius = rad;
  }
  const cw = card.offsetWidth, ch = card.offsetHeight;
  if (!cw || !ch || !curSide) return;
  const box = curStep.id === 'dial' && planBox ? planBox : sb;
  const pos = sideRect(curSide, box, cw, ch, view());
  if (force || !lastCard || Math.abs(pos.left - lastCard.left) > 0.5 || Math.abs(pos.top - lastCard.top) > 0.5){
    card.style.left = Math.round(pos.left) + 'px';
    card.style.top = Math.round(pos.top) + 'px';
    lastCard = pos;
  }
}
function moved(a, b){
  return Math.abs(a.left - b.left) > 0.5 || Math.abs(a.top - b.top) > 0.5 ||
         Math.abs(a.right - b.right) > 0.5 || Math.abs(a.bottom - b.bottom) > 0.5;
}

/* the page moves by hand: the spot follows the target without a lag */
function onScroll(){
  if (!running) return;
  if (prog) return;                 // the scroll this tour started
  if (phase === 'shown'){
    root.classList.add('still');
    dirty = true;
  }
  clearTimeout(stillT);
  stillT = setTimeout(() => {
    stillT = 0;
    if (running) root.classList.remove('still');
  }, 150);
}
function poke(){
  if (!running || phase !== 'shown') return;
  dirty = true;
}
function pokeSoon(){
  if (!running || gRaf) return;
  gRaf = requestAnimationFrame(() => {
    gRaf = 0;
    if (running) dirty = true;
  });
}

/* ---------- scrolling to the target ---------- */
function scrollerOf(el){
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement){
    const cs = getComputedStyle(p);
    const y = cs.overflowY === 'auto' || cs.overflowY === 'scroll';
    const x = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
    if ((y && p.scrollHeight > p.clientHeight + 1) || (x && p.scrollWidth > p.clientWidth + 1)) return p;
  }
  const se = document.scrollingElement || document.documentElement;
  return se && se.scrollHeight > se.clientHeight + 1 ? se : null;
}
function needsScroll(els){
  const v = view(), r = unionRect(els, false);
  if (!r) return false;
  if (r.top < v.t || r.bottom > v.t + v.h || r.left < v.l || r.right > v.l + v.w) return true;
  /* on a phone, a short target low on the screen leaves no room for the card
     below it, and above it is Saraswati: bring it to the middle */
  return v.w < 700 && (r.bottom - r.top) < v.h - 260 && r.bottom > v.t + v.h - 230;
}
function waitScroll(){
  return new Promise(resolve => {
    let done = false, t = 0;
    const end = () => {
      if (done) return;
      done = true;
      document.removeEventListener('scrollend', end, true);
      clearTimeout(t);
      resolve();
    };
    document.addEventListener('scrollend', end, true);
    t = setTimeout(end, hasScrollEnd ? 1400 : SCROLL_MS);
  });
}

/* Escape skips the tour; Enter or the right arrow is Next */
function onKey(e){
  if (!running) return;
  const t = e.target;
  const editing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (e.key === 'Escape' || e.key === 'Esc'){
    e.preventDefault();
    stop();
    return;
  }
  if (editing) return;
  if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'Right'){
    if (e.key === 'Enter' && (t === nextBtn || t === skipBtn)) return;   // its own click
    e.preventDefault();
    next();
  }
}

addButton();
RC.Walk = { start: start, maybeStart: maybeStart, stop: stop };
})(window.RC);
