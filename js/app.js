/* ============================================================
   RAGA CLOCK — the clock itself
   Ties the chakra, the palette, the scenes, the sound and the controls
   together, and runs one frame loop that pauses when the tab is hidden.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { NOTES, RAGAS, RIM, PRAHAR_RAGAS, PRAHAR_NAME, CITIES, TONICS, Settings, clamp,
        state, Audio } = RC;
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.prototype.slice.call(r.querySelectorAll(s));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pad2 = RC.pad2;
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const svg = $('#chakra');

/* ---------------- note labels ----------------
   Devanagari, then Nastaliq, then Latin, with the Bhatkhande marks in all three. */
function markWrap(def, txt){
  return def.mark === 'flat'  ? '<span class="mk-flat">' + txt + '</span>'
       : def.mark === 'sharp' ? '<span class="mk-sharp">' + txt + '</span>'
       : def.mark === 'dot'   ? '<span class="mk-dot">' + txt + '</span>' : txt;
}
function noteChipHTML(tok){
  const meend = tok.startsWith('~');
  const p = RC.parseTok(meend ? tok.slice(1) : tok);
  const d = p.def;
  const oct = p.oct > 0 ? ' (upper octave)' : p.oct < 0 ? ' (lower octave)' : '';
  return '<span class="note-chip" data-semi="' + p.semi + '" title="' + cap(d.label) + oct + '">' +
    '<span class="dev">' + markWrap(d, d.dev) + '</span>' +
    '<span class="urd">' + markWrap(d, d.urd) + '</span>' +
    '<span class="eng">' + markWrap(d, d.en) + '</span></span>';
}
function noteSeqHTML(str){
  return RC.seq(str).map((tk, i) => (i ? '<span class="psep" aria-hidden="true">·</span>' : '') +
                                     noteChipHTML(tk)).join('');
}

/* ---------------- palette ---------------- */
let paletteKey = '';
function applyPalette(t){
  const p = RC.paletteAt(t);
  const c = RC.chromeAt(t);
  const r = document.documentElement.style;
  ['A','B','C','D','E','F'].forEach(k => r.setProperty('--c' + k, p[k]));
  ['panel','panel2','field','gold','gold2','accent','ink','dim'].forEach(k => {
    r.setProperty('--' + k, c[k]);
    r.setProperty('--' + k + 'RGB', c[k + 'RGB']);
  });
  /* the gold linework is drawn from --gold / --gold2, which every SVG reads */
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', toHex(c.panel2));
  return p;
}
function toHex(rgbStr){
  const m = rgbStr.match(/\d+/g);
  if (!m) return '#121536';
  const h = n => ('0' + parseInt(n, 10).toString(16)).slice(-2);
  return '#' + h(m[0]) + h(m[1]) + h(m[2]);
}

/* ---------------- keyboard ---------------- */
const KEY_TOKENS = ['S','r','R','g','G','m','M','P','d','D','n','N',"S'"];
function buildKeys(){
  const box = $('#keys');
  box.innerHTML = KEY_TOKENS.map(tok => {
    const p = RC.parseTok(tok);
    const d = p.def;
    return '<button class="key" data-semi="' + p.semi + '" data-note="' + p.id + '" ' +
      'aria-label="' + cap(d.label) + '">' +
      '<span class="n dev">' + markWrap(d, d.dev) + '</span>' +
      '<span class="n urd">' + markWrap(d, d.urd) + '</span>' +
      '<span class="n eng">' + markWrap(d, d.en) + '</span></button>';
  }).join('');
  $$('.key', box).forEach(k => {
    k.addEventListener('click', () => playSemi(+k.dataset.semi));
  });
}
function playSemi(semi){
  Audio.playKey(semi);
  flashKey(semi);
}
/* the computer keyboard: A S D F G H J K are Sa to upper Sa (natural notes),
   W E T Y U are komal Re, komal Ga, tivra Ma, komal Dha and komal Ni */
const PLAY_KEYS = { a:0, s:2, d:4, f:5, g:7, h:9, j:11, k:24, w:1, e:3, t:6, y:8, u:10 };   // k = upper Sa, as the key's data-semi
function bindKeyboard(){
  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' ||
               el.isContentEditable)) return;
    if (e.key.length !== 1) return;
    const semi = PLAY_KEYS[e.key.toLowerCase()];
    if (semi === undefined) return;
    playSemi(semi);
  });
}
function flashKey(semi){
  $$('.key[data-semi="' + semi + '"]').forEach(k => {
    k.classList.add('sounding');
    setTimeout(() => k.classList.remove('sounding'), 460);
  });
  $$('.note-chip[data-semi="' + semi + '"]').forEach(c => {
    c.classList.add('sounding');
    setTimeout(() => c.classList.remove('sounding'), 460);
  });
}
/* ------------- fitting the inscription to the nave -------------
   The nave is a circle, so the inscription's corners are what constrain it:
   a block of w × h centred on the nave fits when sqrt(w² + h²) / 2 is inside
   the nave's radius less its gold rings. Measure once, scale once. */
function fitNave(){
  const wrap = $('#chakraWrap'), centre = document.querySelector('.chakra-center');
  if (!wrap || !centre) return;
  centre.style.transform = 'none';
  const wrapW = wrap.getBoundingClientRect().width;
  if (!wrapW) return;
  const naveR = wrapW * (RC.Chakra.G.hub / 198) * 0.86;   // inside the inner gold ring
  const w = centre.scrollWidth, h = centre.scrollHeight;
  if (!w || !h) return;
  const half = Math.hypot(w / 2, h / 2);
  const k = Math.min(1, naveR / half);
  centre.style.transform = 'scale(' + k.toFixed(3) + ')';
}

function markKeysForRaga(r){
  const used = new Set(r.notes.map(n => NOTES[n].semi));
  const vadi = NOTES[r.vadi].semi;
  $$('.key').forEach(k => {
    const semi = +k.dataset.semi;
    const inUse = used.has(semi % 12);
    k.classList.toggle('used', inUse);
    k.classList.toggle('vadi', inUse && semi % 12 === vadi);
    k.classList.toggle('avoid', !inUse);
    k.setAttribute('aria-pressed', inUse ? 'true' : 'false');
  });
}

/* ---------------- raga presentation ---------------- */
let lastRaga = null;
function presentRaga(key){
  const r = RAGAS[key];
  $('#ragaDev').textContent = r.dev;
  $('#ragaUrd').textContent = r.urd;
  $('#ragaEng').textContent = r.en;
  $('#ragaMood').textContent = r.mood;
  $('#arohaRow').innerHTML = noteSeqHTML(r.aroha);
  $('#avarohaRow').innerHTML = noteSeqHTML(r.avaroha);
  $('#pakadRow').innerHTML = r.pakad.map(t => noteChipHTML(t)).join('');
  $('#metaThaat').textContent = r.thaat;
  $('#metaVadi').innerHTML = '<span class="dev">' + NOTES[r.vadi].dev + '</span> · ' + cap(NOTES[r.vadi].en);
  $('#metaSamvadi').innerHTML = '<span class="dev">' + NOTES[r.samvadi].dev + '</span> · ' + cap(NOTES[r.samvadi].en);
  $('#metaDrone').textContent = droneLabel(r);
  markKeysForRaga(r);
  presentListen(key);
  if ($('#listenHalo') && $('#listenHalo').dataset.raga !== key) hideHalo();
  fitNave();
  if (demo.on){
    const n = $('#ragaDev').parentElement;
    n.classList.remove('nave-swap'); void n.offsetWidth; n.classList.add('nave-swap');
  }
  lastRaga = key;
}

/* ---------------- the pakad, and what follows it ----------------
   Sing the shown raga's pakad, lighting the keys; returns the seconds until it
   has finished. With `halo`, the listening card rises beside Saraswati then. */
