/* ============================================================
   RAGA CLOCK — the walkthrough
   A first-visit tour: a dimmed overlay, a spotlight on one thing at
   a time and a small card beside it. Each card asks for one small
   act (drag the clock, press a swara, play the pakad, turn the tabla
   on) and moves on when it is done, with Next as a fallback.
   It runs once, after Begin listening, and the "?" in the header
   replays it. All the words are in TEXT below.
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
  dialAfter: 'You are travelling through the day. The sky, the city and the raga all change with the hour.',
  now: 'Return to now brings you back to the present hour. The clock is always live, unless you are travelling.',
  keys: 'These are the swaras, the notes of Indian music: Sa Re Ga Ma Pa Dha Ni. The lit keys are this raga\'s notes — press one to hear it.',
  way: 'Aroha is the raga\'s way up the notes, and avaroha its way down. A raga often climbs by one path and comes back by another.',
  pakad: 'The pakad is the raga\'s signature phrase: the few notes that tell a listener which raga it is. Press Play phrase to hear it.',
  pakadAfter: 'Listen as the phrase plays. That is the raga saying its name.',
  listen: 'This is a recommended performance of this raga, on YouTube and Spotify. Listen and hear where its phrases go.',
  grammar: 'The vadi is a raga\'s most important note, the samvadi its second, and the thaat the scale family it belongs to. Together they help musicians tell ragas apart.',
  sound: 'The tanpura is the drone under everything, the tabla keeps the rhythm cycle (tala), and the tempo sets its pace. Turn the tabla on to hear the cycle.',
  season: 'Some ragas belong to a season, not an hour: Basant to spring, Malhar to the monsoon. When that season comes, they are offered here.',
  city: 'This button pulls the camera back to Pataliputra, the old city on the river behind her, at this hour.',
  end: 'That\'s the clock. Leave it on and let the hours sing.'
};

const KEY = 'ragaClock.walk.v1';
const PAD = 8;            // the spotlight's padding around its target
const GAP = 14;            // the card's gap from the spotlight
const EDGE = 12;           // the card's margin from the screen edge
const $ = (s, r = document) => r.querySelector(s);

/* ---------- the steps ----------
   target: the selectors of the thing to light (the first one on screen);
   until:  'scrub' (the dial has been dragged), 'now' (back at the present
           hour), 'key' (a swara pressed), 'pakad' (the phrase played),
           'tabla' (the tabla turned on);
   stay:   the closing card keeps the last spotlight. */
const STEPS = [
  { id: 'raga',    text: TEXT.raga,    target: ['#ragaName'] },
  { id: 'dial',    text: TEXT.dial,    after: TEXT.dialAfter, target: ['#chakraWrap'], until: 'scrub' },
  { id: 'now',     text: TEXT.now,     target: ['#nowBtn'], until: 'now' },
  { id: 'keys',    text: TEXT.keys,    target: ['#keys'], until: 'key' },
  { id: 'way',     text: TEXT.way,     target: ['#scalePanel'] },
  { id: 'pakad',   text: TEXT.pakad,   after: TEXT.pakadAfter, target: ['#pakadBtn'], until: 'pakad' },
  { id: 'listen',  text: TEXT.listen,  listen: true },
  { id: 'grammar', text: TEXT.grammar, target: ['#factsPanel'] },
  { id: 'sound',   text: TEXT.sound,   target: ['#soundConsole', '#rpButtons', '.controls-panel'], until: 'tabla' },
  { id: 'end',     cards: [
      { text: TEXT.season, target: ['#seasonCard'] },
      { text: TEXT.city,   target: ['#cityBtn'] },
      { text: TEXT.end,    stay: true, done: true }
  ] }
];
const CARDS = [];
STEPS.forEach((s, i) => {
  (s.cards || [s]).forEach(c => CARDS.push({
    step: s.id, no: i + 1, text: c.text, after: c.after || null,
    target: c.target || null, until: c.until || s.until || null,
    listen: !!(c.listen || s.listen), stay: !!c.stay, done: !!c.done
  }));
});

/* ---------- small helpers ---------- */
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function store(){
  try { return localStorage.getItem(KEY); } catch (e) { return null; }
}
function remember(){
  try { localStorage.setItem(KEY, '1'); } catch (e) {}
}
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
function listenTarget(){
  const halo = $('#listenHalo');
  if (halo && !halo.hidden && shown(halo)) return halo;
  const panel = $('#listenPanel');
  if (shown(panel)) return panel;
  return null;
}
function targetOf(c){
  if (c.stay) return lastTarget;
  if (c.listen) return listenTarget();
  return c.target ? firstEl(c.target) : null;
}

