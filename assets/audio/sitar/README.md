# Sitar notes

One recorded sitar pluck per semitone, C3 to C6 (`<name><octave>.mp3`, flats as `Db`, `Eb`, `Gb`, `Ab`, `Bb`).

Source: the sitar of the **MusyngKite** General MIDI soundfont, as rendered to per-note MP3 by [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) (`MusyngKite/sitar-mp3/`).
Licence: [Creative Commons Attribution-ShareAlike 3.0](https://creativecommons.org/licenses/by-sa/3.0/). These files keep that licence; the credit is in the page footer.

Checked on download: C4 at 261.4 Hz, A4 at 439.7 Hz (−1.3 cents), each note about 3.2 s with a slow decay. They are quiet in the source (peak about 0.04), so `audio.js` scales each to a 0.9 peak as it loads.
