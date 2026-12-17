/* ============================================================
   RAGA CLOCK — scenes
   Ragamala panels, one per watch, drawn in SVG in three layers that shift
   with the pointer for parallax. Painted with CSS variables (--cA … --cF) so a
   palette blends live without redrawing; the gradient ids are per-slot so the
   outgoing and incoming scenes can share the DOM while crossfading.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const W = 1000, H = 1000;

function svgOpen(slot){
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="sky${slot}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--cA)"/><stop offset="1" style="stop-color:var(--cB)"/>
    </linearGradient>
    <linearGradient id="wtr${slot}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--cB)" stop-opacity=".92"/>
      <stop offset="1" style="stop-color:var(--cC)"/>
    </linearGradient>
    <radialGradient id="halo${slot}">
      <stop offset="0" style="stop-color:var(--cF)" stop-opacity=".7"/>
      <stop offset="50%" style="stop-color:var(--cF)" stop-opacity=".14"/>
      <stop offset="100%" style="stop-color:var(--cF)" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lamp${slot}">
      <stop offset="0" style="stop-color:var(--cF)" stop-opacity=".95"/>
      <stop offset="42%" style="stop-color:var(--cF)" stop-opacity=".32"/>
      <stop offset="100%" style="stop-color:var(--cF)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="var(--cC)"/>
  <g transform="translate(0,-104)">`;
}
/* every scene closes with this, matching the wrapper in svgOpen */
const SVG_CLOSE = `</g></svg>`;
/* the horizon sits here so the sky fills the halo behind the dial
   and the ground fills the strip the keyboard occupies */
const HZ = 690;