let haloTimer = 0;
function singPakad(halo){
  const times = Audio.playPakad();
  if (!times.length) return 0;
  times.forEach(ev => {
    const delay = Math.max(0, (ev.t - Audio.ctx.currentTime) * 1000);
    setTimeout(() => flashKey(ev.semi), delay);
  });
  const left = times[times.length - 1].t - Audio.ctx.currentTime + Audio.layaStep() + 0.5;
  clearTimeout(haloTimer);
  const sung = state.raga;
  if (halo) haloTimer = setTimeout(() => { if (state.raga === sung) showHalo(); }, left * 1000 + 500);
  return left;
}

/* the halo: placed in the open sky between the clock and Saraswati's head,
   above her raised hand; where there is no room it is not shown, and the
   raga panel's own card stands in */
function placeHalo(){
  const h = $('#listenHalo'), wrap = $('#chakraWrap');
  const idol = window.RC3D && window.RC3D.idolScreen ? window.RC3D.idolScreen() : null;
  if (!DESK_MQ.matches || !idol || !wrap) return false;
  const span = idol.y - idol.top;                       // crown to the middle of her figure
  const right = idol.x - span * 0.25 - 14;              // clear of her face and crown
  const top = Math.max(78, idol.top - span * 0.2);
  /* the clock is a circle: beside its upper right quarter there is more sky than
     its square box suggests, so the card may sit over the box's corner */
  const c = wrap.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  const r = Math.min(c.width, c.height) / 2;
  const edgeAt = y => (y >= cy ? cx + r : cx + Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))));
  let w = 232, left = 0, hgt = 0;
  for (; w >= 150; w -= 6){
    hgt = w * 9 / 16 + 118;                             // picture, name, Spotify, padding
    left = Math.max(c.left, edgeAt(top + hgt) + 12);
    if (right - left >= w) break;
  }
  if (w < 150 || top + hgt > idol.y + span * 0.15) return false;
  h.style.width = w + 'px';
  h.style.left = Math.round(left + (right - left - w) / 2) + 'px';
  h.style.top = Math.round(top) + 'px';
  return true;
}
function showHalo(){
  const key = state.raga, L = RC.LISTEN && RC.LISTEN[key], h = $('#listenHalo');
  if (!L || demo.on) return;
  $('#lhThumb').src = 'assets/listen/' + L.yt + '.jpg';
  $('#lhArtist').textContent = L.artist;
  $('#lhForm').textContent = RAGAS[key].en + ' · ' + L.form;
  $('#lhSp').href = 'https://open.spotify.com/track/' + L.spotify;
  $('#lhSp').title = L.spotifyArtist + ' on Spotify';
  h.dataset.raga = key;
  if (!placeHalo()){ document.body.classList.add('halo-in-panel'); return; }
  document.body.classList.remove('halo-in-panel');
  h.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('shown')));
}
function hideHalo(){
  const h = $('#listenHalo');
  if (!h || h.hidden) return;
  h.classList.remove('shown');
  setTimeout(() => { if (!h.classList.contains('shown')) h.hidden = true; }, 700);
}
function bindHalo(){
  RC.halo = { show: showHalo, hide: hideHalo };
  $('#lhClose').addEventListener('click', hideHalo);
  $('#lhVideo').addEventListener('click', openListen);
  window.addEventListener('resize', () => { if (!$('#listenHalo').hidden && !placeHalo()) hideHalo(); });
}

/* ---------------- the first visit: a day of ragas ----------------
   The first time someone begins, the clock turns once round the day from the
   present hour, stopping at each raga in turn to sing its pakad, the tanpura
   retuning under it: a demonstration and a short concert. Any touch on the
   clock, the keys, the console or the raga panel, a key press, or Skip ends
   it; then the clock returns to now and sings the hour's raga. */
const DEMO_KEY = 'ragaClock.dayOfRagas.v1';
const DEMO_TEMPO = 133;            // madhya laya for the round; the visitor's own tempo comes back after
const DEMO_TIMES = 2;              // each pakad is sung twice, stated and answered
const demo = { on: false, raf: 0, timer: 0, T: [], F: [], M: [], keys: [], ev: [], next: 0 };
function demoSeen(){ try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return true; } }

