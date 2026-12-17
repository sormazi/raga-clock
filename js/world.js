/* ============================================================
   RAGA CLOCK — the living world
   A view through a carved Sanchi-style gateway (torana) into Mauryan
   Pataliputra on the river Saraswati. The city is drawn once in warm stone
   tones, the way painted reliefs were: sandstone, brick, timber and touches
   of vermilion, peacock green and gold. The hour tints it (a multiply pass
   and lamp light), and the bazaar keeps its own day: bathers at dawn, weavers
   and carts in the morning, the midday crowd and its elephant, lamps and
   musicians at dusk, the watchman at night. Saraswati, white and gold, sits
   on her lotus by the river with the veena, the pustaka and her hamsa.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const W = 1600, H = 520;
const HZ = 300;          // the far bank line
const RIV = 362;         // where the near bank begins

/* daylight stone palette */
const K = {
  line:'#4A3018',
  sand:'#D6AE78', sandL:'#ECD0A0', sandD:'#B58A56', sandE:'#8A6238',
  brick:'#C07C55', brickD:'#8E5437',
  roof:'#9C6642', roofD:'#6C4329',
  thatch:'#D9B862',
  dark:'#3B2A1C', shadow:'#2A1B10',
  red:'#B6432F', grn:'#3D7A5E', blu:'#2F5B93', yel:'#D9A441',
  wht:'#F6EEDD', body:'#F7EFE0', bodySh:'#D8C2A0',
  leaf:'#527C4E', leafD:'#365A3A', leafL:'#7EA667',
  waterL:'#B4D6C8', water:'#629891', waterD:'#33646A',
  gold:'#E8C77E', goldD:'#A97F3C',
  lamp:'#FFE3A2'
};

/* deterministic pseudo-random: the city is the same each time it is drawn */
let _seed = 20260117;
function rnd(){ _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; }
function rr(a, b){ return a + (b - a) * rnd(); }
function n1(v){ return Math.round(v * 10) / 10; }

/* ---------------- small carved tools ---------------- */

/* a horseshoe (chaitya) arch opening */
function chaitya(x, y, w, h, fill){
  const d = 'M ' + x + ' ' + y +
    ' L ' + x + ' ' + n1(y - h * .5) +
    ' Q ' + n1(x - w * .07) + ' ' + n1(y - h * 1.04) + ' ' + n1(x + w * .5) + ' ' + n1(y - h) +
    ' Q ' + n1(x + w * 1.07) + ' ' + n1(y - h * 1.04) + ' ' + n1(x + w) + ' ' + n1(y - h * .5) +
    ' L ' + n1(x + w) + ' ' + y + ' Z';
  return '<path d="' + d + '" fill="' + (fill || K.dark) + '"/>' +
    '<path d="M ' + n1(x + w * .5) + ' ' + y + ' L ' + n1(x + w * .5) + ' ' + n1(y - h * .96) +
    '" stroke="' + K.sandL + '" stroke-width="1.1" opacity=".8"/>' +
    '<path d="M ' + x + ' ' + n1(y - h * .55) + ' H ' + n1(x + w) + '" stroke="' + K.sandL +
    '" stroke-width="1" opacity=".7"/>';
}

/* a timber palisade infill (the pattern is declared in defs) */
function palisade(x, y, w, h){
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#wPal)"/>' +
         '<rect x="' + x + '" y="' + (y - 1) + '" width="' + w + '" height="2.2" fill="' + K.roofD + '"/>';
}

/* a vedika railing band, the fence of Sanchi and Bharhut */
function vedika(x, y, w, h){
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#wVed)" stroke="' + K.line + '" stroke-width=".6"/>';
}

/* an umbrella (chhatra) over a stupa or a shrine */
function chhatra(x, y, w, c){
  return '<path d="M ' + x + ' ' + y + ' V ' + (y - 16) + '" stroke="' + K.goldD + '" stroke-width="1.6"/>' +
    '<path d="M ' + (x - w) + ' ' + y + ' Q ' + x + ' ' + (y - 7) + ' ' + (x + w) + ' ' + y + ' Z" fill="' + (c || K.gold) + '"/>' +
    '<path d="M ' + (x - w * .62) + ' ' + (y - 6) + ' Q ' + x + ' ' + (y - 11) + ' ' + (x + w * .62) + ' ' + (y - 6) + ' Z" fill="' + (c || K.gold) + '" opacity=".9"/>';
}

/* a lotus plant on the water */
function lotusPad(x, y, s, open){
  let out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
  out += '<ellipse cx="0" cy="0" rx="13" ry="3.6" fill="' + K.leafD + '" opacity=".85"/>';
  if (open){
    out += '<path d="M0 -2 Q-8 -12 -3 -16 Q0 -9 0 -2 Z" fill="#F3D9D2" stroke="' + K.goldD + '" stroke-width=".5"/>';
    out += '<path d="M0 -2 Q8 -12 3 -16 Q0 -9 0 -2 Z" fill="#F7E2DA" stroke="' + K.goldD + '" stroke-width=".5"/>';
    out += '<path d="M0 -2 Q-2 -15 0 -19 Q2 -15 0 -2 Z" fill="#FBF0E8" stroke="' + K.goldD + '" stroke-width=".5"/>';
  }
  out += '</g>';
  return out;
}

/* ---------------- the sky ---------------- */
function skyMarkup(){
  let s = '<rect x="-80" y="-60" width="1780" height="660" fill="url(#wSky)"/>';
  let st = '';
  for (let i = 0; i < 96; i++){
    const x = n1(rr(-30, 1630)), y = n1(rr(-10, 262)), r = (rr(.5, 1.5)).toFixed(2);
    st += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFF4DA" opacity="' + rr(.4, .95).toFixed(2) + '"/>';
  }
  s += '<g id="wStars" opacity="0">' + st + '</g>';

  /* the sun: a disc with a ring of short rays */
  let rays = '';
  for (let i = 0; i < 16; i++){
    const a = (i / 16) * Math.PI * 2;
    const r1 = i % 2 ? 30 : 33, r2 = i % 2 ? 40 : 46;
    rays += '<path d="M ' + n1(Math.cos(a) * r1) + ' ' + n1(Math.sin(a) * r1) + ' L ' +
            n1(Math.cos(a) * r2) + ' ' + n1(Math.sin(a) * r2) + '" stroke="#FFD77E" stroke-width="2.4" stroke-linecap="round"/>';
  }
  s += '<g id="wSun" transform="translate(420 250)">' +
       '<circle r="78" fill="url(#wHalo)"/>' +
       '<g opacity=".9">' + rays + '</g>' +
       '<circle r="24" fill="#FFEAB4"/>' +
       '<circle r="24" fill="none" stroke="#FFF6D8" stroke-width="1.6" opacity=".8"/>' +
       '</g>';

  /* the moon: a hare-marked crescent */
  s += '<g id="wMoon" transform="translate(1180 190)" opacity="0">' +
       '<circle r="70" fill="url(#wHalo)" opacity=".55"/>' +
       '<circle r="23" fill="#F7EFD2" mask="url(#wMoonMask)"/>' +
       '<circle r="26" fill="none" stroke="#F7EFD2" stroke-width=".8" opacity=".35"/>' +
       '</g>';
  return s;
}

/* ---------------- the far bank: Pataliputra ---------------- */
function farHouse(x, b, w, h){
  const top = b - h;
  let s = '<g>';
  s += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="url(#wBrick)" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += '<rect x="' + (x - 4) + '" y="' + (top - 5) + '" width="' + (w + 8) + '" height="6" fill="' + K.sandE + '"/>';
  s += vedika(x + 3, top + 8, w - 6, 9);
  s += chaitya(x + w * .14, top + 40, w * .24, 20);
  s += chaitya(x + w * .62, top + 40, w * .24, 20);
  s += '<rect x="' + n1(x + w * .4) + '" y="' + (b - 24) + '" width="' + n1(w * .2) + '" height="24" fill="' + K.dark + '"/>';
  /* balcony rail on the upper floor */
  s += '<rect x="' + (x - 2) + '" y="' + (top + 40) + '" width="' + (w + 4) + '" height="4" fill="' + K.roofD + '"/>';
  s += '</g>';
  return s;
}

function farHall(x, b, w, h){
  const top = b - h;
  const rh = Math.min(30, w * .3);
  let s = '<g>';
  s += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="url(#wBrick)" stroke="' + K.line + '" stroke-width="1.2"/>';
  /* the barrel vault of a chaitya hall */
  s += '<path d="M ' + (x - 4) + ' ' + top + ' Q ' + n1(x + w / 2) + ' ' + n1(top - rh * 2.05) + ' ' + (x + w + 4) + ' ' + top + ' Z" fill="' + K.roof + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  for (let k = 1; k < 6; k++){
    const rx = x + w * k / 6;
    const ry = top - rh * Math.sin(k / 6 * Math.PI) * 1.45;
    s += '<path d="M ' + n1(rx) + ' ' + top + ' L ' + n1(rx) + ' ' + n1(ry) + '" stroke="' + K.roofD + '" stroke-width="1.2" opacity=".8"/>';
  }
  s += chaitya(x + w * .36, top + 34, w * .28, 26);
  s += '</g>';
  return s;
}

function farTower(x, b, w, h){
  const top = b - h;
  let s = '<g>';
  s += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="url(#wBrick)" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += '<path d="M ' + (x - 5) + ' ' + top + ' L ' + (x + w / 2) + ' ' + (top - 14) + ' L ' + (x + w + 5) + ' ' + top + ' Z" fill="' + K.roof + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += chaitya(x + w * .3, top + 26, w * .4, 16);
  s += chaitya(x + w * .3, top + 60, w * .4, 18);
  s += '<rect x="' + (x - 3) + '" y="' + (top + 28) + '" width="' + (w + 6) + '" height="3.5" fill="' + K.roofD + '"/>';
  s += '</g>';
  return s;
}

function farStupa(x, b, w){
  const drumH = 16, dome = w * .62;
  const dy = b - drumH;
  let s = '<g>';
  s += '<rect x="' + x + '" y="' + dy + '" width="' + w + '" height="' + drumH + '" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += '<rect x="' + (x + 4) + '" y="' + (dy + 4) + '" width="' + (w - 8) + '" height="8" fill="url(#wVed)" opacity=".9"/>';
  s += '<path d="M ' + (x + 6) + ' ' + dy + ' Q ' + (x + 6) + ' ' + n1(dy - dome * .95) + ' ' + n1(x + w / 2) + ' ' + n1(dy - dome) +
       ' Q ' + (x + w - 6) + ' ' + n1(dy - dome * .95) + ' ' + (x + w - 6) + ' ' + dy + ' Z" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  /* the harmika and the chhatra above the dome */
  s += '<rect x="' + n1(x + w / 2 - 9) + '" y="' + n1(dy - dome - 10) + '" width="18" height="10" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1"/>';
  s += '<path d="M ' + n1(x + w / 2) + ' ' + n1(dy - dome - 10) + ' V ' + n1(dy - dome - 26) + '" stroke="' + K.goldD + '" stroke-width="1.4"/>';
  s += '<path d="M ' + n1(x + w / 2 - 13) + ' ' + n1(dy - dome - 18) + ' H ' + n1(x + w / 2 + 13) + ' M ' + n1(x + w / 2 - 9) + ' ' + n1(dy - dome - 23) + ' H ' + n1(x + w / 2 + 9) + '" stroke="' + K.gold + '" stroke-width="2.2"/>';
  s += '</g>';
  return s;
}

