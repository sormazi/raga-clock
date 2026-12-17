/* ============================================================
   RAGA CLOCK — the chakra
   A twenty-four spoke Ashoka chakra in the Sarnath manner, used as a
   twenty-four hour clock: one spoke per hour, Devanagari numerals with small
   Hindu-Arabic beneath, the eight prahar arcs around the rim, and a sun or
   moon marker at the present moment.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const { RAGAS, RIM, PRAHAR_RAGAS, PRAHAR_NAME, clamp, devNum, state } = RC;

/* radii, in the chakra's own units (viewBox is -200 … 200) */
const G = {
  hub: 84,          // the nave, where the name is inscribed
  spokeOut: 117,
  rimA: 132, rimB: 135,
  hourIn: 124, hourOut: 146.5,
  hourDev: 134.2, hourLat: 142.4,
  bandIn: 150.5, bandOut: 188,
  labDev: 162.5, labEng: 180.5,
  outer: 190, outerHair: 192.5, beads: 188.5
};

const TAU = Math.PI * 2;
const polar = (r, a) => [ (r * Math.cos(a)), (r * Math.sin(a)) ];
const n2 = v => Math.round(v * 100) / 100;
/* -π/2 is the top of the face; angles increase clockwise */
const hourAngle = h => (h / 24) * TAU - Math.PI / 2;

function pt(r, a){ const [x, y] = polar(r, a); return n2(x) + ' ' + n2(y); }

