# Raga Clock — handoff

A Hindustani clock: a 24-hour Ashoka chakra with the raga of the hour in its centre, a recorded
tanpura drone, a three-script keyboard, and a real-time Three.js view of Mauryan Pataliputra
from the river, with a gilded murti of Saraswati floating on a lotus at its heart. The scene
follows the place's sunrise, sunset and the eight prahars. Everything except the Saraswati
model and the tanpura recordings is generated in code.

## Files

- `index.html` — the page: `#stage` (canvas), `#sceneWindow` (empty; where Saraswati is framed), the clock, the raga panel, the keyboard, the More drawer, the sheets and their text.
- `css/app.css` — the design system (top half) and the layouts (bottom half, after "the window left for Saraswati"): stacked below 1100px (two-row keyboard below 700px), three-column grid at ≥1100px.
- `js/data.js` — ragas (`drone`: 'P' Pa–Sa, 'M' shuddh Ma–Sa, 'N' Ni–Sa), prahars, muhurtas, cities, palettes, `RC.state`.
- `js/solar.js` — sunrise, sunset, cycle, prahar and muhurta arithmetic.
- `js/audio.js` — recorded tanpura in ten keys (on demand, crossfades, fallback), tala engine and bols, pakad bansuri, iPhone unlock.
- `js/pitch.js` — YIN microphone pitch tracker (`RC.Pitch`, `rc:pitch`). `js/practice.js` — alankars, riyaz log, recording (`RC.Practice`).
- `js/chakra.js` — the SVG chakra. `js/app.js` — the frame loop, palette, scrub (wraps through sunrise), sheets, `placeLayout`, share card.
- `js/scene/scene.js` — renderer, camera framing, `window.RC3D` (`tick`, `setPointer`, `setPainted`, `reframe`, `hitIdol`).
- `js/scene/sky.js` — Sky shader, night dome, stars, moon, sun/moon/hemisphere lights, fog, exposure, and a sky-based environment map. Writes `ctx.light` = `{dir, el, day, night, dusk, dawn}` (0..1) that every other module reads.
- `js/scene/water.js` — the mirrored river (three.js `Water`, ripple normals painted in code) and lotus leaves.
- `js/scene/shrine.js` — `IDOL` (height 7.6 m, at z = 28), the lotus, the murti and its gilding, her lights, halo, aura, diyas, the swan, tap-to-open.
- `js/scene/city.js` — `PLAN` and `buildCity`: ghats, quay and stalls, wall, watchtowers, gatehouse, townhouses, stupa, Ashokan pillar, palms, ashoka trees, banyan, far trees, banners, night lamps. All painted textures live here.
- `js/scene/people.js` — the crowd by hour (bathers, sitters, merchants, walkers), the cargo barge, the royal barge, birds.
- `js/scene/effects.js` — bloom, Kuwahara brush and vignette ("painted look", off by default). `js/scene/util.js` — seeded random, `canvasTex`, `glowTex`, `moonTex` (the other helpers there are unused now).
- `assets/models/saraswati.glb` (181,736 tris), `saraswati-mobile.glb` (83,648) — "Saraswati Res" by Song.Borin, CC BY 4.0; 1 unit tall, base y = 0, facing +Z, meshopt-compressed. Credited in About and README.
- `assets/audio/tanpura/<key>-pa.m4a` (C, C♯, D, D♯, E, F, F♯, G, A, A♯), `cs-ma.m4a` — 80 s seamless loops, −18 LUFS; old `tanpura-csharp-*.m4a` remain unused.
- `docs/screenshots/` — 1440×900 and 375×812 at 06:30, 13:00, 18:00, 23:00 (New York, 17 Dec).

## How the scene works