/* --- reusable pieces --- */
function hills(y, amp, count, fill, op){
  let d = `M -40 ${H} L -40 ${y}`;
  for (let i = 0; i <= count; i++){
    const x = -40 + (W + 80) * (i / count);
    const yy = y - Math.sin(i * 1.7 + y * 0.01) * amp - (i % 2 ? amp * 0.4 : 0);
    d += ` Q ${(x - (W / count) / 2).toFixed(0)} ${(yy - amp * 0.7).toFixed(0)} ${x.toFixed(0)} ${yy.toFixed(0)}`;
  }
  d += ` L ${W + 40} ${H} Z`;
  return `<path d="${d}" fill="${fill}" opacity="${op}"/>`;
}
function cypress(x, y, h, w, fill, op){
  return `<path d="M ${x} ${y} C ${x - w} ${y - h * .35} ${x - w * .8} ${y - h * .8} ${x} ${y - h}
    C ${x + w * .8} ${y - h * .8} ${x + w} ${y - h * .35} ${x} ${y} Z" fill="${fill}" opacity="${op}"/>`;
}
function cloud(x, y, s, fill, op){
  return `<g opacity="${op}" fill="${fill}">
    <ellipse cx="${x}" cy="${y}" rx="${90 * s}" ry="${20 * s}"/>
    <ellipse cx="${x - 40 * s}" cy="${y - 10 * s}" rx="${52 * s}" ry="${16 * s}"/>
    <ellipse cx="${x + 46 * s}" cy="${y - 7 * s}" rx="${44 * s}" ry="${13 * s}"/>
    <ellipse cx="${x + 8 * s}" cy="${y - 18 * s}" rx="${34 * s}" ry="${12 * s}"/>
  </g>`;
}
function starField(seed, n, fill){
  let s = '', r = seed;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++){
    const x = rnd() * W, y = rnd() * H * 0.52, rad = rnd() * 1.5 + 0.35;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}" fill="${fill}" opacity="${(0.2 + rnd() * 0.55).toFixed(2)}"/>`;
  }
  return s;
}
function pavilion(x, y, w, h, op, gold){
  return `<g opacity="${op || 1}">
    <path d="M ${x} ${y} L ${x + w} ${y} L ${x + w - 14} ${y - h * .16} L ${x + 14} ${y - h * .16} Z" fill="var(--cD)"/>
    <path d="M ${x - 12} ${y - h * .16} L ${x + w + 12} ${y - h * .16} L ${x + w} ${y - h * .24} L ${x} ${y - h * .24} Z" fill="var(--cE)"/>
    <path d="M ${x + w * .06} ${y - h * .24} Q ${x + w * .5} ${y - h * .95} ${x + w * .94} ${y - h * .24} Z" fill="var(--cD)"/>
    <path d="M ${x + w * .06} ${y - h * .24} Q ${x + w * .5} ${y - h * .95} ${x + w * .94} ${y - h * .24}" fill="none" stroke="${gold}" stroke-width="1.6" opacity=".45"/>
    <line x1="${x + w * .5}" y1="${y - h * .93}" x2="${x + w * .5}" y2="${y - h * 1.02}" stroke="${gold}" stroke-width="2" opacity=".55"/>
    <line x1="${x + 6}" y1="${y - h * .16}" x2="${x + 6}" y2="${y + h * .12}" stroke="${gold}" stroke-width="1" opacity=".25"/>
    <line x1="${x + w - 6}" y1="${y - h * .16}" x2="${x + w - 6}" y2="${y + h * .12}" stroke="${gold}" stroke-width="1" opacity=".25"/>
    ${[0.26, 0.5, 0.74].map(f => `<rect x="${(x + w * f - 12).toFixed(0)}" y="${(y - h * .11).toFixed(0)}" width="24" height="${(h * .34).toFixed(0)}" fill="var(--cE)" opacity=".5"/>`).join('')}
  </g>`;
}
function figure(x, y, s, fill, sitting){
  if (sitting){
    return `<g opacity=".9" fill="${fill}">
      <ellipse cx="${x}" cy="${y - 24 * s}" rx="${17 * s}" ry="${15 * s}"/>
      <path d="M ${x - 17 * s} ${y - 24 * s} Q ${x - 31 * s} ${y - 5 * s} ${x - 23 * s} ${y} L ${x + 23 * s} ${y} Q ${x + 31 * s} ${y - 5 * s} ${x + 17 * s} ${y - 24 * s} Z"/>
      <circle cx="${x}" cy="${y - 47 * s}" r="${7.5 * s}"/>
    </g>`;
  }
  return `<g opacity=".9" fill="${fill}">
    <path d="M ${x - 5 * s} ${y} L ${x - 4 * s} ${y - 32 * s} L ${x + 4 * s} ${y - 32 * s} L ${x + 6 * s} ${y} Z"/>
    <path d="M ${x - 12 * s} ${y - 32 * s} Q ${x} ${y - 63 * s} ${x + 12 * s} ${y - 32 * s} Z"/>
    <circle cx="${x}" cy="${y - 67 * s}" r="${6.2 * s}"/>
  </g>`;
}
const GOLD = 'var(--cF)';

/* Composition rule for every panel: the dial sits in the middle, so the
   central column stays empty sky; subjects live in the left and right thirds,
   painted as near-black silhouettes against luminous ground. */

