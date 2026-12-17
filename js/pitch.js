/* ============================================================
   RAGA CLOCK — pitch (engine only)
   A microphone pitch tracker for singing: the YIN method (de Cheveigné &
   Kawahara) on 2048-sample windows, 30 times a second, ignoring silence
   and unvoiced frames, with a light median smoothing (5 frames). Each
   frame is turned into the nearest swara to the present Sa (state.tonic
   and state.cents): komal, tivra, the octave (mandra, madhya, taar) and
   the deviation in cents. The window gets a 'rc:pitch' event with detail
   { freq, swara, octave, cents, inRaga }.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';
const { RAGAS, state } = RC;

const N = 2048, W = 1024, RATE = 30;
const SWARAS = ['S','r','R','g','G','m','M','P','d','D','n','N'];
const RMS_MIN = 0.008;      // quieter than this is silence
const YIN_THR = 0.12;        // a dip under this counts as voiced

/* YIN on one window: difference function, cumulative mean normalised,
   first dip under the threshold, parabolic interpolation;
   null for silence or an unvoiced frame */
function detect(buf, sr){
  let rms = 0;
  for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / N);
  if (!(rms > RMS_MIN)) return null;
  const tauMax = Math.min(W - 1, Math.floor(sr / 60));
  const tauMin = Math.max(2, Math.floor(sr / 1000));
  const d = detect._d || (detect._d = new Float32Array(W));
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++){
    let s = 0;
    for (let j = 0; j < W; j++){
      const v = buf[j] - buf[j + tau];
      s += v * v;
    }
    running += s;
    d[tau] = running > 1e-12 ? s * tau / running : 1;
  }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++){
    if (d[t] < YIN_THR){
      while (t + 1 <= tauMax && d[t + 1] < d[t]) t++;
      tau = t; break;
    }
  }
  if (tau < 0){
    let best = -1, min = Infinity;
    for (let t = tauMin; t <= tauMax; t++){ if (d[t] < min){ min = d[t]; best = t; } }
    if (!(min < 0.25)) return null;
    tau = best;
  }
  let at = tau;
  if (tau > tauMin && tau < tauMax){
    const a = d[tau - 1], b = d[tau], c = d[tau + 1];
    const den = a - 2 * b + c;
    if (Math.abs(den) > 1e-12) at = tau + 0.5 * (a - c) / den;
  }
  const freq = sr / at;
  if (!(freq > 60 && freq < 1100)) return null;
  return { freq, rms, conf: d[tau] };
}

/* the present Sa in Hz, with the fine tuning */
function saFreq(){
  return 440 * Math.pow(2, (state.tonic - 9) / 12 + (state.cents || 0) / 1200);
}
/* a frequency to the nearest swara of the present Sa, and its cents off */
function toSwara(freq){
  const n = 12 * Math.log2(freq / saFreq());
  const r = Math.round(n);
  const semi = ((r % 12) + 12) % 12;
  const oct = Math.floor(r / 12);
  const swara = SWARAS[semi];
  const rg = RAGAS[state.raga];
  const inRaga = !!(rg && rg.notes.indexOf(swara) >= 0);
  const cents = Math.max(-50, Math.min(50, Math.round((n - r) * 100)));
  return { freq: +freq.toFixed(2), swara, octave: oct < 0 ? 'mandra' : oct > 0 ? 'taar' : 'madhya',
           cents, inRaga };
}

let stream = null, ac = null, src = null, analyser = null, buf = null, timer = 0;
let hist = [], running = false;

function tick(){
  if (!running || !analyser || !buf) return;
  analyser.getFloatTimeDomainData(buf);
  const r = detect(buf, ac.sampleRate);
  if (!r) return;
  hist.push(r.freq);
  if (hist.length > 5) hist.shift();
  const sorted = hist.slice().sort((a, b) => a - b);
  const f0 = sorted[sorted.length >> 1];        // the median of the last five
  window.dispatchEvent(new CustomEvent('rc:pitch', { detail: toSwara(f0) }));
}

async function start(){
  if (running) return true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false,
      noiseSuppression: false, autoGainControl: false } });
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC();
    if (ac.state === 'suspended') await ac.resume();
    src = ac.createMediaStreamSource(stream);
    analyser = ac.createAnalyser();
    analyser.fftSize = N;
    analyser.smoothingTimeConstant = 0;
    src.connect(analyser);
    buf = new Float32Array(analyser.fftSize);
    hist = [];
    running = true;
    timer = setInterval(tick, 1000 / RATE);
    return true;
  } catch (e) { stop(); return false; }
}

function stop(){
  running = false;
  if (timer){ clearInterval(timer); timer = 0; }
  try { src && src.disconnect(); } catch (e) {}
  try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (e) {}
  try { if (ac) ac.close(); } catch (e) {}
  stream = null; ac = null; src = null; analyser = null; buf = null; hist = [];
}

function hook(){
  const btn = document.getElementById('pitchBtn'), out = document.getElementById('pitchOut');
  if (btn) btn.addEventListener('click', async () => {
    if (running){ stop(); btn.textContent = 'Start pitch'; return; }
    if (out) out.textContent = 'asking for the microphone…';
    const ok = await start();
    btn.textContent = ok ? 'Stop pitch' : 'Start pitch';
    if (!ok && out) out.textContent = 'Microphone not available';
  });
  window.addEventListener('rc:pitch', e => {
    if (!out) return;
    const d = e.detail;
    out.textContent = d.swara + ' · ' + d.octave + ' · ' + (d.cents >= 0 ? '+' : '') + d.cents +
      '¢ · ' + d.freq + ' Hz' + (d.inRaga ? ' · in raga' : '');
  });
}

RC.Pitch = { start, stop, detect, toSwara, saFreq,
             get running(){ return running; } };
hook();
})(window.RC);