- **Framing.** The layout leaves `#sceneWindow` empty. `scene.js` reads its rectangle (`readFocus`), keeps a fixed lens (`VIEW.fov`: 50° wide screens, 60° tall ones), moves the camera as close as needed for her to fill `VIEW.fill` (80%) of the window's height, and shifts the lens with `camera.setViewOffset` so she lands in the window's centre. `app.js` calls `RC3D.reframe()` after every layout change.
- **Light.** `sky.js` places the sun from the cycle (east on the left, swinging to the side so faces get modelling shadows), and sets fog, exposure (`0.46 + 0.06·day + 0.2·night`), and the environment map (re-rendered at most every 0.7 s, through a 72% black veil so the bright Sky shader doesn't flood the scene).
- **Saraswati.** `markGilding()` measures, per vertex, how sharply the surface turns (mean `1 − n·n'` over neighbours, smoothed twice). The sharpest 20–44% (fine work: crown, jewellery, veena carving, sari borders) becomes gold via the `aMark` attribute; the bottom 15–23% of the sculpture (its rock seat) is plain stone. `idolMaterial()` injects this into a `MeshPhysicalMaterial` and scales image-based light by it (marble takes little, gold a lot). She uses her own studio reflection (`RoomEnvironment`), so the gold gleams at night too. Her key, rim and low lights rise with `glow = max(night, 0.8·dusk)`.
- **City.** Every part is pushed into a per-material list (`add(key, geo, tint)`), then merged into one mesh per material: about 20 draw calls for the whole city. House colour is a vertex tint over one painted facade texture (a bay of one floor: frieze, cornice, gavaksha with jali); its emissive map lights the windows at night.
- **People.** `LEVEL` gives how many of each kind are out at a local hour; each figure has a threshold `u` and fades by scale.

## The city view (Phase 2)

- `js/cityview.js` — the button (`#cityBtn`, inside `#sceneWindow`), a desktop scroll over the scene, a two-finger pinch on phones and Escape call `RC3D.showCity(on)`.
- `js/scene/scene.js` — `WIDE` holds the aerial poses (`wide` for landscape screens, `tall` for portrait) and the move's length (5.2 s). `moveCamera()` eases between the close pose and the aerial pose with smootherstep: the camera pulls back first and rises a moment later, the lens widens and re-centres. `body.city-view` fades the interface out at once; it returns 2.8 s into the way back. `RC3D.setQuality('low')` drops the pixel ratio to 1 and turns shadows off.
- `js/scene/city.js` — the city behind the river wall (`CITY` bounds, `reserved` footprints): a grid of lanes and townhouses (460 desktop, 220 phone), the main avenue inland from the gate, the 80-pillared hall at Kumhrar (10 × 8 polished pillars under a timber and tile roof), a royal precinct with a three-storey hall, pavilions and a tank, two gardens, and `wallRun()` closing the city on three sides with towers every 42 m and a moat.
- Saraswati's card now names the akshamala (prayer beads) in place of "rosary".

## Status

Finished: the clock, the raga name back in the nave, the recorded tanpura, the riverfront scene, the gilded murti on the lotus, day/dusk/night lighting, the desktop, tablet and phone layouts, tap-to-read on Saraswati.

## Part C (engines)

Only `js/audio.js`, `js/data.js`, `js/app.js` (where a step said so), the new `js/pitch.js` and `js/practice.js`, `index.html` (script tags and the hidden `#practiceHooks` section), this file and `README.md` were edited; nothing in `css/` or `js/scene/`.

- **Tanpura in every key.** `assets/audio/tanpura/<key>-<tuning>.m4a` — C, C♯, D, D♯, E, F, F♯, G, A, A♯ in Pa–Sa (ten files) and C♯ in Ma–Sa (one). `TANPURA_FILES` in `audio.js` is the manifest (one line to change); `TANPURA_KEYS` maps a tonic index to its filename. `candidates()` lists the recordings for the present tonic (nearest first, ±2 semitones), Ma–Sa falling back to the same key's Pa–Sa; `makeTarget(fade)` loads only the needed file on demand and `useSlot` sets `playbackRate = 2^(-shift/12)`. `TONIC_FADE` 1.5 s on a tonic change, `TUNING_FADE` 3 s when the raga's tuning changes; `startLoops(2)`, `stopLoops(1.5)`, `fadeSlot`. `synthFallback()` starts the synthesised tanpura only if no candidate loads. Old `tanpura-csharp-*.m4a` files remain, unused. `updateDroneLine()` now reads the playing slot's tuning (`Pa–Sa` / `Ma–Sa` only). Tested: all 12 tonics with Yaman and with Malkauns — every tonic played a recording; expected rates 1.0595 (shift −1), 0.9439 (+1), 1.1225 (−2), 0.8909 (+2). Fallback tested by failing the fetches: tonic 5 (F) fell back to the synthesis (`synth: true`, `failed: true`).
- **Fine tuning.** `state.cents` (−50..+50), `RC.setCents(n)` and `Audio.setCents(n)`; every oscillator, Karplus source, flute and tabla source gets `detune` = cents; saved in `ragaClock` (`cents`). Tested: 25 restored after reload and reached the loaded slot's `detune`.
- **Talas.** `RC.TALAS` in `data.js`: `beats`, `vibhag`, `bols[{en,dev}]`, `sam`, `khali`. Sources: Wikipedia (Teental, Ektal, Jhaptal, Rupak Tala, Keherwa), TablaFocus, Tanpura.online, RāgāKit. Teentaal 16 (4+4+4+4, khali 9); Ektaal 12 (2×6, khali 3, 7); Jhaptaal 10 (2+3+2+3, khali 6); Rupak 7 (3+2+2, sam and khali 1); Keherwa 8 (4+4, khali 5); Dadra 6 (3+3, khali 4). `BOL` in `audio.js` has one function per bol (dha, dhin, dhi, tin, ta, tu, na, ti, ra, ki, ge, ka, kat, dhage, tirakita); khali skips the bayan. `RC.setTala(key)`, `Audio.setTala(key)`. `onBeat` gets `{ beat (0-based), sam, khali, vibhag }`. `buildBeats()` draws the tala's beats and marks sam and khali; `beatHit(ev)` labels Sam / Khali / number. Tested: each tala's beat count, sam and khali markers; first tabla beat arrived as "Sam"; time is saved in `ragaClock` (`tala`).
- **Pitch (engine).** `js/pitch.js`: `RC.Pitch.start()`, `.stop()`, `.detect(buf, sr)`, `.toSwara(freq)`, `.saFreq()`, `.running`. YIN on 2048 samples (half window 1024), 30 times a second, RMS gate 0.008, YIN threshold 0.12, median of the last 5 frames. `rc:pitch` events carry `{ freq, swara, octave: mandra|madhya|taar, cents, inRaga }`. `#pitchBtn` / `#pitchOut` are the plain test hooks. Tested with software sines: 82.41–783.99 Hz error 0–0.2 cents; with noise (SNR about 14 dB) 2.7–3.5 cents at 220/440 Hz and 24 cents at 110 Hz; silence and white noise returned nothing. `toSwara` at Sa = F (state.tonic 5): Sa → S madhya 0, +2 → R, +1 → r, −12 → S mandra, +12 → S taar, +6 → M, −16.14 → d mandra −14 cents, −0.44 → S −44 cents; inRaga true only for Bhairav's notes; cents 25 raised Sa by 1.0145. The microphone itself was refused in the test browser (no permission), so only the refusal path ran.
- **Practice.** `js/practice.js`: `RC.Practice.alankars()` → 4 `{ name, notes }` (`1-2-3 ↑`, `1-2-3-4 ↑`, `1-3-2-4 ↑`, `1-2-3 ↓`), built from the raga's aroha tokens by pitch (upper Sa on top). `playAlankar(index, tempo)` → `Audio.playSemis(semis, 60/tempo)` (new in `audio.js`) and `RC.app.flashKey(semi)`. `startSession()`, `endSession()`, `history()`, key `ragaClock.riyaz.v1` (up to 200 entries `{ date, raga, en, minutes }`). `record()`, `stopRecording()` (MediaRecorder, blob URL), `recording`, `recordingURL`. Hooks: `#alankarSel`, `#alankarBtn`, `#sessionBtn`, `#sessionEndBtn`, `#sessionList`, `#recBtn`, `#recAudio`, `#talaSel`, `#centsRange`, `#centsOut` (all inside `#practiceHooks hidden`). Tested: Bhairav's four alankars (18/20/20/18 notes, 0..24), the first note lit its key, the step was 0.625 s at tempo 96; a session logged Bhairav, 1 min, and the list drew it; the microphone/MediaRecorder was refused as above.
- **Deep links and keys.** `setPinned(key)` in `app.js` writes the hash (`#yaman`); `ragaFromHash()` accepts only `^[a-z_]+$` keys in `RAGAS`; `applyHash` runs at boot and on `hashchange`. `bindKeyboard()` maps A S D F G H J K to Sa, Re, Ga, Ma, Pa, Dha, Ni and the upper Sa (24, the same semi the upper Sa key carries) and W E T Y U to komal Re, komal Ga, tivra Ma, komal Dha, komal Ni; inputs, textareas, selects, contenteditable and modifier keys are ignored. Tested: `#yaman` and `#malkauns` pinned their ragas; `a` → key 0, `w` → key 1, `k` → the upper Sa key; a key typed into `#dateIn` did nothing.
- **Adaptive quality.** `watchFps(t)` in `frame()`: if the average is under 40 fps over 3 s, calls `window.RC3D.setQuality('low')` when it is a function and logs once. Tested by slowing rAF to 50 ms: `setQuality('low')` was called once after about 6 s.
- **Not tested by ear.** The automated browser kept the AudioContext suspended and refused the microphone: the tanpura's loudness (`LOOP_LEVEL` 0.6) and the fades/crossfades (2 s, 1.5 s, 3 s), the rate glide (tau 0.04 s), the detune audible effect, the tabla bols and the alankar voice were scheduled but not heard.
- **Quirks seen.** An upper Sa token ("S'") parses to semi 24 (NOTES.S2.semi 12 plus the octave 12), so the upper Sa key, the keyboard's K, the pakad's S' and the alankars' top play two octaves above the middle Sa (1108 Hz at C♯); changing NOTES.S2.semi to 0 would make them all the true upper Sa. `state.tala` defaults to teentaal; `#beatsCtl .lbl` shows the tala's English name.

## Known issues and next ideas

1. Saraswati's forms by prahar (Gayatri at dawn, Savitri at midday, the classical form at dusk, Matangi, Nila Saraswati) are planned but not built. The cheapest first step is a per-form aura colour and caption in `shrine.js`.
2. The gilding is a heuristic: a few smooth ornaments stay marble and a few folds of drapery turn gold. A hand-painted mask (vertex colours painted in Blender) would be exact.
3. The Ashokan pillar's lion is a simple stand-in of spheres; the stupa's torana has no carved panels.
4. People are simple figures (no arms); fine at this distance, crude if the camera ever comes closer.
5. Rendering was tested headless (SwiftShader) at 1440×900, 1280×800, 820×1180, 390×844, 375×812 and 375×667, not yet on a real phone GPU. If phones struggle, lower `res` in `water.js` (reflection texture, 384 on phones) and the crowd `N` in `people.js` first.
6. The phone pages below the keyboard (Sadhana controls, Aroha/Avaroha, The Raga, Find your raga) still use the older panel styling.
7. Next phases still to do from the original plan: the onboarding walkthrough, the sitar voice on the keyboard, recordings of masters, Name-that-raga.