function farCityPillar(x, b, h){
  const top = b - h;
  let s = '<g>';
  s += '<rect x="' + (x - 3.5) + '" y="' + (top + 16) + '" width="7" height="' + (h - 16) + '" fill="' + K.sandL + '" stroke="' + K.line + '" stroke-width=".8"/>';
  s += '<path d="M ' + (x - 10) + ' ' + (top + 16) + ' Q ' + (x - 7) + ' ' + (top + 7) + ' ' + x + ' ' + (top + 7) + ' Q ' + (x + 7) + ' ' + (top + 7) + ' ' + (x + 10) + ' ' + (top + 16) + ' Z" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width=".8"/>';
  s += '<rect x="' + (x - 12) + '" y="' + (top + 1) + '" width="24" height="6.5" fill="' + K.sandL + '" stroke="' + K.line + '" stroke-width=".8"/>';
  /* the lion */
  s += '<path d="M ' + (x - 7) + ' ' + (top + 1) + ' q 1 -8 7 -8 q 6 0 7 8 Z" fill="' + K.sandL + '" stroke="' + K.line + '" stroke-width=".8"/>';
  s += '<circle cx="' + (x + 2) + '" cy="' + (top - 5) + '" r="3.2" fill="' + K.sandL + '" stroke="' + K.line + '" stroke-width=".6"/>';
  s += '</g>';
  return s;
}

function smallTree(x, b, s, c1, c2){
  return '<g transform="translate(' + x + ' ' + b + ') scale(' + s + ')">' +
    '<path d="M-2 0 L-1.6 -15 L1.6 -15 L2 0 Z" fill="' + K.roofD + '"/>' +
    '<ellipse cx="-9" cy="-23" rx="13" ry="9" fill="' + c1 + '"/>' +
    '<ellipse cx="9" cy="-25" rx="14" ry="10" fill="' + c1 + '"/>' +
    '<ellipse cx="0" cy="-32" rx="15" ry="10" fill="' + c2 + '"/>' +
    '</g>';
}

function farMarkup(){
  let s = '';
  /* the low ridge of trees beyond the city */
  s += '<path d="M-80 300 Q 40 282 170 290 T 430 286 T 700 294 T 980 286 T 1260 292 T 1620 286 L 1680 300 L 1680 310 L -80 310 Z" fill="#A98559" opacity=".5"/>';

  /* the city along the far bank */
  s += farHouse(512, 300, 84, 70);
  s += farHall(606, 300, 98, 86);
  s += farTower(712, 300, 62, 108);
  s += farHouse(784, 300, 88, 78);
  s += farHall(882, 300, 72, 66);
  s += farStupa(986, 300, 92);
  s += farHall(1094, 300, 96, 88);
  s += farHouse(1200, 300, 80, 72);
  s += farTower(1288, 300, 58, 100);
  s += farHall(1356, 300, 90, 80);
  s += farHouse(1456, 300, 86, 74);
  s += farCityPillar(1572, 300, 92);

  /* trees among the houses */
  s += smallTree(496, 300, .9, K.leafD, K.leaf);
  s += smallTree(700, 300, .8, K.leafD, K.leaf);
  s += smallTree(874, 300, .8, K.leafD, K.leafL);
  s += smallTree(1078, 300, .9, K.leafD, K.leaf);
  s += smallTree(1280, 300, .8, K.leafD, K.leaf);
  s += smallTree(1446, 300, .8, K.leafD, K.leafL);
  s += smallTree(1510, 300, .7, K.leafD, K.leaf);

  /* the timber palisade of Pataliputra, running along the water */
  s += palisade(-80, 284, 1760, 18);

  /* two far gate towers in the palisade */
  s += farTower(560, 302, 40, 62);
  s += farTower(1170, 302, 44, 68);
  return s;
}

/* ---------------- the river Saraswati ---------------- */
function boat(x, y, s){
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
    '<path d="M-30 0 Q-24 9 0 9 Q24 9 30 0 Q14 4 0 4 Q-14 4 -30 0 Z" fill="' + K.roofD + '" stroke="' + K.line + '" stroke-width=".8"/>' +
    '<path d="M-18 -1 Q0 -5 18 -1" fill="none" stroke="' + K.sandD + '" stroke-width="1.4"/>' +
    '<path d="M6 -2 L6 -20 Q14 -17 16 -8 Q12 -4 6 -4 Z" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width=".7"/>' +
    '<path d="M-4 -2 L-4 -24" stroke="' + K.line + '" stroke-width="1.4"/>' +
    '<circle cx="-4" cy="-27" r="3" fill="' + K.dark + '"/>' +
    '<path d="M-4 -22 L-12 -14" stroke="' + K.dark + '" stroke-width="1.6" stroke-linecap="round"/>' +
    '</g>';
}

/* a row of stepped ghats descending into the water, seen from across the river */
function farGhats(x, w){
  let s = '<g>';
  for (let k = 0; k < 5; k++){
    s += '<rect x="' + n1(x + k * 9) + '" y="' + (HZ + k * 4.6) + '" width="' + n1(w - k * 18) + '" height="5" fill="' + (k % 2 ? K.sand : K.sandD) + '" stroke="' + K.line + '" stroke-width=".5"/>';
  }
  s += '</g>';
  return s;
}

function riverMarkup(){
  let s = '';
  s += '<rect x="-80" y="' + HZ + '" width="1760" height="' + (RIV - HZ) + '" fill="url(#wWater)"/>';
  s += '<rect x="-80" y="' + HZ + '" width="1760" height="2.6" fill="' + K.waterD + '" opacity=".75"/>';

  /* ripples: short curved strokes that drift a little with the current */
  let rp = '';
  for (let i = 0; i < 30; i++){
    const y = n1(HZ + 9 + rr(0, RIV - HZ - 20));
    const x = Math.round(rr(-30, 1580));
    const w = Math.round(rr(26, 76));
    rp += '<path class="rip" data-x="' + x + '" data-ph="' + rr(0, 6.28).toFixed(2) + '" d="M ' + x + ' ' + y +
      ' q ' + n1(w / 4) + ' -2.4 ' + n1(w / 2) + ' 0 t ' + n1(w / 2) + ' 0" stroke="' + K.waterL +
      '" stroke-width="1.3" fill="none" opacity="' + rr(.22, .55).toFixed(2) + '" stroke-linecap="round"/>';
  }
  s += '<g id="wRipples">' + rp + '</g>';

  /* the sun or moon laid on the water */
  s += '<g id="wGlint">' +
       '<ellipse cx="0" cy="' + (HZ + 8) + '" rx="42" ry="2.6" fill="' + K.lamp + '" opacity=".85"/>' +
       '<ellipse cx="0" cy="' + (HZ + 16) + '" rx="30" ry="2" fill="' + K.lamp + '" opacity=".65"/>' +
       '<ellipse cx="-4" cy="' + (HZ + 24) + '" rx="22" ry="1.7" fill="' + K.lamp + '" opacity=".5"/>' +
       '<ellipse cx="3" cy="' + (HZ + 32) + '" rx="14" ry="1.5" fill="' + K.lamp + '" opacity=".4"/>' +
       '<ellipse cx="-2" cy="' + (HZ + 40) + '" rx="9" ry="1.3" fill="' + K.lamp + '" opacity=".3"/>' +
       '</g>';

  /* lotuses and pads */
  s += lotusPad(566, 322, .9, true);
  s += lotusPad(640, 340, .8, true);
  s += lotusPad(868, 316, .75, false);
  s += lotusPad(1010, 342, .9, true);
  s += lotusPad(1280, 330, .7, false);

  /* the far bathing ghats, with bathers standing in the water at dawn */
  s += farGhats(610, 150);
  /* bathers: placed one by one so they sit in the water */
  s += '<g id="gBathers">';
  const bathers = [[650, 338, 1, '#7B5433', '#C79863'], [678, 344, 0, '#6E4A2E', '#B98C5A'], [708, 336, 1, '#7B5433', '#D2A46E'], [740, 346, 0, '#6E4A2E', '#CFA06A']];
  bathers.forEach(b => {
    s += '<g transform="translate(' + b[0] + ' ' + b[1] + ')">' +
         personSvg({ h: 30, fem: !!b[2], body: b[3], hi: b[4] }) + '</g>';
  });
  s += '</g>';

  /* a boatman on the river */
  s += boat(812, 334, .95);
  s += boat(1250, 318, .7);

  /* the hamsa, Saraswati's swan, on the water near the shrine */
  s += '<g id="wHamsa" transform="translate(596 344)">' +
       '<ellipse cx="0" cy="6" rx="18" ry="3" fill="' + K.waterD + '" opacity=".5"/>' +
       '<path d="M-15 0 Q-17 -9 -4 -11 Q9 -13 16 -6 Q20 -2 14 1 Q0 4 -15 0 Z" fill="#FBF5E8" stroke="' + K.line + '" stroke-width=".7"/>' +
       '<path d="M10 -9 Q18 -18 12 -24 Q10 -26 7 -25" fill="none" stroke="#FBF5E8" stroke-width="3.4" stroke-linecap="round"/>' +
       '<circle cx="7.4" cy="-25" r="3.2" fill="#FBF5E8" stroke="' + K.line + '" stroke-width=".5"/>' +
       '<path d="M4.6 -25.4 L-1 -24 L4.8 -22.6 Z" fill="' + K.yel + '"/>' +
       '<path d="M-8 -4 Q0 -10 8 -5" fill="none" stroke="' + K.sandD + '" stroke-width=".9"/>' +
       '</g>';
  return s;
}

/* ---------------- people, carved small ---------------- */

/* a standing figure in design units, feet at 0,0, about 50 tall.
   Roles: a woman in a skirt, a bearer with a pot on her head, a man with a
   staff and an uttariya over the shoulder, a child. */
