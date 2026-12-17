# Pataliputra (Golden Age) — Complete City Build & Upgrade Handoff

> **Target Period:** Mauryan to Gupta Golden Age (c. 3rd century BCE – 5th century CE), anchored in peak Mauryan urbanism under Chandragupta Maurya and Ashoka.  
> **Location:** Confluence of the Ganges (*Ganga*) and Son (*Sone*) rivers (modern Patna, Bihar, India).  
> **Context:** This handoff audits your **current 3D web build** (`current_build/current_day.png` and `current_build/current_night.jpg`) against historical/archaeological evidence and provides concrete, modular build instructions for upgrading it into an accurate representation of Golden Age Pataliputra.

---

## 1. How to Use This Pack (Prompt Primer for Downstream LLM)

Attach this entire zip (or unzip and supply `HANDOFF.md`, `manifest.json`, `images/`, and `current_build/`) and tell your LLM:
1. Compare **`current_build/`** (existing live state) against **`images/01`–`06`** (target Golden Age visual references).
2. Execute the **Priority Upgrade Roadmap (Section 2)** in order—fixing hero landmark silhouettes first, then riverfront/palisade detail, then residential facades and night-mode lighting.
3. Enforce **Exact Historical Specs (Section 4)** and **Do / Don't Guardrails (Section 7)** so no anachronistic shapes slip in.

---

## 2. Audit of Current Build & Priority Upgrade Roadmap

### What Already Works Well
- Overall riverfront framing, stepped central ghat, palm-lined embankment, and dark timber perimeter palisade with watchtowers already read clearly as ancient Pataliputra rather than a European or Mughal city.
- Color harmony (cream/ochre walls, pitched red terracotta roofs, dark timber fortification ring) matches historical palettes closely.
- The lone Ashokan column beside the main water-gate and the hemispherical white stupa with golden finial are strong focal landmarks.

### Priority Fixes (Biggest Accuracy & Visual Impact)

1. **Replace the Flat Red Slab Roof (Mid-Left District) → Kumhrar 80-Pillared Hall**
   - *Current Issue:* On the left side behind the front housing block sits a large blank flat red rectangular roof with no visible colonnade, plinth, or gardens.
   - *Upgrade:* Replace it with an open-sided hypostyle pavilion matching `images/03_cutaway_kumhrar_80_pillared_hall.jpg`: raised stone-and-timber plinth, **8 rows × 10 columns = 80 mirror-polished buff Chunar sandstone pillars**, carved dark *sal*-wood coffered eaves, whitewashed ridge cresting, formal flanking **lotus reflection ponds**, flowering *ashoka* trees, and a **ceremonial stepped canal** cut from the river/moat up to its entrance.

2. **Elevate the Stupa into a Full Kukkutarama (Ashokarama) Precinct**
   - *Current Issue:* The white hemispherical stupa currently sits wedged tightly against townhouse rooftops with no enclosing sacred terrace or gateways.
   - *Upgrade:* Give it a cleared paved courtyard matching `images/05_kukkutarama_monastery_stupa.jpg`—add a raised drum terrace, square ***harmika*** railing + tiered ***chhatra*** umbrellas at the crown, encircling stone ***vedika*** railing, **four carved multi-lintel *torana* gateways** on the cardinal axes, a small rectangular lotus pool, and a two-story cloistered brick-and-timber monks' *vihara* framing at least 2–3 sides. Move the Ashokan lion pillar into a formal plaza flanking the stupa or directly aligning down the main avenue.

3. **Break Up the Uniform City Block & Fix Axial Boulevard**
   - *Current Issue:* The wide dirt central avenue is clean but reads empty aside from two neat rows of round green trees, and the rear building (`top-right-center`) looks slightly flat/institutional with a dark arched roofline.
   - *Upgrade:*
     - Add continuous **stone-capped brick side drains** with slotted grates running down both flanks of the main boulevard (`images/04_elevated_market_boulevard_stupa.jpg`).
     - Replace generic side-street townhouses along the central avenue with ground-floor **colonnaded merchant arcades**, striped awnings, carved teak overhanging balconies, and horseshoe *gavaksa* upper windows.
     - Anchor the rear end of the central avenue with either the **Royal Palace Gatehouse** or the **Kumhrar Audience Hall**, connecting visibly to the front water-gate along a royal processional axis.