/* the raga of the hour at a place on the face, without moving the clock */
function ragaAtFrac(f){
  const { b } = RC.cycleBounds(state.cycle);
  f = wrap01(f);
  const prahar = RC.praharAt(f, b), i = prahar - 1;
  return hourRagaKey(prahar, clamp((f - b[i]) / (b[i + 1] - b[i]), 0, 1));
}
/* a smooth path through (T, F) that never turns back (Fritsch–Carlson) */
function monoTangents(T, F){
  const n = T.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((F[i + 1] - F[i]) / (T[i + 1] - T[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++){
    if (d[i] === 0){ m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], c = m[i + 1] / d[i], h = a * a + c * c;
    if (h > 9){ const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * c * d[i]; }
  }
  return m;
}
function monoAt(T, F, M, t){
  if (t <= T[0]) return F[0];
  const n = T.length;
  if (t >= T[n - 1]) return F[n - 1];
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * F[i] + (u3 - 2 * u2 + u) * h * M[i] +
         (-2 * u3 + 3 * u2) * F[i + 1] + (u3 - u2) * h * M[i + 1];
}

/* The first visit: one unbroken piece. The ragas of the day, from the present
   hour round to it again, each pakad following the last on the next beat with
   no rest between; the clock moves on a smooth path that reaches each raga's
   hour as its pakad begins, so the sky, the light on Saraswati and the
   tanpura's tuning change under the melody rather than between phrases. The
   hour's raga closes the piece, and the listening halo follows. */
function startDemo(){
  if (demo.on) return;
  demo.on = true;
  hideHalo();
  document.body.classList.add('demo');
  $('#demoPill').hidden = false;
  returnNow();
  if (Audio.setTempo) Audio.setTempo(DEMO_TEMPO);
  /* the piece is played with the whole ensemble, whatever the toggles say;
     the visitor's own choice comes back when it ends */
  if (!state.tablaOn){ Audio.startTabla(beatHit); $('#tablaBtn').classList.add('on'); document.body.classList.add('tabla-on'); }
  if (!state.tanpuraOn) Audio.startDrone();
  /* let the tabla's scheduler take up the new laya before the line is laid */
  demo.timer = setTimeout(planDemo, 900);
}
function planDemo(){
  if (!demo.on) return;
  const f0 = faceFrac, k0 = ragaAtFrac(f0);
  const keys = [k0], F = [f0];
  let prev = k0;
  for (let s = 1; s <= 4000; s++){
    const f = f0 + s / 4000, k = ragaAtFrac(f);
    if (k !== prev){ keys.push(k); F.push(f); prev = k; }
  }
  /* the hour's raga comes round again at the end: its boundary was the last found */
  if (keys[keys.length - 1] !== k0){ keys.push(k0); F.push(f0 + 1 - 1e-4); }
  const step = Audio.layaStep(), T = [Audio.layaStart()];
  const ev = [];
  keys.forEach((k, i) => {
    const len = RAGAS[k].pakad.length * step;
    for (let r = 0; r < DEMO_TIMES; r++) ev.push({ key: k, at: T[i] + r * len });
    T.push(T[i] + DEMO_TIMES * len);
  });
  F.push(f0 + 1);
  demo.keys = keys; demo.ev = ev; demo.T = T; demo.F = F; demo.M = monoTangents(T, F); demo.next = 0;
  /* the melody is laid down a few seconds ahead from a timer, so a slow frame
     or a hidden tab never drops a phrase; if the tab slept past one, it is let go */
  const lay = () => {
    if (!demo.on) return;
    const now = Audio.ctx.currentTime;
    while (demo.next < ev.length && ev[demo.next].at < now - 0.05) demo.next++;
    while (demo.next < ev.length && ev[demo.next].at - now < 3){
      const times = Audio.playPakad(ev[demo.next].key, ev[demo.next].at);
      times.forEach(ev => setTimeout(() => { if (demo.on) flashKey(ev.semi); }, Math.max(0, (ev.t - now) * 1000)));
      demo.next++;
    }
    demo.timer = setTimeout(lay, 250);
  };
  lay();
  const tick = () => {
    if (!demo.on) return;
    const now = Audio.ctx.currentTime;
    if (now >= T[T.length - 1]){ endDemo(true); return; }
    scrubToFrac(monoAt(T, F, demo.M, now));
    demo.raf = requestAnimationFrame(tick);
  };
  demo.raf = requestAnimationFrame(tick);
}
function endDemo(completed, sing){
  if (!demo.on) return;
  demo.on = false;
  cancelAnimationFrame(demo.raf); clearTimeout(demo.timer);
  document.body.classList.remove('demo');
  if (!completed && Audio.hushMelody) Audio.hushMelody();
  if (Audio.setTempo) Audio.setTempo(state.tempo);
  setTabla(state.tablaOn);
  if (!state.tanpuraOn) Audio.stopDrone();
  $('#demoPill').hidden = true;
  try { localStorage.setItem(DEMO_KEY, '1'); } catch (e) {}
  returnNow();
  if (completed) setTimeout(showHalo, 900);           // the closing pakad has just ended
  else if (sing) setTimeout(() => { if (!demo.on) singPakad(true); }, 900);
}
function bindDemo(){
  RC.demo = { start: startDemo, end: endDemo, get on(){ return demo.on; }, get plan(){ return { keys: demo.keys, T: demo.T, F: demo.F }; } };
  $('#demoPill').addEventListener('click', () => endDemo(false, true));
  ['#chakraWrap', '.keys', '#soundConsole', '#ragaPanel'].forEach(sel => {
    const n = $(sel);
    if (n) n.addEventListener('pointerdown', () => { if (demo.on) endDemo(false); }, true);
  });
  document.addEventListener('keydown', e => { if (demo.on && e.key !== 'Shift') endDemo(false); });
}

/* ---------------- listening: one performance of the raga ----------------
   The card shows a thumbnail kept in assets/listen/; nothing is asked of
   YouTube until it is pressed. Pressing opens the performance in a sheet
   (youtube-nocookie) and pauses the page's own sound; closing it stops the
   video and lets the sound go on. */
function presentListen(key){
  const L = RC.LISTEN && RC.LISTEN[key], panel = $('#listenPanel');
  if (!panel) return;
  panel.hidden = !L;
  if (!L) return;
  $('#listenThumb').src = 'assets/listen/' + L.yt + '.jpg';
  $('#listenArtist').textContent = L.artist;
  $('#listenForm').textContent = RAGAS[key].en + ' · ' + L.form;
  $('#listenSpotify').href = 'https://open.spotify.com/track/' + L.spotify;
  $('#listenSpotify').title = L.spotifyArtist + ' on Spotify';
}
let listenWoke = false;
function openListen(){
  const key = state.raga, L = RC.LISTEN && RC.LISTEN[key];
  if (!L) return;
  $('#listenTitle').textContent = RAGAS[key].en;
  $('#listenSub').textContent = RAGAS[key].dev + ' · ' + L.artist;
  $('#listenCredit').textContent = L.artist + ', ' + L.form + ' (' + L.channel + ')';
  $('#listenYt').href = 'https://www.youtube.com/watch?v=' + L.yt;
  $('#listenSp').href = 'https://open.spotify.com/track/' + L.spotify;
  $('#listenFrame').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + L.yt +
    '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' + RAGAS[key].en + ', ' + L.artist +
    '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>';
  listenWoke = !!(Audio.ctx && Audio.ctx.state === 'running');
  Audio.suspend();
  openSheet('listenSheet');
}
function closeListen(){
  const f = $('#listenFrame');
  if (!f || !f.firstChild) return;
  f.innerHTML = '';
  if (listenWoke) Audio.wake();
  listenWoke = false;
}
function droneLabel(r){
  const low = r.drone === 'M' ? 'Ma' : r.drone === 'N' ? 'Ni' : 'Pa';
  return low + '–Sa';
}
/* the name shown in the nave: a preview from the rim, a pinned raga, or the hour's */
function shownRagaKey(){
  return state.preview || state.pinned || state.hourRaga || PRAHAR_RAGAS[state.prahar][0];
}
/* the rim divides each prahar among its ragas, in order; the hour's raga is the one
   whose part of the rim the marker stands in */
function hourRagaKey(prahar, within){
  const keys = PRAHAR_RAGAS[prahar];
  return keys[Math.min(keys.length - 1, Math.floor(within * keys.length))];
}
function praharTagText(){
  if (state.preview) return 'Preview · Prahar ' + roman(state.previewPrahar || 1);
  const r = RAGAS[state.raga];
  const i = (r ? r.prahar : 1) - 1;
  return (state.pinned ? 'Pinned · ' : '') + 'Prahar ' + roman(i + 1) + ' · ' + PRAHAR_NAME[i];
}
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII'];
const roman = n => ROMAN[clamp(n, 1, 8) - 1];

/* ---------------- deep links ----------------
   A hash of a raga's key (plain ASCII, e.g. #yaman) pins that raga on load
   and when the hash changes; pinning a raga writes its hash back. */
function ragaFromHash(){
  const h = (location.hash || '').replace(/^#/, '');
  return /^[a-z_]+$/.test(h) && RAGAS[h] ? h : null;
}
function setPinned(key){
  state.pinned = key || null;
  seasonShown = null;
  const h = key ? '#' + key : '';
  if (location.hash !== h){
    if (key) location.hash = key;
    else { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  }
  lastText = '';
}
function applyHash(initial){
  const key = ragaFromHash();
  if (key){ if (state.pinned !== key) setPinned(key); return; }
  if (!initial && state.pinned) setPinned(null);
}

/* ---------------- season ---------------- */
let seasonShown = null;
function updateSeason(d){
  const s = RC.seasonAt(d);
  const card = $('#seasonCard');
  if (!s){ card.hidden = true; seasonShown = null; return; }
  card.hidden = false;
  if (seasonShown === s.key) return;
  seasonShown = s.key;
  const r = RAGAS[s.key];
  $('#seasonDev').textContent = r.dev;
  $('#seasonUrd').textContent = r.urd;
  $('#seasonEng').textContent = r.en;
  $('#seasonWhy').textContent = s.why;
  $('#seasonBtn').textContent = state.pinned === s.key ? 'Back to the hour' : 'Listen to this raga';
}
function toggleSeason(){
  const s = RC.seasonAt(state.scrub || RC.placeNow(new Date()));
  if (!s) return;
  setPinned(state.pinned === s.key ? null : s.key);
  updateSeason(state.scrub || RC.placeNow(new Date()));
  lastText = '';
}

/* ---------------- the frame ---------------- */
let raf = null, lastText = '', lastDayKey = '';
/* if the page averages under 40 frames a second for three seconds, the scene
   is asked for its low quality (the designer implements RC3D.setQuality) */
let fpsAcc = 0, fpsFrames = 0, fpsLow = false, fpsT = 0;
function watchFps(t){
  if (fpsLow) return;
  const dt = t - fpsT;
  fpsT = t;
  if (dt <= 0 || dt > 300) return;
  fpsAcc += dt; fpsFrames++;
  if (fpsAcc < 3000) return;
  const fps = fpsFrames * 1000 / fpsAcc;
  fpsAcc = 0; fpsFrames = 0;
  if (fps < 40){
    fpsLow = true;
    if (window.RC3D && typeof window.RC3D.setQuality === 'function') window.RC3D.setQuality('low');
    console.log('Raga Clock: ' + fps.toFixed(1) + ' fps — quality set to low');
  }
}
function frame(){
  if (document.hidden){ raf = null; return; }
  const t = performance.now();
  watchFps(t);

  const live = RC.placeNow(new Date());
  const now = state.scrub === null ? live : state.scrub;
  const dayKey = now.getUTCFullYear() + '-' + now.getUTCMonth() + '-' + now.getUTCDate();
  if (dayKey !== lastDayKey){ lastDayKey = dayKey; lastText = ''; }
  const cyc = RC.cycleAt(now);
  const frac = RC.cycleFrac(now, cyc);   // where we stand on the face
  const { b } = RC.cycleBounds(cyc);
  state.cycle = cyc;
  state.frac = frac;
  faceFrac = frac;

  const prahar = RC.praharAt(frac, b);
  const isDay = frac < b[4];
  state.prahar = prahar;
  const i = prahar - 1;

  /* palette, continuous through the eight watches */
  const within = clamp((frac - b[i]) / (b[i + 1] - b[i]), 0, 1);
  state.hourRaga = hourRagaKey(prahar, within);
  const pT = (i + within) / 8;
  const pKey = pT.toFixed(3);
  let p;
  if (pKey !== paletteKey){ paletteKey = pKey; p = applyPalette(pT); }
  else p = RC.paletteAt(pT);

  /* the city keeps the hour: sun, sky, lamps, water, and who is out */
  if (window.RC3D) window.RC3D.tick(now, frac, isDay, cyc, t);

  /* the chakra */
  RC.Chakra.rim(svg, cyc, b);
  RC.Chakra.tick(svg, now, prahar, isDay);

  /* the nave */
  const key = shownRagaKey();
  if (key !== state.raga){
    const first = state.raga === null;
    state.raga = key;
    presentRaga(key);
    if (state.started && !first && !state.preview) Audio.retuneDrone();
    lastText = '';
  }

  const txt = RC.hhmm(now) + '|' + prahar + '|' + (state.scrub ? 's' : 'l') + '|' +
              state.place + '|' + key;
  if (txt !== lastText){
    lastText = txt;
    $('#hourVal').textContent = RC.hhmm(now);
    $('#hourPlace').textContent = state.scrub ? 'travelling' : state.place;
    $('#praharTag').textContent = praharTagText();
    $('#metaPrahar').textContent = roman(RAGAS[key].prahar) + ' · ' + PRAHAR_NAME[RAGAS[key].prahar - 1];
    $('#metaTime').textContent = RC.hhmm(cyc.sunrise);
    updateAncient(now, cyc);
    updateSeason(now);
    const travelling = state.scrub !== null;
    $('#nowBtn').hidden = !travelling;
    document.querySelector('.dial-foot').classList.toggle('has-now', travelling);
  }

  raf = requestAnimationFrame(frame);
}

/* muhurta and ghati in the strip under the dial */
function updateAncient(now, cyc){
  const m = RC.muhurtaAt(now, cyc);
  $('#muhDev').textContent = m.name.dev;
  $('#muhUrd').textContent = m.name.urd;
  $('#muhEng').textContent = m.name.en;
  $('#muhSub').textContent = (m.idx + 1) + ' of 30 · ' + Math.round(m.within * 48) + ' min in';
  const g = m.ghati;
  const gh = Math.floor(g), gv = (g - gh) * 60;
  $('#ghatiVal').textContent = gh + ' ghati ' + pad2(Math.floor(gv)) + ' pala';
  $('#ghatiSub').textContent = 'from sunrise · 24 min each';
}

/* ---------------- scrubbing: grab, spin, momentum ----------------
   `state.frac` is the position on the face, measured from sunrise (0) to the
   next sunrise (1), which is exactly what the marker and the prahar arcs use.
   Scrubbing sets a date inside the same sunrise-to-sunrise cycle. */
let dragging = false, lastAngle = 0, lastMoveT = 0, spinV = 0, rafSpin = 0;
let faceFrac = 0;
/* the face is a circle: a turn past sunrise carries on round into the next day */
const wrap01 = f => ((f % 1) + 1) % 1;

function dayCycle(){
  /* the cycle for the moment being shown, so a scrub does not drift */
  return state.cycle || RC.cycleAt(state.scrub || RC.placeNow(new Date()));
}
function scrubToFrac(f){
  f = wrap01(f);
  faceFrac = f;                                 // not one frame behind the pointer
  const cyc = dayCycle();
  state.scrub = new Date(cyc.start.getTime() + f * (cyc.end - cyc.start));
  if (state.pinned) setPinned(null);
  lastText = '';
  lastRaga = null;
}
/* a spoke, or a point on the face, gives an hour of the clock; turn it into a
   place in the sunrise-to-sunrise cycle the clock is showing */
function scrubToHour(h){
  const cyc = dayCycle();
  const riseH = cyc.start.getUTCHours() + cyc.start.getUTCMinutes() / 60;
  let offset = h - riseH;
  if (offset < 0) offset += 24;
  scrubToFrac(offset / 24);
}
function returnNow(){
  state.scrub = null;
  if (state.pinned) setPinned(null); else state.pinned = null;
  state.preview = null;
  lastText = '';
  lastRaga = null;
  updateSeason(RC.placeNow(new Date()));
}

function pointerAngle(clientX, clientY){
  const box = svg.getBoundingClientRect();
  const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  return Math.atan2(clientY - cy, clientX - cx);
}

function bindScrub(){
  const wrap = $('#chakraWrap');
  wrap.style.touchAction = 'pan-y';              // a swipe over the dial scrolls the page; see down()
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'slider');
  wrap.setAttribute('aria-label', 'Turn the chakra to travel through the day');
  wrap.setAttribute('aria-valuemin', '0');
  wrap.setAttribute('aria-valuemax', '24');

  const grab = (e, jump) => {
    const box = svg.getBoundingClientRect();
    const r = Math.hypot(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2));
    dragging = true;
    wrap.classList.add('grabbing');
    if (wrap.setPointerCapture) { try { wrap.setPointerCapture(e.pointerId); } catch (err) {} }
    const a = pointerAngle(e.clientX, e.clientY);
    /* grabbing anywhere outside the nave takes the marker there at once */
    if (jump && r > box.width * 0.34) scrubToFrac(faceFracFromAngle(a));
    lastAngle = a; lastMoveT = performance.now(); spinV = 0;
  };
  /* on a touch screen the dial must not catch a scroll: a touch turns it only when it
     lands on the sun or moon marker, or after a short press and hold */
  let hold = null;
  const onMarker = e => {
    const m = svg.querySelector('#marker');
    if (!m) return false;
    const mb = m.getBoundingClientRect();
    const cx = mb.left + mb.width / 2, cy = mb.top + mb.height / 2;
    return Math.hypot(e.clientX - cx, e.clientY - cy) < Math.max(30, mb.width);
  };
  const down = e => {
    if (e.target.closest && e.target.closest('.rgl')) return;
    if (e.pointerType === 'touch'){
      if (onMarker(e)){ grab(e, false); return; }
      clearTimeout(hold && hold.t);
      hold = { x: e.clientX, y: e.clientY, id: e.pointerId,
               t: setTimeout(() => { if (hold){ grab({ clientX: hold.x, clientY: hold.y, pointerId: hold.id }, false); wrap.classList.add('held'); if (navigator.vibrate) navigator.vibrate(12); hold = null; } }, 260) };
      return;
    }
    grab(e, true);
    e.preventDefault();
  };
  /* once the dial has the touch, the page must not scroll */
  wrap.addEventListener('touchmove', e => { if (dragging) e.preventDefault(); }, { passive: false });
  const move = e => {
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10){ clearTimeout(hold.t); hold = null; }
    if (!dragging) return;
    const a = pointerAngle(e.clientX, e.clientY);
    let d = a - lastAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const dt = Math.max(8, performance.now() - lastMoveT);
    spinV = (d / (Math.PI * 2)) / (dt / 1000);        // turns per second
    lastAngle = a; lastMoveT = performance.now();
    scrubToFrac(faceFrac + d / (Math.PI * 2));
  };
  const up = () => {
    if (hold){ clearTimeout(hold.t); hold = null; }
    if (!dragging) return;
    dragging = false;
    wrap.classList.remove('grabbing', 'held');
    const v = clamp(spinV, -3, 3);
    if (Math.abs(v) > 0.25) coast(v);
    spinV = 0;
  };
  wrap.addEventListener('pointerdown', down);
  wrap.addEventListener('pointermove', move);
  wrap.addEventListener('pointerup', up);
  wrap.addEventListener('pointercancel', up);
  wrap.addEventListener('keydown', e => {
    const step = 1 / 48;                              // half an hour of the face
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ scrubToFrac(wrap01(faceFrac + step)); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ scrubToFrac(wrap01(faceFrac - step)); e.preventDefault(); }
    else if (e.key === 'Escape'){ returnNow(); }
  });
}

