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
- `js/audio.js` — recorded tanpura loops with crossfade and a synthesised fallback, pakad bansuri, teentaal tabla, iPhone unlock.
- `js/chakra.js` — the SVG chakra. `js/app.js` — the frame loop, palette, scrub (wraps through sunrise), sheets, `placeLayout`, share card.
- `js/scene/scene.js` — renderer, camera framing, `window.RC3D` (`tick`, `setPointer`, `setPainted`, `reframe`, `hitIdol`).
- `js/scene/sky.js` — Sky shader, night dome, stars, moon, sun/moon/hemisphere lights, fog, exposure, and a sky-based environment map. Writes `ctx.light` = `{dir, el, day, night, dusk, dawn}` (0..1) that every other module reads.
- `js/scene/water.js` — the mirrored river (three.js `Water`, ripple normals painted in code) and lotus leaves.
- `js/scene/shrine.js` — `IDOL` (height 7.6 m, at z = 28), the lotus, the murti and its gilding, her lights, halo, aura, diyas, the swan, tap-to-open.
- `js/scene/city.js` — `PLAN` and `buildCity`: ghats, quay and stalls, wall, watchtowers, gatehouse, townhouses, stupa, Ashokan pillar, palms, ashoka trees, banyan, far trees, banners, night lamps. All painted textures live here.
- `js/scene/people.js` — the crowd by hour (bathers, sitters, merchants, walkers), the cargo barge, the royal barge, birds.
- `js/scene/effects.js` — bloom, Kuwahara brush and vignette ("painted look", off by default). `js/scene/util.js` — seeded random, `canvasTex`, `glowTex`, `moonTex` (the other helpers there are unused now).
- `assets/models/saraswati.glb` (181,736 tris), `saraswati-mobile.glb` (83,648) — "Saraswati Res" by Song.Borin, CC BY 4.0; 1 unit tall, base y = 0, facing +Z, meshopt-compressed. Credited in About and README.
- `assets/audio/tanpura-csharp-pa.m4a`, `tanpura-csharp-ma.m4a` — 80 s seamless loops, Sa = C♯.
- `docs/screenshots/` — 1440×900 and 375×812 at 06:30, 13:00, 18:00, 23:00 (New York, 17 Dec).

## How the scene works

- **Framing.** The layout leaves `#sceneWindow` empty. `scene.js` reads its rectangle (`readFocus`), keeps a fixed lens (`VIEW.fov`: 50° wide screens, 60° tall ones), moves the camera as close as needed for her to fill `VIEW.fill` (80%) of the window's height, and shifts the lens with `camera.setViewOffset` so she lands in the window's centre. `app.js` calls `RC3D.reframe()` after every layout change.
- **Light.** `sky.js` places the sun from the cycle (east on the left, swinging to the side so faces get modelling shadows), and sets fog, exposure (`0.46 + 0.06·day + 0.2·night`), and the environment map (re-rendered at most every 0.7 s, through a 72% black veil so the bright Sky shader doesn't flood the scene).
- **Saraswati.** `markGilding()` measures, per vertex, how sharply the surface turns (mean `1 − n·n'` over neighbours, smoothed twice). The sharpest 20–44% (fine work: crown, jewellery, veena carving, sari borders) becomes gold via the `aMark` attribute; the bottom 15–23% of the sculpture (its rock seat) is plain stone. `idolMaterial()` injects this into a `MeshPhysicalMaterial` and scales image-based light by it (marble takes little, gold a lot). She uses her own studio reflection (`RoomEnvironment`), so the gold gleams at night too. Her key, rim and low lights rise with `glow = max(night, 0.8·dusk)`.
- **City.** Every part is pushed into a per-material list (`add(key, geo, tint)`), then merged into one mesh per material: about 20 draw calls for the whole city. House colour is a vertex tint over one painted facade texture (a bay of one floor: frieze, cornice, gavaksha with jali); its emissive map lights the windows at night.
- **People.** `LEVEL` gives how many of each kind are out at a local hour; each figure has a threshold `u` and fades by scale.

## Status

Finished: the clock, the raga name back in the nave, the recorded tanpura, the riverfront scene, the gilded murti on the lotus, day/dusk/night lighting, the desktop, tablet and phone layouts, tap-to-read on Saraswati.

## Known issues and next ideas

1. Saraswati's forms by prahar (Gayatri at dawn, Savitri at midday, the classical form at dusk, Matangi, Nila Saraswati) are planned but not built. The cheapest first step is a per-form aura colour and caption in `shrine.js`.
2. The gilding is a heuristic: a few smooth ornaments stay marble and a few folds of drapery turn gold. A hand-painted mask (vertex colours painted in Blender) would be exact.
3. The Ashokan pillar's lion is a simple stand-in of spheres; the stupa's torana has no carved panels.
4. People are simple figures (no arms); fine at this distance, crude if the camera ever comes closer.
5. Rendering was tested headless (SwiftShader) at 1440×900, 1280×800, 820×1180, 390×844, 375×812 and 375×667, not yet on a real phone GPU. If phones struggle, lower `res` in `water.js` (reflection texture, 384 on phones) and the crowd `N` in `people.js` first.
6. The phone pages below the keyboard (Sadhana controls, Aroha/Avaroha, The Raga, Find your raga) still use the older panel styling.
7. Next phases still to do from the original plan: the onboarding walkthrough, the sitar voice on the keyboard, recordings of masters, Name-that-raga.
