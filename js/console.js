/* ============================================================
   RAGA CLOCK — the sound console
   The strip of instruments above the keys: the tanpura (on/off, a volume
   knob, and the tonic as a tuning peg with a ring of cents around it), the
   tabla (on/off, the tala, a tempo knob and the beat lights) and the raga's
   pakad. The console button opens the panel with the detail sliders and the
   practice tools (alankars, the pitch meter, the riyaz timer, recording).
   Every control reads and writes through RC.Settings.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';
const { state } = RC;
const S = RC.Settings;
const $ = (s, r = document) => r.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const NS = 'http://www.w3.org/2000/svg';
const SWEEP = 135;                       // a knob turns 135° either side of the top

function polar(cx, cy, r, deg){
  const a = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function arcPath(cx, cy, r, a0, a1){
  if (Math.abs(a1 - a0) < 0.01) a1 = a0 + 0.01;
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
  return 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + large + ' ' + sweep +
         ' ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
}
function ticks(cx, cy, r0, r1, n, from, to){
  let d = '';
  for (let i = 0; i < n; i++){
    const a = n > 1 ? from + (to - from) * i / (n - 1) : from;
    const [x0, y0] = polar(cx, cy, r0, a), [x1, y1] = polar(cx, cy, r1, a);
    d += 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + 'L' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  }
  return d;
}

/* a turned-wood knob with a gold arc: drag up or right, scroll, or use the arrows */
function knob(el, o){
  el.innerHTML =
    '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path class="k-ticks" d="' + ticks(20, 20, 18.2, 19.6, 9, -SWEEP, SWEEP) + '"/>' +
      '<path class="k-track" d="' + arcPath(20, 20, 16, -SWEEP, SWEEP) + '"/>' +
      '<path class="k-arc"/>' +
    '</svg>' +
    '<span class="k-cap"><span class="k-ptr"></span>' + (o.show ? '<span class="k-val"></span>' : '') + '</span>';
  const arc = el.querySelector('.k-arc'), ptr = el.querySelector('.k-ptr'), val = el.querySelector('.k-val');
  el.setAttribute('aria-valuemin', o.min);
  el.setAttribute('aria-valuemax', o.max);
  function draw(v){
    const f = (v - o.min) / (o.max - o.min);
    const a = -SWEEP + 2 * SWEEP * f;
    arc.setAttribute('d', arcPath(20, 20, 16, -SWEEP, a));
    ptr.style.transform = 'rotate(' + a.toFixed(1) + 'deg)';
    if (val) val.textContent = o.format ? o.format(v) : v;
    el.setAttribute('aria-valuenow', v);
    el.setAttribute('aria-valuetext', o.text ? o.text(v) : String(v));
  }
  const put = v => o.set(clamp(Math.round(v / o.step) * o.step, o.min, o.max));
  drag(el, {
    start: () => o.get(),
    move: (v0, dx, dy) => put(v0 + (dx - dy) / 160 * (o.max - o.min))
  });
  el.addEventListener('wheel', e => {
    e.preventDefault();
    put(o.get() + (e.deltaY < 0 ? 1 : -1) * o.step * (o.wheel || 1));
  }, { passive: false });
  keys(el, d => put(o.get() + d * o.step * (o.wheel || 1)), () => put(o.min), () => put(o.max));
  draw(o.get());
  return draw;
}

/* the tonic as a tuning peg: drag the head (or scroll) to change Sa a
   semitone at a time; drag round the ring to tune in cents; double-click
   the ring to come back to zero */