/* the face's top is midnight and it runs clockwise, so a pointer at angle a
   marks the hour whose spoke it lies on */
function faceFracFromAngle(a){
  let h = (((a + Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1 * 24;
  const cyc = dayCycle();
  const riseH = cyc.start.getUTCHours() + cyc.start.getUTCMinutes() / 60;
  let offset = h - riseH;
  if (offset < 0) offset += 24;
  return offset / 24;
}

/* momentum: ease the wheel to rest, and let the nave turn with it */
function coast(v0){
  let v = v0;
  let prev = performance.now();
  const step = now => {
    const dt = Math.min(64, now - prev) / 1000;
    prev = now;
    if (!dragging){
      scrubToFrac(wrap01(faceFrac + v * dt));
      v *= Math.pow(0.05, dt);
      RC.Chakra.spin(svg, v * 30);
      if (Math.abs(v) > 0.01) { rafSpin = requestAnimationFrame(step); }
      else { RC.Chakra.spin(svg, 0); rafSpin = 0; }
    }
  };
  if (rafSpin) cancelAnimationFrame(rafSpin);
  rafSpin = requestAnimationFrame(step);
}

/* hovering a raga on the rim previews its name and mood in the nave;
   a click or a tap travels to the middle of that watch */
function bindRim(){
  svg.addEventListener('pointerover', e => {
    const g = e.target.closest && e.target.closest('.rgl');
    if (!g || state.preview === g.dataset.raga) return;
    state.preview = g.dataset.raga;
    state.previewPrahar = +g.dataset.i + 1;
    $$('#praharLabels .rgl').forEach(el => el.classList.toggle('hot', el === g));
    presentRaga(state.preview);
    lastText = '';
  });
  svg.addEventListener('pointerout', e => {
    const g = e.target.closest && e.target.closest('.rgl');
    if (!g) return;
    state.preview = null;
    $$('#praharLabels .rgl').forEach(el => el.classList.remove('hot'));
    lastText = ''; lastRaga = null;
  });
  const goToWatch = i => {
    const { b } = RC.cycleBounds(dayCycle());
    scrubToFrac((b[i] + b[i + 1]) / 2);
  };
  svg.addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('.rgl');
    if (g) { goToWatch(+g.dataset.i); return; }
    const hit = e.target.closest && e.target.closest('.hour-hit');
    if (hit) { scrubToHour(+hit.dataset.hour); }
  });
  svg.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('.rgl');
    if (!g) return;
    if (e.key === 'Enter' || e.key === ' '){ goToWatch(+g.dataset.i); e.preventDefault(); }
  });
}

