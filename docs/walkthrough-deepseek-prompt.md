# Prompt for DeepSeek V4 Flash: the Raga Clock walkthrough

Paste everything below the line into DeepSeek, with the repo (github.com/sormazi/raga-clock, branch `main`) attached or cloned.

---

You are adding a first-visit walkthrough to Raga Clock, a static site (plain JS, no build step, GitHub Pages from `main`) that shows the Hindustani raga for the current hour of the day on a clock (the "chakra"), with a 3D statue of Saraswati, a city behind her, a tanpura drone, a tabla, a keyboard of swaras and a raga panel. Read `HANDOFF.md` first; it explains the code. Work on a new branch called `walkthrough`. Do not push to `main`. When you finish, push the branch and write a short note at the end of `HANDOFF.md` under "Part I (walkthrough, DeepSeek)" listing what you built and anything you were unsure of.

## What to build

A guided tour that teaches a newcomer what a raga is and how to use the site. It starts once, right after the visitor presses "Begin listening" (`#beginBtn`) on their first visit, and can be replayed from a small "?" button in the header. It is a dimmed overlay with a spotlight on one element at a time and a small card next to the spotlight. Each step asks the visitor to do something, and moves on when they do it (with a "Next" link as a fallback). The tone is warm, plain and brief: two short sentences per card at most, no jargon without a one-line explanation. Show, don't tell.

### The steps

Write the card text yourself, following the intent below. Put every string in one object at the top of the file so it is easy to edit.

1. **What a raga is.** Spotlight: the raga's name in the middle of the clock (`#ragaName`). Say that a raga is a melodic mood made of particular notes and phrases, and that each raga has its own hour of the day. Advance: Next.
2. **The clock.** Spotlight: `#chakraWrap`. Ask them to drag the clock. Advance when `RC.state.scrub` becomes non-null (poll every 200 ms), then wait 1.5 s so they see the sky and raga change. Card text after the drag: they are travelling through the day, and the ragas change with it.
3. **Back to now.** Spotlight: `#nowBtn` (it appears once they have dragged). Advance when they press it (`RC.state.scrub === null`).
4. **The notes.** Spotlight: the keyboard (`#keys`). Explain that the lit keys are the raga's notes (swaras: Sa Re Ga Ma Pa Dha Ni), and ask them to press one. Advance on the first `click` on any `.key` inside `#keys`.
5. **Aroha and avaroha.** Spotlight: `#scalePanel`. Aroha is the way up, avaroha the way down; a raga may take a different path each way. Advance: Next.
6. **The pakad.** Spotlight: `#pakadBtn`. The pakad is the raga's signature phrase, the few notes by which a listener recognises it. Ask them to press it. Advance on click, then wait until the listening card appears (see 7) or 12 s.
7. **Listen to a master.** Spotlight: `#listenHalo` if it is visible (`!el.hidden`), otherwise `#listenPanel`. Say this is a recommended performance of the raga, on YouTube and Spotify. Advance: Next.
8. **Vadi, samvadi, thaat.** Spotlight: `#factsPanel`. One line each: the vadi is the raga's most important note, the samvadi its second, the thaat the parent scale family it belongs to. Advance: Next.
9. **The sound console.** Spotlight: `#soundConsole`. The tanpura is the drone under everything; the tabla keeps the rhythm cycle (tala); the knob sets the tempo. Ask them to turn the tabla on. Advance when `#tablaBtn` has class `on`, or on Next.
10. **Seasons and the city.** Spotlight: `#seasonCard` if it is visible, then `#cityBtn`. Some ragas belong to a season, not an hour; and the city button shows ancient Pataliputra at this hour. Last card: "That's the clock. Leave it on and let the hours sing." with a Done button.

### Behaviour

- New files only: `js/walkthrough.js` and `css/walkthrough.css`. Add one `<script src="js/walkthrough.js?v=1" defer></script>` and one `<link rel="stylesheet" href="css/walkthrough.css?v=1">` to `index.html`, after the existing ones. The only edit to existing JS allowed is one line in the `#beginBtn` click handler in `js/app.js` (around line 1331, where a comment says the day of ragas no longer starts): `if (window.RC && RC.Walk) RC.Walk.maybeStart();`.
- Expose `RC.Walk = { start, maybeStart, stop }`. `maybeStart` runs only if `localStorage['ragaClock.walk.v1'] !== '1'`. Finishing or skipping sets that key to `'1'`.
- A "?" button: add it to the header area next to `#placeBtn` (same visual style as that button, round, 36 px, `aria-label="How to use the clock"`). It calls `RC.Walk.start()`. It must work before "Begin" has been pressed too: in that case click `#beginBtn` first.
- Overlay: one fixed full-screen element. Make the spotlight with a single absolutely positioned div that has `box-shadow: 0 0 0 9999px rgba(6,10,28,.62)` and rounded corners, placed over the target's `getBoundingClientRect()` with 8 px padding. Animate its position and size with a 0.45 s CSS transition. Clicks inside the spotlight must reach the real element (the overlay itself is `pointer-events:none`; only the card and the spotlight's ring take pointer events where needed). Recompute positions on `resize` and on `scroll`, and every 500 ms while a step is open, because panels move.
- If a step's target is missing or has zero size (some panels are hidden at some widths), skip that step silently.
- The card: max-width 300 px, positioned next to the spotlight on the side with the most room, never off-screen, never covering the target. Gold-on-lapis like the rest of the site: reuse the CSS variables in `css/app.css` (`--gold`, `--gold2`, `--ink`, `--dim`, `--goldRGB`, `--gold2RGB`) and the existing serif font. A small step counter ("3 / 10"), "Skip tour" on the left, "Next" on the right.
- Saraswati must never be covered by the card. Before placing the card, call `RC3D.idolScreen()` (returns `{x, y, top}` in CSS pixels: her centre and the top of her crown, or `null`). Treat a box from `x - (y - top) * 0.45` to `x + (y - top) * 0.45` wide and from `top` to `y + (y - top)` tall as forbidden for the card, and try the other sides first.
- Keyboard: Escape skips the tour; Enter or the right arrow is Next. Focus moves to the card's Next button on each step. `role="dialog"` and `aria-live="polite"` on the card.
- Phones (width under 700 px): no side placement; the card docks to the top or bottom of the screen, whichever is further from the target.
- `prefers-reduced-motion`: no transitions.
- No console errors or warnings. Do not touch `js/scene/*`, `js/audio.js`, or any existing CSS rule.

## Checks before you push

- `node --check js/walkthrough.js` passes.
- Open the site with `python3 -m http.server` and walk the tour at 1440×900 and 390×844, including Skip, Escape, replay from "?", and pressing "?" before Begin.
- Write in the HANDOFF note which steps you could and could not test.