function peg(el){
  const R = 25, C = 28;
  el.innerHTML =
    '<svg viewBox="0 0 56 56" aria-hidden="true">' +
      '<circle class="p-bed" cx="28" cy="28" r="' + R + '"/>' +
      '<path class="p-ticks" d="' + ticks(C, C, R - 2.6, R + 0.4, 11, -SWEEP, SWEEP) + '"/>' +
      '<path class="p-zero" d="' + ticks(C, C, R - 4.2, R + 1.2, 1, 0, 0) + '"/>' +
      '<path class="p-arc"/>' +
      '<circle class="p-dot" r="2.6"/>' +
    '</svg>' +
    '<span class="p-head"><span class="p-sa"></span></span>';
  const arc = el.querySelector('.p-arc'), dot = el.querySelector('.p-dot'), sa = el.querySelector('.p-sa');
  el.setAttribute('aria-valuemin', 0);
  el.setAttribute('aria-valuemax', 11);
  function draw(){
    const t = S.get('tonic'), c = S.get('cents') || 0;
    const a = c / 50 * SWEEP;
    arc.setAttribute('d', a >= 0 ? arcPath(C, C, R - 1.1, 0, a) : arcPath(C, C, R - 1.1, a, 0));
    const [x, y] = polar(C, C, R - 1.1, a);
    dot.setAttribute('cx', x.toFixed(2)); dot.setAttribute('cy', y.toFixed(2));
    sa.textContent = RC.TONICS[t];
    el.classList.toggle('detuned', c !== 0);
    el.setAttribute('aria-valuenow', t);
    el.setAttribute('aria-valuetext', 'Sa ' + RC.TONICS[t] + (c ? (c > 0 ? ' +' : ' ') + c + ' cents' : ''));
  }
  let mode = 'peg';
  drag(el, {
    start: (e) => {
      const b = el.getBoundingClientRect();
      const x = e.clientX - (b.left + b.width / 2), y = e.clientY - (b.top + b.height / 2);
      mode = Math.hypot(x, y) > b.width * 0.36 ? 'ring' : 'peg';
      el.classList.toggle('ring-on', mode === 'ring');
      return mode === 'ring' ? S.get('cents') : S.get('tonic');
    },
    move: (v0, dx, dy, e) => {
      if (mode === 'ring'){
        const b = el.getBoundingClientRect();
        const x = e.clientX - (b.left + b.width / 2), y = e.clientY - (b.top + b.height / 2);
        const deg = Math.atan2(x, -y) * 180 / Math.PI;
        S.set('cents', Math.round(clamp(deg / SWEEP, -1, 1) * 50));
      } else {
        S.set('tonic', clamp(Math.round(v0 + (dx - dy) / 22), 0, 11));
      }
    },
    end: () => el.classList.remove('ring-on')
  });
  el.addEventListener('dblclick', () => S.set('cents', 0));
  el.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.shiftKey) S.set('cents', S.get('cents') + (e.deltaY < 0 ? 1 : -1));
    else S.set('tonic', clamp(S.get('tonic') + (e.deltaY < 0 ? 1 : -1), 0, 11));
  }, { passive: false });
  keys(el, (d, e) => {
    if (e.shiftKey) S.set('cents', S.get('cents') + d);
    else S.set('tonic', clamp(S.get('tonic') + d, 0, 11));
  }, () => S.set('tonic', 0), () => S.set('tonic', 11));
  draw();
  return draw;
}

/* one pointer gesture: the start value, then dx/dy from the press */
function drag(el, h){
  let id = null, x0 = 0, y0 = 0, v0 = 0, wheelT = 0;
  el.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY;
    v0 = h.start(e);
    try { el.setPointerCapture(id); } catch (err) {}
    el.classList.add('turning');
    if (h.move.length >= 4) h.move(v0, 0, 0, e);
    e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    h.move(v0, e.clientX - x0, e.clientY - y0, e);
  });
  const up = e => {
    if (e.pointerId !== id) return;
    id = null;
    el.classList.remove('turning');
    if (h.end) h.end();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.style.touchAction = 'none';
  return wheelT;
}
function keys(el, step, home, end){
  el.addEventListener('keydown', e => {
    const k = e.key;
    let d = 0;
    if (k === 'ArrowUp' || k === 'ArrowRight') d = 1;
    else if (k === 'ArrowDown' || k === 'ArrowLeft') d = -1;
    else if (k === 'PageUp') d = 5;
    else if (k === 'PageDown') d = -5;
    else if (k === 'Home'){ home(); e.preventDefault(); e.stopPropagation(); return; }
    else if (k === 'End'){ end(); e.preventDefault(); e.stopPropagation(); return; }
    if (!d) return;
    step(d, e);
    e.preventDefault(); e.stopPropagation();
  });
}