/* ---------------- parallax ---------------- */
function bindParallax(){
  const onMove = (x, y) => {
    if (reduceMQ.matches) return;
    if (window.RC3D) window.RC3D.setPointer((x / window.innerWidth) * 2 - 1, (y / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY), { passive: true });
  window.addEventListener('deviceorientation', e => {
    if (reduceMQ.matches || e.gamma == null) return;
    if (window.RC3D) window.RC3D.setPointer(clamp(e.gamma / 45, -1, 1), clamp((e.beta - 45) / 45, -1, 1));
  }, { passive: true });
}

/* ---------------- sound wiring ---------------- */
function setDrone(on){
  on = !!on;
  state.tanpuraOn = on;
  const b = $('#droneBtn');
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!state.started) return;
  on ? Audio.startDrone() : Audio.stopDrone();
}
function setPainted(on){
  state.painted = true;      // the painted look is part of the page, not an option
  on = true;
  if (window.RC3D) window.RC3D.setPainted(on);
  save();
}
function setTabla(on){
  on = !!on;
  state.tablaOn = on;
  const b = $('#tablaBtn');
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  document.body.classList.toggle('tabla-on', on);
  if (!on) $$('#beats .beat').forEach(el => el.classList.remove('hit'));
  if (!state.started) return;
  if (on) Audio.startTabla(beatHit); else Audio.stopTabla();
}
function beatHit(ev){
  const b = (ev && typeof ev === 'object') ? ev.beat : ev;
  const T = (RC.TALAS && RC.TALAS[state.tala]) || (RC.TALAS && RC.TALAS.teentaal);
  $$('#beats .beat').forEach((el, i) => el.classList.toggle('hit', i === b));
  const bv = $('#beatVal');
  if (!bv) return;
  let label = pad2(b + 1);
  if (b === 0) label = 'Sam';
  else if (T && T.khali.indexOf(b + 1) >= 0) label = 'Khali';
  bv.textContent = label;
}

/* ---------------- toast ---------------- */
let toastT = null;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- persistence ---------------- */
function save(){
  try {
    localStorage.setItem('ragaClock', JSON.stringify({
      lat: state.lat, lon: state.lon, place: state.place, custom: state.custom, tz: state.tz,
      tonic: state.tonic, cents: state.cents, tala: state.tala, volume: state.volume,
      tempo: state.tempo, tanpuraOn: state.tanpuraOn, tablaOn: state.tablaOn,
      painted2: state.painted
    }));
  } catch (e) {}
}
/* true when a place and the rest were saved before; false on a first visit */
function load(){
  try {
    const raw = localStorage.getItem('ragaClock');
    if (!raw) return false;
    const o = JSON.parse(raw);
    if (typeof o.lat === 'number' && typeof o.lon === 'number'){
      state.lat = o.lat; state.lon = o.lon;
      state.place = o.place || 'Custom';
      state.custom = !!o.custom;
      state.tz = o.tz || null;
    }
    if (typeof o.tonic === 'number') state.tonic = o.tonic;
    if (typeof o.cents === 'number') state.cents = clamp(o.cents, -50, 50);
    if (typeof o.tala === 'string' && RC.TALAS && RC.TALAS[o.tala]) state.tala = o.tala;
    if (typeof o.volume === 'number') state.volume = o.volume;
    if (typeof o.tempo === 'number' && isFinite(o.tempo)) state.tempo = clamp(Math.round(o.tempo), 60, 180);
    if (typeof o.tanpuraOn === 'boolean') state.tanpuraOn = o.tanpuraOn;
    if (typeof o.tablaOn === 'boolean') state.tablaOn = o.tablaOn;
    if (typeof o.painted2 === 'boolean') state.painted = o.painted2;   // the new scene starts with the brush off
    return true;
  } catch (e) { return false; }
}

/* ---------------- place ----------------
   Every place is one of RC.CITIES (cities.js). The sheet searches them by
   city or country; on a first visit the browser's time zone picks the most
   populous city of that zone (New York if none); a shared position is named
   after the nearest city while its exact coordinates are kept. */