function personInner(opt){
  opt = opt || {};
  const role = opt.role || (opt.fem ? 'woman' : 'man');
  const body = opt.body || '#4E3117';
  const hi = opt.hi || '#9C6234';
  const hi2 = opt.hi2 || '#B57A45';
  let g = '';
  if (role === 'child'){
    g += '<path d="M-3 -12 L-4 -1 M3 -12 L4 -1" stroke="' + body + '" stroke-width="4" stroke-linecap="round"/>';
    g += '<path d="M-5 -12 L5 -12 L6 -5 L-6 -5 Z" fill="' + hi + '" stroke="' + body + '" stroke-width=".8"/>';
    g += '<path d="M-5 -18 L5 -18 L4.4 -28 Q0 -30 -4.4 -28 Z" fill="' + hi2 + '" stroke="' + body + '" stroke-width=".8"/>';
    g += '<circle cx="0" cy="-34" r="4.8" fill="' + hi2 + '"/>';
    g += '<circle cx="0" cy="-40" r="2.2" fill="' + body + '"/>';
    return g;
  }
  /* legs and feet */
  g += '<path d="M-3.4 -14 L-4.4 -1.6 M3.4 -14 L4.4 -1.6" stroke="' + body + '" stroke-width="4.2" stroke-linecap="round"/>';
  g += '<path d="M-6.6 -1.4 L-2.6 -1.4 M2.6 -1.4 L6.6 -1.4" stroke="' + body + '" stroke-width="2.6" stroke-linecap="round"/>';
  if (role === 'woman' || role === 'bearer'){
    /* the long skirt with its folded hem and the waistband */
    g += '<path d="M-5.6 -25 L5.6 -25 L10.4 -4 Q4 -1 -2 -4 Q-8 -1 -10.4 -4 Z" fill="' + hi + '" stroke="' + body + '" stroke-width=".9"/>';
    g += '<path d="M-8 -10 Q0 -6 8 -10 M-7 -5 Q0 -2 7 -5" fill="none" stroke="' + body + '" stroke-width=".7" opacity=".7"/>';
    g += '<path d="M-5.6 -25 L5.6 -25" stroke="' + body + '" stroke-width="1.6"/>';
    /* the bodice and shoulder cloth */
    g += '<path d="M-5.6 -25 Q-8 -34 -6 -38 Q0 -41 6 -38 Q8 -34 5.6 -25 Z" fill="' + hi2 + '" stroke="' + body + '" stroke-width=".9"/>';
    g += '<path d="M-6 -37 Q-12 -30 -8 -22" fill="none" stroke="' + hi2 + '" stroke-width="3.2" stroke-linecap="round"/>';
  } else {
    /* the dhoti, folded in front, and the bare torso with its scarf */
    g += '<path d="M-6.4 -24 L6.4 -24 L7.6 -8 L1 -6 L-1 -12 L-3 -6 L-7.6 -8 Z" fill="' + hi + '" stroke="' + body + '" stroke-width=".9"/>';
    g += '<path d="M-6 -40 L6 -40 L6 -24 L-6 -24 Z" fill="' + hi2 + '" stroke="' + body + '" stroke-width=".9"/>';
    g += '<path d="M-6.4 -39 Q6 -33 7.4 -25" fill="none" stroke="' + K.yel + '" stroke-width="2.2" opacity=".9"/>';
    /* arm with the staff for a watchman, or at the side */
    g += '<path d="M-6 -39 Q-11 -31 -8 -22 M6 -39 Q11 -31 8 -22" stroke="' + hi2 + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    g += '<path d="M-5.4 -24 L-6.6 -36 Q0 -39 5.4 -36 L6 -24" fill="none" stroke="' + body + '" stroke-width=".8"/>';
  }
  /* the head: hair, ear, topknot, face suggestion */
  g += '<circle cx="0" cy="-45" r="5.8" fill="' + hi2 + '"/>';
  g += '<path d="M-5.8 -47 Q0 -54.4 5.8 -47 Q0 -50.6 -5.8 -47 Z" fill="' + body + '"/>';
  if (role === 'bearer'){
    /* a pot balanced on the head */
    g += '<path d="M-6 -52 Q0 -63 6 -52 Z" fill="#B86B44" stroke="' + body + '" stroke-width=".8"/>';
    g += '<rect x="-3.4" y="-56.6" width="6.8" height="2.4" fill="#9B5537"/>';
  } else if (role === 'woman'){
    /* the braid and the girdle of beads */
    g += '<path d="M3.6 -49 Q8.6 -44 6 -37 Q4.6 -32 5.6 -28" fill="none" stroke="' + body + '" stroke-width="2.6" stroke-linecap="round"/>';
    g += '<circle cx="0" cy="-52.6" r="2.6" fill="' + body + '"/>';
    g += '<circle cx="-1" cy="-22" r="1.4" fill="' + K.gold + '"/>';
  } else {
    g += '<circle cx="0" cy="-53.8" r="2.8" fill="' + body + '"/>';
  }
  return g;
}
function personSvg(opt){
  opt = opt || {};
  const k = (opt.h || 30) / 50;
  return '<g transform="scale(' + k.toFixed(3) + ')">' + personInner(opt) + '</g>';
}

/* a walker: JS slides it from x0 to x1; th is how full the street must be for it to be out */
function walker(x0, x1, y, h, dur, phase, th, opt){
  const k = h / 50, dir = x1 < x0 ? -1 : 1;
  return '<g class="walk" data-x0="' + x0 + '" data-x1="' + x1 + '" data-y="' + y + '" data-dur="' + dur +
    '" data-ph="' + phase + '" data-th="' + th + '" opacity="0" transform="translate(' + x0 + ' ' + y + ')">' +
    '<g transform="scale(' + (k * dir).toFixed(3) + ' ' + k.toFixed(3) + ')">' + personInner(opt) + '</g></g>';
}

/* a seated figure playing a drum */
function drummer(x, y, s, tone){
  const body = '#6B4A2E', hi = tone || '#C2925F';
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
    '<path d="M-17 0 Q-21 -9 -10 -12 L10 -12 Q21 -9 17 0 Q0 4 -17 0 Z" fill="' + hi + '" stroke="' + body + '" stroke-width=".9"/>' +
    '<path d="M-8 -12 Q-11 -27 0 -31 Q11 -27 8 -12 Z" fill="' + hi + '" stroke="' + body + '" stroke-width=".9"/>' +
    '<path d="M-7 -29 Q-13 -23 -9 -17 M7 -29 Q13 -23 9 -17" stroke="' + hi + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
    '<circle cx="0" cy="-38" r="5.2" fill="' + hi + '"/>' +
    '<path d="M-5 -40 Q0 -47 5 -40 Q0 -43.5 -5 -40 Z" fill="' + body + '"/>' +
    /* the drum across the lap */
    '<ellipse cx="0" cy="-10" rx="13" ry="8" fill="' + K.yel + '" stroke="' + K.line + '" stroke-width=".8"/>' +
    '<ellipse cx="0" cy="-12" rx="13" ry="4.4" fill="' + K.wht + '" stroke="' + K.line + '" stroke-width=".6"/>' +
    '</g>';
}

/* the elephant with its painted caparison, local origin at its feet */
function elephantMarkup(){
  const C = '#93857A', CD = '#6D6057', CL = '#B7A99C';
  let s = '<g class="elephant" opacity="0">';
  s += '<ellipse cx="0" cy="2" rx="84" ry="10" fill="' + K.shadow + '" opacity=".35"/>';
  /* legs */
  s += '<path d="M-46 -46 L-46 -4 L-28 -4 L-26 -46 Z M12 -46 L12 -4 L30 -4 L32 -46 Z" fill="' + CD + '"/>';
  s += '<path d="M-30 -46 L-30 -6 L-14 -6 L-14 -46 Z M30 -46 L30 -6 L46 -6 L46 -46 Z" fill="' + C + '"/>';
  /* tail */
  s += '<path d="M-62 -84 Q-74 -70 -68 -52" fill="none" stroke="' + CD + '" stroke-width="3.4" stroke-linecap="round"/>';
  /* body */
  s += '<path d="M-66 -64 Q-70 -102 -30 -110 L28 -110 Q58 -106 60 -76 Q60 -52 28 -46 L-30 -46 Q-62 -48 -66 -64 Z" fill="' + C + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  /* caparison, painted */
  s += '<path d="M-56 -108 L26 -108 L22 -62 L-54 -62 Z" fill="' + K.red + '" stroke="' + K.line + '" stroke-width="1"/>';
  s += '<path d="M-56 -108 L26 -108 L25 -100 L-55 -100 Z" fill="' + K.gold + '"/>';
  s += '<path d="M-52 -62 L20 -62 L20 -56 L-52 -56 Z" fill="' + K.gold + '" opacity=".9"/>';
  for (let i = 0; i < 5; i++) s += '<circle cx="' + (-44 + i * 15) + '" cy="-82" r="3.2" fill="' + K.gold + '" opacity=".9"/>';
  /* head and ear */
  s += '<path d="M40 -108 Q26 -112 20 -92 Q18 -70 36 -58 Q24 -76 32 -92 Q36 -100 44 -102 Z" fill="' + CD + '"/>';
  s += '<ellipse cx="58" cy="-86" rx="30" ry="32" fill="' + C + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  /* trunk */
  s += '<path d="M78 -70 Q90 -54 86 -30 Q84 -16 90 -8 Q94 -4 96 -10" fill="none" stroke="' + C + '" stroke-width="14" stroke-linecap="round"/>';
  /* tusk and eye */
  s += '<path d="M72 -58 Q84 -50 88 -40" fill="none" stroke="#F6EEDD" stroke-width="3.6" stroke-linecap="round"/>';
  s += '<circle cx="64" cy="-94" r="2.6" fill="' + K.dark + '"/>';
  /* the mahout */
  s += '<g transform="translate(34 -122) scale(.62)">' + personInner({ body: '#6B4A2E', hi: '#C2925F' }) + '</g>';
  s += '</g>';
  return s;
}

