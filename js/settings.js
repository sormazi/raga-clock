/* ============================================================
   RAGA CLOCK — settings
   One layer for every lasting choice: the tanpura and the tabla, the
   volume, the tonic, the fine tuning, the tala, the tempo and the place.
   RC.Settings.get(name) reads one. RC.Settings.set(name, value) calls
   the function that applies it (in app.js or audio.js), saves it in
   `ragaClock` and dispatches the window event `rc:setting` with
   { name, value }. RC.Settings.on(name, fn) listens to one name and
   returns a function that stops listening.

   name        value
   tanpuraOn   true | false            the drone
   tablaOn     true | false            the tabla
   volume      0 .. 1                  the slider is 0 .. 100
   tonic       0 .. 11                 index into RC.TONICS
   cents       -50 .. +50              whole cents of fine tuning
   tala        a key of RC.TALAS        e.g. 'teentaal'
   tempo       60 .. 180               beats a minute
   place       { name, lat, lon, tz }   tz is an IANA zone
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { state, clamp } = RC;
const $ = (s, r = document) => r.querySelector(s);
const EVENT = 'rc:setting';
const listeners = {};

function browserTz(){
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; }
  catch (e) { return null; }
}
function placeCopy(){
  return { name: state.place, lat: state.lat, lon: state.lon, tz: state.tz };
}
function listed(name, lat, lon){
  const C = RC.CITIES || [];
  for (const c of C){
    if (c.name === name && Math.abs(c.lat - lat) < 0.005 && Math.abs(c.lon - lon) < 0.005) return true;
  }
  return false;
}

const apply = {
  tanpuraOn: {
    get: () => state.tanpuraOn !== false,
    set: v => {
      const on = !!v;
      state.tanpuraOn = on;
      if (RC.app && RC.app.setDrone) RC.app.setDrone(on);
      return on;
    }
  },
  tablaOn: {
    get: () => !!state.tablaOn,
    set: v => {
      const on = !!v;
      state.tablaOn = on;
      if (RC.app && RC.app.setTabla) RC.app.setTabla(on);
      return on;
    }
  },
  volume: {
    get: () => state.volume,
    set: v => {
      const x = clamp(+v || 0, 0, 1);
      state.volume = x;
      const r = $('#volRange'), o = $('#volVal'), n = Math.round(x * 100);
      if (r) r.value = n;
      if (o) o.textContent = String(n);
      if (RC.Audio && RC.Audio.setVolume) RC.Audio.setVolume(x);
      return x;
    }
  },
  tonic: {
    get: () => state.tonic,
    set: v => {
      const x = clamp(Math.round(+v || 0), 0, 11);
      state.tonic = x;
      const r = $('#tonicRange'), o = $('#tonicVal');
      if (r) r.value = x;
      if (o && RC.TONICS) o.textContent = RC.TONICS[x];
      if (state.started && RC.Audio && RC.Audio.retuneDrone) RC.Audio.retuneDrone();
      return x;
    }
  },
  cents: {
    get: () => state.cents,
    set: v => {
      const n = RC.Audio && RC.Audio.setCents ? RC.Audio.setCents(v)
                : (state.cents = clamp(Math.round(+v || 0), -50, 50));
      const r = $('#centsRange'), o = $('#centsOut');
      if (r) r.value = n;
      if (o) o.textContent = String(n);
      return n;
    }
  },
  tala: {
    get: () => state.tala,
    set: v => {
      if (!RC.TALAS || !RC.TALAS[v]) return state.tala;
      state.tala = v;
      const ok = RC.Audio && RC.Audio.setTala ? RC.Audio.setTala(v) : false;
      if (!ok && RC.app && RC.app.buildBeats) RC.app.buildBeats();
      const sel = $('#talaSel');
      if (sel) sel.value = v;
      return state.tala;
    }
  },
  tempo: {
    get: () => state.tempo,
    set: v => {
      const x = clamp(Math.round(+v || 96), 60, 180);
      state.tempo = x;
      const r = $('#tempoRange'), o = $('#tempoVal');
      if (r) r.value = x;
      if (o) o.textContent = String(x);
      if (RC.Audio && RC.Audio.setTempo) RC.Audio.setTempo(x);
      return x;
    }
  },
  place: {
    get: placeCopy,
    set: p => {
      if (!p || typeof p !== 'object') return placeCopy();
      const lat = +p.lat, lon = +p.lon;
      if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return placeCopy();
      const name = p.name ? String(p.name)
                 : (Math.abs(lat).toFixed(1) + '°, ' + Math.abs(lon).toFixed(1) + '°');
      const tz = (typeof p.tz === 'string' && p.tz) ? p.tz : (browserTz() || null);
      state.lat = lat; state.lon = lon;
      state.place = name; state.tz = tz;
      state.custom = p.custom != null ? !!p.custom : !listed(name, lat, lon);
      if (RC.app && RC.app.applyPlace) RC.app.applyPlace();
      return placeCopy();
    }
  }
};

function emit(name, value){
  let ev;
  try { ev = new CustomEvent(EVENT, { detail: { name: name, value: value } }); }
  catch (e){
    ev = document.createEvent('CustomEvent');
    ev.initCustomEvent(EVENT, false, false, { name: name, value: value });
  }
  window.dispatchEvent(ev);
  const list = listeners[name];
  if (list) list.slice().forEach(fn => { try { fn(value, ev.detail); } catch (e) {} });
}
function get(name){
  const a = apply[name];
  return a ? a.get() : undefined;
}
function set(name, value){
  const a = apply[name];
  if (!a) return undefined;
  const out = a.set(value);
  const v = out !== undefined ? out : a.get();
  if (RC.app && RC.app.save) RC.app.save();
  emit(name, v);
  return v;
}
function on(name, fn){
  if (typeof fn !== 'function') return function () {};
  (listeners[name] = listeners[name] || []).push(fn);
  return function off(){
    const list = listeners[name];
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  };
}

RC.Settings = { get: get, set: set, on: on };
/* the practice hooks call RC.setCents and RC.setTala: send them here too */
RC.setCents = n => set('cents', +n);
RC.setTala = key => set('tala', key);
})(window.RC);
