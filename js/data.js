/* ============================================================
   RAGA CLOCK — data
   Notes, ragas, prahars, cities, muhurtas, palettes.
   ============================================================ */
window.RC = window.RC || {};
(function (RC) {
'use strict';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- notes ----------------
   Bhatkhande marks: komal = a line under the syllable, tivra = a tick above,
   upper Sa = a dot above. A komal note keeps the full syllable of its natural
   form — रे not र, गा not ग — with the line underneath. */
const NOTES = {
  S : { dev:'सा', urd:'سا',  en:'Sa',  semi:0,  label:'Sa' },
  r : { dev:'रे', urd:'رے',  en:'Re',  semi:1,  mark:'flat',  label:'komal Re' },
  R : { dev:'रे', urd:'رے',  en:'Re',  semi:2,  label:'Re' },
  g : { dev:'गा', urd:'گا',  en:'Ga',  semi:3,  mark:'flat',  label:'komal Ga' },
  G : { dev:'गा', urd:'گا',  en:'Ga',  semi:4,  label:'Ga' },
  m : { dev:'मा', urd:'ما',  en:'Ma',  semi:5,  label:'Ma' },
  M : { dev:'मा', urd:'ما',  en:'Ma',  semi:6,  mark:'sharp', label:'tivra Ma' },
  P : { dev:'पा', urd:'پا',  en:'Pa',  semi:7,  label:'Pa' },
  d : { dev:'धा', urd:'دھا', en:'Dha', semi:8,  mark:'flat',  label:'komal Dha' },
  D : { dev:'धा', urd:'دھا', en:'Dha', semi:9,  label:'Dha' },
  n : { dev:'नी', urd:'نی',  en:'Ni',  semi:10, mark:'flat',  label:'komal Ni' },
  N : { dev:'नी', urd:'نی',  en:'Ni',  semi:11, label:'Ni' },
  S2: { dev:'सा', urd:'سا',  en:'Sa',  semi:12, mark:'dot',   label:'upper Sa' }
};

/* tokens: note id, optional ' for an octave up, leading _ for an octave down,
   leading ~ for a meend into the note (used by pakads only) */
function parseTok(tok){
  let t = tok, meend = false, oct = 0;
  if (t.startsWith('~')){ meend = true; t = t.slice(1); }
  if (t.startsWith('_')){ oct = -1; t = t.slice(1); }
  while (t.endsWith("'")){ oct++; t = t.slice(0, -1); }
  /* an upper Sa is its own note — it carries the dot above — so it is not read
     as the middle Sa with an octave flag. Its pitch comes from the octave, its
     label from S2. */
  const upper = (t === 'S' && oct > 0);
  const id = upper ? 'S2' : t;
  const def = NOTES[id] || NOTES.S;
  return { id, def, oct, meend, semi: def.semi + oct * 12, upper };
}
const mod12 = n => ((n % 12) + 12) % 12;
const seq = str => str.trim().split(/\s+/);

/* ---------------- ragas ----------------
   Aroha, avaroha, pakad, thaats, vadi and samvadi are taken from
   standard Bhatkhande-tradition sources (Bor/Rao, The Raga Guide;
   Bhatkhande, Hindustani Sangeet Paddhati; Tanarang raga pages).
   note tokens: S r R g G m M P d D n N · _ = octave down · ' = octave up · ~ = meend */
const RAGAS = {
  bhairav:{ dev:'भैरव', urd:'بھیرو', en:'Bhairav', prahar:1, thaat:'Bhairav',
    notes:['S','r','G','m','P','d','N'],
    aroha:"S r G m P d N S'", avaroha:"S' N d P m G r S",
    pakad:['G','m','d','d','P','G','m','~r','r','S'],
    vadi:'d', samvadi:'r', drone:'P',
    mood:'Solemn, searching, first light' },

  ahir_bhairav:{ dev:'अहीर भैरव', urd:'احیر بھیرو', en:'Ahir Bhairav', prahar:1, thaat:'Bhairav',
    notes:['S','r','G','m','P','D','n'],
    aroha:"S r G m P D n S'", avaroha:"S' n D P m G r S",
    pakad:['S','r','G','m','G','m','~r','_n','_D','_n','r','S'],
    vadi:'m', samvadi:'S', drone:'P',
    mood:'Noble, consoling, unhurried' },

  todi:{ dev:'तोड़ी', urd:'تودی', en:'Todi', prahar:2, thaat:'Todi',
    notes:['S','r','g','M','P','d','N'],
    aroha:"S r g M d N S'", avaroha:"S' N d P M g r S",
    pakad:['~r','g','~r','S','M','d','N',"S'"],
    vadi:'d', samvadi:'g', drone:'P',
    mood:'Yearning, austere, late morning' },

  bilawal:{ dev:'बिलावल', urd:'بلاول', en:'Bilawal', prahar:2, thaat:'Bilawal',
    notes:['S','R','G','m','P','D','N'],
    aroha:"S R G m P D N S'", avaroha:"S' N D P m G R S",
    pakad:['G','R','G','P','D','P','m','G','m','~R','S'],
    vadi:'D', samvadi:'G', drone:'P',
    mood:'Open, even, untroubled' },

  brindavani_sarang:{ dev:'बृंदावनी सारंग', urd:'برنداونی سارنگ', en:'Brindavani Sarang', prahar:3, thaat:'Kafi',
    notes:['S','R','m','P','N','n'],
    aroha:"_N S R m P N S'", avaroha:"S' n P m R S",
    pakad:['_N','S','R','m','~R','P','m','R','_N','S'],
    vadi:'R', samvadi:'P', drone:'P',
    mood:'Bright, open, high noon' },

  bhimpalasi:{ dev:'भीमपलासी', urd:'بھیم پلاسی', en:'Bhimpalasi', prahar:3, thaat:'Kafi',
    notes:['S','R','g','m','P','D','n'],
    aroha:"_n S g m P n S'", avaroha:"S' n D P m g R S",
    pakad:['_n','S','m','g','P','m','g','~R','S'],
    vadi:'m', samvadi:'S', drone:'P',
    mood:'Warm, grave, heavy with noon' },

  multani:{ dev:'मुलतानी', urd:'ملتانی', en:'Multani', prahar:4, thaat:'Todi',
    notes:['S','r','g','M','P','d','N'],
    aroha:"_N S g M P N S'", avaroha:"S' N d P M g r S",
    pakad:['_N','S','M','g','~M','P','M','g','M','g','~r','S'],
    vadi:'P', samvadi:'S', drone:'P',
    mood:'Dry heat, longing, late sun' },

  puriya_dhanashri:{ dev:'पूरिया धनाश्री', urd:'پوریا دھناشری', en:'Puriya Dhanashri', prahar:4, thaat:'Purvi',
    notes:['S','r','G','M','P','d','N'],
    aroha:"_N r G M d N S'", avaroha:"S' N d P M G M r G r S",
    pakad:['_N','r','G','M','r','G','P','M','d','P','M','G','M','~r','G'],
    vadi:'P', samvadi:'r', drone:'P',
    mood:'Golden, grave, sun going down' },

  yaman:{ dev:'यमन', urd:'یمن', en:'Yaman', prahar:5, thaat:'Kalyan',
    notes:['S','R','G','M','P','D','N'],
    aroha:"S R G M P D N S'", avaroha:"S' N D P M G R S",
    pakad:['_N','R','G','R','S','P','M','G','~R','S'],
    vadi:'G', samvadi:'N', drone:'P',
    mood:'Luminous, first lamps, evening' },

  bhupali:{ dev:'भूपाली', urd:'بھوپالی', en:'Bhupali', prahar:5, thaat:'Kalyan',
    notes:['S','R','G','P','D'],
    aroha:"S R G P D S'", avaroha:"S' D P G R S",
    pakad:['S','R','G','~R','S','_D','S','R','G'],
    vadi:'G', samvadi:'D', drone:'P',
    mood:'Cool, clear, after dusk' },

  bihag:{ dev:'बिहाग', urd:'بہاگ', en:'Bihag', prahar:6, thaat:'Bilawal',
    notes:['S','R','G','m','M','P','D','N'],
    aroha:"_N S G m P N S'", avaroha:"S' N D P M P G m G R S",
    pakad:['_N','S','G','m','P','m','P','G','~m','G','R','S'],
    vadi:'G', samvadi:'N', drone:'P',
    mood:'Romantic, lit from within' },

  kedar:{ dev:'केदार', urd:'کیدار', en:'Kedar', prahar:6, thaat:'Kalyan',
    notes:['S','R','G','m','M','P','D','N'],
    aroha:"S m M P D N S'", avaroha:"S' N D P m P D P M R S",
    pakad:['S','M','M','P','m','P','m','P','D','P','M','~R','S'],
    vadi:'m', samvadi:'S', drone:'P',
    mood:'Tender, lordly, deep night' },

  desh:{ dev:'देश', urd:'دیش', en:'Desh', prahar:6, thaat:'Khamaj',
    notes:['S','R','G','m','P','D','n','N'],
    aroha:"_N S R m P N S'", avaroha:"S' n D P D m G R G N S",
    pakad:['R','m','P','N',"S'",'R','n','D','P','m','G','~R'],
    vadi:'R', samvadi:'P', drone:'P',
    mood:'Festive, a song from home' },

  malkauns:{ dev:'मालकौंस', urd:'مالکونس', en:'Malkauns', prahar:7, thaat:'Bhairavi',
    notes:['S','g','m','d','n'],
    aroha:"_n S g m d n S'", avaroha:"S' n d m g m g S",
    pakad:['g','m','d','~m','g','m','g','S'],
    vadi:'m', samvadi:'S', drone:'M',
    mood:'Dark, vast, no Pa to light it' },

  darbari_kanada:{ dev:'दरबारी कानड़ा', urd:'درباری کانڑا', en:'Darbari Kanada', prahar:7, thaat:'Asavari',
    notes:['S','R','g','m','P','d','n'],
    aroha:"S R g m P d n S'", avaroha:"S' n d n P m P g m g m R S",
    pakad:['R','~g','m','P','m','g','m','~R','S'],
    vadi:'R', samvadi:'P', drone:'P',
    mood:'Slow, proud, courtly' },

  sohini:{ dev:'सोहिनी', urd:'سوہنی', en:'Sohini', prahar:8, thaat:'Marwa',
    notes:['S','r','G','M','D','N'],
    aroha:"S G M D N S'", avaroha:"S' N D G M D G M G r S",
    pakad:["S'",'N','D','G','M','D','G','M','G'],
    vadi:'D', samvadi:'G', drone:'N',
    mood:'Clear, waiting, before morning' },

  lalit:{ dev:'ललित', urd:'للت', en:'Lalit', prahar:8, thaat:'Purvi',
    notes:['S','r','G','m','M','d','N'],
    aroha:"_N r G M d N S'", avaroha:"S' N d M d M m G M G r S",
    pakad:['r','M','m','M','G','M','M','N','S'],
    vadi:'m', samvadi:'S', drone:'M',
    mood:'Delicate, almost dawn' },

  basant:{ dev:'बसंत', urd:'بسنت', en:'Basant', prahar:2, seasonal:'spring', thaat:'Purvi',
    notes:['S','r','G','M','P','d','N'],
    aroha:"S G M d N S'", avaroha:"S' N d P M G r S",
    pakad:['S','G','M','d','~N',"S'",'N','d','M','G','~r','S'],
    vadi:'M', samvadi:'S', drone:'P',
    mood:'Golden, playful, spring' },

  bahar:{ dev:'बहार', urd:'بہار', en:'Bahar', prahar:3, seasonal:'spring', thaat:'Kafi',
    notes:['S','R','G','m','P','D','n'],
    aroha:"S R G m P D n S'", avaroha:"S' n P m P G m G R S",
    pakad:['m','P','G','m','~G','R','S'],
    vadi:'P', samvadi:'R', drone:'P',
    mood:'Blossom, movement, joy' },

  miyan_ki_malhar:{ dev:'मियाँ की मल्हार', urd:'میاں کی ملہار', en:'Miyan ki Malhar', prahar:4, seasonal:'monsoon', thaat:'Kafi',
    notes:['S','R','g','m','P','D','n'],
    aroha:"S R g m P D n S'", avaroha:"S' n D P m g m R S",
    pakad:['S','R','P','~m','P','g','m','~R','S'],
    vadi:'m', samvadi:'S', drone:'P',
    mood:'Rain, relief, thunder far off' },

  megh:{ dev:'मेघ', urd:'میگھ', en:'Megh', prahar:5, seasonal:'monsoon', thaat:'Kafi',
    notes:['S','R','m','P','n'],
    aroha:"S R m P n S'", avaroha:"S' n P m R S",
    pakad:['R','m','P','~n','P','m','~R','S'],
    vadi:'R', samvadi:'P', drone:'P',
    mood:'Heavy cloud, monsoon, dark water' }
};

/* short forms for the rim, where the arc runs out of room */
const RIM = {
  bhairav:          { dev:'भैरव',        en:'Bhairav' },
  ahir_bhairav:     { dev:'अहीर भैरव',   en:'Ahir Bhairav' },
  todi:             { dev:'तोड़ी',       en:'Todi' },
  bilawal:          { dev:'बिलावल',      en:'Bilawal' },
  brindavani_sarang:{ dev:'बृंदावनी सारंग', en:'Brindavani Sarang' },
  bhimpalasi:       { dev:'भीमपलासी',    en:'Bhimpalasi' },
  multani:          { dev:'मुलतानी',     en:'Multani' },
  puriya_dhanashri: { dev:'पूरिया धनाश्री', en:'Puriya Dhanashri' },
  yaman:            { dev:'यमन',         en:'Yaman' },
  bhupali:          { dev:'भूपाली',      en:'Bhupali' },
  bihag:            { dev:'बिहाग',       en:'Bihag' },
  kedar:            { dev:'केदार',       en:'Kedar' },
  desh:             { dev:'देश',         en:'Desh' },
  malkauns:         { dev:'मालकौंस',     en:'Malkauns' },
  darbari_kanada:   { dev:'दरबारी कानड़ा', en:'Darbari' },
  sohini:           { dev:'सोहिनी',      en:'Sohini' },
  lalit:            { dev:'ललित',        en:'Lalit' }
};

const PRAHAR_RAGAS = {
  1:['bhairav','ahir_bhairav'],
  2:['todi','bilawal'],
  3:['brindavani_sarang','bhimpalasi'],
  4:['multani','puriya_dhanashri'],
  5:['yaman','bhupali'],
  6:['bihag','kedar','desh'],
  7:['malkauns','darbari_kanada'],
  8:['sohini','lalit']
};
const PRAHAR_NAME = ['Dawn','Morning','Midday','Afternoon','Evening','Night','Late night','Before dawn'];

/* ---------------- talas ----------------
   Checked against Wikipedia (Teental, Ektal, Jhaptal, Rupak Tala, Keherwa),
   TablaFocus, Tanpura.online and RāgāKit; sources are named in HANDOFF.md.
   bols: one entry per beat (composite bols such as DhaGe and TiRaKiTa fill
   their one beat with several strokes). sam: the first beat (1). khali: the
   beats where a division is open (the bayan is not played). */
const TALAS = {
  teentaal: {
    en:'Teentaal', dev:'तीनताल', beats:16, vibhag:[4,4,4,4], sam:1, khali:[9],
    bols:[
      { en:'Dha',  dev:'धा' }, { en:'Dhin', dev:'धिं' }, { en:'Dhin', dev:'धिं' }, { en:'Dha',  dev:'धा' },
      { en:'Dha',  dev:'धा' }, { en:'Dhin', dev:'धिं' }, { en:'Dhin', dev:'धिं' }, { en:'Dha',  dev:'धा' },
      { en:'Dha',  dev:'धा' }, { en:'Tin',  dev:'तिं' }, { en:'Tin',  dev:'तिं' }, { en:'Ta',   dev:'ता' },
      { en:'Ta',   dev:'ता' }, { en:'Dhin', dev:'धिं' }, { en:'Dhin', dev:'धिं' }, { en:'Dha',  dev:'धा' }
    ]
  },
  ektaal: {
    en:'Ektaal', dev:'एकताल', beats:12, vibhag:[2,2,2,2,2,2], sam:1, khali:[3,7],
    bols:[
      { en:'Dhin', dev:'धिं' }, { en:'Dhin', dev:'धिं' },
      { en:'DhaGe', dev:'धागे' }, { en:'TiRaKiTa', dev:'तिरकित' },
      { en:'Tu', dev:'तु' }, { en:'Na', dev:'ना' },
      { en:'Kat', dev:'कत' }, { en:'Ta', dev:'ता' },
      { en:'DhaGe', dev:'धागे' }, { en:'TiRaKiTa', dev:'तिरकित' },
      { en:'Dhi', dev:'धी' }, { en:'Na', dev:'ना' }
    ]
  },
  jhaptaal: {
    en:'Jhaptaal', dev:'झपताल', beats:10, vibhag:[2,3,2,3], sam:1, khali:[6],
    bols:[
      { en:'Dhi', dev:'धी' }, { en:'Na', dev:'ना' },
      { en:'Dhi', dev:'धी' }, { en:'Dhi', dev:'धी' }, { en:'Na', dev:'ना' },
      { en:'Tin', dev:'तिं' }, { en:'Na', dev:'ना' },
      { en:'Dhi', dev:'धी' }, { en:'Dhi', dev:'धी' }, { en:'Na', dev:'ना' }
    ]
  },
  rupak: {
    en:'Rupak', dev:'रूपक', beats:7, vibhag:[3,2,2], sam:1, khali:[1],
    bols:[
      { en:'Tin', dev:'तिं' }, { en:'Tin', dev:'तिं' }, { en:'Na', dev:'ना' },
      { en:'Dhin', dev:'धिं' }, { en:'Na', dev:'ना' },
      { en:'Dhin', dev:'धिं' }, { en:'Na', dev:'ना' }
    ]
  },
  keherwa: {
    en:'Keherwa', dev:'कहरवा', beats:8, vibhag:[4,4], sam:1, khali:[5],
    bols:[
      { en:'Dha', dev:'धा' }, { en:'Ge', dev:'गे' }, { en:'Na', dev:'ना' }, { en:'Ti', dev:'ति' },
      { en:'Na', dev:'ना' }, { en:'Ka', dev:'का' }, { en:'Dhi', dev:'धी' }, { en:'Na', dev:'ना' }
    ]
  },
  dadra: {
    en:'Dadra', dev:'दादरा', beats:6, vibhag:[3,3], sam:1, khali:[4],
    bols:[
      { en:'Dha', dev:'धा' }, { en:'Dhin', dev:'धिं' }, { en:'Na', dev:'ना' },
      { en:'Dha', dev:'धा' }, { en:'Tin', dev:'तिं' }, { en:'Na', dev:'ना' }
    ]
  }
};

/* ---------------- cities ---------------- */
const CITIES = [
  { name:'New York', lat: 40.71, lon:  -74.01, tz:'America/New_York' },
  { name:'Delhi',    lat: 28.61, lon:   77.21, tz:'Asia/Kolkata' },
  { name:'Mumbai',   lat: 19.08, lon:   72.88, tz:'Asia/Kolkata' },
  { name:'Kolkata',  lat: 22.57, lon:   88.36, tz:'Asia/Kolkata' },
  { name:'Lahore',   lat: 31.55, lon:   74.34, tz:'Asia/Karachi' },
  { name:'Karachi',  lat: 24.86, lon:   67.01, tz:'Asia/Karachi' },
  { name:'Dhaka',    lat: 23.81, lon:   90.41, tz:'Asia/Dhaka' },
  { name:'London',   lat: 51.51, lon:   -0.13, tz:'Europe/London' }
];

/* ---------------- muhurtas ----------------
   The day-night is divided into thirty muhurtas of 48 minutes, counted from
   sunrise. Names follow the standard list: Wikipedia, "Muhurta" (30-name
   table beginning at sunrise), corroborated by the Wisdom Library's Vedic and
   Puranic glossaries, which give the same thirty names ending with Rudra.
   The Urdu forms are transliterations of the Sanskrit. */
const MUHURTAS = [
  { dev:'रुद्र',        urd:'رودر',        en:'Rudra' },
  { dev:'आहि',         urd:'آہی',         en:'Āhi' },
  { dev:'मित्र',        urd:'متر',         en:'Mitra' },
  { dev:'पितृ',        urd:'پتر',         en:'Pitṛ' },
  { dev:'वसु',         urd:'وسو',         en:'Vasu' },
  { dev:'वाराह',        urd:'واراہ',       en:'Vārāha' },
  { dev:'विश्वेदेवा',    urd:'وشوے دیوا',    en:'Viśvedevā' },
  { dev:'विधि',        urd:'ودھی',        en:'Vidhi' },
  { dev:'सुतमुखी',      urd:'ست مکھی',      en:'Sutamukhī' },
  { dev:'पुरुहूत',      urd:'پروہوت',       en:'Puruhūta' },
  { dev:'वाहिनी',       urd:'واہنی',        en:'Vāhinī' },
  { dev:'नक्तनकरा',     urd:'نکت نکرا',     en:'Naktanakarā' },
  { dev:'वरुण',        urd:'ورن',         en:'Varuṇa' },
  { dev:'अर्यमन्',      urd:'اریہ من',      en:'Aryaman' },
  { dev:'भग',          urd:'بھگ',         en:'Bhaga' },
  { dev:'गिरीश',        urd:'گریش',        en:'Girīśa' },
  { dev:'अजपाद',        urd:'اجپاد',        en:'Ajapāda' },
  { dev:'अहिर्बुध्न्य',  urd:'اہربدھنیہ',     en:'Ahirbudhnya' },
  { dev:'पुष्य',        urd:'پشیہ',        en:'Puṣya' },
  { dev:'अश्विनी',      urd:'اشونی',       en:'Aśvinī' },
  { dev:'यम',          urd:'یم',          en:'Yama' },
  { dev:'अग्नि',        urd:'اگنی',        en:'Agni' },
  { dev:'विधातृ',      urd:'ودھاتا',       en:'Vidhātṛ' },
  { dev:'कण्ड',        urd:'کنڈ',         en:'Kaṇḍa' },
  { dev:'अदिति',        urd:'ادتی',        en:'Aditi' },
  { dev:'जीव',          urd:'جیو',         en:'Jīva' },
  { dev:'विष्णु',        urd:'وشنو',        en:'Viṣṇu' },
  { dev:'द्युमद्गद्युति', urd:'دیومدگدیوتی',  en:'Dyumadgadyuti' },
  { dev:'ब्रह्म',        urd:'برہما',        en:'Brahma' },
  { dev:'समुद्र',       urd:'سمندر',       en:'Samudra' }
];

/* ---------------- scene palettes, one per prahar ----------------
   A sky at the top     B sky at the horizon (the one luminous band, always)
   C ground and water   D mid-ground (hills, roofs — sits between B and E)
   E silhouette         F gold leaf */
const PALETTES = {
  1:{ A:'#3A1C3F', B:'#F0AC79', C:'#2A1222', D:'#552A3C', E:'#120710', F:'#F7D79B' },
  2:{ A:'#C6D2B4', B:'#F7F2DA', C:'#415134', D:'#6E8055', E:'#16200F', F:'#B98B33' },
  3:{ A:'#C98F2A', B:'#FBE6A0', C:'#4C360E', D:'#7A5A18', E:'#1F1604', F:'#FFF4D2' },
  4:{ A:'#6B1C08', B:'#F0984A', C:'#2B0F04', D:'#4A1B07', E:'#120401', F:'#F9CE83' },
  5:{ A:'#131A46', B:'#D9502A', C:'#16112C', D:'#2C1E46', E:'#07040E', F:'#F0B45E' },
  6:{ A:'#060D28', B:'#2E4A80', C:'#070E22', D:'#111C3A', E:'#02030A', F:'#DEC77F' },
  7:{ A:'#010207', B:'#0C1222', C:'#020308', D:'#060A14', E:'#000000', F:'#CFA85A' },
  8:{ A:'#060B1C', B:'#77465C', C:'#080C1B', D:'#171D34', E:'#020309', F:'#DDBB7E' }
};

/* ---------------- chrome palettes ----------------
   The clock, its panels and its controls sit on their own deep surfaces, so
   type keeps its contrast at every hour instead of sitting on the painting.
   Every `panel` and `field` is dark enough for `ink` at 12:1 or better; the
   gold is fine linework and the accent is the vermilion or saffron of the
   prahar. These blend smoothly across the boundary of each watch. */
const CHROME = {
  1:{ panel:'#2B1226', panel2:'#170A15', field:'#0D0509',
      gold:'#EFC77E', gold2:'#FCE7BE', accent:'#E2703A', ink:'#FCF2E0', dim:'#CFB49B' },
  2:{ panel:'#123021', panel2:'#0A1B13', field:'#050F0A',
      gold:'#E7C47C', gold2:'#FBE7BC', accent:'#C9B44E', ink:'#FBF4E4', dim:'#C2C6A6' },
  3:{ panel:'#3A2611', panel2:'#221506', field:'#120B03',
      gold:'#F0CB84', gold2:'#FDEBC0', accent:'#C8482A', ink:'#FDF4E2', dim:'#D3B998' },
  4:{ panel:'#3B1709', panel2:'#240D05', field:'#130602',
      gold:'#F3CB86', gold2:'#FDE9BE', accent:'#E0642D', ink:'#FDF2DE', dim:'#D6B294' },
  5:{ panel:'#171B47', panel2:'#0D1030', field:'#06081C',
      gold:'#EFC077', gold2:'#FAE0B2', accent:'#D8412A', ink:'#F7F1E4', dim:'#B9B6CF' },
  6:{ panel:'#0E1B3D', panel2:'#081026', field:'#040917',
      gold:'#E4C57F', gold2:'#F6E2B6', accent:'#7FA0D2', ink:'#F5F1E6', dim:'#B2BCD4' },
  7:{ panel:'#070A16', panel2:'#04060E', field:'#020307',
      gold:'#D9B968', gold2:'#F0DCA8', accent:'#B08C4C', ink:'#F2EEDF', dim:'#A9A493' },
  8:{ panel:'#121536', panel2:'#090B20', field:'#050613',
      gold:'#DFBB7C', gold2:'#F2DCAE', accent:'#B04A62', ink:'#F7F1E3', dim:'#B6B2CC' }
};

/* ---------------- world light, one step per watch ----------------
   The scene is drawn once in daylight stone tones and tinted by the hour:
   `tint` is multiplied over the whole city, `lamp` is how many lamps burn,
   `mist` is how much haze hangs on the river. Blended like the palette. */
const WORLD = {
  1:{ tint:'#EBA070', op:.30, lamp:.22, mist:.85 },
  2:{ tint:'#F3EBD0', op:.18, lamp:0,   mist:.28 },
  3:{ tint:'#F7D27A', op:.18, lamp:0,   mist:0 },
  4:{ tint:'#E58A3C', op:.34, lamp:.15, mist:0 },
  5:{ tint:'#8A3A44', op:.50, lamp:.95, mist:.05 },
  6:{ tint:'#16285A', op:.66, lamp:.95, mist:.10 },
  7:{ tint:'#060B20', op:.76, lamp:.50, mist:.30 },
  8:{ tint:'#262A54', op:.66, lamp:.35, mist:.85 }
};
function worldAt(fraction){
  const f = clamp(fraction, 0, 0.999999);
  const p = f * 8;
  const i = Math.floor(p) % 8;
  const w = p - Math.floor(p);
  const t = clamp((w - 0.68) / 0.32, 0, 1);
  const e = t * t * (3 - 2 * t);
  const a = WORLD[i + 1], b = WORLD[((i + 1) % 8) + 1];
  return {
    tint: rgbStr(mixRGB(a.tint, b.tint, e)),
    op: a.op + (b.op - a.op) * e,
    lamp: a.lamp + (b.lamp - a.lamp) * e,
    mist: a.mist + (b.mist - a.mist) * e
  };
}

function hex2rgb(h){
  const n = parseInt(h.slice(1), 16);
  return [ (n >> 16) & 255, (n >> 8) & 255, n & 255 ];
}
function mixRGB(a, b, t){
  const A = hex2rgb(a), B = hex2rgb(b);
  return [ A[0] + (B[0]-A[0])*t, A[1] + (B[1]-A[1])*t, A[2] + (B[2]-A[2])*t ].map(Math.round);
}
function rgbStr(c){ return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
function lum(c){
  const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
  return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]);
}
/* each watch holds its colour and hands over quickly at the boundary, so
   midday stays ochre instead of drifting through mud on the way */
function blendAt(table, fraction, holdAt){
  const f = clamp(fraction, 0, 0.999999);
  const p = f * 8;
  const i = Math.floor(p) % 8;
  const w = p - Math.floor(p);
  const t = clamp((w - holdAt) / (1 - holdAt), 0, 1);
  const e = t * t * (3 - 2 * t);
  const a = table[i + 1], b = table[((i + 1) % 8) + 1];
  const out = {};
  Object.keys(a).forEach(k => {
    out[k] = mixRGB(a[k], b[k], e);
    out[k + 'RGB'] = out[k].join(',');
    out[k] = rgbStr(out[k]);
  });
  return out;
}

function paletteAt(fraction){
  const out = blendAt(PALETTES, fraction, 0.72);
  out.L = lum(out.D) * 0.55 + lum(out.B) * 0.45;
  return out;
}
function chromeAt(fraction){
  return blendAt(CHROME, fraction, 0.68);
}

/* ---------------- state ---------------- */
const state = {
  lat: 40.71, lon: -74.01, place: 'New York', custom: false, tz: 'America/New_York',
  tonic: 1,                 // semitones above C  → C#
  cents: 0,                  // fine tuning, -50..+50 cents
  tala: 'teentaal',          // the tabla's tala
  volume: 0.7,
  scrub: null,              // Date when travelling; null = live
  frac: 0,
  cycle: null,
  raga: null,
  prahar: 1,
  pinned: null,             // a raga pinned by the season card or the rim
  preview: null,            // raga under the cursor on the rim
  started: false,
  spinV: 0,
  painted: true              // the painted look: bloom, the brush and the vignette
};

const TONICS = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];

/* Devanagari digits for the chakra's hour ring */
const DEV_DIGITS = ['०','१','२','३','४','५','६','७','८','९'];
function devNum(n){
  return String(n).split('').map(d => DEV_DIGITS[+d]).join('');
}

RC.RAD = RAD;
RC.clamp = clamp;
RC.NOTES = NOTES;
RC.parseTok = parseTok;
RC.mod12 = mod12;
RC.seq = seq;
RC.RAGAS = RAGAS;
RC.RIM = RIM;
RC.PRAHAR_RAGAS = PRAHAR_RAGAS;
RC.PRAHAR_NAME = PRAHAR_NAME;
RC.CITIES = CITIES;
RC.TALAS = TALAS;
RC.MUHURTAS = MUHURTAS;
RC.PALETTES = PALETTES;
RC.CHROME = CHROME;
RC.paletteAt = paletteAt;
RC.chromeAt = chromeAt;
RC.worldAt = worldAt;
RC.state = state;
RC.TONICS = TONICS;
RC.devNum = devNum;
RC.hex2rgb = hex2rgb;
RC.rgbStr = rgbStr;
RC.lum = lum;
})(window.RC);