/* ============================================================
   RAGA CLOCK — solar and the watches
   Every instant inside the clock is held in one frame: the place's own
   wall clock, stored in a Date whose UTC fields are that local time.
   That keeps the NOAA equation, the watches and the displayed hour in step.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { clamp, RAD, state } = RC;
const pad2 = n => (n < 10 ? '0' : '') + n;
const hhmm = d => pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());

function placeNow(real){
  if (!state.tz) return new Date(Date.UTC(real.getFullYear(), real.getMonth(), real.getDate(),
                                         real.getHours(), real.getMinutes(), real.getSeconds()));
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: state.tz, year:'numeric',
      month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
    const o = {};
    fmt.formatToParts(real).forEach(part => { o[part.type] = part.value; });
    return new Date(Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second));
  } catch (e){
    return new Date(Date.UTC(real.getFullYear(), real.getMonth(), real.getDate(),
                             real.getHours(), real.getMinutes(), real.getSeconds()));
  }
}

/* minutes the selected place's clock runs ahead of UTC, at a given instant */
function tzOffsetMin(real){
  const tz = state.tz;
  if (!tz) return -(real.getTimezoneOffset());
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year:'numeric',
      month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
    const o = {};
    fmt.formatToParts(real).forEach(part => { o[part.type] = part.value; });
    const asIfUTC = Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second);
    return Math.round((asIfUTC - real.getTime()) / 60000);
  } catch (e){
    return -(real.getTimezoneOffset());
  }
}

/* NOAA solar equations: today's sunrise and sunset at the chosen place,
   returned in the place's own clock */
function sunTimes(ref){
  const y = ref.getUTCFullYear(), mo = ref.getUTCMonth(), d0 = ref.getUTCDate();
  const dayStart = Date.UTC(y, mo, d0);
  const doy = Math.round((dayStart - Date.UTC(y, 0, 1)) / 864e5) + 1;
  const g = (2 * Math.PI / 365) * (doy - 1 + 0.5);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
            - 0.014615 * Math.cos(2*g) - 0.040849 * Math.sin(2*g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
            - 0.006758 * Math.cos(2*g) + 0.000907 * Math.sin(2*g)
            - 0.002697 * Math.cos(3*g) + 0.00148 * Math.sin(3*g);
  const cosH = Math.cos(90.833 * RAD) / (Math.cos(state.lat * RAD) * Math.cos(decl))
             - Math.tan(state.lat * RAD) * Math.tan(decl);
  let rise, set;
  if (cosH < -1 || cosH > 1) { rise = 6 * 60; set = 18 * 60; }
  else {
    const ha = Math.acos(cosH) / RAD;
    const noon = 720 - 4 * state.lon - eq;
    rise = noon - 4 * ha;
    set  = noon + 4 * ha;
  }
  const base = Date.UTC(y, mo, d0);
  const off = tzOffsetMin(new Date(base + (rise + set) * 30000));  // place clock − UTC
  return { sunrise: new Date(base + (rise + off) * 60000),
           sunset:  new Date(base + (set  + off) * 60000) };
}

/* the clock spans sunrise → next sunrise */
function cycleAt(ref){
  const t = sunTimes(ref);
  const prev = sunTimes(new Date(ref.getTime() - 864e5));
  const next = sunTimes(new Date(ref.getTime() + 864e5));
  /* before sunrise we are still inside yesterday's sunrise-to-sunrise cycle,
     so yesterday's sunset is the one the night watches are measured from */
  if (ref < t.sunrise)
    return { start: prev.sunrise, end: t.sunrise, sunrise: prev.sunrise, sunset: prev.sunset };
  return { start: t.sunrise, end: next.sunrise, sunrise: t.sunrise, sunset: t.sunset };
}
function fracOf(date, cyc){
  return clamp((date - cyc.start) / (cyc.end - cyc.start), 0, 1);
}

/* the eight watches: a fraction of the sunrise-to-sunrise cycle for each,
   measured from sunrise so that the first watch never begins before it */
function cycleBounds(cyc){
  const de = clamp((cyc.sunset - cyc.start) / (cyc.end - cyc.start), 0.12, 0.88);
  return { de, b: [0, de * .25, de * .5, de * .75, de,
                   de + (1 - de) * .25, de + (1 - de) * .5, de + (1 - de) * .75, 1] };
}
function praharAt(frac, b){
  for (let i = 0; i < 8; i++) if (frac < b[i + 1]) return i + 1;
  return 8;
}

/* muhurta: thirty to the day-night, forty-eight minutes each, from sunrise.
   Ghati: sixty to the day-night, twenty-four minutes each. */
function muhurtaAt(date, cyc){
  const span = cyc.end - cyc.start;
  const e = clamp((date - cyc.start) / span, 0, 0.999999);
  const idx = Math.floor(e * 30);
  const within = e * 30 - idx;
  return { idx, within, name: RC.MUHURTAS[idx], ghati: e * 60 };
}

/* seconds since sunrise, folded into the sunrise-to-sunrise cycle, as a
   fraction. This is what the chakra's face is turned by, so the marker always
   stands against the clock time the rise-to-rise day really has. */
function cycleFrac(date, cyc){
  return clamp((date - cyc.start) / (cyc.end - cyc.start), 0, 0.999999);
}

/* the hour of the place's own clock, as a fraction of twenty-four */
function hourFrac(date){
  return (date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) / 24;
}

function seasonAt(d){
  const m = d.getUTCMonth(), day = d.getUTCDate();
  const spring  = (m === 1 && day >= 15) || m === 2 || m === 3;
  const monsoon = m >= 5 && m <= 8;
  if (spring)  return { key:'basant', label:'Spring', why:'Spring ragas, sung from mid-February to April.' };
  if (monsoon) return { key:'miyan_ki_malhar', label:'Monsoon', why:'Monsoon ragas, for the weeks of rain.' };
  return null;
}

RC.placeNow = placeNow;
RC.tzOffsetMin = tzOffsetMin;
RC.sunTimes = sunTimes;
RC.cycleAt = cycleAt;
RC.fracOf = fracOf;
RC.cycleBounds = cycleBounds;
RC.praharAt = praharAt;
RC.muhurtaAt = muhurtaAt;
RC.cycleFrac = cycleFrac;
RC.hourFrac = hourFrac;
RC.seasonAt = seasonAt;
RC.hhmm = hhmm;
RC.pad2 = pad2;
})(window.RC);