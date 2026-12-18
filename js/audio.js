/* ============================================================
   RAGA CLOCK — audio
   The drone is a recorded tanpura in ten keys: files at
   assets/audio/tanpura/<key>-<tuning>.m4a, 80-second loops at the same
   loudness. The tonic's file is loaded on demand, when the tanpura starts
   or the tonic changes; a missing key uses the nearest existing key of its
   tuning, shifted at most two semitones by playbackRate. A tonic change
   crossfades over 1.5 s; a change of the raga's tuning over 3 s; both keep
   looping. The synthesised tanpura is the fallback only if no recording
   will load. Fine tuning (state.cents, -50..+50) is each source's detune.
   Tabla plays any tala in RC.TALAS from one function per bol. On iPhone
   the silent switch is turned off for the page by the media channel: an
   audioSession of 'playback' and a silent looping <audio> element.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { RAGAS, parseTok, state } = RC;

const Audio = (() => {
  let ctx = null, master = null, wet = null, dryIn = null;
  let droneBus = null, droneGain = 0.0;      // the synthesised tanpura (the fallback)
  let timer = null;
  let nextPluck = 0, stringIdx = 0;
  let tablaOn = false, tablaTimer = null, beat = 0;
  let tempo = 96;
  const STRING_PERIOD = 1.35;
  const SYNTH_LEVEL = 0.16;

  /* ---------- the recorded tanpura ----------
     Files live at assets/audio/tanpura/<key>-<tuning>.m4a: 80-second loops
     at the same loudness, each recorded at its key. TANPURA_FILES is the
     manifest — one line to change when a file is added. A tonic loads only
     the file it needs, on demand, when the tanpura starts or the tonic
     changes: the nearest existing key of the same tuning, at most two
     semitones away, shifted with playbackRate. A Ma–Sa raga whose key has
     no "ma" file within two semitones plays that key's Pa–Sa recording.
     The synthesised tanpura is the fallback only if no recording will load. */
  const TANPURA_KEYS = ['c','cs','d','ds','e','f','fs','g','gs','a','as','b'];
  const TANPURA_FILES = {
    c:  { pa: true,  ma: false },
    cs: { pa: true,  ma: true  },
    d:  { pa: true,  ma: false },
    ds: { pa: true,  ma: false },
    e:  { pa: true,  ma: false },
    f:  { pa: true,  ma: false },
    fs: { pa: true,  ma: false },
    g:  { pa: true,  ma: false },
    gs: { pa: false, ma: false },
    a:  { pa: true,  ma: false },
    as: { pa: true,  ma: false },
    b:  { pa: false, ma: false }
  };
  const TANPURA_PATH = (k, t) => 'assets/audio/tanpura/' + TANPURA_KEYS[k] + '-' + t + '.m4a';
  const LOOP_LEVEL = 0.6;          // the loop's level into the drone bus
  const LOOP_REVERB = 0.14;         // the recordings are mostly dry
  const TONIC_FADE = 1.5;            // crossfade when the tonic changes
  const TUNING_FADE = 3;              // crossfade when the raga's tuning changes
  const SILENCE = 'data:audio/wav;base64,\n' +
    'UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA' +
    'gICAgICAgICAgICAgICAgA==';


  const slots = {};                  // 'cs-pa' -> { id, key, tuning, buf, src, gain, loading, failed }
  let active = null;                  // the slot that should sound
  let wantDrone = false;              // the drone should sound (or will, once loaded)
  let synthOn = false;               // the synthesised tanpura is the one sounding
  let droneLineOn = false;            // the raga panel's drone line shows the recording
  let loopsFailed = false;            // no recording would load at all
  let lastTuning = null;              // the tuning of the last raga shown
  let unlockEl = null;

  function noiseBuf(seconds, decay){
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++){
      const t = i / len;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
    }
    return buf;
  }

  function makeReverb(){
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 3.2);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++){
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++){
        const t = i / len;
        // sparse early reflections + smooth tail
        const env = Math.pow(1 - t, 2.6);
        d[i] = (Math.random() * 2 - 1) * env * (0.5 + 0.5 * Math.sin(t * 40 + c));
      }
    }
    conv.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.value = 0.42;
    conv.connect(lp); lp.connect(g);
    return { node: conv, out: g };
  }

  /* the silent loop and the audioSession claim that move an iPhone off the
     ring/silent switch onto the media channel; both are best-effort */
  function unlock(){
    if (unlockEl) return;
    try {
      unlockEl = new window.Audio(SILENCE);     // not this module's Audio
      unlockEl.loop = true;
      unlockEl.playsInline = true;
      unlockEl.setAttribute('playsinline', '');
      unlockEl.setAttribute('aria-hidden', 'true');
      unlockEl.preload = 'auto';
      unlockEl.style.display = 'none';
      (document.body || document.documentElement).appendChild(unlockEl);
      const p = unlockEl.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { unlockEl = null; }
  }

  function init(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (navigator.audioSession){ try { navigator.audioSession.type = 'playback'; } catch (e) {} }
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = state.volume * 0.55;
    master.connect(ctx.destination);

    const rev = makeReverb();
    rev.out.connect(master);
    wet = ctx.createGain(); wet.gain.value = 0.5;
    wet.connect(rev.node);

    dryIn = ctx.createGain(); dryIn.gain.value = 1;
    dryIn.connect(master);

    droneBus = ctx.createGain();
    droneBus.gain.value = 0.0;
    droneBus.connect(dryIn);
    droneBus.connect(wet);

    unlock();
    if (state.cents == null) state.cents = 0;
    loadSitar();
    return ctx;
  }

  /* ---------- the sitar: recorded notes ----------
     One recorded pluck per semitone from C3 to C6 (the MusyngKite soundfont's
     sitar, CC BY-SA 3.0, via gleitz/midi-js-soundfonts), at assets/audio/sitar/
     <name><octave>.mp3. They are quiet in the source, so each is scaled to the
     same peak as it loads. A note plays the nearest recording, moved to the
     exact pitch with playbackRate; fine tuning is its detune. A meend does not
     pluck again: it slides the sounding string to the next note, as a sitarist
     pulls the string. Until the files arrive the plucked-string synth stands in. */
  /* the melody voice: 'voice' (the soundfont's voice, 'oohs') or 'sitar' */
  const MELODY_DIR = 'assets/audio/voice/';
  const SITAR_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SITAR_LO = 48, SITAR_HI = 84;
  const sitar = { bufs: {}, loading: false };
  function decode(ab){ return new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)); }
  function loadSitar(){
    if (sitar.loading || !ctx) return;
    sitar.loading = true;
    for (let m = SITAR_LO; m <= SITAR_HI; m++){
      const name = SITAR_NAMES[m % 12] + (Math.floor(m / 12) - 1);
      fetch(MELODY_DIR + name + '.mp3')
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
        .then(decode)
        .then(buf => {
          let peak = 0;
          for (let c = 0; c < buf.numberOfChannels; c++){
            const d = buf.getChannelData(c);
            for (let i = 0; i < d.length; i++){ const v = d[i] < 0 ? -d[i] : d[i]; if (v > peak) peak = v; }
          }
          const k = peak > 0 ? 0.9 / peak : 1;
          for (let c = 0; c < buf.numberOfChannels; c++){ const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
          sitar.bufs[m] = buf;
        })
        .catch(() => {});
    }
  }
  function sitarReady(){ return Object.keys(sitar.bufs).length > 20; }
  function nearestSample(midi){
    let best = null, bd = 99;
    for (const k in sitar.bufs){ const d = Math.abs(k - midi); if (d < bd){ bd = d; best = +k; } }
    return best;
  }
  /* pluck a string: returns the voice, so a meend can carry it on */
  function sitarVoice(freq, when, amp){
    const midi = 69 + 12 * Math.log2(freq / 440);
    const m = nearestSample(Math.round(midi));
    if (m == null) return null;
    const base = 440 * Math.pow(2, (m - 69) / 12);
    const src = ctx.createBufferSource();
    src.buffer = sitar.bufs[m];
    src.detune.value = state.cents || 0;
    src.playbackRate.setValueAtTime(freq / base, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(amp, when + 0.004);
    src.connect(g); g.connect(dryIn); g.connect(wet);
    src.start(when);
    const v = { src, g, base, t0: when, amp, len: sitar.bufs[m].duration * base / freq };
    sung.push(v);
    if (sung.length > 64) sung.splice(0, sung.length - 64);
    return v;
  }
  /* the melody voices still sounding or still to come; hushMelody lets them all go at once */
  const sung = [];
  function hushMelody(){
    if (!ctx) return;
    const now = ctx.currentTime;
    sung.splice(0).forEach(v => {
      try {
        v.g.gain.cancelScheduledValues(now);
        v.g.gain.setValueAtTime(v.g.gain.value, now);
        v.g.gain.setTargetAtTime(0.0001, now, 0.08);
        v.src.stop(now + 0.6);
      } catch (e) {}
    });
  }
  /* let a voice ring on to `end`, then let it go */
  function releaseVoice(v, end, tail){
    v.g.gain.setValueAtTime(v.amp, end);
    v.g.gain.setTargetAtTime(0.0001, end, tail || 0.09);
    v.src.stop(end + (tail || 0.09) * 6);
  }

  function anyLoading(){
    for (const k in slots) if (slots[k].loading) return true;
    return false;
  }
  /* the drone button shows that the tanpura is still loading */
  function droneBtnText(){
    const b = document.getElementById('droneBtn');
    if (!b) return;
    const loading = anyLoading();
    b.classList.toggle('loading', loading);
    b.setAttribute('aria-busy', loading ? 'true' : 'false');
    const txt = loading ? 'Loading…' : (wantDrone ? 'On' : 'Off');
    /* the console's lamp pulses while loading; a plain button shows the word */
    if (!b.classList.contains('sc-toggle') && b.lastChild && b.lastChild.nodeType === 3) b.lastChild.nodeValue = txt;
  }

  function wantTuning(){
    const r = RAGAS[state.raga];
    return r && r.drone === 'M' ? 'ma' : 'pa';
  }
  /* every recording that could play the present tonic, nearest first:
     the same tuning within two semitones, then (for a Ma–Sa raga) the Pa–Sa */
  function candidates(){
    const tuning = wantTuning();
    const out = [];
    const push = t => {
      for (let d = 0; d <= 2; d++){
        for (const s of (d === 0 ? [0] : [-d, d])){
          const k = ((state.tonic + s) % 12 + 12) % 12;
          if (TANPURA_FILES[TANPURA_KEYS[k]][t]) out.push({ key: k, tuning: t, shift: s });
        }
      }
    };
    push(tuning);
    if (tuning === 'ma') push('pa');
    return out;
  }
  /* the recorded key's distance from the tonic, in semitones (-6..5) */
  function shiftTo(s){
    let d = s.key - state.tonic;
    d = ((d + 6) % 12 + 12) % 12 - 6;
    return d;
  }
  function slotOf(k, tuning){
    const id = TANPURA_KEYS[k] + '-' + tuning;
    let s = slots[id];
    if (!s) s = slots[id] = { id, key: k, tuning, buf: null, src: null, gain: null, loading: false, failed: false };
    return s;
  }
  function loadSlot(s){
    if (s.buf) return Promise.resolve(s);
    if (s.loading) return s.promise;
    if (s.failed || !ctx) return Promise.resolve(null);
    s.loading = true;
    droneBtnText();
    s.promise = fetch(TANPURA_PATH(s.key, s.tuning))
      .then(r => { if (!r.ok) throw new Error('tanpura ' + r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then(buf => {
        s.loading = false;
        s.buf = buf;
        s.src = ctx.createBufferSource();
        s.src.buffer = buf;
        s.src.loop = true; s.src.loopStart = 0; s.src.loopEnd = buf.duration;
        s.src.detune.value = state.cents || 0;
        s.gain = ctx.createGain(); s.gain.gain.value = 0;
        const send = ctx.createGain(); send.gain.value = LOOP_REVERB;
        s.src.connect(s.gain); s.gain.connect(dryIn); s.gain.connect(send); send.connect(wet);
        s.src.start(0);
        droneBtnText();
        return s;
      })
      .catch(() => { s.loading = false; s.failed = true; droneBtnText(); return null; });
    return s.promise;
  }
  function fadeSlot(s, level, sec){
    if (!s || !s.gain) return;
    const g = s.gain.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(level, t + sec);
  }
  function rateOf(s){ return Math.pow(2, -shiftTo(s) / 12); }
  function useSlot(s, fade){
    try { s.src.playbackRate.setTargetAtTime(rateOf(s), ctx.currentTime, 0.04); } catch (e) {}
    if (active === s.id) return;
    const prev = active ? slots[active] : null;
    active = s.id;
    if (prev && prev !== s) fadeSlot(prev, 0, fade);
    fadeSlot(s, LOOP_LEVEL, fade);
    droneLineOn = true;
    updateDroneLine();
  }
  /* the recording for the present tonic: load it on demand, trying each
     candidate in turn; if none will load, fall back to the synthesis */
  let targetGen = 0;
  function makeTarget(fade){
    if (!ctx || !wantDrone) return;
    const gen = ++targetGen;
    const list = candidates();
    let i = 0;
    const next = () => {
      if (gen !== targetGen || !ctx || !wantDrone) return;
      if (loopsFailed || i >= list.length){ synthFallback(fade); return; }
      const c = list[i++];
      const s = slotOf(c.key, c.tuning);
      if (s.failed){ next(); return; }
      if (s.buf){ useSlot(s, fade); return; }
      loadSlot(s).then(ok => {
        if (gen !== targetGen) return;
        if (!ok){ next(); return; }
        useSlot(s, fade);
      });
    };
    next();
  }
  function synthFallback(fade){
    loopsFailed = true;
    if (active){ fadeSlot(slots[active], 0, fade); active = null; }
    if (wantDrone) startSynth();
  }
  function setRates(){
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const k in slots){
      const s = slots[k];
      if (s.src) try { s.src.playbackRate.setTargetAtTime(rateOf(s), t, 0.04); } catch (e) {}
    }
  }

  /* the raga panel's drone line: the tuning actually playing, nothing more */
  function updateDroneLine(){
    if (!droneLineOn) return;
    const el = document.getElementById('metaDrone');
    if (!el || !active) return;
    const want = slots[active].tuning === 'ma' ? 'Ma–Sa' : 'Pa–Sa';
    if (el.textContent !== want) el.textContent = want;
  }
  function watchDroneLine(){
    const el = document.getElementById('metaDrone');
    if (!el || !window.MutationObserver) return;
    new MutationObserver(updateDroneLine).observe(el,
      { childList: true, characterData: true, subtree: true });
  }

  /* returns the promise of ctx.resume(), so a caller inside a tap can wait */
  function resume(){
    if (!ctx) init();
    if (ctx && ctx.state === 'suspended') return ctx.resume();
    return Promise.resolve();
  }

  function freqOf(semi, extraOct){
    const f = 440 * Math.pow(2, (state.tonic + semi + (extraOct || 0) * 12 - 9) / 12);
    return f;
  }

  /* fine tuning: state.cents (-50..+50), every source's detune in cents */
  function setCents(n){
    n = Math.max(-50, Math.min(50, Math.round(+n || 0)));
    state.cents = n;
    if (ctx){
      const t = ctx.currentTime;
      for (const k in slots){
        const s = slots[k];
        if (s.src) try { s.src.detune.setTargetAtTime(n, t, 0.03); } catch (e) {}
      }
    }
    if (RC.app && RC.app.save) RC.app.save();
    return n;
  }

  /* ---------- tanpura (the synthesised fallback) ---------- */
  /* one plucked string: additive partials + jawari buzz through a moving lowpass */
  function pluck(freq, when, gainAmt){
    const t0 = when;
    const out = ctx.createGain();
    out.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 14, t0);
    lp.frequency.exponentialRampToValueAtTime(freq * 3.2, t0 + 3.4);
    lp.Q.value = 0.9;

    const buzz = ctx.createGain();
    buzz.gain.value = 0.16;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = freq * 2.02; bp.Q.value = 1.6;

    const partials = [1, 2, 3, 4, 5, 6, 8, 10];
    const amps     = [1, .55, .42, .26, .19, .13, .08, .05];
    const decays   = [4.6, 3.9, 3.2, 2.6, 2.1, 1.7, 1.3, 1.0];

    partials.forEach((mult, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.detune.value = state.cents || 0;
      const detune = 1 + (i === 1 ? 0.0009 : i === 2 ? -0.0012 : 0) + (Math.random() - 0.5) * 0.0006;
      o.frequency.setValueAtTime(freq * mult * detune, t0);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(amps[i] * gainAmt, t0 + 0.012 + i * 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);
      o.connect(g);
      // shimmer: a few upper partials feed the jawari band
      if (i >= 4) g.connect(buzz);
      g.connect(lp);
      o.start(t0);
      o.stop(t0 + decays[i] + 0.1);
    });

    buzz.connect(bp); bp.connect(lp);
    lp.connect(out);
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(0.34, t0 + 0.55);      // slow attack
    out.gain.setValueAtTime(0.34, t0 + 1.1);
    out.gain.exponentialRampToValueAtTime(0.0015, t0 + 4.9);
    out.connect(droneBus);

    setTimeout(() => { try { out.disconnect(); lp.disconnect(); bp.disconnect(); buzz.disconnect(); } catch(e){} }, 5400);
  }

  function droneStrings(){
    /* until the first frame has named a raga, fall back to the Pa–Sa cycle */
    const r = RAGAS[state.raga] || RAGAS.bhairav;
    const low = r.drone === 'M' ? 5 : r.drone === 'N' ? 10 : 7;  // Pa, Ma or Ni under Sa
    return [low, 12, 12, 0];     // drone note, upper Sa, upper Sa, Sa
  }

  function schedule(){
    if (!ctx) return;
    const now = ctx.currentTime;
    if (nextPluck < now) nextPluck = now + 0.08;
    while (nextPluck < now + 1.2){
      const str = droneStrings()[stringIdx % 4];
      pluck(freqOf(str), nextPluck, stringIdx % 4 === 0 ? 1 : 0.72);
      stringIdx++;
      nextPluck += STRING_PERIOD * (0.97 + Math.random() * 0.06);
    }
  }

  function startSynth(){
    if (!ctx) return;
    const t = ctx.currentTime;
    droneBus.gain.cancelScheduledValues(t);
    droneBus.gain.setValueAtTime(droneBus.gain.value, t);
    droneBus.gain.linearRampToValueAtTime(SYNTH_LEVEL, t + 2);
    droneGain = SYNTH_LEVEL;
    synthOn = true;
    if (!timer){
      nextPluck = 0;
      stringIdx = 0;
      schedule();
      timer = setInterval(schedule, 500);
    }
  }
  function stopSynth(sec){
    if (!ctx || !droneBus) return;
    const t = ctx.currentTime;
    droneBus.gain.cancelScheduledValues(t);
    droneBus.gain.setValueAtTime(droneBus.gain.value, t);
    droneBus.gain.linearRampToValueAtTime(0, t + sec);
    droneGain = 0;
    synthOn = false;
    if (timer){ clearInterval(timer); timer = null; }
  }
  /* a raga change on the synthesised tanpura: duck, then start its cycle again */
  function duckSynth(){
    if (!ctx || !timer) return;
    const t = ctx.currentTime;
    droneBus.gain.cancelScheduledValues(t);
    droneBus.gain.setValueAtTime(droneBus.gain.value, t);
    droneBus.gain.linearRampToValueAtTime(0.0001, t + 0.8);
    droneBus.gain.linearRampToValueAtTime(SYNTH_LEVEL, t + 2.6);
    if (timer){ clearInterval(timer); timer = null; }
    setTimeout(() => {
      if (!ctx) return;
      if (synthOn && wantDrone){
        nextPluck = 0; stringIdx = 0;
        schedule(); timer = setInterval(schedule, 500);
      }
    }, 820);
  }

  function startDrone(){
    init();
    wantDrone = true;
    const rp = resume();
    if (!ctx) return rp;
    return rp.then(() => {
      if (!ctx || !wantDrone) return;
      lastTuning = wantTuning();
      makeTarget(2);                 // fade in over two seconds
    });
  }

  function stopDrone(){
    wantDrone = false;
    if (!ctx) return;
    targetGen++;
    if (active){ fadeSlot(slots[active], 0, 1.5); active = null; }
    if (synthOn) stopSynth(1.5);
    droneBtnText();
  }

  function retuneDrone(){
    if (!ctx || !wantDrone) return;
    const tun = wantTuning();
    const fade = tun === lastTuning ? TONIC_FADE : TUNING_FADE;
    lastTuning = tun;
    if (loopsFailed){ if (synthOn) duckSynth(); else startSynth(); return; }
    makeTarget(fade);
  }

  function setVolume(v){
    state.volume = v;
    if (master) master.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.05);
  }

  /* ---------- plucked key tone (karplus) ---------- */
  function karplus(freq, when, dur, amp){
    const n = Math.max(2, Math.round(ctx.sampleRate / freq));
    const buf = ctx.createBuffer(1, ctx.sampleRate * (dur + 0.4), ctx.sampleRate);
    const d = buf.getChannelData(0);
    const ring = new Float32Array(n);
    for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0, prev = 0;
    const damp = 0.996;
    for (let i = 0; i < d.length; i++){
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % n];
      const out = (cur + nxt) * 0.5 * damp;
      ring[idx] = out;
      d[i] = (cur + prev * 0.35) * 0.6;
      prev = cur;
      idx = (idx + 1) % n;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.detune.value = state.cents || 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = freq * 7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(amp, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(lp); lp.connect(g); g.connect(dryIn); g.connect(wet);
    src.start(when);
    src.stop(when + dur + 0.3);
  }

  function playKey(semi){
    init(); resume();
    if (!ctx) return;
    const f = freqOf(semi);
    if (sitarReady()){
      const v = sitarVoice(f, ctx.currentTime + 0.01, 0.55);
      if (v){ releaseVoice(v, ctx.currentTime + 1.8, 0.35); return; }
    }
    karplus(f, ctx.currentTime + 0.01, 1.5, 0.5);
    karplus(f * 2, ctx.currentTime + 0.01, 0.7, 0.10);
  }

  /* ---------- bansuri ---------- */
  function fluteNote(freq, when, dur, glideFrom){
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = freq * 3.4; lp.Q.value = 0.6;

    o.type = 'sine'; o2.type = 'triangle';
    o.detune.value = state.cents || 0; o2.detune.value = state.cents || 0;
    const vib = ctx.createOscillator(); vib.type = 'sine'; vib.frequency.value = 5.1;
    const vibG = ctx.createGain(); vibG.gain.value = freq * 0.006;
    vib.connect(vibG); vibG.connect(o.frequency); vibG.connect(o2.frequency);

    o.frequency.setValueAtTime(glideFrom || freq, when);
    if (glideFrom) o.frequency.exponentialRampToValueAtTime(freq, when + Math.min(0.22, dur * 0.5));
    o2.frequency.setValueAtTime((glideFrom || freq) * 2.002, when);
    if (glideFrom) o2.frequency.exponentialRampToValueAtTime(freq * 2.002, when + Math.min(0.22, dur * 0.5));

    const g2 = ctx.createGain(); g2.gain.value = 0.16;

    // breath
    const br = ctx.createBufferSource();
    br.buffer = noiseBuf(Math.min(2.2, dur + 0.3), 0.15);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = freq * 2.4; bp.Q.value = 0.8;
    const bg = ctx.createGain(); bg.gain.value = 0.055;

    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.30, when + 0.055);
    g.gain.linearRampToValueAtTime(0.26, when + Math.max(0.07, dur - 0.1));
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);

    o.connect(lp); o2.connect(g2); g2.connect(lp);
    lp.connect(g);
    br.connect(bp); bp.connect(bg); bg.connect(g);
    g.connect(dryIn); g.connect(wet);

    [o, o2, vib].forEach(n => { n.start(when); n.stop(when + dur + 0.1); });
    br.start(when); br.stop(when + dur + 0.1);
  }

  /* ---------- the laya: one clock for tabla, pakad and alankars ----------
     A phrase starts on the tabla's beat grid when the tabla plays (on the
     next beat, or on sam if sam is at most two beats away), and moves in
     notes that divide the beat evenly: one note a beat at a quick laya, two
     or three when the beat is slow, so a note stays near half a second. */
  function layaStep(){
    const spb = 60 / tempo;
    return spb / Math.max(1, Math.round(spb / 0.5));
  }
  function layaStart(){
    const now = ctx.currentTime, spb = 60 / tempo;
    if (tablaOn && beatLoop._next){
      const T = tala();
      const n = Math.ceil((now + 0.08 - beatLoop._next) / spb);     // beats from the next unscheduled one (≤ 0)
      let t = beatLoop._next + n * spb;
      const idx = ((beat + n) % T.beats + T.beats) % T.beats;
      const toSam = ((T.sam - 1) - idx + T.beats) % T.beats;
      if (toSam <= 2) t += toSam * spb;
      return t;
    }
    return now + 0.12;
  }
  /* play a line of { semi, meend } on the sitar, in time; returns [{ t, semi }] */
  function playLine(notes, at){
    const step = layaStep();
    let t = at != null ? at : layaStart();
    const times = [];
    let v = null, prevF = null;
    notes.forEach((nt, i) => {
      const f = freqOf(nt.semi);
      times.push({ t, semi: nt.semi });
      if (!sitarReady()){
        if (nt.meend && prevF) fluteNote(f, t, step * 1.02, prevF); else karplus(f, t, step * 1.6, 0.42);
      } else if (nt.meend && v && t + step - v.t0 < v.len - 0.2){
        /* the meend: the same string, pulled to the next swara */
        const r0 = prevF / v.base, r1 = f / v.base;
        v.src.playbackRate.setValueAtTime(r0, t);
        v.src.playbackRate.exponentialRampToValueAtTime(r1, t + Math.min(0.3, step * 0.6));
      } else {
        if (v) releaseVoice(v, t + 0.02, 0.06);
        v = sitarVoice(f, t, 0.5);
      }
      prevF = f;
      t += step;
    });
    if (v) releaseVoice(v, t + step * 0.6, 0.3);
    return times;
  }

  /* the raga's pakad (the shown raga's unless `key` is given), from the next
     beat, or from audio time `at` when a longer line is being laid down */
  function playPakad(key, at){
    init(); resume();
    if (!ctx) return [];
    const r = RAGAS[key || state.raga];
    return playLine(r.pakad.map(tok => {
      const meend = tok.startsWith('~');
      return { semi: parseTok(meend ? tok.slice(1) : tok).semi, meend };
    }), at);
  }

  /* a run of swaras (semis from Sa) for the alankars, on the same laya;
     returns [{ t, semi }] as playPakad does */
  function playSemis(semis){
    init(); resume();
    if (!ctx) return [];
    return playLine(semis.map(semi => ({ semi, meend: false })));
  }

  /* ---------- tabla ----------
     Every bol is one function in BOL, so a recorded sample can replace it
     in one line. In a khali division the bayan is not played. */
  function dayan(when, freqScale){
    const f = freqOf(0) * 2 * (freqScale || 1);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.detune.value = state.cents || 0;
    o.frequency.setValueAtTime(f * 1.004, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.20, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.36);
    const o2 = ctx.createOscillator(); o2.type = 'sine';
    o2.detune.value = state.cents || 0;
    o2.frequency.setValueAtTime(f * 2.02, when);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.06, when);
    g2.gain.exponentialRampToValueAtTime(0.0005, when + 0.18);
    o.connect(g); o2.connect(g2); g.connect(dryIn); g.connect(wet); g2.connect(dryIn);
    o.start(when); o.stop(when + 0.4);
    o2.start(when); o2.stop(when + 0.22);
    // rim shot
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf(0.05, 3);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    const ng = ctx.createGain(); ng.gain.value = 0.14;
    n.connect(hp); hp.connect(ng); ng.connect(dryIn);
    n.start(when); n.stop(when + 0.06);
  }
  function bayan(when, open){
    const o = ctx.createOscillator(); o.type = 'sine';
    o.detune.value = state.cents || 0;
    const start = freqOf(0) * 0.42;
    o.frequency.setValueAtTime(start * (open ? 1.25 : 1), when);
    o.frequency.exponentialRampToValueAtTime(start * 0.62, when + (open ? 0.26 : 0.14));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(open ? 0.30 : 0.20, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, when + (open ? 0.55 : 0.24));
    o.connect(g); g.connect(dryIn); g.connect(wet);
    o.start(when); o.stop(when + 0.6);
  }

  /* one function per bol: w = when, k = khali (no bayan), s = a beat in seconds */
  const BOL = {
    dha (w, k){ if (!k) bayan(w, true); dayan(w, 1); },
    dhin(w, k){ if (!k) bayan(w, false); dayan(w, 1); },
    dhi (w, k){ if (!k) bayan(w, true); dayan(w, 1.06); },
    tin (w){ dayan(w, 1.5); },
    ta  (w){ dayan(w, 1.5); },
    tu  (w){ dayan(w, 1.45); },
    na  (w){ dayan(w, 1.28); },
    ti  (w){ dayan(w, 1.5); },
    ra  (w){ dayan(w, 1.62); },
    ki  (w){ dayan(w, 1.55); },
    ge  (w, k){ if (!k) bayan(w, true); },
    ka  (w, k){ if (!k) bayan(w, false); },
    kat (w, k){ if (!k) bayan(w, false); dayan(w + 0.012, 1.45); },
    dhage   (w, k, s){ BOL.dha(w, k); BOL.ge(w + s * 0.5, k); },
    tirakita(w, k, s){ BOL.ti(w); BOL.ra(w + s * 0.25); BOL.ki(w + s * 0.5); BOL.ta(w + s * 0.75); }
  };

  let talaKey = (state.tala && RC.TALAS && RC.TALAS[state.tala]) ? state.tala : 'teentaal';
  const talaMaps = {};
  function tala(){ return (RC.TALAS && RC.TALAS[talaKey]) || RC.TALAS.teentaal; }
  function mapOf(T){
    if (talaMaps[talaKey]) return talaMaps[talaKey];
    const m = [];
    let start = 0;
    T.vibhag.forEach((size, i) => {
      const k = T.khali.indexOf(start + 1) >= 0;
      for (let b = start; b < start + size; b++) m[b] = { vibhag: i, khali: k };
      start += size;
    });
    return (talaMaps[talaKey] = m);
  }
  function setTala(key){
    if (!RC.TALAS || !RC.TALAS[key]) return false;
    talaKey = key;
    state.tala = key;
    beat = 0;
    beatLoop._next = 0;
    if (RC.app && RC.app.buildBeats) RC.app.buildBeats();
    if (RC.app && RC.app.save) RC.app.save();
    return true;
  }

  function beatLoop(){
    if (!ctx || !tablaOn) return;
    const spb = 60 / tempo;
    const now = ctx.currentTime;
    const T = tala(), M = mapOf(T);
    if (!beatLoop._next || beatLoop._next < now) beatLoop._next = now + 0.06;
    /* look further ahead when the tab is hidden: its timers may wake only once a second */
    const ahead = document.hidden ? 1.6 : 0.3;
    while (beatLoop._next < now + ahead){
      const b = beat;
      const d = T.bols[b];
      const k = M[b] ? M[b].khali : false;
      if (d){
        const fn = BOL[d.en.toLowerCase()];
        if (fn) fn(beatLoop._next, k, spb);
      }
      const ev = { beat: b, sam: b === T.sam - 1, khali: k, vibhag: M[b] ? M[b].vibhag : 0 };
      const at = beatLoop._next;
      setTimeout(() => onBeat(ev), Math.max(0, (at - ctx.currentTime) * 1000));
      beat = (beat + 1) % T.beats;
      beatLoop._next += spb;
    }
    tablaTimer = setTimeout(beatLoop, 90);
  }
  let onBeat = () => {};

  function startTabla(cb){
    init();
    if (cb) onBeat = cb;
    if (tablaOn) return;
    tablaOn = true;
    const rp = resume();
    if (!ctx){ tablaOn = false; return rp; }
    return rp.then(() => {
      if (!ctx || !tablaOn || tablaTimer) return;
      beat = 0;
      beatLoop._next = 0;
      beatLoop();
    });
  }
  function stopTabla(){
    tablaOn = false;
    if (tablaTimer){ clearTimeout(tablaTimer); tablaTimer = null; }
  }
  function setTempo(b){ tempo = b; }

  function suspend(){ if (ctx && ctx.state === 'running') ctx.suspend(); }
  function wake(){ if (ctx && ctx.state === 'suspended') ctx.resume(); }

  watchDroneLine();

  return { init, resume, startDrone, stopDrone, retuneDrone, setVolume,
           playKey, playPakad, playSemis, hushMelody, layaStart, startTabla, stopTabla, setTempo, suspend, wake,
           setCents, setTala, layaStep,
           get laya(){ return { next: beatLoop._next, beat, spb: 60 / tempo, on: tablaOn }; },
           get sitar(){ return { ready: sitarReady(), loaded: Object.keys(sitar.bufs).length }; },
           get tala(){ return talaKey; },
           get ctx(){ return ctx; }, freqOf,
           get tanpura(){ return { active: active, want: wantDrone, synth: synthOn,
                                   failed: loopsFailed, loading: anyLoading(),
                                   unlock: !!unlockEl, level: LOOP_LEVEL,
                                   tuning: active ? slots[active].tuning : null,
                                   candidates: candidates().map(c => TANPURA_KEYS[c.key] + '-' + c.tuning) }; },
           get slots(){ return slots; } };
})();

RC.Audio = Audio;
RC.setCents = Audio.setCents;
RC.setTala = Audio.setTala;
})(window.RC);