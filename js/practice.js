/* ============================================================
   RAGA CLOCK — practice
   Alankars from the raga's own notes in aroha order, played on the pakad
   voice (Audio.playSemis) and lighting the keys as the pakad does; a riyaz
   log in localStorage under one versioned key; and a recording of the
   practice through MediaRecorder. No accounts, no network.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';
const { RAGAS, state } = RC;

const LOG_KEY = 'ragaClock.riyaz.v1';
const PATTERNS = [
  { name: '1-2-3 ↑',   shape: [0, 1, 2],    down: false },
  { name: '1-2-3-4 ↑', shape: [0, 1, 2, 3], down: false },
  { name: '1-3-2-4 ↑', shape: [0, 2, 1, 3], down: false },
  { name: '1-2-3 ↓',   shape: [0, 1, 2],    down: true }
];

/* the raga's notes in aroha order: its aroha tokens, by pitch, with the
   upper Sa (the same semi the upper Sa key and the pakad's S' carry) on top */
function scaleOf(r){
  const semis = RC.seq(r.aroha).map(tok => RC.parseTok(tok.replace('~', '')).semi);
  const uniq = Array.from(new Set(semis)).sort((a, b) => a - b);
  const top = RC.parseTok("S'").semi;
  if (!uniq.length || uniq[uniq.length - 1] < top) uniq.push(top);
  return uniq;
}

/* four alankars: groups of the scale sliding up, or down, by one degree */
function alankars(){
  const r = RAGAS[state.raga];
  if (!r) return [];
  const s = scaleOf(r), out = [];
  for (const P of PATTERNS){
    const k = P.shape.length, seq = [];
    const shape = P.down ? P.shape.slice().reverse() : P.shape;
    if (!P.down){
      for (let i = 0; i + k - 1 < s.length; i++) for (const d of shape) seq.push(s[i + d]);
    } else {
      for (let i = s.length - k; i >= 0; i--) for (const d of shape) seq.push(s[i + d]);
    }
    out.push({ name: P.name, notes: seq });
  }
  return out;
}

/* the pakad voice, the keys lit as the pakad does */
function playAlankar(index, tempo){
  const a = alankars()[index || 0];
  if (!a) return [];
  const A = RC.Audio;
  A.init && A.init();
  A.resume && A.resume();
  if (!A.ctx) return [];
  const beat = 60 / Math.max(40, Math.min(240, +tempo || 96));
  const times = A.playSemis(a.notes, beat);
  times.forEach(ev => {
    const delay = Math.max(0, (ev.t - A.ctx.currentTime) * 1000);
    setTimeout(() => { if (RC.app && RC.app.flashKey) RC.app.flashKey(ev.semi); }, delay);
  });
  return times;
}

/* riyaz log: one versioned key, inside try/catch */
let sessionStart = 0;
function startSession(){
  sessionStart = Date.now();
  return new Date(sessionStart).toISOString();
}
function history(){
  try {
    const raw = localStorage.getItem(LOG_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function endSession(){
  if (!sessionStart) return null;
  const minutes = Math.max(1, Math.round((Date.now() - sessionStart) / 60000));
  sessionStart = 0;
  const r = RAGAS[state.raga];
  const rec = { date: new Date().toISOString(), raga: state.raga, en: r ? r.en : '', minutes };
  const list = history();
  list.push(rec);
  try { localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(-200))); } catch (e) {}
  showLog();
  return rec;
}

/* recording through MediaRecorder; a blob URL for playback */
let rec = null, recChunks = [], recStream = null, recURL = null;
async function record(){
  if (rec) return false;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return false;
  try {
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = [];
    rec = new MediaRecorder(recStream);
    rec.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
    rec.start();
    return true;
  } catch (e) { try { await stopRecording(); } catch (err) {} return false; }
}
function stopRecording(){
  return new Promise(res => {
    if (!rec){ res(null); return; }
    const r0 = rec;
    r0.onstop = () => {
      try {
        const blob = new Blob(recChunks, { type: r0.mimeType || 'audio/webm' });
        if (recURL) URL.revokeObjectURL(recURL);
        recURL = URL.createObjectURL(blob);
      } catch (e) { recURL = null; }
      try { recStream && recStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      rec = null; recStream = null; recChunks = [];
      res(recURL);
    };
    try { r0.stop(); } catch (e) { rec = null; recChunks = []; res(recURL); }
  });
}

/* the plain test hooks in #practiceHooks (no styling: the designer's later) */
function fillTalas(){
  const sel = document.getElementById('talaSel');
  if (!sel || !RC.TALAS) return;
  sel.innerHTML = Object.keys(RC.TALAS).map(k =>
    '<option value="' + k + '"' + (k === state.tala ? ' selected' : '') + '>' + RC.TALAS[k].en + '</option>').join('');
}
function fillAlankars(){
  const sel = document.getElementById('alankarSel');
  if (!sel) return;
  const cur = sel.selectedIndex;
  sel.innerHTML = alankars().map((a, i) =>
    '<option value="' + i + '">' + a.name + '</option>').join('');
  if (cur >= 0) sel.selectedIndex = Math.min(cur, sel.options.length - 1);
}
function showLog(){
  const ol = document.getElementById('sessionList');
  if (!ol) return;
  const list = history().slice(-30).reverse();
  ol.innerHTML = list.map(e =>
    '<li>' + e.date.slice(0, 16).replace('T', ' ') + ' · ' + (e.en || e.raga) + ' · ' +
    e.minutes + ' min</li>').join('');
}
function hook(){
  fillTalas(); fillAlankars(); showLog();
  const talaSel = document.getElementById('talaSel');
  if (talaSel) talaSel.addEventListener('change', () => { RC.setTala && RC.setTala(talaSel.value); });
  const cents = document.getElementById('centsRange'), centsOut = document.getElementById('centsOut');
  if (cents){
    cents.value = state.cents || 0;
    if (centsOut) centsOut.textContent = String(state.cents || 0);
    cents.addEventListener('input', () => {
      const n = RC.setCents ? RC.setCents(+cents.value) : +cents.value;
      if (centsOut) centsOut.textContent = String(n);
    });
  }
  const aSel = document.getElementById('alankarSel');
  if (aSel) aSel.addEventListener('pointerdown', fillAlankars);
  const aBtn = document.getElementById('alankarBtn');
  if (aBtn) aBtn.addEventListener('click', () => {
    const t = document.getElementById('tempoRange');
    playAlankar(aSel ? aSel.selectedIndex : 0, t ? +t.value : 96);
  });
  const sBtn = document.getElementById('sessionBtn'), eBtn = document.getElementById('sessionEndBtn');
  if (sBtn) sBtn.addEventListener('click', () => { startSession(); if (eBtn) eBtn.disabled = false; });
  if (eBtn){ eBtn.disabled = true; eBtn.addEventListener('click', () => { endSession(); eBtn.disabled = true; }); }
  const rBtn = document.getElementById('recBtn'), audio = document.getElementById('recAudio');
  if (rBtn) rBtn.addEventListener('click', async () => {
    if (rec){
      const url = await stopRecording();
      rBtn.textContent = 'Record';
      if (audio && url){ audio.src = url; audio.hidden = false; }
    } else {
      const ok = await record();
      rBtn.textContent = ok ? 'Stop recording' : 'Record';
      if (!ok && audio){ audio.hidden = true; }
    }
  });
}

RC.Practice = { alankars, playAlankar, startSession, endSession, history, record, stopRecording,
                LOG_KEY,
                get recording(){ return !!rec; },
                get recordingURL(){ return recURL; } };
hook();
})(window.RC);
