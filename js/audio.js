/* ============================================================
   RAGA CLOCK — audio, all synthesised with the Web Audio API
   Tanpura: four plucked strings in the classic cycle, harmonics through a
   filter with a generated reverb tail. Bansuri for the pakad, with breath and
   meend. Tabla for teentaal: a pitched dayan and a bayan that bends down.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { RAGAS, parseTok, state } = RC;

const Audio = (() => {
  let ctx = null, master = null, wet = null, dryIn = null;
  let droneBus = null, drone = null, droneGain = 0.0;
  let timer = null;
  let nextPluck = 0, stringIdx = 0;
  let tablaOn = false, tablaTimer = null, beat = 0;
  let tempo = 96;
  const STRING_PERIOD = 1.35;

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

  function init(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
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

    return ctx;
  }

  function resume(){
    if (!ctx) init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function freqOf(semi, extraOct){
    const f = 440 * Math.pow(2, (state.tonic + semi + (extraOct || 0) * 12 - 9) / 12);
    return f;
  }

  /* ---------- tanpura ---------- */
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

  function startDrone(){
    init(); resume();
    if (!ctx) return;
    const target = 0.16;
    droneBus.gain.cancelScheduledValues(ctx.currentTime);
    droneBus.gain.setValueAtTime(droneBus.gain.value, ctx.currentTime);
    droneBus.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.6);
    droneGain = target;
    if (!timer){
      nextPluck = 0;
      stringIdx = 0;
      schedule();
      timer = setInterval(schedule, 500);
    }
  }

  function stopDrone(){
    if (!ctx || !droneBus) return;
    droneBus.gain.cancelScheduledValues(ctx.currentTime);
    droneBus.gain.setValueAtTime(droneBus.gain.value, ctx.currentTime);
    droneBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    if (timer){ clearInterval(timer); timer = null; }
  }

  /* crossfade on raga change: duck, restart the cycle */
  function retuneDrone(){
    if (!ctx || !timer) return;
    droneBus.gain.cancelScheduledValues(ctx.currentTime);
    droneBus.gain.setValueAtTime(droneBus.gain.value, ctx.currentTime);
    droneBus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    droneBus.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 2.6);
    if (timer){ clearInterval(timer); timer = null; }
    setTimeout(() => {
      if (!ctx) return;
      if (droneGain > 0){ nextPluck = 0; stringIdx = 0; schedule(); timer = setInterval(schedule, 500); }
    }, 820);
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
    init(); resume();
    if (cb) onBeat = cb;
    if (tablaOn) return;
    tablaOn = true;
    beat = 0;
    beatLoop._next = 0;
    beatLoop();
  }
  function stopTabla(){
    tablaOn = false;
    if (tablaTimer){ clearTimeout(tablaTimer); tablaTimer = null; }
  }
  function setTempo(b){ tempo = b; }

  function suspend(){ if (ctx && ctx.state === 'running') ctx.suspend(); }
  function wake(){ if (ctx && ctx.state === 'suspended') ctx.resume(); }

  return { init, resume, startDrone, stopDrone, retuneDrone, setVolume,
           playKey, playPakad, startTabla, stopTabla, setTempo, suspend, wake,
           get ctx(){ return ctx; }, freqOf };
})();

RC.Audio = Audio;
})(window.RC);