/* ---------------- the panel ---------------- */
const panel = $('#consolePanel'), btn = $('#consoleBtn'), scrim = $('#consoleScrim');
function setOpen(on){
  on = !!on;
  panel.classList.toggle('open', on);
  panel.setAttribute('aria-hidden', on ? 'false' : 'true');
  btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  btn.classList.toggle('on', on);
  scrim.hidden = !on;
  document.body.classList.toggle('console-open', on);
  if (on) fillAlankars();
  if (on){ const f = panel.querySelector('.close'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 80); }
}
btn.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
$('#consoleClose').addEventListener('click', () => { setOpen(false); btn.focus({ preventScroll: true }); });
scrim.addEventListener('click', () => setOpen(false));
['.hero', '#ragaPanel', '#sceneWindow'].forEach(sel => {
  const n = $(sel);
  if (n) n.addEventListener('pointerdown', () => setOpen(false));
});

/* ---------------- the strip ---------------- */
const drawVol = knob($('#volKnob'), {
  min: 0, max: 100, step: 1, wheel: 4,
  get: () => Math.round(S.get('volume') * 100), set: v => S.set('volume', v / 100),
  text: v => 'Volume ' + v
});
const drawTempo = knob($('#tempoKnob'), {
  min: 60, max: 180, step: 1, wheel: 2, show: true,
  get: () => S.get('tempo'), set: v => S.set('tempo', v),
  text: v => v + ' beats a minute'
});
const drawPeg = peg($('#tonicPeg'));
S.on('volume', v => drawVol(Math.round(v * 100)));
S.on('tempo', v => drawTempo(v));
S.on('tonic', drawPeg);
S.on('cents', drawPeg);

/* the alankars follow the raga being shown */
function fillAlankars(){
  const sel = $('#alankarSel');
  if (!sel || !RC.Practice) return;
  const cur = Math.max(0, sel.selectedIndex);
  sel.innerHTML = RC.Practice.alankars().map((a, i) => '<option value="' + i + '">' + a.name + '</option>').join('');
  sel.selectedIndex = Math.min(cur, sel.options.length - 1);
}
fillAlankars();

/* the tala selector names the cycle and its beats */
function fillTalas(){
  const sel = $('#talaSel');
  if (!sel || !RC.TALAS) return;
  sel.innerHTML = Object.keys(RC.TALAS).map(k => {
    const T = RC.TALAS[k];
    return '<option value="' + k + '"' + (k === state.tala ? ' selected' : '') + '>' + T.en + ' · ' + T.beats + '</option>';
  }).join('');
}
fillTalas();
S.on('tala', v => { const sel = $('#talaSel'); if (sel) sel.value = v; });

/* the pakad button glows while the phrase plays */
const pk = $('#pakadBtn');
pk.addEventListener('click', () => {
  pk.classList.add('playing');
  clearTimeout(pk._t);
  pk._t = setTimeout(() => pk.classList.remove('playing'), 4200);
});

/* the riyaz timer: the session's minutes, counted up while it runs */
let riyaz0 = 0, riyazT = null;
const rt = $('#riyazTime');
function tick(){
  const s = Math.floor((Date.now() - riyaz0) / 1000);
  rt.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
$('#sessionBtn').addEventListener('click', () => {
  riyaz0 = Date.now(); tick();
  clearInterval(riyazT); riyazT = setInterval(tick, 1000);
  rt.classList.add('running');
  $('#sessionBtn').disabled = true;
});
$('#sessionEndBtn').addEventListener('click', () => {
  clearInterval(riyazT); riyazT = null;
  rt.classList.remove('running');
  $('#sessionBtn').disabled = false;
});
/* the pitch meter's button and the recorder's button say what they do next */
$('#recBtn').addEventListener('click', () => setTimeout(() => {
  $('#recBtn').classList.toggle('on', !!(RC.Practice && RC.Practice.recording));
}, 400));

RC.Console = { open: () => setOpen(true), close: () => setOpen(false),
               get isOpen(){ return panel.classList.contains('open'); } };
})(window.RC);
