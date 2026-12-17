# Raga Clock

Raga Clock tells you which Hindustani classical raga belongs to this moment. Its face is the Ashoka chakra of the Sarnath capital, twenty-four spokes for the twenty-four hours, ringed by the eight prahars counted from your local sunrise; the clock reads your sunrise, names the raga of the hour in Devanagari, Urdu in Nastaliq and English, counts the ancient muhurta and ghati, and sets it over a hand-drawn ragamala scene that changes with the watch of the day, with a live tanpura drone, a playable three-script keyboard, a bansuri pakad and a teentaal tabla.

**Live site:** https://sormazi.github.io/raga-clock/

The clock face is the Ashoka chakra of the Sarnath capital, used as a 24-hour dial: a spoke for each hour, with Devanagari numerals १–२४ (and small Hindu-Arabic numerals beneath) inside the rim, the eight prahars as arcs around the outside. Grab it to spin through the day, or tap a spoke to jump to that hour.

## The prahar system

Hindustani music divides the day into eight watches called prahars, counted from sunrise. This clock does not use equal clock hours: it splits your real sunrise-to-sunset into four day prahars and sunset-to-next-sunrise into four night prahars, so the watches lengthen in summer and shorten in winter. The chakra's rim shows all eight watches as unequal arcs, with the raga names of each hour around the rim. Ragas are assigned in the Bhatkhande tradition: Bhairav and Ahir Bhairav at dawn, Todi and Bilawal in the morning, Brindavani Sarang and Bhimpalasi at midday, Multani and Puriya Dhanashri in the late afternoon, Yaman and Bhupali at dusk, Bihag, Kedar and Desh at night, Malkauns and Darbari Kanada late, and Sohini and Lalit before dawn. Basant and Bahar are offered in spring, Miyan ki Malhar and Megh in the monsoon.

## Credits

All illustrations, instrument sounds and interface elements are generated in code: the ragamala scenes and the chakra are drawn in SVG or canvas, and the tanpura, bansuri and tabla are synthesised with the Web Audio API. There are no image or audio files. Raga data follows the Bhatkhande tradition, cross-checked against Bor and Rao's *The Raga Guide*; the thirty muhurtas follow the standard list given for Wikipedia's *Muhurta* article, corroborated by the Vedic and Puranic glossaries on Wisdom Library.

## Licence

MIT
