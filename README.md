# Raga Clock

Raga Clock tells you which Hindustani classical raga belongs to this moment. Its face is the Ashoka chakra of the Sarnath capital, twenty-four spokes for the twenty-four hours, ringed by the eight prahars counted from your local sunrise. Behind it the page looks across the river at Mauryan Pataliputra, its ghats, timber walls, gatehouse, painted townhouses, stupa and Ashokan pillar, while a gilded marble murti of Saraswati, goddess of knowledge and music, floats on a lotus in the water. The city's light and life keep the hour with you.

**Live site:** https://sormazi.github.io/raga-clock/

The clock face is the Ashoka chakra of the Sarnath capital, used as a 24-hour dial: a spoke for each hour, with Devanagari numerals १–२४ (and small Hindu-Arabic numerals beneath) inside the rim, the eight prahars as arcs around the outside. Grab it to spin through the day, or tap a spoke to jump to that hour.

## The prahar system

Hindustani music divides the day into eight watches called prahars, counted from sunrise. This clock does not use equal clock hours: it splits your real sunrise-to-sunset into four day prahars and sunset-to-next-sunrise into four night prahars, so the watches lengthen in summer and shorten in winter. The chakra's rim shows all eight watches as unequal arcs, with the raga names of each hour around the rim. Ragas are assigned in the Bhatkhande tradition: Bhairav and Ahir Bhairav at dawn, Todi and Bilawal in the morning, Brindavani Sarang and Bhimpalasi at midday, Multani and Puriya Dhanashri in the late afternoon, Yaman and Bhupali at dusk, Bihag, Kedar and Desh at night, Malkauns and Darbari Kanada late, and Sohini and Lalit before dawn. Basant and Bahar are offered in spring, Miyan ki Malhar and Megh in the monsoon.

## Credits

Saraswati model: "Saraswati Res" by Song.Borin (https://sketchfab.com/3d-models/saraswati-res-58420a53f88f40e68100f336590a0919), licensed CC BY 4.0. Modified: merged, rescaled and compressed for the web.

Tanpura recordings: ten eighty-second C♯ loops (Pa–Sa: C, C♯, D, D♯, E, F, F♯, G, A, A♯; Ma–Sa: C♯), edited for Raga Clock.

The river, the city of Pataliputra and the chakra are built in code (Three.js and SVG); the bansuri pakad and the tabla (teentaal, ektaal, jhaptaal, rupak, keherwa, dadra) are synthesised with the Web Audio API, and the interface type is set in Cormorant Garamond, Tiro Devanagari Hindi and Noto Nastaliq Urdu. Raga data follows the Bhatkhande tradition, cross-checked against Bor and Rao's *The Raga Guide*; the thirty muhurtas follow the standard list given for Wikipedia's *Muhurta* article, corroborated by the Vedic and Puranic glossaries on Wisdom Library.

## Practice

A hash of a raga key (#yaman) pins that raga. The computer keyboard plays the swaras (A S D F G H J K, and W E T Y U for the komal notes and tivra Ma). The page also tracks the sung pitch against the Sa, builds alankars from the raga's own notes, keeps a private riyaz log in the browser, and records the practice. Tala and fine-tuning data are credited in HANDOFF.md.

## Place and settings

The place sheet searches 257 cities by name or country, without regard to accents, and "Use my location" names the nearest city while keeping the exact coordinates. On a first visit the clock chooses the largest city of your browser's time zone (New York if there is none); on screens 1100px and wider the place and its coordinates stand at the top right of the bar. Every lasting choice — tanpura and tabla, volume, tonic, fine tuning, tala, tempo and place — goes through one settings layer (`RC.Settings` in `js/settings.js`), which applies it, saves it in the browser and announces it with an `rc:setting` event.

## Licence

MIT
