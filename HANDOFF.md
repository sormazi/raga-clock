# Raga Clock — handoff

A Hindustani clock: a 24-hour Ashoka chakra, the raga of the hour, a tanpura drone, a
three-script keyboard, and a real-time Three.js Pataliputra on the Saraswati that follows
the place's sunrise, sunset and the eight prahars. Everything is generated in code.

## Files

- `index.html` — the page: the stage canvas, the clock, the raga panel, the keyboard bar, the More drawer, the sheets and their text.
- `css/app.css` — the design system and the three layouts (desktop ≥1100px, tablet 700–1100px, phone <700px).
- `js/data.js` — ragas, prahars, muhurta names, cities, palettes, chrome, world light, `RC.state`.
- `js/solar.js` — sunrise, sunset, cycle, prahar and muhurta arithmetic for the place.
- `js/audio.js` — recorded tanpura loops (fallback: synthesised), pakad bansuri, teentaal tabla, iPhone unlock.
- `js/chakra.js` — the SVG chakra: spokes, hours, prahar arcs, rim ragas, the sun/moon marker.
- `js/app.js` — the frame loop, palette, scrub, sheets, layout moves (`placeLayout`), share card.
- `js/scene/scene.js` — renderer, camera `VIEW`, the tick (`window.RC3D`) and the builders' order.
- `js/scene/util.js` — seeded random and every canvas texture/material (plaster, brick, timber, stone, cloth, glow).
- `js/scene/city.js` — `PLAN` and `buildCity`: palisade, houses, bazaar, plaza, torana, ghat, trees, the sight line.
- `js/scene/sky.js` — `buildSky`: Sky shader, sun/moon lights, moon, stars, fog and lamp colours by the hour.
- `js/scene/water.js` — `buildWater`: the river shader, sky reflection, orb sparkle, fog, riverbed.
- `js/scene/shrine.js` — `buildShrine`: lotus throne, veena, manuscript, halo, diyas, hamsa; `loadSaraswati` / `placeSaraswati` put the GLB on the lotus.
- `assets/audio/tanpura-csharp-pa.m4a`, `tanpura-csharp-ma.m4a` — the recorded tanpura, 80 s stereo AAC, Sa = C♯.
- `assets/models/saraswati.glb` (181,736 tris), `saraswati-mobile.glb` (83,648) — meshopt-quantized GLBs, 1 unit tall, base y = 0, facing +Z.
- `js/scene/people.js` — `buildPeople`: instanced walkers and bathers, bullock carts, elephant, watchman, birds.
- `js/scene/effects.js` — `buildEffects`: bloom, Kuwahara pass, vignette, the painted-look toggle.
- `HANDOFF.md` — this file; `docs/screenshots/` — 1440×900 and 375×812 screenshots at 06:30, 13:00, 18:00, 23:00; `README.md`, `LICENSE`, `.nojekyll` — repository basics.

## How it works

- Time: `RC.cycleAt`, `RC.fracOf`, `RC.praharAt`, `RC.cycleBounds`; the frame passes the hour to
  the city with `window.RC3D.tick(now, frac, isDay, cyc, t)`; the scrub is a place-time Date in
  `RC.state.scrub`, the chakra's arrows step 1/48 of the face, Escape or "Return to now" returns.
- Camera: `VIEW` in `scene.js` — `fov 38`, `pos (18, 34, 100)`, `look (-55, 2, 9)`, `drift 0.7`,
  `pointer 1.8`; it is off under `prefers-reduced-motion`. The look keeps the shrine in the strip
  between the clock (ends at ≈ 60vh) and the raga panel (left edge at 100% − 392px).
- Plan: `PLAN` in `city.js`, in metres — `gnd 2.2`, `riverEdge -52`, `bank -44`, walls x −42..110
  z −102..86 h 4.6, bazaar x 0..14 z −98..86, ghatPath z 4..20, plaza (38, 34) r 12, torana
  (−42, 12) half 6.4, ghat x −52..−44 z −74..78, `shrineSite (-49.9, 26)`. `SIGHT` {dx 0.66,
  dz 0.75, len 52, half 4.6, spread 0.04} clears houses and trees on the camera→shrine line.
  Houses 112 (58 on phones), far-bank boxes 44 (22).
- Sky: `SKY` {turbidity [4, 8], rayleigh 2.2, mieCoefficient 0.004, mieDirectionalG 0.82,
  maxElevation 62, minNightElevation −26}; `FOG` {rise 0.0070, noon 0.0020, set 0.0036,
  night 0.0036, dawn 0.0080} in `fogAt(c)`. Day sun 0.5 + 2.6·e01^0.7, night sun 0.95;
  exposure 0.68 + 0.1·e01 by day, 0.9 at night; lamp colours are multiplied (×2.2 / 2.0 / 1.7)
  so they pass the bloom threshold. Shadow maps 2048 desktop, 1024 phone.
