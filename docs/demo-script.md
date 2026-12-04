# 60-Second Demo Script

**The pitch in one line:** you live a life without knowing what your choices do, you die, and in your next life you remember.

## Setup (before you're on stage)

1. Open the game with **`?demo`** at the end of the URL, e.g. `http://localhost:5173/?demo` or `<deployed-url>/?demo`.
   - Demo mode starts from an **empty memory every time you load it** and **never writes to your real save**. Reload the page to reset.
   - **K** kills the current life instantly (it also works on the deployed build when `?demo` is set).
   - The first hand of each new life **always includes at least 2 cards you've already lived**, so the reveal never depends on luck.
2. Full-screen the browser and unmute the audio.
3. Do one practice run, then reload.

**Controls:** click a card or press **1–4** to pick it. **C** (or the Memories button) opens the Memories codex on the title screen; **←/→** turn pages and **Esc** closes it. **M** mutes. Taps work on phones.

## The script

| Time | On screen | Do | Say |
|---|---|---|---|
| 0:00–0:08 | Title screen, then the Memories codex (all `???`) | Press **C**, then **Esc**, then click to start | "This is a life sim where you can't see what your choices do. My memory is empty: every page is a question mark." |
| 0:08–0:25 | **Life 1.** Every card shows `???` | Pick 2 cards, let the year play out, pick 2 more. **Remember which ones you picked.** | "Every card is a mystery. Night school? Crypto? I have no idea what it'll cost me. I'm just going to live." |
| 0:25–0:32 | Stats change, "new memory" toasts appear | Point at the toasts | "Each choice I live becomes a memory that I keep forever." |
| 0:32–0:40 | Death screen and score | Press **K**, wait 2 s, click | "And then you die. Normally a life lasts 60 to 90 years and scores 150 to 300 points. We'll skip ahead." |
| 0:40–0:45 | Reincarnation | Let it play | "But you don't start over from nothing." |
| 0:45–0:55 | **Life 2.** The cards you picked before now show their effects. The rest still show `???` | Point at a revealed card, then a `???` card next to it | "The cards I lived last time are revealed, with every number showing. The ones I haven't lived are still a mystery. Each life, you play a little smarter." |
| 0:55–1:00 | Pick the revealed "good" card | Click it | "That's the game: live, die, remember, and do better next time." |

## If something goes wrong

- **No revealed card in life 2:** you didn't pick a young-adult card in life 1. Reload and pick at least 2 cards before pressing K.
- **K does nothing:** check that `?demo` is in the URL (without it, K only works in `bun run dev`).
- **Codex isn't there (C does nothing):** the polish-p1 branch isn't merged; skip that beat and just click to start.
- **Running long:** cut the 0:25–0:32 beat or the codex peek. The `???` versus revealed contrast in life 2 is the moment that matters.

## Backup numbers (from `bun run balance:targets`)

Results for 2,000 lives with a random player (seed 42): median age at death **76** (93% die between 60 and 90), median score **226** (70% score between 150 and 300). Ways a life ends: about 62% old age, 27% health crisis, 11% millionaire.