const PLACE_ALIAS = {
  'Asia/Calcutta':'Asia/Kolkata', 'Europe/Kiev':'Europe/Kyiv', 'Asia/Saigon':'Asia/Ho_Chi_Minh',
  'Asia/Katmandu':'Asia/Kathmandu', 'Asia/Rangoon':'Asia/Yangon', 'Asia/Tel_Aviv':'Asia/Jerusalem',
  'America/Buenos_Aires':'America/Argentina/Buenos_Aires', 'Asia/Chongqing':'Asia/Shanghai',
  'Asia/Harbin':'Asia/Shanghai', 'Europe/Belfast':'Europe/London'
};
function browserTz(){
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { return null; }
}
function normTz(tz){ return tz ? (PLACE_ALIAS[tz] || tz) : tz; }
function firstCity(){
  const tz = normTz(browserTz());
  let best = null;
  if (tz) for (const c of CITIES) if (c.tz === tz && (!best || c.pop > best.pop)) best = c;
  if (!best) best = CITIES.find(c => c.name === 'New York') || null;
  if (!best) return null;
  Settings.set('place', { name: best.name, lat: best.lat, lon: best.lon, tz: best.tz, custom: false });
  return best;
}
const toRad = d => d * Math.PI / 180;
function distKm(aLat, aLon, bLat, bLon){
  const dLat = toRad(bLat - aLat), dLon = toRad(bLon - aLon);
  const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
function nearestCity(lat, lon){
  let best = null, near = Infinity;
  for (const c of CITIES){
    const d = distKm(lat, lon, c.lat, c.lon);
    if (d < near){ near = d; best = c; }
  }
  return best;
}
/* names and countries folded for the search: case, accents and a few letters */
function fold(s){
  s = String(s || '');
  if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return s.replace(/[\u0142\u0141]/g, 'l').replace(/[\u00f8\u00d8]/g, 'o')
          .replace(/[\u0111\u0110]/g, 'd').replace(/\u00df/g, 'ss')
          .replace(/[\u00e6\u00c6]/g, 'ae').replace(/[\u0153\u0152]/g, 'oe').toLowerCase();
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nearCoord = (a, b) => Math.abs(a - b) < 0.005;
const RANKED = CITIES.slice().sort((a, b) => b.pop - a.pop);
function renderPlaces(q){
  const list = $('#placeList');
  if (!list) return;
  const terms = fold(q).trim().split(/\s+/).filter(Boolean);
  const rows = RANKED.filter(c => {
    if (!terms.length) return true;
    const hay = fold(c.name + ' ' + c.country);
    return terms.every(t => hay.indexOf(t) >= 0);
  });
  list.innerHTML = rows.map(c =>
    '<button type="button" data-name="' + esc(c.name) + '" data-lat="' + c.lat + '" data-lon="' + c.lon +
    '" data-tz="' + esc(c.tz) + '" title="' + esc(c.name + ', ' + c.country) + '"' +
    (!state.custom && nearCoord(c.lat, state.lat) && nearCoord(c.lon, state.lon) ? ' class="sel"' : '') +
    '>' + esc(c.name) + '</button>'
  ).join('');
}
function buildPlaces(){
  $('#placeList').addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button[data-name]');
    if (!b) return;
    Settings.set('place', { name: b.dataset.name, lat: +b.dataset.lat, lon: +b.dataset.lon,
                             tz: b.dataset.tz || null, custom: false });
    closeAll();
  });
  const search = $('#placeSearch');
  if (search) search.addEventListener('input', () => renderPlaces(search.value));
  renderPlaces('');
}
function coordText(){
  const ns = state.lat >= 0 ? 'N' : 'S', ew = state.lon >= 0 ? 'E' : 'W';
  return Math.abs(state.lat).toFixed(2) + '° ' + ns + ', ' + Math.abs(state.lon).toFixed(2) + '° ' + ew;
}
function placeLineText(){ return state.place + ' · ' + coordText(); }
function applyPlace(){
  $('#placeLabel').textContent = state.place;
  const line = $('#placeLineText');
  if (line) line.textContent = placeLineText();
  $('#latIn').value = state.lat;
  $('#lonIn').value = state.lon;
  renderPlaces($('#placeSearch') ? $('#placeSearch').value : '');
  lastText = ''; seasonShown = null; paletteKey = '';
  save();
}
function openPlaceSheet(){
  const search = $('#placeSearch');
  if (search) search.value = '';
  renderPlaces('');
  openSheet('placeSheet');
  requestAnimationFrame(() => {
    const sel = $('#placeList button.sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
  });
}

/* ---------------- sheets ---------------- */
function openSheet(id){
  const s = $('#' + id);
  s.classList.add('open');
  document.body.style.overflow = 'hidden';
  const f = s.querySelector('button, input');
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 60);
}
function closeAll(){
  closeListen();
  $$('.sheet.open').forEach(s => s.classList.remove('open'));
  document.body.style.overflow = '';
}
function bindSheets(){
  $$('[data-close]').forEach(b => b.addEventListener('click', closeAll));
  $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeAll(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape'){ closeAll(); if (RC.Console) RC.Console.close(); } });
  $('#placeBtn').addEventListener('click', openPlaceSheet);
  const placeLine = $('#placeLine');
  if (placeLine) placeLine.addEventListener('click', openPlaceSheet);
  $('#shareBtn').addEventListener('click', () => { prepareShare(); openSheet('shareSheet'); });
  $('#listenCard').addEventListener('click', openListen);
  bindHalo();
  bindDemo();
}

/* ---------------- the layout: the raga panel and the More drawer ----------------
   On a desktop the raga panel stands at the right of the clock and the rest of the
   controls sit in a drawer that slides up from the keyboard bar. On a tablet the
   same panel stands under the clock; on a phone everything runs in one column.
   Nodes are moved, not copied, so every control keeps its one listener. */
const WIDE_MQ = window.matchMedia('(min-width: 700px)');
const DESK_MQ = window.matchMedia('(min-width: 1100px)');
/* to the raga panel: the facts and the phrases. On the desktop the season and
   "find your raga" cards go into the sound console's panel. */
const TO_PANEL = [['listenPanel', 'rpBody'], ['factsPanel', 'rpBody'], ['scalePanel', 'rpBody']];
const TO_CONSOLE = [['seasonCard', 'consoleExtra'], ['findPanel', 'consoleExtra']];
const marks = {};
function initMoves(){
  for (const [id] of TO_PANEL.concat(TO_CONSOLE)){
    const n = $('#' + id);
    if (!n || !n.parentNode) continue;
    const m = document.createComment(' ' + id + ' ');
    n.parentNode.insertBefore(m, n);
    marks[id] = m;
  }
}
function moveSet(list, on){
  for (const [id, to] of list){
    const n = $('#' + id), t = $('#' + to), m = marks[id];
    if (!n || !t || !m || !m.parentNode) continue;
    if (on){ if (n.parentNode !== t) t.appendChild(n); }
    else marks[id].parentNode.insertBefore(n, m);
  }
}
function placeLayout(){
  const wide = WIDE_MQ.matches, desk = DESK_MQ.matches;
  moveSet(TO_PANEL, wide);
  moveSet(TO_CONSOLE, desk);
  /* the scene keeps Saraswati in the window the layout leaves for her */
  requestAnimationFrame(() => { if (window.RC3D && window.RC3D.reframe) window.RC3D.reframe(); });
}

/* ---------------- share card ---------------- */
const CARD_W = 1080, CARD_H = 1440;
let cardBlobURL = null, cardBlob = null;

function prepareShare(){
  const d = state.scrub || RC.placeNow(new Date());
  $('#dateIn').value = d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  $('#timeIn').value = pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  if ($('#findResult').hidden){
    $('#findResult').hidden = false;
    drawCard(d);
  }
}

function drawCard(date){
  const cv = $('#cardCanvas');
  const c = cv.getContext('2d');
  const cyc = RC.cycleAt(date);
  const frac = RC.fracOf(date, cyc);
  const { b } = RC.cycleBounds(cyc);
  const prahar = RC.praharAt(frac, b);
  const i = prahar - 1;
  const within = clamp((frac - b[i]) / (b[i + 1] - b[i]), 0, 1);
  const key = state.pinned || hourRagaKey(prahar, within);
  const r = RAGAS[key];
  const p = RC.paletteAt((i + within) / 8);
  const chrome = RC.chromeAt((i + within) / 8);
  const rgba = (s, a) => s.replace('rgb', 'rgba').replace(')', ',' + a + ')');

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, CARD_W, CARD_H);

  const grad = c.createLinearGradient(0, 0, 0, CARD_H);
  grad.addColorStop(0, p.A);
  grad.addColorStop(0.62, p.B);
  grad.addColorStop(1, p.C);
  c.fillStyle = grad;
  c.fillRect(0, 0, CARD_W, CARD_H);

  const isDay = frac < b[4];
  const ang = frac * Math.PI * 2 - Math.PI / 2;
  const sx = CARD_W / 2 + Math.cos(ang) * 300, sy = CARD_H * 0.42 + Math.sin(ang) * 250;
  const glow = c.createRadialGradient(sx, sy, 0, sx, sy, 280);
  glow.addColorStop(0, rgba(p.F, 0.75));
  glow.addColorStop(0.5, rgba(p.F, 0.14));
  glow.addColorStop(1, rgba(p.F, 0));
  c.fillStyle = glow;
  c.beginPath(); c.arc(sx, sy, 280, 0, 6.2832); c.fill();
  c.fillStyle = p.F;
  c.beginPath(); c.arc(sx, sy, isDay ? 34 : 30, 0, 6.2832); c.fill();
  if (!isDay){
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(sx + 12, sy - 8, 26, 0, 6.2832); c.fill();
    c.globalCompositeOperation = 'source-over';
  }

  for (let l = 0; l < 3; l++){
    c.beginPath();
    c.moveTo(0, CARD_H);
    const base = CARD_H * (0.56 + l * 0.07);
    c.lineTo(0, base);
    for (let x = 0; x <= CARD_W; x += 45){
      const y = base - Math.sin(x / 180 + l * 2) * (34 - l * 8) - Math.cos(x / 90) * 8;
      c.lineTo(x, y);
    }
    c.lineTo(CARD_W, CARD_H);
    c.closePath();
    c.fillStyle = l === 2 ? p.D : p.C;
    c.globalAlpha = 0.55 + l * 0.18;
    c.fill();
  }
  c.globalAlpha = 1;

  c.fillStyle = p.E;
  const cyps = [[140, 0.62, 130], [215, 0.6, 96], [930, 0.63, 118], [1000, 0.6, 88]];
  cyps.forEach(([x, base, h]) => {
    c.beginPath();
    c.moveTo(x, CARD_H * base + 180);
    c.quadraticCurveTo(x - 26, CARD_H * base, x, CARD_H * base - h);
    c.quadraticCurveTo(x + 26, CARD_H * base, x, CARD_H * base + 180);
    c.fill();
  });

  /* the frame: two rules and a bead course, as in the page */
  c.strokeStyle = rgba(chrome.gold, 0.75); c.lineWidth = 3;
  c.strokeRect(40, 40, CARD_W - 80, CARD_H - 80);
  c.lineWidth = 1;
  c.strokeStyle = rgba(chrome.gold, 0.4);
  c.strokeRect(54, 54, CARD_W - 108, CARD_H - 108);
  c.fillStyle = rgba(chrome.gold2, 0.55);
  for (let k = 0; k < 60; k++){
    const x = 54 + (CARD_W - 108) * (k / 59);
    c.beginPath(); c.arc(x, 54, k % 5 === 0 ? 4 : 2.2, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(x, CARD_H - 54, k % 5 === 0 ? 4 : 2.2, 0, 6.2832); c.fill();
  }

  c.textAlign = 'center';
  const ink = '#FCF3E2', gold = chrome.gold2, dim = '#DCCBB6';

  c.fillStyle = gold;
  c.font = '600 30px "Cormorant Garamond", Georgia, serif';
  spaced(c, 'PRAHAR ' + roman(prahar) + ' · ' + PRAHAR_NAME[i].toUpperCase(), CARD_W / 2, 190, 8);

  let y = 740;
  c.fillStyle = ink;
  c.font = '400 96px "Tiro Devanagari Hindi", serif';
  c.fillText(r.dev, CARD_W / 2, y);
  c.font = '400 62px "Noto Nastaliq Urdu", serif';
  c.fillText(r.urd, CARD_W / 2, y + 102);
  y += 250;
  c.fillStyle = gold;
  c.font = '500 52px "Cormorant Garamond", Georgia, serif';
  spaced(c, r.en.toUpperCase(), CARD_W / 2, y, 6);

  y += 56;
  c.fillStyle = dim;
  c.font = 'italic 300 30px "Cormorant Garamond", Georgia, serif';
  c.fillText(r.mood, CARD_W / 2, y);

  /* the aroha, stacked as on the page */
  const toks = RC.seq(r.aroha).slice(0, 8);
  const n = toks.length;
  const step = Math.min(88, (CARD_W - 280) / n);
  const x0 = CARD_W / 2 - (n - 1) * step / 2;
  y += 78;
  toks.forEach((tk, k) => {
    const pk = RC.parseTok(tk.replace('~', ''));
    const d = pk.def;
    const x = x0 + k * step;
    c.fillStyle = gold;
    c.font = '400 30px "Tiro Devanagari Hindi", serif';
    c.fillText(d.dev, x, y);
    c.fillStyle = ink;
    c.globalAlpha = .8;
    c.font = '400 26px "Noto Nastaliq Urdu", serif';
    c.fillText(d.urd, x, y + 38);
    c.globalAlpha = .72;
    c.font = '300 19px "Cormorant Garamond", Georgia, serif';
    spaced(c, d.en.toUpperCase(), x, y + 68, 2);
    c.globalAlpha = 1;
    if (d.mark === 'flat'){
      const w = c.measureText(d.en).width;
      c.strokeStyle = gold; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - w / 2 - 2, y + 74); c.lineTo(x + w / 2 + 2, y + 74); c.stroke();
    }
    if (d.mark === 'sharp'){
      c.strokeStyle = gold; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y + 44); c.lineTo(x, y + 52); c.stroke();
    }
  });

  c.fillStyle = gold;
  c.globalAlpha = .9;
  c.fillStyle = gold;
  c.globalAlpha = .95;
  c.font = '600 24px "Cormorant Garamond", Georgia, serif';
  spaced(c, RC.hhmm(date) + ' · ' + state.place.toUpperCase(), CARD_W / 2, 1262, 6);
  c.globalAlpha = .8;
  c.font = '400 21px "Cormorant Garamond", Georgia, serif';
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dd = date.getUTCDate() + ' ' + months[date.getUTCMonth()] + ' ' + date.getUTCFullYear();
  spaced(c, dd.toUpperCase(), CARD_W / 2, 1310, 4);
  c.globalAlpha = .55;
  c.font = '400 22px "Cormorant Garamond", Georgia, serif';
  spaced(c, 'RAGA CLOCK', CARD_W / 2, 1360, 12);
  c.globalAlpha = 1;

  cv.toBlob(b => {
    cardBlob = b;
    if (cardBlobURL) URL.revokeObjectURL(cardBlobURL);
    cardBlobURL = b ? URL.createObjectURL(b) : null;
  }, 'image/png');
}
function spaced(c, text, x, y, ls){
  const chars = Array.from(text);
  const widths = chars.map(ch => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + ls * (chars.length - 1);
  let cx = x - total / 2;
  const align = c.textAlign;
  c.textAlign = 'left';
  chars.forEach((ch, i) => { c.fillText(ch, cx, y); cx += widths[i] + ls; });
  c.textAlign = align;
}

function computeShare(){
  const dv = $('#dateIn').value, tv = $('#timeIn').value;
  if (!dv || !tv){ toast('Choose a date and time'); return; }
  const parts = dv.split('-').map(Number), tp = tv.split(':').map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], tp[0], tp[1] || 0, 0, 0));
  if (isNaN(d.getTime())){ toast('That date looks wrong'); return; }
  $('#findResult').hidden = false;
  drawCard(d);
  const cyc = RC.cycleAt(d);
  const frac = RC.fracOf(d, cyc);
  const { b } = RC.cycleBounds(cyc);
  const pr = RC.praharAt(frac, b);
  $('#findNote').textContent = RC.hhmm(d) + ' on that day in ' + state.place + ' fell in Prahar ' +
    roman(pr) + ', ' + PRAHAR_NAME[pr - 1].toLowerCase() + '. Sunrise was ' + RC.hhmm(cyc.sunrise) +
    ', sunset ' + RC.hhmm(cyc.sunset) + '.';
  setTimeout(() => { const r = $('#findResult'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 120);
}

function downloadCard(){
  if (!cardBlob){ toast('Card is still drawing'); return; }
  const a = document.createElement('a');
  a.href = cardBlobURL;
  a.download = 'raga-clock-' + Date.now() + '.png';
  document.body.appendChild(a); a.click(); a.remove();
  toast('Saved');
}
async function copyCard(){
  if (!cardBlob){ toast('Card is still drawing'); return; }
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no clipboard');
    await navigator.clipboard.write([ new ClipboardItem({ 'image/png': cardBlob }) ]);
    toast('Copied');
  } catch (e){
    $('#findNote').textContent = 'Copying is blocked in this browser — long-press the image above to save it to your photos.';
    toast('Long-press to save');
  }
}