/* an annulus segment between two angles */
function ringSeg(r0, r1, a0, a1){
  const large = (a1 - a0) > Math.PI ? 1 : 0;
  return 'M' + pt(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + large + ' 1 ' + pt(r1, a1) +
         ' L' + pt(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + large + ' 0 ' + pt(r0, a0) + ' Z';
}

/* a tapered spoke, narrow at the nave and flaring to the rim, as at Sarnath */
function spokePath(a, r0, r1, w0, w1){
  const [x0, y0] = polar(r0, a), [x1, y1] = polar(r1, a);
  const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
  return 'M' + n2(x0 + px * w0) + ' ' + n2(y0 + py * w0) +
         ' L' + n2(x1 + px * w1) + ' ' + n2(y1 + py * w1) +
         ' L' + n2(x1 - px * w1) + ' ' + n2(y1 - py * w1) +
         ' L' + n2(x0 - px * w0) + ' ' + n2(y0 - py * w0) + ' Z';
}

/* ---------- static face: nave, spokes, rings, beads ---------- */
function buildFace(){
  const t = [];
  t.push('<defs>');
  t.push('<radialGradient id="naveG" cx="50%" cy="42%" r="62%">' +
         '<stop offset="0" style="stop-color:var(--panel)" stop-opacity=".97"/>' +
         '<stop offset="70%" style="stop-color:var(--field)" stop-opacity=".95"/>' +
         '<stop offset="100%" style="stop-color:var(--field)" stop-opacity=".72"/>' +
         '</radialGradient>');
  t.push('<radialGradient id="bandG" cx="50%" cy="50%" r="50%">' +
         '<stop offset="0" style="stop-color:var(--gold)" stop-opacity=".10"/>' +
         '<stop offset="100%" style="stop-color:var(--gold)" stop-opacity=".03"/>' +
         '</radialGradient>');
  t.push('</defs>');

  /* the face: a stone disc, so scenes never show through the wheel */
  t.push('<circle r="' + G.outerHair + '" fill="var(--field)" fill-opacity=".92"/>');
  t.push('<circle r="' + G.rimB + '" fill="url(#naveG)"/>');

  /* the nave */
  t.push('<g id="nave">');
  t.push('<circle r="' + G.hub + '" class="stone-fill"/>');
  t.push('<circle r="' + G.hub + '" class="gold" stroke-width="1.5"/>');
  t.push('<circle r="' + (G.hub - 4) + '" class="gold-hair" stroke-width=".7"/>');
  t.push('<circle r="' + (G.hub - 9) + '" class="gold-hair" stroke-width=".5"/>');
  /* the nave's own little turning rosette, which carries the spin */
  let rosette = '';
  for (let i = 0; i < 24; i++){
    const a = (i / 24) * TAU;
    const [x0, y0] = polar(G.hub - 9, a), [x1, y1] = polar(G.hub - 13.5, a);
    rosette += '<line x1="' + n2(x0) + '" y1="' + n2(y0) + '" x2="' + n2(x1) + '" y2="' + n2(y1) +
               '" class="gold-soft" stroke-width="' + (i % 3 === 0 ? 1 : .55) + '"/>';
  }
  for (let i = 0; i < 8; i++){
    const a = (i / 8) * TAU + 0.2;
    const [x, y] = polar(G.hub - 6.5, a);
    rosette += '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="1.1" class="gold-fill" fill-opacity=".8"/>';
  }
  t.push('<g id="rosette">' + rosette + '</g>');
  t.push('</g>');

  /* twenty-four spokes */
  let sp = '';
  for (let h = 0; h < 24; h++){
    const a = hourAngle(h);
    sp += '<path class="spoke-fill" data-h="' + h + '" d="' +
          spokePath(a, G.hub + 1, G.spokeOut - 1, 1.15, 2.9) + '"/>';
    /* the joint at the rim */
    const [jx, jy] = polar(G.spokeOut + 0.4, a);
    sp += '<circle cx="' + n2(jx) + '" cy="' + n2(jy) + '" r="1.25" class="gold-fill" fill-opacity=".9"/>';
    /* arris between the spokes, the faint tracery of the wheel */
    if (h < 24){
      const am = hourAngle(h + 0.5);
      const [ax, ay] = polar(G.hub + 4, am), [bx, by] = polar(G.spokeOut - 3, am);
      sp += '<line class="spoke-arris" x1="' + n2(ax) + '" y1="' + n2(ay) +
            '" x2="' + n2(bx) + '" y2="' + n2(by) + '" stroke-width=".5"/>';
    }
  }
  t.push('<g id="spokes">' + sp + '</g>');

  /* the chakra's rim: two gold circles with a bead course between */
  t.push('<circle r="' + G.rimA + '" class="gold" stroke-width="1.7"/>');
  t.push('<circle r="' + G.rimB + '" class="gold-soft" stroke-width=".8"/>');
  t.push('<circle r="' + G.hourOut + '" class="gold-soft" stroke-width="1.1"/>');
  t.push('<circle r="' + G.bandIn + '" class="gold-soft" stroke-width="1"/>');

  /* hour ticks: every hour a short rule, every sixth a longer one */
  /* the minute track: a tick for every hour on the outer rim, with the
     quarters of the day marked longer, as an astrolabe's limb */
  let ticks = '';
  for (let m = 0; m < 96; m++){
    const a = (m / 96) * TAU;
    const quarter = m % 24 === 0, hour = m % 4 === 0;
    const r0 = G.outer + (quarter ? .9 : hour ? 1.5 : 2.4), r1 = G.outerHair + (quarter ? 2.6 : hour ? 1.9 : 1.3);
    ticks += '<line x1="' + n2(polar(r0, a)[0]) + '" y1="' + n2(polar(r0, a)[1]) +
             '" x2="' + n2(polar(r1, a)[0]) + '" y2="' + n2(polar(r1, a)[1]) +
             '" class="gold-soft" stroke-width="' + (quarter ? 1.2 : hour ? .7 : .4) + '"/>';
  }
  t.push('<g id="ticks"></g>');

  /* the outer double rim with its bead course */
  t.push('<circle r="' + G.outer + '" class="gold" stroke-width="1.6"/>');
  t.push('<circle r="' + G.outerHair + '" class="gold-hair" stroke-width=".7"/>');
  t.push('<g id="minuteTrack"></g>');
  let beads = '';
  for (let i = 0; i < 96; i++){
    const a = (i / 96) * TAU;
    const [x, y] = polar(G.beads, a);
    beads += '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + (i % 4 === 0 ? 1.15 : .72) +
             '" class="gold-fill" fill-opacity="' + (i % 4 === 0 ? .85 : .45) + '"/>';
  }
  t.push('<g id="beads">' + beads + '</g>');
  t.push('<g id="ticks">' + ticks + '</g>');

  /* the moving parts */
  t.push('<g id="hourWash"></g>');
  t.push('<g id="praharArcs"></g>');
  t.push('<g id="hourNums"></g>');
  t.push('<g id="praharLabels"></g>');
  t.push('<g id="hourHits"></g>');
  t.push('<g id="marker" class="marker" transform="translate(0 -149.4)">' +
         '<circle class="marker-halo" r="12"/>' +
         '<circle class="marker-bed" r="8.2"/>' +
         '<circle class="marker-ring" r="7.6"/>' +
         '<g id="markerGlyph"></g>' +
         '</g>');

  return t.join('');
}

/* ---------- the hour ring: numerals and hour targets ---------- */
function buildHours(svg){
  let nums = '', hits = '';
  for (let h = 0; h < 24; h++){
    const a = hourAngle(h);
    const lab = h === 0 ? 24 : h;          // 24 at the top, then 1 … 23
    const [dx, dy] = polar(G.hourDev, a);
    const [lx, ly] = polar(G.hourLat, a);
    nums += '<text class="hnum" data-h="' + h + '" x="' + n2(dx) + '" y="' + n2(dy) + '">' +
            devNum(lab) + '</text>' +
            '<text class="hlat" data-h="' + h + '" x="' + n2(lx) + '" y="' + n2(ly) + '">' +
            lab + '</text>';
    /* one target per spoke, half an hour either side */
    const a0 = hourAngle(h - 0.5), a1 = hourAngle(h + 0.5);
    hits += '<path class="hour-hit" data-hour="' + h + '" role="button" tabindex="-1" ' +
            'aria-label="Jump to ' + lab + ':00" d="' + ringSeg(G.rimB, G.bandIn, a0, a1) + '"/>';
  }
  svg.querySelector('#hourNums').innerHTML = nums;
  svg.querySelector('#hourHits').innerHTML = hits;
}

/* ---------- the prahar band: eight arcs, their ragas on the rim ----------
   Two or three ragas to a watch on a twenty-four hour rim gives each name a
   narrow slot, so every name is measured against that slot before it is drawn
   and set at the largest size that clears it. Measuring with canvas metrics
   rather than the live DOM means the fit does not depend on whether the web
   fonts have landed yet, so two names can never run into each other. */
let rimSig = '';
const RIM_RAD = { dev: 163.5, eng: 180 };
const RIM_FONT = {
  dev: ['"Tiro Devanagari Hindi", serif', 400],
  eng: ['"Cormorant Garamond", Georgia, serif', 500]
};
const _meas = document.createElement('canvas').getContext('2d');
function fitFont(text, script, room, max, min){
  const f = RIM_FONT[script];
  _meas.font = f[1] + ' ' + max + 'px ' + f[0];
  const w = _meas.measureText(text).width;
  if (!w) return max;
  return Math.max(min, Math.min(max, max * room / w));
}

function buildRim(svg, cyc, b){
  const sig = cyc.start.getTime() + ':' + cyc.end.getTime() + ':' + (cyc.sunset - cyc.start);
  if (sig === rimSig) return;
  rimSig = sig;

  let arcs = '', wash = '', labels = '';
  /* a watch boundary's place on the face, as an angle */
  const at = f => {
    const d = new Date(cyc.start.getTime() + f * (cyc.end - cyc.start));
    return hourAngle(d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600);
  };

  for (let i = 0; i < 8; i++){
    let a0 = at(b[i]), a1 = at(b[i + 1]);
    if (a1 <= a0) a1 += Math.PI * 2;
    const d = ringSeg(G.bandIn, G.bandOut, a0, a1);
    arcs += '<path class="prahar-arc" data-i="' + i + '" d="' + d + '"/>';
    wash += '<path class="prahar-wash" data-i="' + i + '" d="' + d + '"/>';
    /* a rule between the watches, as a wheel's felloes are jointed */
    const [c0x, c0y] = polar(G.bandIn, a0), [c1x, c1y] = polar(G.bandOut, a0);
    arcs += '<line class="prahar-joint" data-i="' + i + '" x1="' + n2(c0x) + '" y1="' + n2(c0y) +
            '" x2="' + n2(c1x) + '" y2="' + n2(c1y) + '"/>';

    const keys = PRAHAR_RAGAS[i + 1];
    const n = keys.length;
    /* the arc room one name has, in the chakra's own units */
    const room = ((a1 - a0) * RIM_RAD.dev / n) * 0.90;

    keys.forEach((key, k) => {
      const a = a0 + (a1 - a0) * ((k + 0.5) / n);
      let deg = (a * 180 / Math.PI) + 90;
      if (deg > 90 && deg < 270) deg += 180;
      const r0 = RAGAS[key], short = RIM[key] || r0;
      const dev = short.dev, eng = short.en;
      const devSize = fitFont(dev, 'dev', room, 7.8, 4.8);
      const engSize = fitFont(eng, 'eng', room, 6.9, 4.3);
      const rot = rad => 'transform="translate(' + pt(rad, a) + ') rotate(' + n2(deg) + ')"';
      labels += '<g class="rgl' + (I_am_current(i) ? ' now' : '') + '" ' +
                'data-raga="' + key + '" data-i="' + i + '" role="button" tabindex="0" ' +
                'aria-label="' + r0.en + ', raga of prahar ' + (i + 1) + ', ' + PRAHAR_NAME[i] + '">' +
                '<text class="rd" font-size="' + devSize.toFixed(2) + '" ' + rot(RIM_RAD.dev) + '>' + dev + '</text>' +
                '<text class="re" font-size="' + engSize.toFixed(2) + '" ' + rot(RIM_RAD.eng) + '>' + eng + '</text>' +
                '</g>';
    });
  }
  svg.querySelector('#praharArcs').innerHTML = wash + arcs;
  svg.querySelector('#praharLabels').innerHTML = labels;
}

/* is this the watch we are standing in? */
function I_am_current(i){ return state.prahar === i + 1; }

/* ---------- per frame ---------- */
let lastHourClass = -1, lastPraharClass = -1, glyphKey = '';
function tick(svg, now, prahar, isDay){
  /* the face is a twenty-four hour clock — midnight at the top — so the marker
     stands at the hour the place's own clock is showing */
  const h = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  const a = hourAngle(h);
  const [mx, my] = polar(G.hourOut - 2.6, a);
  const marker = svg.querySelector('#marker');
  marker.setAttribute('transform', 'translate(' + n2(mx) + ' ' + n2(my) + ')');

  const want = isDay ? 'sun' : 'moon';
  if (glyphKey !== want){
    glyphKey = want;
    svg.querySelector('#markerGlyph').innerHTML = isDay
      ? '<circle class="marker-core" r="4.1"/>' +
        (() => { let r = ''; for (let i = 0; i < 8; i++){
            const aa = (i / 8) * TAU, [x0, y0] = polar(5.6, aa), [x1, y1] = polar(7.4, aa);
            r += '<line x1="' + n2(x0) + '" y1="' + n2(y0) + '" x2="' + n2(x1) + '" y2="' + n2(y1) +
                 '" stroke="var(--gold2)" stroke-width=".8" stroke-linecap="round"/>';
          } return r; })()
      : '<path class="marker-moon" d="M 1.8 -5 A 5.2 5.2 0 1 0 1.8 5 A 4.15 4.15 0 1 1 1.8 -5 Z"/>';
  }

  /* the hour under the marker gets a soft wash through the hour band */
  const hourIdx = Math.floor(h) % 24;
  if (hourIdx !== lastHourClass){
    lastHourClass = hourIdx;
    const wash = svg.querySelector('#hourWash');
    const a0 = hourAngle(hourIdx - 0.5), a1 = hourAngle(hourIdx + 0.5);
    wash.innerHTML = '<path d="' + ringSeg(G.hourIn, G.hourOut, a0, a1) +
      '" fill="var(--gold2)" fill-opacity=".10"/>';
    const nums = svg.querySelectorAll('.hnum, .hlat');
    for (let i = 0; i < nums.length; i++)
      nums[i].classList.toggle('now', +nums[i].dataset.h === hourIdx);
  }

  const st = (window.RC && RC.state) || {};
  const playing = st.preview || st.pinned || st.hourRaga || st.raga || '';
  if (prahar + playing !== lastPraharClass){
    lastPraharClass = prahar + playing;
    const arcs = svg.querySelectorAll('.prahar-arc, .prahar-wash');
    for (let i = 0; i < arcs.length; i++)
      arcs[i].classList.toggle('now', +arcs[i].dataset.i === prahar - 1);
    const gl = svg.querySelectorAll('.rgl');
    for (let i = 0; i < gl.length; i++)
      gl[i].classList.toggle('now', gl[i].dataset.raga === playing);
  }
}

/* the nave's rosette turns with the spin, which is how the wheel answers the hand */
function spin(svg, v){
  const el = svg.querySelector('#rosette');
  if (el) el.setAttribute('transform', 'rotate(' + (v * 26).toFixed(1) + ')');
}

RC.Chakra = {
  G, TAU, polar, hourAngle, ringSeg,
  build(svg){
    const title = svg.querySelector('title'), desc = svg.querySelector('desc');
    svg.innerHTML = (title ? title.outerHTML : '') + (desc ? desc.outerHTML : '') +
                    buildFace() + '';
    buildHours(svg);
    rimSig = ''; lastHourClass = -1; lastPraharClass = -1; glyphKey = '';
  },
  rim(svg, cyc, b){ buildRim(svg, cyc, b); },
  tick, spin,
  remeasure(svg){ rimSig = ''; }
};
})(window.RC);