/* a bullock cart with its zebu bullocks */
function cartMarkup(){
  const B = '#E2D2B8', BD = '#8E7B60', BH = '#C9B596';
  let s = '<g class="cart" opacity="0">';
  /* two bullocks in step */
  for (let k = 0; k < 2; k++){
    const ox = k * 14 - 6, oy = k * 2;
    s += '<g transform="translate(' + ox + ' ' + oy + ')">';
    s += '<path d="M6 -30 L6 -3 L11 -3 L11 -30 Z M20 -30 L20 -3 L25 -3 L25 -30 Z" fill="' + BD + '"/>';
    s += '<path d="M16 -32 L16 -5 L21 -5 L21 -32 Z M30 -32 L30 -5 L35 -5 L35 -32 Z" fill="' + B + '"/>';
    s += '<path d="M-8 -44 Q-6 -60 6 -58 Q10 -48 8 -40 Z" fill="' + BH + '" stroke="' + K.line + '" stroke-width=".8"/>';
    s += '<ellipse cx="12" cy="-46" rx="24" ry="15" fill="' + B + '" stroke="' + K.line + '" stroke-width=".9"/>';
    s += '<path d="M30 -48 Q44 -54 50 -44 Q46 -32 34 -36 Z" fill="' + B + '" stroke="' + K.line + '" stroke-width=".9"/>';
    s += '<path d="M42 -52 Q42 -62 50 -66 M46 -54 Q54 -62 60 -60" fill="none" stroke="' + BD + '" stroke-width="2.2" stroke-linecap="round"/>';
    s += '<path d="M34 -36 Q38 -30 35 -26" fill="none" stroke="' + BD + '" stroke-width="1.6"/>';
    s += '<circle cx="42" cy="-46" r="1.5" fill="' + K.dark + '"/>';
    s += '<path d="M-10 -48 Q-16 -38 -12 -30" fill="none" stroke="' + BD + '" stroke-width="2" stroke-linecap="round"/>';
    s += '</g>';
  }
  /* the yoke across their necks */
  s += '<path d="M14 -52 L58 -54" stroke="' + K.roofD + '" stroke-width="3.4" stroke-linecap="round"/>';
  /* the cart: body, wheels, shafts, driver */
  s += '<path d="M-72 -60 L-20 -60 L-16 -32 L-74 -32 Z" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1"/>';
  s += '<path d="M-72 -60 L-20 -60 L-20 -51 L-72 -51 Z" fill="' + K.roof + '"/>';
  s += '<path d="M-70 -50 L-24 -50" stroke="' + K.gold + '" stroke-width="1.6" opacity=".8"/>';
  s += '<path d="M-20 -44 L18 -50" stroke="' + K.roofD + '" stroke-width="3" stroke-linecap="round"/>';
  s += '<circle cx="-58" cy="-18" r="19" fill="none" stroke="' + K.line + '" stroke-width="3.6"/>';
  s += '<circle cx="-58" cy="-18" r="3.6" fill="' + K.line + '"/>';
  for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4; s += '<path d="M-58 -18 L' + n1(-58 + Math.cos(a) * 17) + ' ' + n1(-18 + Math.sin(a) * 17) + '" stroke="' + K.line + '" stroke-width="1.5"/>'; }
  s += '<g transform="translate(-52 -84) scale(.66)">' + personInner({ body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' }) + '</g>';
  s += '</g>';
  return s;
}

/* a fan-shaped leaf, as carved in the trees at Sanchi */
function fanLeaf(cx, cy, ang, r, fill){
  return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + ang + ')">' +
    '<path d="M0 0 L' + n1(-r * .42) + ' ' + n1(-r * .86) + ' Q 0 ' + n1(-r * 1.14) + ' ' + n1(r * .42) + ' ' + n1(-r * .86) + ' Z" fill="' + fill + '" stroke="' + K.leafD + '" stroke-width=".7"/>' +
    '<path d="M0 0 V' + n1(-r * .9) + ' M0 ' + n1(-r * .3) + ' L' + n1(-r * .25) + ' ' + n1(-r * .62) + ' M0 ' + n1(-r * .3) + ' L' + n1(r * .25) + ' ' + n1(-r * .62) + '" stroke="' + K.leafD + '" stroke-width=".6" fill="none"/>' +
    '</g>';
}

/* the sal tree bending over the shrine */
function shrineTree(){
  let s = '';
  /* two trunks */
  s += '<path d="M292 372 Q284 300 296 236 Q312 190 344 162" fill="none" stroke="#6B4A2A" stroke-width="11" stroke-linecap="round"/>';
  s += '<path d="M292 372 Q286 300 298 236" fill="none" stroke="#8A6238" stroke-width="4" stroke-linecap="round" opacity=".6"/>';
  s += '<path d="M606 372 Q614 296 600 232 Q584 190 556 160" fill="none" stroke="#6B4A2A" stroke-width="9" stroke-linecap="round"/>';
  s += '<path d="M326 200 Q410 152 470 144 Q542 146 566 184" fill="none" stroke="#6B4A2A" stroke-width="7" stroke-linecap="round"/>';
  s += '<path d="M340 176 Q400 124 460 116 Q520 118 556 148" fill="none" stroke="#6B4A2A" stroke-width="5" stroke-linecap="round"/>';
  /* the canopy: fans and rounded clusters */
  const fans = [[330, 178, -38, 48], [372, 154, -20, 54], [420, 140, -6, 56], [468, 138, 8, 56], [512, 148, 22, 54],
                [554, 168, 38, 48], [298, 196, -60, 42], [586, 194, 60, 42], [400, 122, -14, 42], [500, 122, 16, 42]];
  fans.forEach(f => { s += fanLeaf(f[0], f[1], f[2], f[3], K.leaf); });
  fans.forEach(f => { s += fanLeaf(f[0] + 6, f[1] + 10, f[2] + 8, f[3] * .82, K.leafD); });
  s += '<ellipse cx="342" cy="190" rx="34" ry="20" fill="' + K.leafD + '" opacity=".92"/>';
  s += '<ellipse cx="574" cy="196" rx="30" ry="18" fill="' + K.leafD + '" opacity=".92"/>';
  s += '<ellipse cx="448" cy="176" rx="64" ry="22" fill="' + K.leafD + '" opacity=".85"/>';
  /* fruit and blossom dots */
  for (let i = 0; i < 22; i++){
    const x = n1(rr(306, 594)), y = n1(rr(146, 200));
    s += '<circle cx="' + x + '" cy="' + y + '" r="2.5" fill="' + (i % 4 === 0 ? K.yel : K.leafL) + '" opacity=".9"/>';
  }
  return s;
}

/* ---------------- Saraswati ---------------- */
function saraswati(){
  const B = K.body, SH = K.bodySh, G = K.gold, GD = K.goldD, INK = '#5A3E22';
  let s = '';
  /* the double lotus seat */
  s += '<ellipse cx="0" cy="9" rx="74" ry="11" fill="' + K.sandE + '" opacity=".55"/>';
  for (let k = -4; k <= 4; k++){
    const cx = k * 15.5;
    s += '<path d="M' + n1(cx - 9) + ' 12 Q' + n1(cx) + ' 26 ' + n1(cx + 9) + ' 12 Z" fill="#EBD9C6" stroke="' + GD + '" stroke-width=".6"/>';
  }
  s += '<ellipse cx="0" cy="10" rx="62" ry="10" fill="#EBD9C6"/>';
  for (let k = -3; k <= 3; k++){
    const cx = k * 15.5;
    s += '<path d="M' + n1(cx - 8) + ' 8 Q' + n1(cx) + ' -5 ' + n1(cx + 8) + ' 8 Z" fill="#F7EBDC" stroke="' + GD + '" stroke-width=".6"/>';
  }
  s += '<ellipse cx="0" cy="4" rx="46" ry="7" fill="#FBF3E7"/>';
  /* halo */
  s += '<circle cx="0" cy="-90" r="35" fill="' + G + '" opacity=".15"/>';
  s += '<circle cx="0" cy="-90" r="35" fill="none" stroke="' + G + '" stroke-width="1.7" opacity=".75"/>';
  for (let i = 0; i < 16; i++){
    const a = i * Math.PI / 8, r1 = 38, r2 = i % 2 ? 44 : 47;
    s += '<path d="M' + n1(Math.cos(a) * r1) + ' ' + n1(-90 + Math.sin(a) * r1) + ' L' + n1(Math.cos(a) * r2) + ' ' + n1(-90 + Math.sin(a) * r2) + '" stroke="' + G + '" stroke-width="1.4" opacity=".7" stroke-linecap="round"/>';
  }
  /* crown and hair */
  s += '<path d="M-10 -101 L-7 -113 L0 -120 L7 -113 L10 -101 Z" fill="' + G + '" stroke="' + GD + '" stroke-width=".8"/>';
  s += '<circle cx="-4.6" cy="-110" r="1.6" fill="' + K.red + '"/><circle cx="4.6" cy="-110" r="1.6" fill="' + K.red + '"/><circle cx="0" cy="-122" r="2.6" fill="' + G + '"/>';
  s += '<path d="M-13.5 -91 Q-16 -106 0 -107 Q16 -106 13.5 -91 Q8 -100 0 -100 Q-8 -100 -13.5 -91 Z" fill="#3A2A1C"/>';
  /* head */
  s += '<ellipse cx="0" cy="-88" rx="12.6" ry="15.6" fill="' + B + '" stroke="' + SH + '" stroke-width=".8"/>';
  /* face, calm as the Mathura reliefs: long brows, half-lowered eyes, a still mouth */
  s += '<path d="M-8.6 -93.8 Q-5 -96.4 -1 -93.8 M1 -93.8 Q5 -96.4 8.6 -93.8" stroke="' + INK + '" stroke-width=".55" fill="none" stroke-linecap="round"/>';
  s += '<path d="M-7.2 -90.6 Q-4.4 -88 -1.8 -90.4 M1.8 -90.4 Q4.4 -88 7.2 -90.6" stroke="' + INK + '" stroke-width=".85" fill="none" stroke-linecap="round"/>';
  s += '<circle cx="-4.6" cy="-89.7" r=".7" fill="' + INK + '"/><circle cx="4.6" cy="-89.7" r=".7" fill="' + INK + '"/>';
  s += '<path d="M0 -89 L0 -83.4" stroke="' + SH + '" stroke-width=".6"/>';
  s += '<path d="M-2.6 -79.2 Q0 -77.9 2.6 -79.2" stroke="#A2573F" stroke-width=".9" fill="none" stroke-linecap="round"/>';
  s += '<circle cx="-12.8" cy="-84" r="2.4" fill="' + G + '" stroke="' + GD + '" stroke-width=".5"/>';
  s += '<circle cx="12.8" cy="-84" r="2.4" fill="' + G + '" stroke="' + GD + '" stroke-width=".5"/>';
  /* neck and torso */
  s += '<rect x="-4.6" y="-74.5" width="9.2" height="7" fill="' + B + '"/>';
  s += '<path d="M-19.5 -63 Q-22.5 -42 -15 -29 L15 -29 Q22.5 -42 19.5 -63 Q10 -69.5 0 -69.5 Q-10 -69.5 -19.5 -63 Z" fill="' + B + '" stroke="' + SH + '" stroke-width=".9"/>';
  /* sash and necklaces */
  s += '<path d="M-14.5 -65 Q0 -51 14.5 -34" stroke="' + G + '" stroke-width="2" fill="none" opacity=".92"/>';
  s += '<path d="M-9 -66 Q0 -58 9 -66" stroke="' + G + '" stroke-width="1.7" fill="none"/>';
  s += '<path d="M-6 -63.5 Q0 -58 6 -63.5" stroke="' + GD + '" stroke-width="1" fill="none"/>';
  /* crossed legs */
  s += '<path d="M-46 -2 Q-42 -22 -14 -23 L14 -23 Q42 -22 46 -2 Q30 7 0 7 Q-30 7 -46 -2 Z" fill="' + B + '" stroke="' + SH + '" stroke-width=".9"/>';
  s += '<path d="M-34 -9 Q-10 -1 10 -12 M34 -9 Q10 -1 -10 -12" fill="none" stroke="' + SH + '" stroke-width=".9"/>';
  /* the veena across her lap */
  s += '<ellipse cx="-13" cy="-15" rx="17" ry="20" fill="#C98B47" stroke="' + K.line + '" stroke-width=".9"/>';
  s += '<circle cx="-13" cy="-15" r="7" fill="none" stroke="' + GD + '" stroke-width=".8"/>';
  s += '<path d="M-2 -27 L43 -67" stroke="#B3763A" stroke-width="5.6" stroke-linecap="round"/>';
  s += '<path d="M-2 -27 L43 -67" stroke="' + GD + '" stroke-width="1" opacity=".7"/>';
  s += '<circle cx="46" cy="-70" r="5.6" fill="#C98B47" stroke="' + K.line + '" stroke-width=".8"/>';
  s += '<path d="M46 -70 q4 -4 6 0" fill="none" stroke="' + K.line + '" stroke-width=".8"/>';
  for (let i = 1; i < 8; i++){ const t = i / 8; const x = -2 + 45 * t, y = -27 - 40 * t; s += '<path d="M' + n1(x - 2.6) + ' ' + n1(y - 1.6) + ' L' + n1(x + 2.6) + ' ' + n1(y + 1.6) + '" stroke="' + GD + '" stroke-width=".7" opacity=".8"/>'; }
  /* her arms: the left rests on the gourd, the right holds the neck */
  s += '<path d="M-17.5 -60 Q-27 -54 -25 -42" stroke="' + SH + '" stroke-width="10.4" fill="none" stroke-linecap="round"/>';
  s += '<path d="M-17.5 -60 Q-27 -54 -25 -42" stroke="' + B + '" stroke-width="8.2" fill="none" stroke-linecap="round"/>';
  s += '<path d="M17.5 -60 Q29 -58 26.5 -50" stroke="' + SH + '" stroke-width="10.4" fill="none" stroke-linecap="round"/>';
  s += '<path d="M17.5 -60 Q29 -58 26.5 -50" stroke="' + B + '" stroke-width="8.2" fill="none" stroke-linecap="round"/>';
  s += '<circle cx="-24.6" cy="-40.6" r="4.8" fill="' + B + '" stroke="' + SH + '" stroke-width=".8"/>';
  s += '<circle cx="26.2" cy="-49.6" r="4.6" fill="' + B + '" stroke="' + SH + '" stroke-width=".8"/>';
  /* bangles */
  s += '<circle cx="-23.2" cy="-48" r="5.2" fill="none" stroke="' + G + '" stroke-width="1.6"/>';
  s += '<circle cx="22.6" cy="-56.4" r="5" fill="none" stroke="' + G + '" stroke-width="1.6"/>';
  return s;
}

/* the pustaka: a palm-leaf book on a small lotus */
function pustaka(x, y){
  return '<g transform="translate(' + x + ' ' + y + ')">' +
    '<ellipse cx="0" cy="6" rx="24" ry="5" fill="' + K.leafD + '" opacity=".9"/>' +
    '<path d="M-14 4 Q-8 -2 0 2 Q8 -2 14 4 Q8 8 0 5 Q-8 8 -14 4 Z" fill="#F7EBDC" stroke="' + K.goldD + '" stroke-width=".6"/>' +
    '<rect x="-17" y="-7" width="34" height="5" rx="2.4" fill="#D9B25C" stroke="' + K.line + '" stroke-width=".7"/>' +
    '<rect x="-17" y="-13" width="34" height="5" rx="2.4" fill="#E6C472" stroke="' + K.line + '" stroke-width=".7"/>' +
    '<path d="M-10 -12 V-8 M0 -13 V-8 M10 -12 V-8" stroke="' + K.red + '" stroke-width="1.3"/>' +
    '<path d="M14 -13 V-3" stroke="' + K.goldD + '" stroke-width="1.2"/>' +
    '</g>';
}

/* ---------------- the bazaar along the near bank ---------------- */
function shopAwning(x, y, w, c1, c2){
  let s = '<g>';
  const d = 'M' + x + ' ' + y + ' L' + (x + w) + ' ' + y + ' L' + n1(x + w + 10) + ' ' + (y + 12) + ' L' + n1(x - 10) + ' ' + (y + 12) + ' Z';
  s += '<path d="' + d + '" fill="' + c1 + '" stroke="' + K.line + '" stroke-width=".8"/>';
  for (let k = 1; k < 6; k++){
    const fx = x + w * k / 6;
    s += '<path d="M' + n1(fx) + ' ' + y + ' L' + n1(fx + (k - 3) * 1.4 + (k < 3 ? -1 : 1)) + ' ' + (y + 12) + '" stroke="' + c2 + '" stroke-width="3.4" opacity=".9"/>';
  }
  s += '<path d="M' + n1(x - 10) + ' ' + (y + 12) + ' H ' + n1(x + w + 10) + '" stroke="' + K.line + '" stroke-width="1.4"/>';
  s += '</g>';
  return s;
}

function nearHouse(x, base, w, h, kind){
  const top = base - h;
  const roofH = Math.min(34, w * .34);
  let s = '<g>';
  /* wall */
  s += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="url(#wBrick)" stroke="' + K.line + '" stroke-width="1.4"/>';
  /* roof */
  if (kind === 'hall'){
    s += '<path d="M' + (x - 5) + ' ' + top + ' Q' + n1(x + w / 2) + ' ' + n1(top - roofH * 2.1) + ' ' + (x + w + 5) + ' ' + top + ' Z" fill="' + K.roof + '" stroke="' + K.line + '" stroke-width="1.4"/>';
    for (let k = 1; k < 7; k++){
      const rx = x + w * k / 7, ry = top - roofH * Math.sin(k / 7 * Math.PI) * 1.5;
      s += '<path d="M' + n1(rx) + ' ' + top + ' L' + n1(rx) + ' ' + n1(ry) + '" stroke="' + K.roofD + '" stroke-width="1.4"/>';
    }
  } else if (kind === 'thatch'){
    s += '<path d="M' + (x - 8) + ' ' + top + ' L' + (x + w * .5) + ' ' + n1(top - roofH * 1.3) + ' L' + (x + w + 8) + ' ' + top + ' Z" fill="' + K.thatch + '" stroke="' + K.line + '" stroke-width="1.4"/>';
    for (let k = 1; k < 9; k++){
      const fx = x - 8 + (w + 16) * k / 9;
      s += '<path d="M' + n1(fx) + ' ' + n1(top - 2) + ' L' + n1(x + w * .5 + (k - 4.5) * 1.6) + ' ' + n1(top - roofH * 1.25) + '" stroke="' + K.roofD + '" stroke-width="1" opacity=".7"/>';
    }
  } else {
    /* flat roof with a parapet and a vedika rail */
    s += '<rect x="' + (x - 5) + '" y="' + (top - 6) + '" width="' + (w + 10) + '" height="7" fill="' + K.sandE + '" stroke="' + K.line + '" stroke-width="1"/>';
    s += vedika(x + 2, top - 16, w - 4, 10);
  }
  /* upper floor: balcony and windows */
  const by = top + h * .34;
  s += '<rect x="' + (x - 4) + '" y="' + n1(by) + '" width="' + (w + 8) + '" height="5" fill="' + K.roofD + '"/>';
  s += vedika(x - 2, by - 11, w + 4, 11);
  s += chaitya(x + w * .14, by - 12, w * .22, 18);
  s += chaitya(x + w * .62, by - 12, w * .22, 18);
  /* the open shop front at street level */
  s += '<rect x="' + (x + w * .12) + '" y="' + (base - 46) + '" width="' + (w * .76) + '" height="46" fill="' + K.dark + '" opacity=".82"/>';
  s += '<path d="M' + n1(x + w * .12) + ' ' + (base - 46) + ' Q' + n1(x + w * .5) + ' ' + (base - 60) + ' ' + n1(x + w * .88) + ' ' + (base - 46) + '" fill="' + K.roofD + '"/>';
  /* timber posts */
  s += '<rect x="' + (x + w * .1) + '" y="' + (base - 48) + '" width="5" height="48" fill="' + K.roofD + '"/>';
  s += '<rect x="' + (x + w * .9 - 5) + '" y="' + (base - 48) + '" width="5" height="48" fill="' + K.roofD + '"/>';
  s += '</g>';
  return s;
}

function midMarkup(){
  let s = '';
  /* the shrine terrace and its plinth */
  s += '<rect x="330" y="340" width="220" height="32" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += vedika(338, 350, 172, 12);
  s += '<rect x="510" y="340" width="40" height="10" fill="' + K.sandD + '"/><rect x="520" y="350" width="30" height="10" fill="' + K.sand + '"/><rect x="530" y="360" width="20" height="12" fill="' + K.sandD + '"/>';
  /* the tree bending over the shrine */
  s += shrineTree();
  /* Saraswati, the veena, the book */
  s += '<g transform="translate(440 340) scale(1.22)">' + saraswati() + '</g>';
  s += pustaka(540, 332);
  /* the shrine lamp stand */
  s += '<rect x="341" y="298" width="4" height="42" fill="' + K.roofD + '"/>';
  s += '<path d="M332 298 L354 298 L350 305 L336 305 Z" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width=".7"/>';
  /* a low embankment along the water */
  s += '<rect x="-80" y="' + RIV + '" width="1760" height="12" fill="' + K.sandD + '"/>';
  s += '<rect x="-80" y="' + (RIV + 10) + '" width="1760" height="3" fill="' + K.sandE + '" opacity=".8"/>';

  /* the bazaar row */
  s += nearHouse(760, 372, 106, 112, 'hall');
  s += nearHouse(868, 372, 94, 92, 'thatch');
  s += nearHouse(964, 372, 114, 124, 'balcony');
  s += nearHouse(1080, 372, 84, 104, 'hall');
  s += nearHouse(1166, 372, 104, 112, 'thatch');
  s += nearHouse(1272, 372, 96, 100, 'balcony');
  s += nearHouse(1370, 372, 118, 118, 'hall');

  /* awnings in the painted colours of a relief */
  s += shopAwning(776, 342, 74, K.red, K.yel);
  s += shopAwning(980, 336, 84, K.grn, K.wht);
  s += shopAwning(1182, 342, 74, K.blu, K.yel);
  s += shopAwning(1286, 338, 68, K.red, K.wht);
  s += shopAwning(1384, 340, 88, K.grn, K.yel);

  /* wares on the counters: pots, cloth, spices */
  const goods = [
    [790, 344, 'pot'], [812, 344, 'pot'], [836, 344, 'cloth'], [996, 342, 'spice'], [1016, 342, 'spice'],
    [1040, 342, 'cloth'], [1196, 344, 'pot'], [1218, 344, 'pot'], [1298, 342, 'cloth'], [1318, 342, 'spice'],
    [1400, 346, 'pot'], [1422, 346, 'cloth'], [1446, 346, 'spice']
  ];
  goods.forEach(g => {
    const x = g[0], y = g[1];
    if (g[2] === 'pot') s += '<ellipse cx="' + x + '" cy="' + (y - 4) + '" rx="6.5" ry="7.5" fill="#B86B44" stroke="' + K.line + '" stroke-width=".6"/><rect x="' + (x - 3) + '" y="' + (y - 13) + '" width="6" height="3" fill="#9B5537"/>';
    else if (g[2] === 'spice') s += '<path d="M' + (x - 7) + ' ' + y + ' L' + x + ' ' + (y - 11) + ' L' + (x + 7) + ' ' + y + ' Z" fill="' + (x % 3 ? K.yel : K.red) + '" stroke="' + K.line + '" stroke-width=".6"/>';
    else s += '<rect x="' + (x - 7) + '" y="' + (y - 8) + '" width="14" height="8" rx="3" fill="' + (x % 2 ? K.grn : K.blu) + '" stroke="' + K.line + '" stroke-width=".6"/><rect x="' + (x - 7) + '" y="' + (y - 12) + '" width="14" height="5" rx="2.5" fill="' + K.wht + '" stroke="' + K.line + '" stroke-width=".6"/>';
  });

  /* the vendors behind their counters, the weaver and the potter */
  s += '<g id="gVendors">';
  s += '<g transform="translate(806 356)">' + personSvg({ h: 44, body: '#5E3F24', hi: '#C2925F' }) + '</g>';
  s += '<g transform="translate(1006 356)">' + personSvg({ h: 44, fem: true, body: '#5E3F24', hi: '#D6A874' }) + '</g>';
  s += '<g transform="translate(1206 356)">' + personSvg({ h: 44, body: '#5E3F24', hi: '#B88755' }) + '</g>';
  s += '<g transform="translate(1306 356)">' + personSvg({ h: 44, fem: true, body: '#5E3F24', hi: '#D6A874' }) + '</g>';
  s += '<g transform="translate(1416 356)">' + personSvg({ h: 44, body: '#5E3F24', hi: '#C2925F' }) + '</g>';
  /* the potter at his wheel, with pots drying beside him */
  s += '<g transform="translate(922 362)">' + personSvg({ h: 42, opt: 1, body: '#5E3F24', hi: '#C2925F', h2: 1 }) + '</g>';
  s += '<ellipse cx="906" cy="358" rx="9" ry="4" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width=".7"/>';
  s += '<ellipse cx="906" cy="354" rx="5" ry="5" fill="#B86B44"/>';
  s += '<ellipse cx="896" cy="356" rx="5" ry="6" fill="#B86B44"/><ellipse cx="886" cy="359" rx="4" ry="4.5" fill="#C5754C"/>';
  s += '</g>';
  return s;
}

/* ---------------- the street and its people ---------------- */
function streetMarkup(){
  let s = '';
  /* the paved street along the bank */
  s += '<rect x="-80" y="372" width="1760" height="160" fill="#C79B62"/>';
  s += '<rect x="-80" y="372" width="1760" height="94" fill="#D2A873"/>';
  for (let i = 0; i < 26; i++){
    const x = n1(rr(-40, 1600)), y = n1(rr(378, 458));
    s += '<path d="M' + x + ' ' + y + ' h ' + Math.round(rr(16, 46)) + '" stroke="#9C7446" stroke-width="1" opacity="' + rr(.25, .5).toFixed(2) + '"/>';
  }
  s += '<path d="M-80 466 H 1680" stroke="#8A6238" stroke-width="2" opacity=".7"/>';
  s += '<rect x="-80" y="466" width="1760" height="70" fill="#B98C58"/>';
  s += '<rect x="-80" y="500" width="1760" height="24" fill="#A67A4A"/>';

  /* the open ground before the shrine: a tree, a little altar, a well */
  s += '<g>' + smallTree(96, 452, 2.6, K.leafD, K.leaf) + smallTree(150, 456, 1.8, K.leafD, K.leafL) + '</g>';
  s += '<ellipse cx="96" cy="454" rx="46" ry="8" fill="' + K.shadow + '" opacity=".22"/>';
  s += '<rect x="212" y="436" width="46" height="16" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1"/>';
  s += '<path d="M220 436 Q235 408 250 436 Z" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1"/>';
  s += '<rect x="231" y="414" width="8" height="24" fill="' + K.sandE + '"/>';
  s += '<circle cx="235" cy="442" r="3" fill="' + K.red + '"/>';
  /* the well: a brick ring with two posts and a beam */
  s += '<g transform="translate(330 452)">' +
       '<ellipse cx="0" cy="4" rx="30" ry="9" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1"/>' +
       '<ellipse cx="0" cy="-4" rx="30" ry="10" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1"/>' +
       '<ellipse cx="0" cy="-5" rx="21" ry="6.4" fill="' + K.dark + '"/>' +
       '<rect x="-24" y="-40" width="4.6" height="36" fill="' + K.roofD + '"/><rect x="20" y="-40" width="4.6" height="36" fill="' + K.roofD + '"/>' +
       '<rect x="-30" y="-46" width="60" height="6" fill="' + K.roof + '" stroke="' + K.line + '" stroke-width=".8"/>' +
       '<path d="M0 -40 V-16" stroke="' + K.line + '" stroke-width="1.4"/>' +
       '<path d="M-6 -14 L6 -14 L4 -8 L-4 -8 Z" fill="#B86B44" stroke="' + K.line + '" stroke-width=".7"/>' +
       '</g>';
  /* a cow resting on the stones, and baskets by the stalls */
  s += '<g transform="translate(596 464)">' +
       '<ellipse cx="0" cy="2" rx="30" ry="5" fill="' + K.shadow + '" opacity=".22"/>' +
       '<ellipse cx="0" cy="-8" rx="26" ry="11" fill="#E4D6BC" stroke="' + K.line + '" stroke-width=".9"/>' +
       '<path d="M20 -10 Q34 -18 36 -10 Q34 -2 22 -4 Z" fill="#E4D6BC" stroke="' + K.line + '" stroke-width=".9"/>' +
       '<path d="M30 -16 Q32 -24 38 -26 M32 -16 Q38 -22 44 -20" fill="none" stroke="' + K.sandE + '" stroke-width="1.8" stroke-linecap="round"/>' +
       '<path d="M-24 -6 Q-32 -8 -30 -2" fill="none" stroke="' + K.line + '" stroke-width="1.6"/>' +
       '</g>';
  s += '<ellipse cx="1150" cy="446" rx="12" ry="6" fill="#C9925A" stroke="' + K.line + '" stroke-width=".7"/><ellipse cx="1172" cy="448" rx="10" ry="5" fill="#B86B44" stroke="' + K.line + '" stroke-width=".7"/>';
  s += '<ellipse cx="868" cy="428" rx="10" ry="5" fill="#C9925A" stroke="' + K.line + '" stroke-width=".7"/>';

  /* walkers come and go with the crowd; more of them as the day fills */
  s += walker(760, 1240, 466, 54, 26, 0.05, 0.08, { body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(1300, 900, 458, 50, 31, 0.42, 0.18, { role: 'woman', body: '#4A2F18', hi: '#A8643A', hi2: '#C98A52' });
  s += walker(700, 1100, 482, 58, 22, 0.70, 0.26, { body: '#4A2F18', hi: '#8E5A2E', hi2: '#A86C3A' });
  s += walker(1480, 1000, 472, 52, 28, 0.18, 0.36, { role: 'bearer', body: '#4A2F18', hi: '#A8643A', hi2: '#C98A52' });
  s += walker(860, 1400, 452, 48, 34, 0.55, 0.44, { body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(1240, 720, 488, 60, 24, 0.88, 0.52, { body: '#4A2F18', hi: '#8E5A2E', hi2: '#A86C3A' });
  s += walker(900, 1340, 450, 46, 36, 0.33, 0.60, { role: 'woman', body: '#4A2F18', hi: '#B06B3C', hi2: '#D0955C' });
  s += walker(1380, 820, 476, 54, 27, 0.62, 0.68, { body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(740, 1180, 462, 50, 30, 0.12, 0.76, { role: 'bearer', body: '#4A2F18', hi: '#A8643A', hi2: '#C98A52' });
  s += walker(1120, 1480, 486, 58, 25, 0.95, 0.82, { role: 'woman', body: '#4A2F18', hi: '#B06B3C', hi2: '#D0955C' });
  s += walker(420, 820, 472, 52, 29, 0.25, 0.54, { body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(800, 1280, 492, 60, 23, 0.47, 0.74, { role: 'woman', body: '#4A2F18', hi: '#A8643A', hi2: '#C98A52' });
  s += walker(1460, 1060, 448, 44, 33, 0.81, 0.88, { body: '#4A2F18', hi: '#8E5A2E', hi2: '#A86C3A' });
  s += walker(360, 700, 486, 56, 28, 0.60, 0.40, { body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  /* a child running along with the crowd */
  s += walker(980, 1500, 474, 34, 18, 0.22, 0.92, { role: 'child', body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(1180, 640, 480, 36, 19, 0.66, 0.96, { role: 'child', body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });

  /* a market-goer resting under a chatra, and a woman with a water pot */
  s += walker(620, 1080, 458, 50, 40, 0.20, 0.30, { role: 'woman', body: '#4A2F18', hi: '#B06B3C', hi2: '#D0955C' });
  /* a second rank of walkers, smaller and nearer the shop fronts */
  s += walker(820, 1180, 440, 40, 30, 0.15, 0.30, { body: '#4A2F18', hi: '#8E5A2E', hi2: '#A86C3A' });
  s += walker(1260, 900, 436, 38, 34, 0.50, 0.50, { role: 'woman', body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });
  s += walker(760, 1060, 444, 42, 26, 0.80, 0.70, { body: '#4A2F18', hi: '#8E5A2E', hi2: '#A86C3A' });
  s += walker(1400, 1100, 438, 38, 36, 0.35, 0.90, { role: 'bearer', body: '#4A2F18', hi: '#9C6234', hi2: '#B57A45' });

  /* the musicians who gather at dusk */
  s += '<g id="gMusicians" opacity="0">' +
       drummer(852, 452, .95, '#C2925F') + drummer(890, 458, .95, '#D6A874') + drummer(928, 452, .9, '#B88755') +
       '<g transform="translate(972 458)">' + personSvg({ h: 30, fem: true, body: '#5E3F24', hi: '#D6A874' }) + '</g>' +
       '</g>';

  /* the watchman with his staff and lantern */
  s += '<g id="gWatchman" opacity="0" transform="translate(706 478)">' +
       '<g transform="scale(1.12)">' + personInner({ body: '#4E3520', hi: '#A67E52' }) + '</g>' +
       '<path d="M13 -40 L15 -2" stroke="#4E3520" stroke-width="2.6" stroke-linecap="round"/>' +
       '<path d="M-9 -22 L-22 -42" stroke="#4E3520" stroke-width="2.4" stroke-linecap="round"/>' +
       '<circle cx="-24" cy="-44" r="16" fill="url(#wHalo)" opacity=".9"/>' +
       '<circle cx="-24" cy="-44" r="4.4" fill="' + K.lamp + '" stroke="' + K.goldD + '" stroke-width=".8"/>' +
       '<path d="M-24 -50 q -3 -4 0 -6 q 3 2 0 6" fill="#FFD27A"/>' +
       '</g>';

  /* the elephant that comes through at midday, and the bullock cart of the morning */
  s += elephantMarkup();
  s += cartMarkup();

  /* birds: small carved chevrons that cross the sky by day */
  let birds = '';
  for (let i = 0; i < 7; i++){
    birds += '<path class="bird" data-x="' + Math.round(rr(340, 1300)) + '" data-y="' + n1(rr(118, 196)) + '" data-sp="' + n1(rr(10, 22)) + '" data-ph="' + rr(0, 1).toFixed(2) + '" d="M-6 0 Q-3 -4.4 0 0 Q3 -4.4 6 0" fill="none" stroke="' + K.dark + '" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>';
  }
  s += '<g id="gBirds">' + birds + '</g>';
  return s;
}

/* ---------------- the torana, the carved gateway ---------------- */

/* a spiral volute, the scrolled end of an architrave */
function volute(cx, cy, r, dir){
  let s = '<g transform="translate(' + cx + ' ' + cy + ') scale(' + dir + ' 1)">';
  s += '<circle r="' + r + '" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1.3"/>';
  s += '<path d="M0 0 m ' + n1(r * .12) + ' 0 a ' + n1(r * .12) + ' ' + n1(r * .12) + ' 0 1 1 ' + n1(-r * .24) + ' 0 a ' + n1(r * .24) + ' ' + n1(r * .24) + ' 0 1 1 ' + n1(r * .48) + ' 0 a ' + n1(r * .36) + ' ' + n1(r * .36) + ' 0 1 1 ' + n1(-r * .72) + ' 0 a ' + n1(r * .48) + ' ' + n1(r * .48) + ' 0 1 1 ' + n1(-r * .96) + ' 0" fill="none" stroke="' + K.line + '" stroke-width="1.4" opacity=".75"/>';
  s += '<circle r="' + n1(r * .24) + '" fill="' + K.gold + '" stroke="' + K.line + '" stroke-width=".8"/>';
  s += '</g>';
  return s;
}

/* a lotus rosette, set along a beam or a pillar */
function rosette(cx, cy, r){
  let s = '<g transform="translate(' + cx + ' ' + cy + ')">';
  s += '<circle r="' + r + '" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1"/>';
  for (let i = 0; i < 8; i++){
    const a = i * Math.PI / 4;
    s += '<ellipse cx="' + n1(Math.cos(a) * r * .58) + '" cy="' + n1(Math.sin(a) * r * .58) + '" rx="' + n1(r * .3) + '" ry="' + n1(r * .18) + '" transform="rotate(' + (a * 180 / Math.PI) + ' ' + n1(Math.cos(a) * r * .58) + ' ' + n1(Math.sin(a) * r * .58) + ')" fill="' + K.sandL + '" stroke="' + K.line + '" stroke-width=".5"/>';
  }
  s += '<circle r="' + n1(r * .26) + '" fill="' + K.gold + '" stroke="' + K.line + '" stroke-width=".6"/>';
  s += '</g>';
  return s;
}

/* one pillar of the gateway; drawn from x0 to the right, shaft centred at x0+52 */
function gatePillar(x0, scale){
  const cx = x0 + 52 * scale;
  let s = '<g>';
  /* plinth */
  s += '<rect x="' + (x0 - 40) + '" y="' + (468) + '" width="' + (184 * scale) + '" height="70" fill="' + K.sandE + '" stroke="' + K.line + '" stroke-width="1.4"/>';
  s += '<rect x="' + (x0 - 22) + '" y="' + (452) + '" width="' + (148 * scale) + '" height="18" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  /* shaft */
  s += '<rect x="' + (x0 + 14 * scale) + '" y="110" width="' + (76 * scale) + '" height="344" fill="url(#wFlute)" stroke="' + K.line + '" stroke-width="1.4"/>';
  /* carved bands */
  [400, 318, 236, 156].forEach(y => {
    s += '<rect x="' + (x0 + 10 * scale) + '" y="' + y + '" width="' + (84 * scale) + '" height="9" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1"/>';
    s += '<path d="M' + n1(x0 + 14 * scale) + ' ' + (y + 4.5) + ' H ' + n1(x0 + 90 * scale) + '" stroke="' + K.gold + '" stroke-width="1.4" opacity=".8"/>';
  });
  s += rosette(cx, 360, 17) + rosette(cx, 278, 13) + rosette(cx, 198, 17);
  /* capital: inverted lotus, abacus, volutes */
  s += '<path d="M' + (x0 + 4 * scale) + ' 110 Q' + (x0 + 14 * scale) + ' 84 ' + n1(cx) + ' 76 Q' + (x0 + 90 * scale) + ' 84 ' + (x0 + 100 * scale) + ' 110 Z" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1.3"/>';
  for (let i = 0; i < 5; i++){
    const fx = x0 + (22 + i * 15) * scale;
    s += '<path d="M' + n1(fx) + ' 106 Q' + n1(fx + 3 * scale) + ' 92 ' + n1(fx + 6 * scale) + ' 86" fill="none" stroke="' + K.line + '" stroke-width="1" opacity=".6"/>';
  }
  s += '<rect x="' + (x0 + 2 * scale) + '" y="' + (64) + '" width="' + (100 * scale) + '" height="13" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1.2"/>';
  s += volute(x0 + 8 * scale, 52, 17, 1) + volute(x0 + 96 * scale, 52, 17, -1);
  s += '</g>';
  return s;
}

/* the three architraves across the top, with their carvings */
function gateBeams(){
  let s = '';
  const beams = [[-34, 14], [10, 40], [56, 38]];
  beams.forEach((b, bi) => {
    const y = b[0], h = b[1], mid = y + h / 2;
    s += '<rect x="-70" y="' + y + '" width="1740" height="' + h + '" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1.6"/>';
    s += '<rect x="-70" y="' + (y + 2) + '" width="1740" height="3" fill="' + K.sandL + '" opacity=".55"/>';
    s += '<rect x="-70" y="' + (y + h - 5) + '" width="1740" height="5" fill="' + K.sandE + '" opacity=".75"/>';
    /* a carved course along the face of each beam */
    for (let x = 30; x < 1600; x += 86){
      if (bi === 1 && x > 740 && x < 860) continue;
      s += rosette(x + (bi % 2) * 43, mid, Math.min(11, h * .3));
    }
    if (h >= 30){
      s += '<path d="M-70 ' + (mid + 2) + ' H 1670" stroke="' + K.gold + '" stroke-width="1.2" opacity=".5"/>';
    }
  });
  /* the central medallion, a great lotus boss */
  s += '<circle cx="800" cy="30" r="30" fill="' + K.sand + '" stroke="' + K.line + '" stroke-width="1.6"/>';
  s += rosette(800, 30, 24);
  s += '<circle cx="800" cy="30" r="30" fill="none" stroke="' + K.gold + '" stroke-width="1.6" opacity=".8"/>';
  /* the scrolled inner ends of the beams */
  s += volute(226, 66, 24, 1) + volute(226, 20, 20, 1) + volute(226, -14, 16, 1);
  s += volute(1374, 66, 24, -1) + volute(1374, 20, 20, -1) + volute(1374, -14, 16, -1);
  return s;
}

function gateNarrow(){
  /* slimmer gateposts, shown only when the view is cropped to the centre (phones) */
  let s = '<g id="wGateNarrow" display="none">';
  [[300, 1], [1124, -1]].forEach(p => {
    const x0 = p[0], dir = p[1];
    const t = (v) => dir === 1 ? x0 + v : x0 + 56 - v;
    s += '<rect x="' + Math.min(t(0), t(56)) + '" y="96" width="56" height="470" fill="url(#wFlute)" stroke="' + K.line + '" stroke-width="1.4"/>';
    [300, 220, 150].forEach(y => {
      s += '<rect x="' + Math.min(t(-4), t(60)) + '" y="' + y + '" width="64" height="8" fill="' + K.sandD + '" stroke="' + K.line + '" stroke-width="1"/>';
    });
    s += rosette(x0 + 28, 260, 12) + rosette(x0 + 28, 186, 10);
  });
  s += '</g>';
  return s;
}

function gateMarkup(){
  let s = '<g>';
  /* the two great pillars */
  s += gatePillar(-64, 1);
  s += '<!-- right pillar -->';
  s += '<g transform="translate(1664 0) scale(-1 1)">' + gatePillar(-64, 1) + '</g>';
  s += gateBeams();
  s += gateNarrow();
  /* a pair of hanging lamps on the pillars (their glow lives in the lamp layer) */
  s += '</g>';
  return s;
}

/* the lamps: oil lamps on balconies and at the shrine, torches in the street */
function lampsMarkup(){
  let s = '<g id="gLamps" opacity="0">';
  const lampAt = (x, y, r) => {
    const rr0 = r || 15;
    return '<g class="lamp">' +
      '<circle cx="' + x + '" cy="' + (y - 4) + '" r="' + rr0 + '" fill="url(#wHalo)" opacity=".9"/>' +
      '<path d="M' + (x - 6) + ' ' + y + ' L' + (x + 6) + ' ' + y + ' L' + (x + 4) + ' ' + (y + 4) + ' L' + (x - 4) + ' ' + (y + 4) + ' Z" fill="' + K.gold + '" stroke="' + K.goldD + '" stroke-width=".7"/>' +
      '<path class="flame" d="M' + x + ' ' + (y - 1) + ' q -3.4 -5 0 -9 q 3.4 4 0 9 Z" fill="#FFE49B"/>' +
      '</g>';
  };
  /* balcony lamps along the bazaar */
  [[790, 330], [846, 330], [985, 322], [1050, 322], [1188, 326], [1246, 326], [1298, 320], [1354, 320], [1388, 324], [1452, 324]].forEach(p => { s += lampAt(p[0], p[1], 17); });
  /* the lamp at Saraswati's shrine */
  s += lampAt(343, 294, 24);
  /* torches in the street */
  s += '<g><rect x="1000" y="404" width="4" height="44" fill="' + K.roofD + '"/>' + lampAt(1002, 404, 20) + '</g>';
  s += '<g><rect x="1240" y="400" width="4" height="48" fill="' + K.roofD + '"/>' + lampAt(1242, 400, 20) + '</g>';
  s += '<g><rect x="1470" y="406" width="4" height="42" fill="' + K.roofD + '"/>' + lampAt(1472, 406, 20) + '</g>';
  /* lamps hanging from the gateway's pillars */
  s += '<g><path d="M44 150 v 22" stroke="' + K.line + '" stroke-width="1.6"/>' + lampAt(44, 182, 24) + '</g>';
  s += '<g><path d="M1556 150 v 22" stroke="' + K.line + '" stroke-width="1.6"/>' + lampAt(1556, 182, 24) + '</g>';
  s += '</g>';
  return s;
}

/* mist hanging over the river before dawn */
function mistMarkup(){
  return '<g id="wMist" opacity="0">' +
    '<ellipse cx="360" cy="322" rx="340" ry="15" fill="url(#wMistG)"/>' +
    '<ellipse cx="760" cy="308" rx="300" ry="12" fill="url(#wMistG)" opacity=".85"/>' +
    '<ellipse cx="1140" cy="318" rx="360" ry="14" fill="url(#wMistG)"/>' +
    '<ellipse cx="640" cy="342" rx="260" ry="11" fill="url(#wMistG)" opacity=".7"/>' +
    '<ellipse cx="1380" cy="336" rx="240" ry="10" fill="url(#wMistG)" opacity=".7"/>' +
    '</g>';
}

/* ---------------- defs ---------------- */
function defs(){
  return '<defs>' +
    '<linearGradient id="wSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="var(--cA)"/><stop offset=".56" stop-color="var(--cB)"/><stop offset=".72" stop-color="var(--cB)"/>' +
    '</linearGradient>' +
    '<linearGradient id="wWater" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + K.waterL + '"/><stop offset=".45" stop-color="' + K.water + '"/><stop offset="1" stop-color="' + K.waterD + '"/>' +
    '</linearGradient>' +
    '<radialGradient id="wHalo">' +
      '<stop offset="0" stop-color="#FFE9B4" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC96A" stop-opacity=".45"/><stop offset="1" stop-color="#FFB347" stop-opacity="0"/>' +
    '</radialGradient>' +
    '<radialGradient id="wMistG">' +
      '<stop offset="0" stop-color="#FFF3DA" stop-opacity=".42"/><stop offset=".5" stop-color="#FFF3DA" stop-opacity=".18"/><stop offset="1" stop-color="#FFF3DA" stop-opacity="0"/>' +
    '</radialGradient>' +
    '<radialGradient id="wVig" cx="50%" cy="46%" r="74%">' +
      '<stop offset=".58" stop-color="#140C06" stop-opacity="0"/><stop offset="1" stop-color="#140C06" stop-opacity=".62"/>' +
    '</radialGradient>' +
    '<radialGradient id="wEdgeTop" cx="50%" cy="0%" r="100%">' +
      '<stop offset="0" stop-color="#0B0703" stop-opacity=".55"/><stop offset=".28" stop-color="#0B0703" stop-opacity="0"/>' +
    '</radialGradient>' +
    '<mask id="wMoonMask"><circle r="23" fill="#fff"/><circle cx="9.5" cy="-4.5" r="19" fill="#000"/></mask>' +
    '<pattern id="wBrick" width="18" height="10" patternUnits="userSpaceOnUse">' +
      '<rect width="18" height="10" fill="' + K.brick + '"/>' +
      '<path d="M0 9.4H18 M0 4.7H18 M6 0V4.7 M15 4.7V9.4" stroke="' + K.brickD + '" stroke-width=".8" opacity=".8"/>' +
    '</pattern>' +
    '<pattern id="wVed" width="15" height="12" patternUnits="userSpaceOnUse">' +
      '<rect width="15" height="12" fill="' + K.sandD + '"/>' +
      '<path d="M0 1.4H15 M0 10.6H15" stroke="' + K.line + '" stroke-width="1.2"/>' +
      '<path d="M7.5 .8V11.2" stroke="' + K.line + '" stroke-width="1.8"/>' +
      '<circle cx="3.6" cy="6" r="1.6" fill="none" stroke="' + K.line + '" stroke-width=".7"/>' +
    '</pattern>' +
    '<pattern id="wPal" width="11" height="18" patternUnits="userSpaceOnUse">' +
      '<path d="M1.6 18 V5 L4.4 1 L7.2 5 V18 Z" fill="#8A5E3A" stroke="' + K.line + '" stroke-width=".7"/>' +
      '<path d="M0 6.4H11" stroke="#5E3F24" stroke-width="1.1"/>' +
    '</pattern>' +
    '<pattern id="wFlute" width="9.5" height="40" patternUnits="userSpaceOnUse">' +
      '<rect width="9.5" height="40" fill="' + K.sandD + '"/>' +
      '<path d="M1 0V40" stroke="' + K.sandL + '" stroke-width="1.4" opacity=".55"/>' +
      '<path d="M6 0V40" stroke="' + K.sandE + '" stroke-width="1.6" opacity=".7"/>' +
    '</pattern>' +
    '</defs>';
}

/* ---------------- the whole view ---------------- */
function markup(){
  return '<svg id="world" viewBox="0 0 1600 520" preserveAspectRatio="xMidYMid slice" role="img" ' +
    'aria-label="A view through a carved gateway into Mauryan Pataliputra on the river Saraswati">' +
    defs() +
    '<g class="wl" data-depth=".04">' + skyMarkup() + '</g>' +
    '<g class="wl" data-depth=".10">' + farMarkup() + '</g>' +
    '<g class="wl" data-depth=".16">' + riverMarkup() + '</g>' +
    '<g class="wl" data-depth=".24">' + midMarkup() + '</g>' +
    '<g class="wl" data-depth=".34">' + streetMarkup() + '</g>' +
    '<g class="wl" data-depth=".52">' + gateMarkup() + '</g>' +
    '<rect id="wTint" x="-90" y="-60" width="1780" height="660" fill="var(--wTint)" opacity="0" style="mix-blend-mode:multiply"/>' +
    '<g class="wl" data-depth=".40">' + lampsMarkup() + '</g>' +
    '<g class="wl" data-depth=".30">' + mistMarkup() + '</g>' +
    '<rect x="-90" y="-60" width="1780" height="660" fill="url(#wVig)" pointer-events="none"/>' +
    '<rect x="-90" y="-60" width="1780" height="660" fill="url(#wEdgeTop)" pointer-events="none"/>' +
    '</svg>';
}

/* ============================================================
   THE LIVING PART
   ============================================================ */
const Wd = {
  host: null, svg: null, ready: false,
  layers: [], walkers: [], rips: [], birds: [], lamps: null,
  stars: null, sun: null, moon: null, glint: null, mist: null,
  bathers: null, vendors: null, musicians: null, watchman: null,
  elephant: null, cart: null, birdsG: null, narrowGate: null, tint: null,
  parallaxX: 0, parallaxY: 0, lastT: -1e9, reduce: false, narrow: null
};

function init(host){
  if (!host || Wd.ready) return;
  host.innerHTML = markup();
  Wd.host = host;
  Wd.svg = host.querySelector('svg');
  const q = s => Wd.svg.querySelector(s);
  Wd.layers = Array.prototype.slice.call(Wd.svg.querySelectorAll('.wl'));
  Wd.walkers = Array.prototype.slice.call(Wd.svg.querySelectorAll('.walk'));
  Wd.rips = Array.prototype.slice.call(Wd.svg.querySelectorAll('.rip'));
  Wd.birds = Array.prototype.slice.call(Wd.svg.querySelectorAll('.bird'));
  Wd.lamps = q('#gLamps'); Wd.stars = q('#wStars'); Wd.sun = q('#wSun'); Wd.moon = q('#wMoon');
  Wd.glint = q('#wGlint'); Wd.mist = q('#wMist');
  Wd.bathers = q('#gBathers'); Wd.vendors = q('#gVendors'); Wd.musicians = q('#gMusicians');
  Wd.watchman = q('#gWatchman'); Wd.elephant = q('.elephant'); Wd.cart = q('.cart');
  Wd.birdsG = q('#gBirds'); Wd.narrowGate = q('#wGateNarrow'); Wd.tint = q('#wTint');
  Wd.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Wd.ready = true;
  setView();
  window.addEventListener('resize', setView, { passive: true });
}

/* the wide view for a desktop band, a cropped centre for a phone */
function setView(){
  if (!Wd.ready) return;
  const narrow = window.innerWidth < 720;
  if (narrow === Wd.narrow) return;
  Wd.narrow = narrow;
  Wd.svg.setAttribute('viewBox', narrow ? '300 0 880 520' : '0 0 1600 520');
  if (Wd.narrowGate) Wd.narrowGate.setAttribute('display', narrow ? 'inline' : 'none');
  /* a phone keeps a modest crowd: only the first walkers, birds and ripples move */
  for (let i = 0; i < Wd.walkers.length; i++) Wd.walkers[i].style.display = (narrow && i >= 9) ? 'none' : '';
  for (let i = 0; i < Wd.birds.length; i++) Wd.birds[i].style.display = (narrow && i >= 4) ? 'none' : '';
  for (let i = 0; i < Wd.rips.length; i++) Wd.rips[i].style.display = (narrow && i >= 14) ? 'none' : '';
}

function applyParallax(){
  if (Wd.reduce) return;
  const px = Wd.parallaxX, py = Wd.parallaxY;
  for (let i = 0; i < Wd.layers.length; i++){
    const el = Wd.layers[i];
    const d = parseFloat(el.getAttribute('data-depth') || '.3');
    el.style.transform = 'translate(' + (-px * d * 26).toFixed(2) + 'px,' + (-py * d * 16).toFixed(2) + 'px)';
  }
}

function cl01(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
function smooth(v){ v = cl01(v); return v * v * (3 - 2 * v); }
function ramp(x, a, c){ return smooth((x - a) / Math.max(1e-6, c - a)); }
function win(x, a, c, d, e){ return Math.min(ramp(x, a, c), 1 - ramp(x, d, e)); }

/* what the city is doing at this point of the sunrise-to-sunrise day */
function weights(frac, b){
  const de = b[4], night = 1 - de;
  const w = {};
  w.bathers = win(frac, -0.02, 0.012, b[1] * 0.7, b[1] + 0.015);
  w.vendors = win(frac, 0.005, b[1] * 0.8, b[4] - night * 0.12, b[5] - night * 0.2);
  /* by day the street fills toward midday; after sunset a few figures linger,
     thinning to one or two in the small hours */
  const nightFolks = 0.30 * (frac >= b[4] ? (1 - ramp(frac, b[6], b[7])) : 0);
  w.crowd = Math.max(win(frac, 0.004, b[1] * 0.95, b[3], b[4] + night * 0.03), nightFolks);
  w.cart = win(frac, b[1] * 0.9, b[2] * 0.92, b[3], b[4]);
  w.elephant = win(frac, b[2], b[2] + 0.03, b[3], b[3] + 0.035);
  w.musicians = win(frac, b[4] - 0.045, b[4] + 0.012, b[5], b[5] + 0.05);
  w.watchman = Math.max(win(frac, b[5] + night * 0.2, b[6], 0.985, 0.9995), 1 - ramp(frac, 0.0, b[1] * 0.2));
  w.birds = win(frac, -0.01, b[1], b[3], b[4]);
  w.lamps = frac >= b[4] ? ramp(frac, b[4] - 0.03, b[4] + 0.02) : (1 - ramp(frac, 0.004, b[1] * 0.42));
  w.stars = frac >= b[4] ? ramp(frac, b[4] - 0.01, b[4] + 0.06) : (1 - ramp(frac, 0.0, b[1] * 0.5));
  w.mist = Math.max(frac > b[7] - 0.06 ? ramp(frac, b[7] - 0.06, b[7] + 0.03) : 0, 1 - ramp(frac, 0.0, b[1] * 0.55));
  return w;
}

function frame(now, frac, b, cyc, t){
  if (!Wd.ready) return;
  const w = weights(frac, b);
  const sec = t / 1000;
  const moving = !Wd.reduce;

  /* --- the orb: the sun by day, the moon by night --- */
  const isDay = now >= cyc.sunrise && now < cyc.sunset;
  let p, ox, oy;
  if (isDay){
    p = (now - cyc.sunrise) / Math.max(1, cyc.sunset - cyc.sunrise);
    ox = 220 + p * 1180; oy = 252 - Math.sin(p * Math.PI) * 140;
  } else {
    p = (now - cyc.sunset) / Math.max(1, cyc.end - cyc.sunset);
    ox = 240 + p * 1120; oy = 248 - Math.sin(p * Math.PI) * 128;
  }
  Wd.sun.setAttribute('transform', 'translate(' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ')');
  Wd.moon.setAttribute('transform', 'translate(' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ')');
  Wd.sun.setAttribute('opacity', isDay ? '1' : '0');
  Wd.moon.setAttribute('opacity', isDay ? '0' : '1');
  Wd.glint.setAttribute('transform', 'translate(' + ox.toFixed(1) + ' 0)');
  Wd.glint.setAttribute('opacity', isDay ? (0.75 - 0.25 * Math.sin(p * Math.PI)).toFixed(2) : '0.8');

  /* --- the lights of the hour --- */
  Wd.stars.setAttribute('opacity', w.stars.toFixed(3));
  Wd.lamps.setAttribute('opacity', w.lamps.toFixed(3));
  Wd.mist.setAttribute('opacity', (w.mist * 0.9).toFixed(3));
  if (Wd.tint){
    const wd = RC.worldAt(Math.min(0.999999, frac));
    Wd.tint.setAttribute('opacity', ((wd.op * (0.9 + 0.1 * w.stars)) + (1 - isDay ? 0 : 0)).toFixed(3));
  }

  /* --- who is out, and what they are doing --- */
  Wd.bathers.setAttribute('opacity', w.bathers.toFixed(3));
  Wd.vendors.setAttribute('opacity', w.vendors.toFixed(3));
  Wd.musicians.setAttribute('opacity', w.musicians.toFixed(3));
  Wd.watchman.setAttribute('opacity', w.watchman.toFixed(3));
  Wd.birdsG.setAttribute('opacity', (w.birds * 0.9).toFixed(3));
  if (Wd.cart) Wd.cart.setAttribute('opacity', w.cart.toFixed(3));
  if (Wd.elephant) Wd.elephant.setAttribute('opacity', w.elephant.toFixed(3));

  /* walkers slide along the street; the crowd fills as the day fills */
  for (let i = 0; i < Wd.walkers.length; i++){
    const el = Wd.walkers[i];
    const th = parseFloat(el.getAttribute('data-th'));
    const op = cl01((w.crowd - th) * 6);
    el.setAttribute('opacity', op.toFixed(2));
    if (op <= 0.01) continue;
    const x0 = parseFloat(el.getAttribute('data-x0')), x1 = parseFloat(el.getAttribute('data-x1'));
    const y = parseFloat(el.getAttribute('data-y')), dur = parseFloat(el.getAttribute('data-dur'));
    const ph = parseFloat(el.getAttribute('data-ph'));
    const u = moving ? ((sec / dur + ph) % 1) : ph;
    const x = x0 + (x1 - x0) * u;
    const bob = moving ? Math.sin(sec * 6.5 + ph * 20) * 1.1 : 0;
    el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + (y + bob).toFixed(1) + ')');
  }

  /* the elephant goes through at midday, the cart comes in with the morning */
  if (Wd.elephant && w.elephant > 0.01){
    const u = moving ? ((sec / 78) % 1) : 0.35;
    const x = 1520 - u * 880;
    const ly = 452 + Math.sin(sec * 2.2) * 1.4;
    Wd.elephant.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + ly.toFixed(1) + ') scale(0.9)');
  }
  if (Wd.cart && w.cart > 0.01){
    const u = moving ? ((sec / 62) % 1) : 0.4;
    const x = 620 + u * 420;
    Wd.cart.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 456) scale(0.86)');
  }

  /* birds cross the sky */
  for (let i = 0; i < Wd.birds.length; i++){
    const el = Wd.birds[i];
    const bx = parseFloat(el.getAttribute('data-x')), by = parseFloat(el.getAttribute('data-y'));
    const sp = parseFloat(el.getAttribute('data-sp')), ph = parseFloat(el.getAttribute('data-ph'));
    const x = 160 + ((bx + (moving ? sec * sp : 0)) % 1320);
    const y = by + Math.sin(sec * 1.6 + ph * 9) * 4;
    const flap = moving ? (0.7 + 0.3 * Math.sin(sec * 9 + ph * 12)) : 1;
    el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(1 ' + flap.toFixed(2) + ')');
  }

  /* the river's ripples drift, every so often */
  if (moving && t - Wd.lastT > 66){
    Wd.lastT = t;
    for (let i = 0; i < Wd.rips.length; i++){
      const el = Wd.rips[i];
      const bx = parseFloat(el.getAttribute('data-x')), ph = parseFloat(el.getAttribute('data-ph'));
      el.setAttribute('transform', 'translate(' + (Math.sin(sec * 0.5 + ph) * 5).toFixed(2) + ' 0)');
    }
  }
}

RC.World = {
  init,
  frame,
  setParallax(x, y){ Wd.parallaxX = x; Wd.parallaxY = y; applyParallax(); },
  updateParallax: applyParallax
};

/* keep the old scene hooks harmless if anything still calls them */
RC.sceneShown = function(){ return 1; };
RC.renderScene = function(){};
RC.updateParallax = applyParallax;
RC.setParallax = RC.World.setParallax;
})(window.RC);