/* ---------- where the card may not go: Saraswati ----------
   RC3D.idolScreen() gives her centre and the top of her crown; when it is
   not there, her place follows #sceneWindow as scene.js frames her: the
   middle of the window, 80% of its height. */
function idolFromScene(){
  if ((window.RC3D && (window.RC3D.cityView || window.RC3D.view && window.RC3D.view.to)) ||
      document.body.classList.contains('city-view')) return null;
  const el = document.getElementById('sceneWindow');
  if (!shown(el)) return null;
  const r = el.getBoundingClientRect();
  const H = window.innerHeight;
  const top = r.top + window.scrollY;
  const x = r.left + r.width / 2;
  const y = Math.min(0.8, (top + r.height / 2) / H) * H;
  const h = Math.max(120, Math.min(0.95, r.height / H) * H * 0.8);
  return { x: x, y: y, top: y - h / 2 };
}
function idolBox(){
  let s = null;
  try {
    if (window.RC3D && typeof window.RC3D.idolScreen === 'function') s = window.RC3D.idolScreen();
  } catch (e) { s = null; }
  if (!s) s = idolFromScene();
  if (!s || !(s.y > s.top)) return null;
  const half = (s.y - s.top) * 0.45;
  return { left: s.x - half, right: s.x + half, top: s.top, bottom: s.y + (s.y - s.top) };
}
function overlap(a, b){
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/* ---------- placing the card ----------
   Beside the spotlight on the side with the most room, on screen and off
   the target; if that side would cover Saraswati, try the other sides,
   then slide along a side to clear her. On a phone (< 700px) it docks to
   the top or bottom of the screen, whichever is further from the target. */
function placeCard(spot, cw, ch, W, H, forb){
  const bx = {
    left: Math.max(0, spot.left), top: Math.max(0, spot.top),
    right: Math.min(W, spot.right), bottom: Math.min(H, spot.bottom)
  };
  if (!(bx.right > bx.left && bx.bottom > bx.top)){ bx.left = 0; bx.right = 1; bx.top = 0; bx.bottom = 1; }
  const midX = bx.left + (bx.right - bx.left) / 2, midY = bx.top + (bx.bottom - bx.top) / 2;
  if (W < 700) return placePhone(bx, cw, ch, W, H, forb);
  const sides = [
    { k: 'right',  room: W - EDGE - (bx.right + GAP),  fits: bx.right + GAP + cw <= W - EDGE,
      x: bx.right + GAP, y: midY - ch / 2 },
    { k: 'left',   room: bx.left - GAP - EDGE,          fits: bx.left - GAP - cw >= EDGE,
      x: bx.left - GAP - cw, y: midY - ch / 2 },
    { k: 'bottom', room: H - EDGE - (bx.bottom + GAP),  fits: bx.bottom + GAP + ch <= H - EDGE,
      y: bx.bottom + GAP, x: midX - cw / 2 },
    { k: 'top',    room: bx.top - GAP - EDGE,           fits: bx.top - GAP - ch >= EDGE,
      y: bx.top - GAP - ch, x: midX - cw / 2 }
  ].sort((a, b) => b.room - a.room);
  const fitted = sides.filter(s => s.room > 0 && s.fits);
  const roomy = sides.filter(s => s.room > 0);
  const list = fitted.length ? fitted : (roomy.length ? roomy : sides);
  const at = s => {
    let x, y;
    if (s.k === 'right' || s.k === 'left'){
      x = s.x; y = clamp(s.y, EDGE, Math.max(EDGE, H - EDGE - ch));
    } else {
      y = s.y; x = clamp(s.x, EDGE, Math.max(EDGE, W - EDGE - cw));
    }
    return { left: x, top: y, right: x + cw, bottom: y + ch };
  };
  let first = null;
  for (let i = 0; i < list.length; i++){
    const r = at(list[i]);
    if (!first) first = r;
    if (!forb || !overlap(r, forb)) return r;
  }
  if (forb){
    for (let i = 0; i < list.length; i++){
      const s = list[i];
      const slides = [];
      if (s.k === 'top' || s.k === 'bottom'){
        slides.push(forb.left - GAP - cw, forb.right + GAP);
      } else {
        slides.push(forb.top - GAP - ch, forb.bottom + GAP);
      }
      for (let j = 0; j < slides.length; j++){
        const r = at({ k: s.k, x: s.k === 'top' || s.k === 'bottom' ? slides[j] : s.x,
                       y: s.k === 'top' || s.k === 'bottom' ? s.y : slides[j] });
        const inside = r.left >= EDGE - 0.5 && r.right <= W - EDGE + 0.5 &&
                       r.top >= EDGE - 0.5 && r.bottom <= H - EDGE + 0.5;
        if (inside && !overlap(r, forb)) return r;
      }
    }
  }
  return first;
}
function placePhone(bx, cw, ch, W, H, forb){
  const topRoom = bx.top, botRoom = H - bx.bottom;
  const ends = topRoom >= botRoom ? ['top', 'bottom'] : ['bottom', 'top'];
  const x = clamp((W - cw) / 2, EDGE, Math.max(EDGE, W - EDGE - cw));
  const at = y => ({ left: x, top: y, right: x + cw, bottom: y + ch });
  const band = end => {
    if (end === 'top'){
      const hi = Math.min(H - EDGE - ch, bx.top - GAP - ch);
      return EDGE <= hi ? { lo: EDGE, hi: hi, edge: EDGE } : null;
    }
    const lo = Math.max(EDGE, bx.bottom + GAP), hi = H - EDGE - ch;
    return lo <= hi ? { lo: lo, hi: hi, edge: hi } : null;
  };
  let first = null;
  for (let i = 0; i < ends.length; i++){
    const b = band(ends[i]);
    if (!b) continue;
    const ys = [b.edge];
    if (forb){
      const near = ends[i] === 'top' ? forb.bottom + GAP : forb.top - GAP - ch;
      const far = ends[i] === 'top' ? forb.top - GAP - ch : forb.bottom + GAP;
      if (near >= b.lo && near <= b.hi) ys.push(near);
      if (far >= b.lo && far <= b.hi) ys.push(far);
    }
    for (let j = 0; j < ys.length; j++){
      const r = at(ys[j]);
      if (!first) first = r;
      if (!forb || !overlap(r, forb)) return r;
    }
  }
  if (first) return first;
  const y = ends[0] === 'top' ? EDGE : H - EDGE - ch;
  return at(clamp(y, EDGE, Math.max(EDGE, H - EDGE - ch)));
}

/* ---------- the overlay and the card ---------- */
let root = null, spot = null, card = null, countEl = null, textEl = null;
let skipBtn = null, nextBtn = null, nextTxt = null, walkBtn = null;
let running = false, pending = false, idx = -1;
let cur = null, curTarget = null, lastTarget = null;
let condT = null, posT = null, afterT = null, sRaf = 0;
let clean = [];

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
  cur = null; curTarget = null; lastTarget = null;
  clearStep();
  if (condT){ clearInterval(condT); condT = null; }
  if (posT){ clearInterval(posT); posT = null; }
  if (sRaf){ cancelAnimationFrame(sRaf); sRaf = 0; }
  document.removeEventListener('keydown', onKey, true);
  window.removeEventListener('resize', syncSoon);
  document.removeEventListener('scroll', syncSoon, true);
  document.removeEventListener('visibilitychange', syncSoon);
  if (root) root.classList.remove('on', 'no-anim');
  if (walkBtn && walkBtn.isConnected){
    try { walkBtn.focus({ preventScroll: true }); } catch (e) {}
  }
}
function clearStep(){
  if (afterT){ clearTimeout(afterT); afterT = null; }
  for (let i = 0; i < clean.length; i++){ try { clean[i](); } catch (e) {} }
  clean = [];
}
function seek(from, dir){
  for (let i = from; i >= 0 && i < CARDS.length; i += dir){
    const c = CARDS[i];
    const t = targetOf(c);
    if (!t) continue;                 // its place is not here: skip it silently
    idx = i;
    showCard(c, t);
    return true;
  }
  return false;
}
function next(){
  if (!running) return;
  if (cur && cur.done){ stop(); return; }
  if (!seek(idx + 1, 1)) stop();
}
function restart(){
  if (!running) return;
  clearStep();
  cur = null; curTarget = null; lastTarget = null;
  root.classList.add('no-anim');
  if (!seek(0, 1)) teardown();
  void root.offsetWidth;
  requestAnimationFrame(() => { if (running) root.classList.remove('no-anim'); });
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
function open(){
  if (running) return;
  addButton();
  buildUI();
  running = true;
  idx = -1;
  cur = null; curTarget = null; lastTarget = null;
  root.classList.add('no-anim');
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', syncSoon, { passive: true });
  document.addEventListener('scroll', syncSoon, { capture: true, passive: true });
  document.addEventListener('visibilitychange', syncSoon);
  condT = setInterval(check, 200);
  posT = setInterval(syncNow, 500);
  if (!seek(0, 1)){ teardown(); return; }
  void root.offsetWidth;
  requestAnimationFrame(() => { if (running) root.classList.remove('no-anim'); });
  nextBtn.focus({ preventScroll: true });
}

function showCard(c, target){
  clearStep();
  cur = c;
  countEl.textContent = c.no + ' / ' + STEPS.length;
  textEl.textContent = c.text;
  nextTxt.nodeValue = c.done ? TEXT.done : TEXT.next;
  if (target){ curTarget = target; lastTarget = target; }
  c.heard = false;
  ensureVisible(curTarget);
  syncNow();
  root.classList.add('on');
  if (c.until === 'key'){
    const keys = document.getElementById('keys');
    if (keys){
      const h = e => {
        const k = e.target && e.target.closest && e.target.closest('.key');
        if (k && keys.contains(k)) next();
      };
      keys.addEventListener('click', h, true);
      clean.push(() => keys.removeEventListener('click', h, true));
    }
  } else if (c.until === 'pakad'){
    const pk = document.getElementById('pakadBtn');
    if (pk){
      const h = () => heardPakad();
      pk.addEventListener('click', h);
      clean.push(() => pk.removeEventListener('click', h));
    }
  }
  nextBtn.focus({ preventScroll: true });
  if (c.until && c.until !== 'key' && c.until !== 'pakad') check();
}
/* the pakad has been played: listen to it, then move on when the listening
   card shows, or after 12 seconds */
function heardPakad(){
  if (!running || !cur || cur.heard) return;
  cur.heard = true;
  if (cur.after && textEl.textContent !== cur.after){
    textEl.textContent = cur.after;
    syncNow();
  }
  const watch = setInterval(() => {
    if (!running || !cur || cur.until !== 'pakad'){ clearInterval(watch); return; }
    if (listenTarget()){
      clearInterval(watch);
      if (afterT){ clearTimeout(afterT); afterT = null; }
      next();
    }
  }, 200);
  clean.push(() => clearInterval(watch));
  afterT = setTimeout(() => {
    afterT = null;
    if (running && cur && cur.until === 'pakad') next();
  }, 12000);
}
function check(){
  if (!running || !cur || !RC.state) return;
  if (cur.until === 'scrub'){
    if (RC.state.scrub !== null && cur.after && textEl.textContent !== cur.after){
      textEl.textContent = cur.after;
      syncNow();
      afterT = setTimeout(() => {
        afterT = null;
        if (running && cur && cur.until === 'scrub') next();
      }, 1500);
    }
  } else if (cur.until === 'now'){
    if (RC.state.scrub === null) next();
  } else if (cur.until === 'tabla'){
    const b = document.getElementById('tablaBtn');
    if (b && b.classList.contains('on')) next();
  }
}

/* bring a place that is out of view into it, leaving room for the card */
function ensureVisible(el){
  if (!el) return;
  const H = window.innerHeight;
  if (document.documentElement.scrollHeight <= H + 4) return;
  const r = el.getBoundingClientRect();
  const ch = card.offsetHeight || 150;
  const lo = 16, hi = H - 16 - Math.min(H * 0.5, ch + 28);
  if (r.top >= lo && r.height <= H * 0.7 && r.bottom <= hi) return;
  const block = r.height > H * 0.7 ? 'start' : 'center';
  try { el.scrollIntoView({ block: block, inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }
  catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
}

/* the spotlight and the card follow their target */
function syncNow(){
  if (!running || !spot || !curTarget || !curTarget.isConnected) return;
  const r = curTarget.getBoundingClientRect();
  const sb = { left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
  spot.style.left = sb.left + 'px';
  spot.style.top = sb.top + 'px';
  spot.style.width = (r.width + PAD * 2) + 'px';
  spot.style.height = (r.height + PAD * 2) + 'px';
  const W = window.innerWidth, H = window.innerHeight;
  const cw = card.offsetWidth, ch = card.offsetHeight;
  if (!cw || !ch) return;
  const pos = placeCard(sb, cw, ch, W, H, idolBox());
  card.style.left = Math.round(clamp(pos.left, EDGE, Math.max(EDGE, W - EDGE - cw))) + 'px';
  card.style.top = Math.round(clamp(pos.top, EDGE, Math.max(EDGE, H - EDGE - ch))) + 'px';
}
function syncSoon(){
  if (!running || sRaf) return;
  sRaf = requestAnimationFrame(() => { sRaf = 0; syncNow(); });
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