/* ---------------- controls ---------------- */
function initTonic(){
  const t = $('#tonicRange');
  t.value = state.tonic;
  $('#tonicVal').textContent = TONICS[state.tonic];
  t.addEventListener('input', () => Settings.set('tonic', +t.value));
}
function initVolume(){
  const v = $('#volRange');
  v.value = Math.round(state.volume * 100);
  $('#volVal').textContent = v.value;
  v.addEventListener('input', () => Settings.set('volume', v.value / 100));
}
function initTempo(){
  const t = $('#tempoRange');
  t.value = state.tempo;
  $('#tempoVal').textContent = t.value;
  t.addEventListener('input', () => Settings.set('tempo', +t.value));
}
function buildBeats(){
  const box = $('#beats');
  const T = (RC.TALAS && RC.TALAS[state.tala]) || (RC.TALAS && RC.TALAS.teentaal) ||
            { beats: 16, sam: 1, khali: [9], en: 'Teentaal' };
  const starts = new Set();
  const cols = T.beats > 10 ? Math.ceil(T.beats / 2) : T.beats;   // two rows on a phone
  let at = 0;
  (T.vibhag || [T.beats]).forEach(n => { starts.add(at); at += n; });
  box.innerHTML = Array.from({ length: T.beats }, (_, i) =>
    '<span class="beat' + (i === T.sam - 1 ? ' sam' : '') + (T.khali.indexOf(i + 1) >= 0 ? ' khali' : '') +
    (i && starts.has(i) ? ' vib' : '') + (i && i % cols === 0 ? ' rowstart' : '') + '"></span>').join('');
  box.dataset.n = T.beats;
  box.style.setProperty('--n', T.beats);
  box.style.setProperty('--cols', cols);
  const lbl = $('#beatsCtl .lbl');
  if (lbl) lbl.textContent = T.en;
}

