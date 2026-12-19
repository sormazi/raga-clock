# Prompt for DeepSeek V4 Flash: walkthrough, second pass

Paste everything below the line into DeepSeek.

---

You built the Raga Clock walkthrough (`js/walkthrough.js`, `css/walkthrough.css`). It is now live on `main` at github.com/sormazi/raga-clock. This is a polish pass from a screen recording made on an iPhone (inside Instagram's in-app browser, 1290×2796 at 3x, so a 430×932 CSS viewport).

**Start from the current `main`, not from your old branch.** Your last branch was cut from an old copy of the repo and shared no history with `main`, so it could not be merged. Run `git fetch origin && git checkout -b walkthrough-2 origin/main`. Only edit `js/walkthrough.js` and `css/walkthrough.css`, and bump their `?v=` numbers in `index.html` (walkthrough.js is at `v=2`). Push the `walkthrough-2` branch, not `main`. Add a short "Part J (walkthrough polish, DeepSeek)" note at the end of `HANDOFF.md`. Never use em dashes in visible text.

## What was wrong in the recording, and what to do

### 1. Steps 2 and 3 (drag the clock, then Return to now) are janky

What happened: after the drag, the card jumped from the bottom of the screen to the top, then the page scrolled. Step 3 lit "Return to now" while the page was still moving, the spotlight landed somewhere else, and the card ended up over the keyboard. Also, pressing Next on step 2 skips step 3 entirely, because `#nowBtn` only exists while travelling.

Fix: **merge steps 2 and 3 into one step** (the tour becomes 9 steps).
- It starts by lighting `#chakraWrap` with the drag text.
- When `RC.state.scrub` becomes non-null, change the card text to the travelling text plus "Press Return to now to come back." Then grow the spotlight to the union of the `#chakraWrap` and `#nowBtn` rectangles once `#nowBtn` is visible.
- Advance when `RC.state.scrub === null` again. Next still works as a fallback; if it is pressed while travelling, click `#nowBtn` for them first.
- Within a step, never move the card to a different side. Choose its side once, when the step opens (step 2's growing spotlight included); after that, only nudge it to stay on screen. Changing the text must never move the card to another side.

### 2. The last card talks about "the clock" but the clock is nowhere to be seen

On the phone, the final card ("That's the clock. Leave it on and let the hours sing.") stays on `#cityBtn` with the page scrolled to Saraswati, and the clock is off screen under the dim.

Fix: the last card gets its own target, `#chakraWrap`. Scroll the clock into view (see 3) and light it. Keep the city step as it is, on `#cityBtn`.

### 3. Animations should be smoother

- **Scroll first, then move.** At the start of each step, if the target is not fully on screen, call `target.scrollIntoView({ block: 'center', behavior: 'smooth' })` once. Then wait for `scrollend` (fall back to 700 ms where `onscrollend` is not supported). Place the spotlight and card only after that. Do not reposition during that programmatic scroll; hide the card (opacity 0) while it runs.
- **Card between steps:** fade it out (150 ms), move it while invisible, then fade it back in with a 6 px rise (220 ms, ease-out). It must not slide across the screen.
- **Spotlight:** keep the 0.45 s move, with `cubic-bezier(.22,.61,.36,1)`, and also transition `border-radius`. Use `transform: translate(x,y)` for position, and width/height for size, with `will-change: transform, width, height`.
- **Following the page:** replace the 500 ms polling with one `requestAnimationFrame` loop that runs only while the tour is open. It reads the target's rect each frame and writes positions only if they changed by more than 0.5 px. While the user is scrolling by hand (a scroll that is not the one we started), turn the spotlight's transition off so it sticks to the target instead of lagging behind; turn it back on 150 ms after scrolling stops.
- **iOS in-app browsers:** the visible area changes as the toolbars show and hide. Listen to `window.visualViewport` `resize` and `scroll` too, and clamp the card to `visualViewport.height` (with `offsetTop`), not to `innerHeight`.
- **Open and close:** fade the dim in over 300 ms when the tour opens and out over 300 ms when it closes. The card and spotlight fade with it.
- `prefers-reduced-motion`: no scrolling animation (`behavior: 'auto'`), no transitions, instant fades.

### 4. Small things

- Phone docking: a docked card goes to the top or bottom band, whichever is further from the target. Once chosen for a step, it stays there for the whole step (same rule as 1).
- The counter must stay correct after the merge (`n / 9`), and skipped steps must not leave gaps in it: count only the steps that will be shown.

## Checks before you push

- `node --check js/walkthrough.js` passes.
- Walk the tour with `python3 -m http.server` at 430×932 (phone, touch) and 1440×900. On the phone, make sure the clock is dragged by touch (press-and-hold or the marker; a plain swipe scrolls the page) and Return to now is pressed. Check that the card never changes sides within a step, and that the last card shows the clock.
- No console errors or warnings.
- In the HANDOFF note, list what you could and could not test.