4. **Upgrade the Perimeter Timber Palisade & Watchtowers**
   - *Current Issue:* The perimeter towers read dark and blocky with flat-colored battlements; the gate sits tight against low-detail houses.
   - *Upgrade:* Model **battered stone plinths** beneath **double-row horizontal *sal*-wood planking** braced by angled **exterior timber raker buttresses** (`images/02_low_angle_fortified_timber_gate.jpg`). Top the watchtowers (*attalakas*) with **barrel-vaulted *chaitya*-arch terracotta roofs**, upper lattice galleries, narrow arrow slits, and saffron/crimson banners. Add a **water-filled defensive moat** wrapping the *side and back* walls (not just the riverfront) with timber bridges.

5. **Expand the Riverfront Quays & Cargo Docks**
   - *Current Issue:* Only the narrow central gate strip has ghats/awnings and two lone boats.
   - *Upgrade:* Match `images/06_riverfront_quays_and_ghats.jpg`—extend stepped sandstone ghats and timber piers farther left and right along the embankment, add **two-story brick waterfront warehouses**, wooden cargo hoists/cranes, stacked amphorae/timber piles, and **6–10 varied flat-bottomed cargo barges** plus swan-prowed ceremonial boats. *(Note: do NOT copy the tall pointed shikhara spires visible on the far skyline of image 06—keep peak Mauryan skylines to stupas, flat terraces, and pitched terracotta roofs.)*

6. **Add Agam Kuan (Ancient Circular Well) Landmark**
   - Place a distinct sacred courtyard near the outer/eastern quarter housing **Agam Kuan**: a wide circular open brick wellhead (~4.5 m / 15 ft diameter, low stepped stone parapet, deep dark water visible inside, flanked by a small brick shrine & offerings). *(Do NOT add the red domed octagonal roof—that was built centuries later under Akbar.)*

7. **Fix Night-Mode Lighting (`current_night.jpg`)**
   - *Current Issue:* Every single house window glows bright uniform orange-yellow across the entire grid (reading like a modern glass-window city), while the riverfront water-gate blows out to pure white.
   - *Upgrade:*
     - Turn off **65–75%** of residential upper-story windows at night (only oil-lamp flickers on ground-floor shop arcades, palace galleries, stupa circumambulation path, and gate torches).
     - Lower emissive intensity and replace flat orange rectangles with warm amber point-light falloff (`#FFAE42`–`#D96B27`) concentrated on **braziers at watchtowers**, **hanging market lanterns**, **ceremonial oil lamps ring around the stupa**, and **soft reflection pools** on the river.
     - Clamp bloom/exposure at the main water-gate so the timber carving and *torana* silhouette stay legible instead of clipping to white.

---

## 3. Macro Urban Geography & Masterplan

- **Historical Footprint:** Elongated parallelogram running along the river, roughly **14.5 km × 2.4 km (9.0 × 1.5 mi)** (~34.8 km² walled area).
- **Elevation:** Flat alluvial plain (~53 m ASL); shape relief with excavated moats, stepped ghats, and formal canals rather than hills.
- **River Context:** Confluence of the **Ganga** and **Son** rivers. Even in a compressed game/web-app scale, keep the river wide and slow-moving, add a secondary moat/canal channel wrapping the rear perimeter, and let distant farmland fade into hazy alluvial plains with scattered palm and *ashoka* groves.
- **Classic Figures (Megasthenes, *Indica*):** **64 fortified gates** and **570 watchtowers** piercing the timber ramparts.

---

## 4. Exact Modular Architectural Specifications

### 4.1 Kumhrar 80-Pillared Hypostyle Assembly Hall
- **Grid:** **8 rows × 10 columns = 80 monolithic pillars** (+4 porch/entrance pillars found in later excavations).
- **Spacing:** **4.57 m (15 ft)** center-to-center on both axes.
- **Columns:** Buff black-spotted **Chunar sandstone** monoliths, **9.75 m (32 ft)** total height (~2.74 m buried below floor on square timber foundation bases, leaving **~7.0 m clear shaft height** above floor).
- **Finish:** Signature mirror-like **Mauryan polish** (low roughness, crisp specular catchlight).
- **Roof:** Open-sided (no solid enclosing stone walls), heavy dark *sal*-wood coffered ceiling and brackets, gilded bronze trim, terracotta-tile pitched roof, whitewashed brick cresting along the ridge.

