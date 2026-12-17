# Raga Clock

Raga Clock tells you which Hindustani classical raga belongs to this moment. Its face is the Ashoka chakra of the Sarnath capital, twenty-four spokes for the twenty-four hours, ringed by the eight prahars counted from your local sunrise. Above it the page looks through a carved Sanchi-style gateway into Mauryan Pataliputra on the river Saraswati, where the goddess sits on her lotus with the veena, the pustaka and her hamsa, and the city keeps the hour with you — bathers at dawn, weavers and bullock carts in the morning, the midday crowd and its elephant, lamps and musicians at dusk, the watchman and the mist before dawn. The raga of the hour is named in Devanagari, Urdu in Nastaliq and English, the ancient muhurta and ghati are counted, and a recorded tanpura drone, a three-script keyboard, a bansuri pakad and a teentaal tabla sit beneath. Saraswati herself sits on the lotus at the shrine.

**Live site:** https://sormazi.github.io/raga-clock/

The clock face is the Ashoka chakra of the Sarnath capital, used as a 24-hour dial: a spoke for each hour, with Devanagari numerals १–२४ (and small Hindu-Arabic numerals beneath) inside the rim, the eight prahars as arcs around the outside. Grab it to spin through the day, or tap a spoke to jump to that hour.

## The prahar system

Hindustani music divides the day into eight watches called prahars, counted from sunrise. This clock does not use equal clock hours: it splits your real sunrise-to-sunset into four day prahars and sunset-to-next-sunrise into four night prahars, so the watches lengthen in summer and shorten in winter. The chakra's rim shows all eight watches as unequal arcs, with the raga names of each hour around the rim. Ragas are assigned in the Bhatkhande tradition: Bhairav and Ahir Bhairav at dawn, Todi and Bilawal in the morning, Brindavani Sarang and Bhimpalasi at midday, Multani and Puriya Dhanashri in the late afternoon, Yaman and Bhupali at dusk, Bihag, Kedar and Desh at night, Malkauns and Darbari Kanada late, and Sohini and Lalit before dawn. Basant and Bahar are offered in spring, Miyan ki Malhar and Megh in the monsoon.

## The tanpura

The drone is a recorded tanpura in two 80-second loops at Sa = C♯, one tuned Pa–Sa and one tuned Ma–Sa. Once Begin is tapped both are fetched and decoded; the raga's drone pattern picks the loop (Pa–Sa ragas and Ni–Sa ragas take Pa–Sa, Ma–Sa ragas take Ma–Sa), and a change of pattern crossfades the two over three seconds, so the drone never stops or restarts. Tonics from B to D♯ change the playback rate; any other tonic, or a failure to load the files, falls back to a synthesised tanpura of four plucked strings. On iPhone the page claims the media audio channel on Begin, so the silent switch does not mute it.

## Credits

Saraswati model: "Saraswati Res" by Song.Borin (https://sketchfab.com/3d-models/saraswati-res-58420a53f88f40e68100f336590a0919), licensed CC BY 4.0. Modified: merged, rescaled and compressed for the web.

Tanpura recording: a recorded tanpura at Sa = C♯, two eighty-second loops (Pa–Sa and Ma–Sa), edited for Raga Clock.

The gateway, the city of Pataliputra and the chakra are drawn in code (Three.js and SVG); the bansuri pakad and the teentaal tabla are synthesised with the Web Audio API, and the interface type is set in Cormorant Garamond, Tiro Devanagari Hindi and Noto Nastaliq Urdu. Raga data follows the Bhatkhande tradition, cross-checked against Bor and Rao's *The Raga Guide*; the thirty muhurtas follow the standard list given for Wikipedia's *Muhurta* article, corroborated by the Vedic and Puranic glossaries on Wisdom Library.

## Licence

MIT
