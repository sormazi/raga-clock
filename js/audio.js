/* ============================================================
   RAGA CLOCK — audio
   The drone is a recorded tanpura: two 80-second loops at Sa = C♯,
   Pa–Sa and Ma–Sa, fetched and decoded after Begin, each looping
   through its own gain and crossfaded over three seconds when the
   raga's drone pattern changes. The synthesised tanpura (four plucked
   strings) remains as the fallback for any other tonic, or if the
   loops fail. The pakad is a synthesised bansuri; the tabla teentaal.
   On iPhone the silent switch mutes plain Web Audio, so on Begin the
   clock claims the media channel: audioSession.type 'playback' and a
   silent looping <audio> element played from the tap.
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
     Two 80-second loops at Sa = C♯ (Pa–Sa and Ma–Sa). Each loops through
     its own gain, mostly dry with only a little reverb. The raga's drone
     pattern picks the loop: Pa–Sa ragas and the Ni–Sa ragas take Pa–Sa,
     Ma–Sa ragas take Ma–Sa. A change of pattern crossfades the two over
     three seconds; both keep looping, so the drone never stops or restarts.
     Tonics B to D♯ (two semitones either side of C♯) change the playback
     rate; any other tonic, or a fault in the files, falls back to the
     synthesised tanpura. */
  const LOOPS = {
    pa: 'assets/audio/tanpura-csharp-pa.m4a',
    ma: 'assets/audio/tanpura-csharp-ma.m4a'
  };
  const LOOP_LEVEL = 0.6;         // the loop's level into the drone bus
  const LOOP_REVERB = 0.14;        // the recordings are mostly dry
  const RT_TONICS = [11, 0, 1, 2, 3];     // B, C, C♯, D, D♯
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

  let loops = null;                // { pa: { src, gain }, ma: { src, gain } }
  let loopsLoading = false, loopsReady = false, loopsFailed = false;
  let loopA = null;                // the loop sounding now: 'pa' or 'ma'
  let wantDrone = false;           // the drone should sound (or will, once loaded)
  let synthOn = false;             // the synthesised tanpura is the one sounding
  let droneLineOn = false;         // the raga panel's drone line says "recording"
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
    loadLoops();
    return ctx;
  }

  /* the drone button shows that the tanpura is still loading */
  function droneBtnText(){
    const b = document.getElementById('droneBtn');
    if (!b) return;
    b.classList.toggle('loading', loopsLoading);
    b.setAttribute('aria-busy', loopsLoading ? 'true' : 'false');
    const txt = loopsLoading ? 'Loading…' : (wantDrone ? 'On' : 'Off');
    if (b.lastChild && b.lastChild.nodeType === 3) b.lastChild.nodeValue = txt;
  }

  function realTonic(){
    return RT_TONICS.indexOf(state.tonic) >= 0;
  }
  /* the loop the raga's drone pattern asks for; Ni–Sa ragas take Pa–Sa */
  function loopFor(){
    const r = RAGAS[state.raga];
    return r && r.drone === 'M' ? 'ma' : 'pa';
  }
  function setRates(){
    if (!ctx || !loopsReady) return;
    const rate = Math.pow(2, (state.tonic - 1) / 12);
    for (const k of ['pa', 'ma']){
      try { loops[k].src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.04); } catch (e) {}
    }
  }
  function fadeLoop(k, level, sec){
    const g = loops[k].gain.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(level, t + sec);
  }
  function startLoops(sec){
    if (!ctx || !loopsReady) return;
    const kind = loopFor();
    loopA = kind;
    fadeLoop('pa', kind === 'pa' ? LOOP_LEVEL : 0, sec);
    fadeLoop('ma', kind === 'ma' ? LOOP_LEVEL : 0, sec);
    setRates();
  }
  function stopLoops(sec){
    if (!ctx || !loopsReady) return;
    fadeLoop('pa', 0, sec);
    fadeLoop('ma', 0, sec);
    loopA = null;
  }
  function crossfadeLoops(sec){
    if (!ctx || !loopsReady) return;
    const kind = loopFor();
    if (loopA === kind) return;
    loopA = kind;
    fadeLoop('pa', kind === 'pa' ? LOOP_LEVEL : 0, sec);
    fadeLoop('ma', kind === 'ma' ? LOOP_LEVEL : 0, sec);
  }

  function loadLoops(){
    if (loopsLoading || loopsReady || loopsFailed || !ctx) return;
    loopsLoading = true;
    droneBtnText();
    const names = ['pa', 'ma'];
    let left = names.length;
    const done = (name, buf) => {
      if (ctx && buf){
        try {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true; src.loopStart = 0; src.loopEnd = buf.duration;
          const g = ctx.createGain(); g.gain.value = 0;
          const send = ctx.createGain(); send.gain.value = LOOP_REVERB;
          src.connect(g); g.connect(dryIn); g.connect(send); send.connect(wet);
          loops = loops || {};
          loops[name] = { src, gain: g };
          src.start(0);
        } catch (e) { loops = null; }
      }
      if (--left) return;
      loopsLoading = false;
      loopsReady = !!(loops && loops.pa && loops.ma);
      loopsFailed = !loopsReady;
      if (!loopsReady){
        for (const k in (loops || {})){ try { loops[k].src.stop(); } catch (e) {} }
        loops = null;
      }
      droneBtnText();
      if (loopsReady){
        droneLineOn = true;
        updateDroneLine();
        if (wantDrone){ if (realTonic()) startLoops(2); else startSynth(); }
      } else if (wantDrone){
        startSynth();
      }
    };
    for (const name of names){
      fetch(LOOPS[name])
        .then(r => { if (!r.ok) throw new Error('tanpura ' + r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then(buf => { done(name, buf); }, () => { done(name, null); });
    }
  }

  /* the raga panel's drone line: while the recordings play, say which */
  function updateDroneLine(){
    if (!droneLineOn) return;
    const el = document.getElementById('metaDrone');
    if (!el) return;
    const r = RAGAS[state.raga];
    if (!r) return;
    const want = (r.drone === 'M' ? 'Ma-Sa' : 'Pa-Sa') + ' recording';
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
      if (loopsLoading){ droneBtnText(); return; }
      if (loopsReady && realTonic()) startLoops(2);
      else if (loopsReady || loopsFailed) startSynth();
      else droneBtnText();
    });
  }

  function stopDrone(){
    wantDrone = false;
    if (!ctx) return;
    stopLoops(1.5);
    if (synthOn) stopSynth(1.5);
    droneBtnText();
  }

  function retuneDrone(){
    if (!ctx || !wantDrone) return;
    if (loopsReady && realTonic()){
      if (synthOn){ stopSynth(1.5); startLoops(2); }
      else if (loopA === null) startLoops(2);
      else { crossfadeLoops(3); setRates(); }
      return;
    }
    if (loopsReady) stopLoops(1.5);
    if (synthOn) duckSynth();
    else startSynth();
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

  function playPakad(){
    init(); resume();
    if (!ctx) return [];
    const r = RAGAS[state.raga];
    const toks = r.pakad;
    let t = ctx.currentTime + 0.12;
    let prevF = null;
    const times = [];
    const beatLen = 0.46;
    toks.forEach(tok => {
      const meend = tok.startsWith('~');
      const p = parseTok(meend ? tok.slice(1) : tok);
      const f = freqOf(p.semi);
      const dur = beatLen * (meend ? 1.06 : 0.94);
      fluteNote(f, t, dur, meend ? prevF : null);
      times.push({ t, semi: p.semi });
      prevF = f;
      t += beatLen;
    });
    return times;
  }

  /* ---------- tabla ---------- */
  function dayan(when, freqScale){
    const f = freqOf(0) * 2 * (freqScale || 1);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f * 1.004, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.20, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 0.36);
    const o2 = ctx.createOscillator(); o2.type = 'sine';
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
  /* teentaal 16:  Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha */
  const THEKA = [
    ['dha'],['dhin'],['dhin'],['dha'],
    ['dha'],['dhin'],['dhin'],['dha'],
    ['dha'],['tin'],['tin'],['ta'],
    ['ta'],['dhin'],['dhin'],['dha']
  ];
  function stroke(name, when){
    if (name === 'dha'){ bayan(when, true); dayan(when, 1); }
    else if (name === 'dhin'){ bayan(when, false); dayan(when, 1); }
    else if (name === 'tin'){ dayan(when, 1.5); }
    else if (name === 'ta'){ dayan(when, 1.5); }
    else { dayan(when, 1); }
  }

  function beatLoop(){
    if (!ctx || !tablaOn) return;
    const spb = 60 / tempo;
    const now = ctx.currentTime;
    if (!beatLoop._next || beatLoop._next < now) beatLoop._next = now + 0.06;
    while (beatLoop._next < now + 0.25){
      const b = beat;
      stroke(THEKA[b][0], beatLoop._next);
      const cb = b, at = beatLoop._next;
      setTimeout(() => onBeat(cb), Math.max(0, (at - ctx.currentTime) * 1000));
      beat = (beat + 1) % 16;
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
           playKey, playPakad, startTabla, stopTabla, setTempo, suspend, wake,
           get ctx(){ return ctx; }, freqOf,
           get tanpura(){ return { loading: loopsLoading, ready: loopsReady, failed: loopsFailed,
                                   loop: loopA, want: wantDrone, synth: synthOn,
                                   unlock: !!unlockEl, level: LOOP_LEVEL }; },
           get loops(){ return loops; } };
})();

RC.Audio = Audio;
})(window.RC);