### 4.2 Timber Palisade Ramparts (Bulandi Bagh Evidence)
- **Foundation:** Battered ashlar stone/brick plinth rising from moat edge.
- **Wall:** Twin parallel rows of vertical heavy *sal*-wood posts faced with thick horizontal planking, braced by angled exterior timber raker buttresses.
- **Towers (*Attalakas*):** Projecting square battered timber shafts with vertical arrow slits, lattice upper gallery, barrel-vaulted *chaitya* clay-tile roof, saffron/crimson banners.

### 4.3 Kukkutarama (Ashokarama) Great Monastery & Stupa
- **Stupa:** Whitewashed hemispherical dome (*anda*) on a cylindrical terrace, square *harmika* railing + tiered golden umbrellas (*chhatra*), stone *vedika* railing, **4 carved multi-lintel *torana* gateways** facing cardinal points.
- **Cloister:** Two-story fired-brick + cream plaster + dark timber veranda cells enclosing a wide paved courtyard, lotus reflection tank, and flanking Ashokan lion pillar.

### 4.4 Agam Kuan ("Unfathomable Well")
- **Dimensions:** Circular shaft, **~4.5 m (15 ft) diameter**, **~32 m (105 ft) deep**.
- **Construction:** Upper **13 m (43–44 ft)** lined in fired brick; lower **19 m (61–62 ft)** stabilized with timber ring framing.
- **Golden Age Presentation:** Open wellhead ringed by a low stepped circular brick parapet (omit the later Mughal domed pavilion).

### 4.5 Residential Townhouses, Arcades & Drains
- **Structure:** 2–3 stories arranged around private interior courtyards.
- **Facade Layers:** Ground-floor colonnaded shopfront arcades with striped cotton awnings → cream/ochre lime-plastered brick walls → painted red terracotta relief friezes → projecting dark teakwood balconies → horseshoe *gavaksa* arched windows with carved wood lattice screens (no glass).
- **Street Drainage:** Continuous stone-capped brick-and-timber side drains running along both edges of paved axial roads, bridged with slotted grate slabs at shop doors.

---

## 5. Material, Color & Surface Palette

| Element | Material | Approx. Hex | Roughness / Finish |
| --- | --- | --- | --- |
| Monolithic Pillars & Capitals | Chunar buff sandstone | `#C8B08A` | Low roughness / mirror polish on shafts; matte carved capitals |
| Ramparts & Framing | *Sal* hardwood | `#5B3E28` | Deep weathered grain, matte-to-satin |
| Balconies, Doors & Coffers | Dark oiled teakwood | `#3B281B` | Intricate carved relief, low-medium sheen |
| Primary Townhouse Walls | Cream lime stucco | `#E8DCC4` | Chalky matte, subtle base weathering |
| Secondary Wall Accents | Warm ochre plaster | `#C99E67` | Matte mineral wash |
| Roofs & Relief Friezes | Red terracotta clay tile | `#A64B32` | Ribbed barrel/flat tiles, slight per-tile tint variance |
| Exposed Ruins / Foundations | Fired red mudbrick | `#9C523B` | Coarse porous clay |
| Luxury Pottery Props | Northern Black Polished Ware | `#1C1D1F` | Mirror-glossy black slip finish |
| Ceremonial Trim | Gilded bronze / brass | `#D4AF37` | High metallic, worn satin highlights |
| Banners & Market Awnings | Saffron / Crimson cotton & silk | `#D97724` / `#9E2A2B` | Woven cloth sheen |
| Stupa Domes | Whitewashed lime plaster | `#F2EFE9` | Bright diffuse matte |
| Night Lamps / Braziers | Oil flame glow | `#FFAE42` → `#D96B27` | Soft warm falloff, avoid clipped pure white |

---

## 6. Bundled Reference Image Index

### `current_build/` (Your Existing Live Web Build)
- `current_build/current_day.png` — Daytime riverfront view (reference baseline for layout, water, palms, central avenue, stupa placement, and blank left-side roof slab).
- `current_build/current_night.jpg` — Nighttime view (reference baseline for window-emissive reduction and water-gate bloom clamping).