/* ---------- I · dawn — a pavilion and still water ---------- */
function scene1(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  <circle cx="250" cy="300" r="320" fill="url(#halo${slot})"/>
  <circle cx="250" cy="300" r="34" fill="${GOLD}" opacity=".85"/>
  <g class="layer" data-depth=".10">
    ${cloud(690, 250, .7, GOLD, .13)}${cloud(880, 330, .5, GOLD, .09)}
  </g>
  <g class="layer" data-depth=".16">${hills(660, 22, 3, 'var(--cD)', .6)}</g>
  <rect y="690" width="${W}" height="310" fill="url(#wtr${slot})"/>
  <g class="layer" data-depth=".30">
    ${pavilion(20, 700, 250, 260, 1, GOLD)}
    ${cypress(300, 720, 220, 20, 'var(--cE)', .9)}
    ${[0,1,2].map(i=>`<rect x="${40+i*62}" y="706" width="${46-i*8}" height="8" fill="${GOLD}" opacity="${.2-i*.05}"/>`).join('')}
  </g>
  <g class="layer" data-depth=".46">
    ${cypress(760, 726, 300, 26, 'var(--cE)', .95)}
    ${cypress(828, 730, 232, 21, 'var(--cE)', .88)}
    ${figure(700, 738, 1.15, 'var(--cE)', false)}
    ${[0,1,2,3].map(i=>`<ellipse cx="${252+i*118}" cy="${760+i*52}" rx="${86-i*13}" ry="3" fill="${GOLD}" opacity="${.17-i*.035}"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- II · morning — a garden, a deer at the edge ---------- */
function scene2(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  <circle cx="820" cy="270" r="300" fill="url(#halo${slot})" opacity=".7"/>
  <circle cx="820" cy="270" r="30" fill="${GOLD}" opacity=".5"/>
  <g class="layer" data-depth=".12">${hills(670, 16, 3, 'var(--cD)', .42)}</g>
  <rect y="700" width="${W}" height="300" fill="var(--cD)" opacity=".92"/>
  <g class="layer" data-depth=".26">
    ${[0,1].map(i=>{const x=90+i*120;return `<g><rect x="${x}" y="520" width="10" height="190" fill="var(--cE)" opacity=".8"/>
      <ellipse cx="${x+5}" cy="496" rx="82" ry="58" fill="var(--cE)" opacity=".82"/>
      <ellipse cx="${x-50}" cy="524" rx="48" ry="36" fill="var(--cE)" opacity=".7"/></g>`;}).join('')}
    ${[0,1].map(i=>{const x=800+i*120;return `<g><rect x="${x}" y="540" width="9" height="170" fill="var(--cE)" opacity=".72"/>
      <ellipse cx="${x+4}" cy="516" rx="70" ry="50" fill="var(--cE)" opacity=".74"/></g>`;}).join('')}
  </g>
  <g class="layer" data-depth=".42">
    <path d="M 0 730 Q 500 700 1000 736 L 1000 1000 L 0 1000 Z" fill="var(--cE)" opacity=".55"/>
    <g fill="var(--cE)">
      <ellipse cx="255" cy="742" rx="46" ry="22"/>
      <path d="M 217 736 L 203 690 L 215 688 L 229 732 Z"/>
      <ellipse cx="202" cy="686" rx="13" ry="8"/>
      <path d="M 197 679 L 185 651 M 187 653 L 176 648 M 187 653 L 191 640" stroke="var(--cE)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M 212 677 L 221 648 M 219 650 L 230 645 M 219 650 L 217 637" stroke="var(--cE)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M 231 758 L 229 800 M 247 760 L 249 802 M 273 758 L 273 800 M 289 755 L 292 796" stroke="var(--cE)" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    ${figure(760, 762, 1.2, 'var(--cE)', true)}
    ${[0,1,2].map(i=>`<ellipse cx="${330+i*200}" cy="${812+i*40}" rx="${74-i*12}" ry="2.6" fill="${GOLD}" opacity="${.13-i*.03}"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- III · midday — a roof in hard light ---------- */
function scene3(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  <circle cx="500" cy="150" r="230" fill="url(#halo${slot})" opacity=".8"/>
  <g class="layer" data-depth=".12">
    <rect y="700" width="${W}" height="300" fill="var(--cD)"/>
    <rect y="664" width="${W}" height="40" fill="var(--cE)" opacity=".6"/>
  </g>
  <g class="layer" data-depth=".28">
    ${pavilion(60, 700, 300, 300, 1, GOLD)}
    ${pavilion(650, 700, 300, 300, 1, GOLD)}
    <path d="M 60 700 L 360 700 L 480 1000 L 120 1000 Z" fill="var(--cE)" opacity=".30"/>
    <path d="M 650 700 L 950 700 L 900 1000 L 560 1000 Z" fill="var(--cE)" opacity=".30"/>
  </g>
  <g class="layer" data-depth=".44">
    ${figure(392, 800, 1.5, 'var(--cE)', true)}
    ${[0,1,2,3].map(i=>`<path d="M 0 ${760+i*40} Q 250 ${752+i*40} 500 ${760+i*40} T 1000 ${760+i*40}" stroke="${GOLD}" stroke-width="1" fill="none" opacity=".10"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- IV · afternoon — a peacock, gathering cloud ---------- */
function scene4(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  <g class="layer" data-depth=".08">
    ${cloud(250, 150, 1.5, 'var(--cE)', .40)}
    ${cloud(760, 110, 1.9, 'var(--cE)', .34)}
    ${cloud(880, 250, 1.2, 'var(--cE)', .26)}
    ${cloud(140, 300, 1.1, 'var(--cE)', .22)}
  </g>
  <g class="layer" data-depth=".18">${hills(680, 26, 4, 'var(--cD)', .62)}</g>
  <rect y="704" width="${W}" height="296" fill="var(--cD)" opacity=".95"/>
  <g class="layer" data-depth=".34">
    ${Array.from({length:5},(_,i)=>`<rect x="${24+i*40}" y="700" width="18" height="72" fill="var(--cE)" opacity=".8"/>`).join('')}
    <rect x="0" y="686" width="240" height="14" fill="var(--cE)" opacity=".9"/>
    ${Array.from({length:5},(_,i)=>`<rect x="${756+i*40}" y="700" width="18" height="72" fill="var(--cE)" opacity=".8"/>`).join('')}
    <rect x="756" y="686" width="244" height="14" fill="var(--cE)" opacity=".9"/>
  </g>
  <g class="layer" data-depth=".52">
    <g transform="translate(180 840)">
      ${Array.from({length:7},(_,i)=>{const a=-140+i*20;return `<g transform="rotate(${a})">
        <ellipse cx="-104" cy="0" rx="58" ry="15" fill="var(--cE)" opacity=".9"/>
        <circle cx="-158" cy="0" r="9" fill="${GOLD}" opacity=".5"/></g>`;}).join('')}
      <ellipse cx="0" cy="0" rx="44" ry="30" fill="var(--cE)"/>
      <path d="M 30 -14 Q 52 -62 46 -88 Q 40 -64 24 -18 Z" fill="var(--cE)"/>
      <circle cx="46" cy="-88" r="13" fill="var(--cE)"/>
      <path d="M 53 -95 L 68 -100" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M -2 26 L -4 54 M 16 28 L 18 56" stroke="var(--cE)" stroke-width="4" stroke-linecap="round"/>
    </g>
    ${figure(806, 812, 1.25, 'var(--cE)', true)}
  </g>
${SVG_CLOSE}`; }

/* ---------- V · dusk — lamps lit on a balcony ---------- */
function scene5(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  <circle cx="500" cy="640" r="340" fill="url(#halo${slot})" opacity=".5"/>
  <g class="layer" data-depth=".10">${hills(672, 16, 3, 'var(--cD)', .6)}</g>
  <rect y="716" width="${W}" height="284" fill="var(--cD)"/>
  <g class="layer" data-depth=".26">
    <rect x="0" y="700" width="${W}" height="18" fill="var(--cE)" opacity=".92"/>
    ${Array.from({length:6},(_,i)=>`<rect x="${30+i*72}" y="718" width="22" height="66" fill="var(--cE)" opacity=".8"/>`).join('')}
    ${Array.from({length:6},(_,i)=>`<rect x="${880+i*72}" y="718" width="22" height="66" fill="var(--cE)" opacity=".8"/>`).join('')}
  </g>
  <g class="layer" data-depth=".42">
    ${[0,1,2].map(i=>{const x=70+i*90,y=430+(i%2)*34;return `<g>
      <line x1="${x}" y1="0" x2="${x}" y2="${y-20}" stroke="var(--cE)" stroke-width="1.4" opacity=".6"/>
      <circle cx="${x}" cy="${y}" r="62" fill="url(#lamp${slot})" opacity=".95"/>
      <path d="M ${x-14} ${y-20} L ${x+14} ${y-20} L ${x+10} ${y+14} L ${x-10} ${y+14} Z" fill="${GOLD}" opacity=".95"/>
    </g>`;}).join('')}
    ${[0,1,2].map(i=>{const x=800+i*90,y=470+(i%2)*34;return `<g>
      <line x1="${x}" y1="0" x2="${x}" y2="${y-20}" stroke="var(--cE)" stroke-width="1.4" opacity=".6"/>
      <circle cx="${x}" cy="${y}" r="62" fill="url(#lamp${slot})" opacity=".95"/>
      <path d="M ${x-14} ${y-20} L ${x+14} ${y-20} L ${x+10} ${y+14} L ${x-10} ${y+14} Z" fill="${GOLD}" opacity=".95"/>
    </g>`;}).join('')}
    ${figure(884, 760, 1.3, 'var(--cE)', false)}
    ${[0,1,2].map(i=>`<ellipse cx="${260+i*240}" cy="${840+i*24}" rx="${64-i*10}" ry="2.4" fill="${GOLD}" opacity="${.12-i*.03}"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- VI · night — crescent, cypress, lotus pool ---------- */
function scene6(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  ${starField(77, 90, GOLD)}
  <circle cx="500" cy="330" r="330" fill="url(#halo${slot})" opacity=".55"/>
  <path d="M 500 250 A 86 86 0 1 0 500 422 A 68 68 0 1 1 500 250 Z" fill="${GOLD}" opacity=".8"/>
  <g class="layer" data-depth=".14">
    ${hills(690, 20, 3, 'var(--cD)', .7)}
    ${cypress(70, 726, 330, 28, 'var(--cE)', 1)}
    ${cypress(144, 726, 250, 22, 'var(--cE)', .92)}
    ${cypress(852, 726, 300, 26, 'var(--cE)', 1)}
    ${cypress(922, 726, 236, 21, 'var(--cE)', .9)}
  </g>
  <rect y="706" width="${W}" height="294" fill="url(#wtr${slot})"/>
  <g class="layer" data-depth=".36">
    ${Array.from({length:9},(_,i)=>`<ellipse cx="${500+(i%3-1)*22}" cy="${740+i*30}" rx="${44-i*3}" ry="2.6" fill="${GOLD}" opacity="${(.2-i*.019).toFixed(3)}"/>`).join('')}
    ${[0,1,2].map(i=>{const x=150+i*80,y=790+(i%2)*56;return `<g>
      <ellipse cx="${x}" cy="${y+12}" rx="30" ry="6" fill="var(--cE)" opacity=".8"/>
      <path d="M ${x} ${y+10} Q ${x-24} ${y-8} ${x-7} ${y-22} Q ${x} ${y-5} ${x} ${y+10} Z" fill="var(--cE)"/>
      <path d="M ${x} ${y+10} Q ${x+24} ${y-8} ${x+7} ${y-22} Q ${x} ${y-5} ${x} ${y+10} Z" fill="var(--cE)"/>
      <path d="M ${x} ${y+8} Q ${x-10} ${y-15} ${x} ${y-27} Q ${x+10} ${y-15} ${x} ${y+8} Z" fill="${GOLD}" opacity=".35"/>
    </g>`;}).join('')}
    ${[0,1,2].map(i=>{const x=800+i*80,y=810+(i%2)*52;return `<g>
      <ellipse cx="${x}" cy="${y+12}" rx="30" ry="6" fill="var(--cE)" opacity=".8"/>
      <path d="M ${x} ${y+10} Q ${x-24} ${y-8} ${x-7} ${y-22} Q ${x} ${y-5} ${x} ${y+10} Z" fill="var(--cE)"/>
      <path d="M ${x} ${y+10} Q ${x+24} ${y-8} ${x+7} ${y-22} Q ${x} ${y-5} ${x} ${y+10} Z" fill="var(--cE)"/>
      <path d="M ${x} ${y+8} Q ${x-10} ${y-15} ${x} ${y-27} Q ${x+10} ${y-15} ${x} ${y+8} Z" fill="${GOLD}" opacity=".35"/>
    </g>`;}).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- VII · late night — stars over a sleeping courtyard ---------- */
function scene7(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  ${starField(311, 170, GOLD)}
  <circle cx="500" cy="360" r="360" fill="url(#halo${slot})" opacity=".12"/>
  <g class="layer" data-depth=".12">
    <rect y="712" width="${W}" height="288" fill="var(--cD)"/>
    <rect y="686" width="${W}" height="30" fill="var(--cE)" opacity=".55"/>
  </g>
  <g class="layer" data-depth=".26">
    ${Array.from({length:3},(_,i)=>{const x=40+i*92;return `<path d="M ${x} 800 L ${x} 740 Q ${x+38} 682 ${x+76} 740 L ${x+76} 800 Z" fill="var(--cE)" opacity=".8"/>`;}).join('')}
    ${Array.from({length:3},(_,i)=>{const x=760+i*92;return `<path d="M ${x} 800 L ${x} 740 Q ${x+38} 682 ${x+76} 740 L ${x+76} 800 Z" fill="var(--cE)" opacity=".8"/>`;}).join('')}
  </g>
  <g class="layer" data-depth=".42">
    ${figure(884, 792, 1.35, 'var(--cE)', true)}
    ${cypress(220, 726, 210, 20, 'var(--cE)', .9)}
    ${[0,1,2].map(i=>`<ellipse cx="${180+i*220}" cy="${880+i*18}" rx="${50-i*8}" ry="2.2" fill="${GOLD}" opacity=".07"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

/* ---------- VIII · before dawn — a figure at a doorway ---------- */
function scene8(slot){ return svgOpen(slot) + `
  <rect width="${W}" height="${H}" fill="url(#sky${slot})"/>
  ${starField(53, 60, GOLD)}
  <circle cx="770" cy="330" r="300" fill="url(#halo${slot})" opacity=".55"/>
  <g class="layer" data-depth=".14">${hills(700, 16, 3, 'var(--cD)', .5)}</g>
  <g class="layer" data-depth=".30">
    <rect x="20" y="500" width="330" height="500" fill="var(--cD)"/>
    <rect x="0" y="474" width="366" height="30" fill="var(--cE)" opacity=".7"/>
    <path d="M 130 1000 L 130 706 Q 186 630 242 706 L 242 1000 Z" fill="var(--cE)"/>
    <path d="M 130 1000 L 130 706 Q 186 630 242 706 L 242 1000" fill="none" stroke="${GOLD}" stroke-width="1.8" opacity=".38"/>
    <rect x="142" y="716" width="88" height="284" fill="${GOLD}" opacity=".10"/>
    ${figure(186, 880, 1.3, 'var(--cE)', false)}
    <circle cx="326" cy="690" r="46" fill="url(#lamp${slot})" opacity=".8"/>
    <path d="M 318 676 L 334 676 L 331 694 L 321 694 Z" fill="${GOLD}" opacity=".9"/>
  </g>
  <g class="layer" data-depth=".50">
    ${cypress(700, 742, 290, 26, 'var(--cE)', .95)}
    ${cypress(768, 742, 220, 20, 'var(--cE)', .88)}
    ${cypress(920, 746, 250, 22, 'var(--cE)', .9)}
    ${[0,1,2].map(i=>`<ellipse cx="${700+i*110}" cy="${820+i*40}" rx="${58-i*10}" ry="2.4" fill="${GOLD}" opacity=".09"/>`).join('')}
  </g>
${SVG_CLOSE}`; }

const SCENES = { 1:scene1, 2:scene2, 3:scene3, 4:scene4, 5:scene5, 6:scene6, 7:scene7, 8:scene8 };

/* ---------- scene crossfade ----------
   `shownScene` is read by the frame loop to decide when to redraw. */
let shownScene = 0, parallaxX = 0, parallaxY = 0;
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

function renderScene(prahar){
  if (shownScene === prahar) { updateParallax(); return; }
  const a = document.getElementById('sceneA'), b = document.getElementById('sceneB');
  const incoming = a.classList.contains('on') ? b : a;
  const outgoing = incoming === a ? b : a;
  const slot = incoming === a ? 'A' : 'B';
  incoming.innerHTML = SCENES[prahar](slot);
  requestAnimationFrame(() => {
    incoming.classList.add('on');
    outgoing.classList.remove('on');
  });
  shownScene = prahar;
  updateParallax();
}
function updateParallax(){
  if (reduceMQ.matches) return;
  const layers = document.querySelectorAll('.scene.on .layer');
  for (let i = 0; i < layers.length; i++){
    const el = layers[i];
    const d = parseFloat(el.dataset.depth || '.3');
    el.style.transform = 'translate3d(' + (-parallaxX * d * 30).toFixed(2) + 'px,' +
                         (-parallaxY * d * 20).toFixed(2) + 'px,0)';
  }
}

RC.SCENES = SCENES;
RC.renderScene = renderScene;
RC.sceneShown = function (){ return shownScene; };
RC.updateParallax = updateParallax;
RC.setParallax = function (x, y){ parallaxX = x; parallaxY = y; updateParallax(); };
})(window.RC);