- River: `WATER` {x −148..−52, z −180..180, deep `#0d2a30`, wave 0.42, chop 0.9, sparkle 1.0};
  it reflects `ctx.skyTint` (the hemisphere sky colour) and takes `ctx.orbDir` / `ctx.orbCol`
  (sun by day, moon by night) from `sky.js`.
- Shrine: `SHRINE` {x, z from `PLAN.shrineSite`, top 0.85, seat 1.45, reach 5.8}. Petal rings
  18 / 14 / 10, 20 carved band petals, diyas 12 (landing, low steps, deck corners), halo
  opacity 0.28 + 0.42·night, one warm `PointLight` 9 + 55·night (distance 36, decay 2), hamsa
  on a loop centred (−62.5, z + 0.5) rx 8.5 rz 13 at 0.052 rad/s. `SARASWATI_HEIGHT` 3.4;
  `loadSaraswati()` takes `saraswati-mobile.glb` under 700px or ≤ 4 cores, else
  `saraswati.glb`, with `MeshoptDecoder`; `placeSaraswati()` sets her material, facing, size
  and shadows (see Part A changes); on load the veena is hidden.
- People: `CROWD` {count 150 (75 phone), shareBathers 0.26, bob 0.05, speed [0.62, 1.15],
  fade 0.07, carts 3, cartSpeed 0.5, elephantSpeed 0.48, watchSpeed 0.5, birds 24 (12 phone)};
  `levels(c)` sets the crowd, bathers and birds by hour; figures fade through an `aFade`
  attribute injected in `fading()` (`onBeforeCompile`).
- Effects: `FX` {bloom strength 0.42, radius 0.55, threshold 0.9; kuwahara radius 1 on both
  sizes; vignette 0.3 desktop, 0.2 phone; minFps 30}. Passes: Render → Bloom → Output →
  Kuwahara → Vignette. Painted look off = plain `renderer.render`; on phones the brush drops
  for the session if 2 s average falls under 30 fps. Toggle `#paintBtn` in the More drawer.
- Layout: `placeLayout()` in `app.js` moves (never copies) the raga name, mood, facts, phrases
  and the pakad/tanpura/tabla buttons into `#ragaPanel` at ≥700px, and volume, tempo, teentaal,
  tonic, sound, painted look, location, season and find into `#moreDrawer` at ≥1100px; the
  markers put them back on smaller screens. The keyboard bar is fixed at the bottom at every size;
  below 700px the footer's "Saraswati's shrine" chip opens the shrine card.

## Finished

- The chakra clock, the three-script names, the scrub and the now button; the recorded
  tanpura (synthesised fallback), pakad and tabla; the share card; the palettes and chrome by
  hour.
- The 3D city: palisade, houses and halls with chaitya gables, bazaar, plaza pillar, torana,
  ghat, trees, the sight line; the sky, sun, moon, stars, fog, lamps; the river; the shrine;
  the people, carts, elephant, watchman and birds; the painted look; the three layouts.
- The handoff and the eight screenshots.

## Part A changes (bugs and assets)

Only `js/app.js` (scrubbing), `js/audio.js`, `js/scene/shrine.js` (model loading), the About panel of `index.html`, `README.md` and this file were edited.