### `images/` (Generated Golden Age Architectural Reconstructions)
- `images/01_aerial_panorama_city_layout.jpg` — High aerial panorama: elongated footprint, Ganga–Son river confluence, moat ring, gridded avenues, watchtowers, royal gardens.
- `images/02_low_angle_fortified_timber_gate.jpg` — Low-angle bridge approach: battered stone plinth, *sal*-wood palisade, angled buttresses, *chaitya* roofs, carved lintels, ox-carts/elephants.
- `images/03_cutaway_kumhrar_80_pillared_hall.jpg` — Cutaway perspective of the Kumhrar 80-pillared open hypostyle pavilion, timber coffered roof, white ridge cresting, lotus ponds, peacocks, canal stairs.
- `images/04_elevated_market_boulevard_stupa.jpg` — Elevated street view: continuous covered side drains, colonnaded shop arcades, striped awnings, *gavaksa* windows, distant stupa & Ashokan pillar vista.
- `images/05_kukkutarama_monastery_stupa.jpg` — Aerial 3/4 of Kukkutarama (Ashokarama) cloistered monastery, whitewashed stupa, *vedika* railing, 4 *torana* gateways, lotus tank, lion pillar.
- `images/06_riverfront_quays_and_ghats.jpg` — Riverfront quays, stepped sandstone ghats, timber piers, flat-bottomed cargo barges, warehouses, hoists, water-gates. *(Ignore tall pointed skyline spires for peak Mauryan accuracy.)*

### Primary Archaeological & Historical Sources (External Links — Not Bundled Offline)
- City Plan at Ganga–Son Confluence: https://www.reddit.com/r/AncientIndia/comments/1inmd1t/a_basic_plan_of_pataliputra/
- 1912 Excavation of 80-Pillared Hall, Kumhrar (ASIEC): https://www.researchgate.net/figure/Mauryan-ruins-of-80-pillared-hall-at-Kumrahar-site-of-Pataliputra-ASIEC-1912_fig3_373192937
- Bulandi Bagh Wooden Palisade Excavation (ASIEC 1912–13): https://commons.wikimedia.org/wiki/File:Mauryan_remains_of_wooden_palissade_at_Bulandi_Bagh_site_of_Pataliputra_ASIEC_1912-13.jpg
- Pataliputra Palace Stone Capital (Patna/Bihar Museum): https://en.wikipedia.org/wiki/Pataliputra_capital
- Didarganj Yakshi (Mauryan mirror-polish Chunar sandstone reference): https://smarthistory.org/didarganj-yakshi/
- Agam Kuan (ancient circular well): https://en.wikipedia.org/wiki/Agam_Kuan
- Arogya Vihar & Kumhrar ruins: https://en.wikipedia.org/wiki/Kumhrar
- Sanchi Stupa No. 1 East Gateway (*torana* reference): https://en.wikipedia.org/wiki/Sanchi_Stupa
- Bari Patan Devi Temple (sacred site placement only; modern structure): https://www.incredibleindia.gov.in/en/bihar/patna/patan-devi-mandir
- Pataliputra Overview: https://en.wikipedia.org/wiki/Pataliputra

---

## 7. Historical Guardrails (Do / Don't Checklist)

**DO:**
- Use **heavy *sal*-wood timber** on battered stone plinths with angled buttresses for all outer fortifications.
- Keep **Kumhrar's hall** open-sided on a strict **8 × 10 = 80** monolithic column grid beneath a carved wooden roof.
- Use **barrel-vaulted *chaitya* roofs**, **horseshoe *gavaksa* arches**, wooden lattice screens, **whitewashed stupas** with *vedika* railings & *torana* gates, and **continuous side drains**.
- Keep **Agam Kuan** open at the rim (low brick parapet) and keep **night lighting sparse, warm, and torch/oil-lamp driven**.

**DON'T:**
- No Mughal/Islamic onion domes, minarets, or pointed ogee arches.
- No medieval European stone castle walls, iron portcullises, or glass windows.
- No tall medieval temple *shikhara* spires (stick to stupas, pitched terracotta roofs, and flat terraces for Mauryan peak).
- No Mughal domed octagonal roof on **Agam Kuan**.
- No glowing modern-city grid of 100%-lit windows at night.
