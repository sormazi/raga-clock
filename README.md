# Raga Clock

Raga Clock tells you which Hindustani classical raga belongs to this moment. It reads your local sunrise, splits the day into the eight traditional watches (prahars), and lights up the raga of the hour in three scripts — Devanagari, Urdu in Nastaliq, and English — over a hand-drawn ragamala scene that changes with the time of day, with a live tanpura drone, a playable three-script keyboard, a bansuri pakad and a teentaal tabla.

**Live site:** https://sormazi.github.io/raga-clock/

## The prahar system

Hindustani music divides the day into eight watches called prahars, counted from sunrise. This clock does not use equal clock hours: it splits your real sunrise-to-sunset into four day prahars and sunset-to-next-sunrise into four night prahars, so the watches lengthen in summer and shorten in winter. The dial shows all eight watches as unequal segments, with the raga names of each hour around the rim. Ragas are assigned in the Bhatkhande tradition: Bhairav and Ahir Bhairav at dawn, Todi and Bilawal in the morning, Brindavani Sarang and Bhimpalasi at midday, Multani and Puriya Dhanashri in the late afternoon, Yaman and Bhupali at dusk, Bihag, Kedar and Desh at night, Malkauns and Darbari Kanada late, and Sohini and Lalit before dawn. Basant and Bahar are offered in spring, Miyan ki Malhar and Megh in the monsoon.

## Credits

All illustrations, instrument sounds and interface elements are generated in code: the ragamala scenes are drawn in SVG, and the tanpura, bansuri and tabla are synthesised with the Web Audio API. There are no image or audio files. Raga data follows the Bhatkhande tradition, cross-checked against Bor and Rao's *The Raga Guide*.

## Licence

MIT