- **Scrubbing** — `wrap01(f)` in `app.js` wraps the face (`((f % 1) + 1) % 1`); `scrubToFrac()` wraps and sets `faceFrac` at once; the arrow keys and `coast()` pass through `wrap01`; the `pointerleave` listener is removed (capture is kept, in a try/catch as synthetic events have none); `wrap.style.touchAction = 'none'`. Tested: three turns clockwise and anticlockwise pass every hour through sunrise; a release coasts over 08:07 → 12:01 without a wall.
- **iPhone sound** — `init()` sets `navigator.audioSession.type = 'playback'` and `unlock()` creates a looping 0.1 s silent WAV `<audio>` (`SILENCE`, 844 bytes) and calls `.play()`; `resume()` returns the `ctx.resume()` promise and `startDrone()` / `startTabla()` await it (the Begin handler is in `app.js`, which was out of scope). The About panel adds “No sound on iPhone? Check that your phone is not on silent, then tap Begin again.”
- **Recorded tanpura** — `LOOPS` (pa, ma), `LOOP_LEVEL` 0.6, `LOOP_REVERB` 0.14, `RT_TONICS` [11, 0, 1, 2, 3] (B…D♯), `SYNTH_LEVEL` 0.16. `loadLoops()` fetches and decodes both after Begin (button shows “Loading…” via `droneBtnText()`), each loops with `loopStart 0`, `loopEnd = buffer.duration`, its own gain to `dryIn` and a small send to `wet`. `loopFor()`: drone 'M' → Ma–Sa loop, everything else → Pa–Sa loop (so Ni–Sa ragas take Pa–Sa). `startLoops(2)`, `stopLoops(1.5)`, `crossfadeLoops(3)` (both keep looping; only gains ramp) and `setRates()` (`playbackRate` = 2^((tonic − 1)/12)). `retuneDrone()` picks loop / crossfade / rate, and falls back to the synthesised tanpura (`startSynth`, `stopSynth`, `duckSynth`) for any tonic outside B–D♯ or if the loops fail. `updateDroneLine()` (a MutationObserver on `#metaDrone`) writes “Pa-Sa recording” / “Ma-Sa recording”.
- **Saraswati** — `SARASWATI_HEIGHT = 3.4`; `loadSaraswati()` takes `saraswati-mobile.glb` under 700px or ≤ 4 cores, else `saraswati.glb`, with `MeshoptDecoder`; `placeSaraswati()` is the one place for her material (`MeshStandardMaterial`, #f4efe6, roughness 0.35, metalness 0), facing (`atan2(cam.x − S.x, cam.z − S.z)`), height, base at `S.seat`, centring and shadows. Checked: height 3.400, base y 1.45, centre (−49.9, 3.15, 26), yaw 0.7397 vs 0.7396 toward the camera, shadows on, the veena hidden; on the phone the mobile file is used (59,685 vertices).
- **Credits** — About panel and `README.md` carry the Saraswati credit (Song.Borin, CC BY 4.0, modified) and a tanpura line; no source was given for the tanpura recording, so it names the files only.
- **Not checked** — this automated browser kept the AudioContext `suspended` (and the unlock `<audio>` paused) even after a real click, so nothing was heard: the 2 s fade, the 3 s crossfade, `LOOP_LEVEL` and the rate changes are untested by ear. `data.js` gives sohini, lalit and malkauns drone 'M', so Sohini uses the Ma–Sa loop and reads “Ma-Sa recording”; the brief's “Ni–Sa (e.g. Sohini) → Pa–Sa” needs sohini's `drone` set to `'N'` in `data.js` (out of scope) and the code then follows. At night the shrine's warm light and halo wash Saraswati to a white silhouette (lighting is the other developer's). The “loading” drone button is text only (no CSS was in scope).

## What is rough, and known issues

1. In the desktop raga panel the content is ≈ 1230px tall in a 699px panel at 1440×900: it
   scrolls, and at first paint the avaroha and pakad phrases sit behind the sticky button row.
2. The daytime sky is only the horizon band in view, and the Sky shader reads as a pale white-gold
   haze rather than a clear blue; the fog follows the palette, not the shader.
3. The river takes the palette's sky tint (tan at midday) and not the Sky shader's colour, so it
   looks like gold water by day.
4. The far-bank city is 44 plain boxes: a crude skyline block with no roofs or detail.
5. The lotus petals read as chunky leaves up close; the veena and manuscript are small from the
   main camera, and the swan's loop (centre x −62.5) spends much of its time behind the clock.
6. On phones and tablets the column covers the scene as a fixed backdrop, so the shrine cannot be
   touched directly there; the footer chip opens the card instead. Only the desktop strip is clickable.
7. The elephant (x 10.4) and carts (x 3.9) walk the bazaar, most of which lies behind the raga
   panel from the desktop camera; the elephant is also hidden by the crowd level at night.
8. People are plain capsule and sphere figures without arms or faces; the fade window (0.07 of the
   crowd level) is quickest at the morning peak and slowest at the ends of the day.
9. The elephant's trunk is a constant-radius tube, not tapered; bullock horns are simple cones.
10. Kuwahara radius is 1 on both sizes; radius 2 was muddier on the plaster textures and cost
    more, so the brush was never set above 1. The phone fallback (drop under 30 fps) was not
    tested on a real phone.
11. Bloom threshold 0.9 with lamps above 1 in linear still catches the midday horizon, which
    clips to white; the topbar band and panel are constant deep tones, heavier than the pale day.
12. The Saraswati GLB is loaded; if a file is missing the loader fails quietly and the veena
    and manuscript stand in. The model's final materials and lighting are still temporary.
13. The dawn fog (0.0070 at sunrise) hides the far city; clearing the sight line leaves the bank
    bare along that corridor.
14. The screenshots were taken through a 1440×900 / 375×812 frame inside the chat's 1280×800 and
    393×852 browser, so the files are 1280×800 and 393×852 pixels though the layouts inside
    were laid out at 1440×900 and 375×812.

## Measured frame rate (this Mac's GPU, in-app browser — not a real phone)

- Desktop 1280×800, pixel ratio 1.5, 23:00: 59.8 fps painted on, 58.8 fps painted off.
- Phone viewport 393×852, pixel ratio 1: 60.5 fps with the brush (radius 1) and bloom.
- 111 draw calls and 119k triangles at 13:00 desktop; 55 calls and 34k triangles on the phone.