/* the practice hooks (practice.js) fill themselves before the saved settings
   are read, so their tala and cents controls take the saved values here */
function syncHooks(){
  const sel = $('#talaSel');
  if (sel && RC.TALAS && RC.TALAS[state.tala]) sel.value = state.tala;
  const cr = $('#centsRange'), co = $('#centsOut');
  if (cr) cr.value = state.cents;
  if (co) co.textContent = String(state.cents);
}

/* ---------------- boot ---------------- */
function boot(){
  const saved = load();
  if (!saved) firstCity();
  if (Audio.setTala && RC.TALAS && RC.TALAS[state.tala]) Audio.setTala(state.tala);
  if (Audio.setCents) Audio.setCents(state.cents);
  if (Audio.setTempo) Audio.setTempo(state.tempo);
  RC.Chakra.build(svg);
  buildKeys();
  buildBeats();
  buildPlaces();
  applyPlace();
  initTonic(); initVolume(); initTempo();
  syncHooks();
  setDrone(state.tanpuraOn);
  setTabla(state.tablaOn);
  bindSheets(); bindScrub(); bindRim(); bindParallax(); bindKeyboard();
  initMoves(); placeLayout();
  if (WIDE_MQ.addEventListener){ WIDE_MQ.addEventListener('change', placeLayout); DESK_MQ.addEventListener('change', placeLayout); }
  setPainted(state.painted);
  applyHash(true);
  window.addEventListener('hashchange', () => applyHash(false), { passive: true });

  $('#beginBtn').addEventListener('click', () => {
    $('#overlay').classList.add('gone');
    state.started = true;
    Audio.init();
    Audio.resume();
    Audio.setVolume(state.volume);
    if (Settings.get('tanpuraOn')) Audio.startDrone();
    if (Settings.get('tablaOn')) Audio.startTabla(beatHit);
    // the day of ragas no longer starts on the first visit; RC.demo.start() still plays it
    if (window.RC && RC.Walk) RC.Walk.maybeStart();
  });

  /* some browsers keep the context suspended until a gesture; any touch wakes it */
  document.addEventListener('pointerdown', () => { if (state.started) Audio.resume(); }, { passive: true });

  $('#droneBtn').addEventListener('click', () => Settings.set('tanpuraOn', !Settings.get('tanpuraOn')));
  $('#tablaBtn').addEventListener('click', () => Settings.set('tablaOn', !Settings.get('tablaOn')));
  $('#pakadBtn').addEventListener('click', () => {
    if (!state.started){ $('#beginBtn').click(); return; }
    if (demo.on) endDemo(false);
    singPakad(true);
  });
  $('#nowBtn').addEventListener('click', returnNow);
  $('#seasonBtn').addEventListener('click', toggleSeason);

  $('#geoBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
      const near = nearestCity(lat, lon);
      const name = near ? near.name : Math.abs(lat).toFixed(1) + '°, ' + Math.abs(lon).toFixed(1) + '°';
      const tz = (near && near.tz) || normTz(browserTz()) || null;
      Settings.set('place', { name: name, lat: lat, lon: lon, tz: tz, custom: true });
      closeAll(); toast('Sunrise set for your location');
    }, () => { /* refused: keep the current city, quietly */ }, { timeout: 10000 });
  });
  $('#setCoordsBtn').addEventListener('click', () => {
    const la = parseFloat($('#latIn').value), lo = parseFloat($('#lonIn').value);
    if (isNaN(la) || isNaN(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180){ toast('Check those coordinates'); return; }
    Settings.set('place', {
      name: Math.abs(la).toFixed(1) + '°, ' + Math.abs(lo).toFixed(1) + '°',
      lat: la, lon: lo, tz: normTz(browserTz()), custom: true
    });
    closeAll();
  });

  $('#computeBtn').addEventListener('click', computeShare);
  $('#downloadBtn').addEventListener('click', downloadCard);
  $('#copyBtn').addEventListener('click', copyCard);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden){
      if (raf){ cancelAnimationFrame(raf); raf = null; }
      if (rafSpin){ cancelAnimationFrame(rafSpin); rafSpin = 0; }
      Audio.suspend();
    } else {
      Audio.wake();
      if (!raf) raf = requestAnimationFrame(frame);
    }
  });

  window.addEventListener('resize', () => { lastRaga = null; }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
    lastText = '';
    lastRaga = null;
    /* the rim is measured against the real fonts, so redraw it once they land */
    RC.Chakra.remeasure(svg);
  });

  raf = requestAnimationFrame(frame);
}

RC.app = { presentRaga, applyPalette, buildBeats, flashKey, save,
           applyPlace, setDrone, setTabla, toast };
RC.showShrineCard = () => openSheet('shrineSheet');
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})(window.RC);