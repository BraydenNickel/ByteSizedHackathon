# Handoff: AGAIN (reincarnation life sim)

**Status (2026-12-03):** a playable base is committed (`c75fef5`). The whole loop works in the browser, with no console errors. 19/19 tests pass. Every `@inglorious` import passes the inglorious MCP's `validate-imports` check.

Read this first, then `README.md` (how to run it, file ownership, engine primer).

---

## The game in one paragraph
Each run is one life, starting at age 18. Every turn is 4 years. You pick **2 of 4 cards** (Gym, Night School, Crypto Gamble…), then one random life event happens. Stats are ♥ health, $ money, ☺ happiness and ★ skill. You die when health reaches 0 or of old age. **What a card does is hidden (`???`) until you've played it once, in any life.** When you die you reincarnate, and everything you've experienced stays revealed. Each life, you know more.

---

## What's done

### Setup
- [x] `.gitignore`
- [x] `.claude/agents` (49) and `.claude/skills` (78), copied from [claude-code-game-studios](https://github.com/donchitos/claude-code-game-studios) (MIT). Only those two folders; no license, hooks or settings.
- [x] Project set up by hand: Vite 8, Vitest 5, jsdom, and `@inglorious/engine`, `renderer-2d`, `store`, `utils`. **No** `pnpm create @inglorious/game` preset.
- [x] `@` → `src` import alias (`vite.config.js`)
- [x] Inglorious MCP ([limidotu/inglorious-mcp](https://github.com/limidotu/inglorious-mcp)): code read before installing (it only reads, and only talks to GitHub and inglorious.dev). Installed at `C:\Users\brayd\tools\inglorious-mcp` and registered with `claude mcp add` (local scope). Smoke test passes. Teammates set it up on their own machines; see the README.

### Design docs
- [x] Design: `docs/superpowers/specs/2026-12-03-reincarnation-life-sim-design.md`
- [x] Plan: `docs/superpowers/plans/2026-12-03-reincarnation-life-sim.md`

### Game
- [x] **Rules** (`src/logic/life.js`): createLife, drawHand, pickCard, endTurn, checkDeath, lifeScore, awardAchievements. Pure functions.
- [x] **Memory and saving** (`src/logic/memory.js`): saved in localStorage under `reincarnation-save-v1`. A corrupt or missing save starts fresh instead of crashing.
- [x] **Screens** (`src/entities/game-flow.js`): `fsm()` moves through `title → life → dead → reborn → life`.
- [x] **Cards** (`src/entities/card.js`): 4 fixed slots with hover lift. Shows `???` or the effects, and "CHOSEN" once picked.
- [x] **World** (`src/entities/world.js`): the sky changes over a lifetime and the sun crosses it with age. 5 buildings. The person walks to the place on the card and has idle, walk, happy and hurt poses. Hair changes by life stage (young, adult, elder). A soul floats back home during rebirth.
- [x] **UI** (`src/entities/ui.js`): HUD showing stats, floating +/- numbers and the memory count. Pop-up notices. Title and death screens with Life Score and best score.
- [x] **Sprites** (`src/sprites/`): pixel art as text grids plus a palette. One `renderPixelSprite` function draws them all.
- [x] **Content**: 12 cards (3 traps: Crypto Gamble, Energy Drink Diet, Just Relax Online), 9 events, 6 achievements
- [x] **Tests**: `test/life.test.js`, `test/memory.test.js`, and `test/game.test.js`. The last runs the full loop through the engine's test harness: memories survive reincarnation.

---

## What needs to be done
One owner per task, each in their own files, so nobody edits the same file. Priorities: **P0** must happen for the demo, **P1** makes it good, **P2** only if there's time.

### P0
- [ ] **E1. Deploy**: `pnpm build`, then put `dist/` on Vercel or Netlify. Test the live URL in a private window, where there's no save yet.
- [ ] **A1. Balance pass**: play 3 lives. An average life should last 60–90 years and score 150–300. Tune the numbers in `src/data/`.
- [x] **C1. Bug**: the "CHOSEN" label covered the effect numbers. It's now a corner badge. *(branch `ART-effects-UI`)*
- [ ] **E2. Demo script (60 s)**: play life 1 (all `???`, make a mistake), die, reincarnate, show that the cards are now revealed and play smarter. *That moment is the pitch.*

### P1
- [ ] **A2. Content**: grow to about 25 cards, 15 events and 10 achievements. Keep 3–4 traps. Use `minAge` on events so the story fits each stage of life. (`src/data/*`)
- [x] **B1. Art** *(branch `ART-effects-UI`)*: a sprite for each life stage (a kid with a cap, an adult, a stooped elder with a cane and glasses). Idle blinks and breathes, the walk has 4 frames, the character jumps when happy and shakes when hurt. Trees, lamps, drifting clouds, a bird, stars late in life, a tombstone.
- [x] **C2. Game feel** *(branch `ART-effects-UI`)*: cards deal in with a stagger and overshoot. Particles on card picks, new memories, achievements (confetti), death, and along the rebirth soul's path. Chimney smoke. Screen shake on big losses. Stat numbers float up over the character.
- [x] **UI pass** *(branch `ART-effects-UI`)*: HUD bars ease into place and flash when health is low. There's a life-stage label, a memory progress ring and a "Choose… (1/2)" prompt. Toasts slide in. The title glows and has a soul waiting to be born. The death screen has a tombstone, fades in, counts the score up, and ignores clicks for 2 s. A "Reincarnating…" caption shows during rebirth.
- [ ] **B2. Art, still to do**: draw the `BABY` sprite (in `src/sprites/character.js`, not yet used) when a life starts. Building signs, a night tint on windows.
- [ ] **D1. Memory screen**: on the title screen, list every card and event, known or `???`, with the count. (New entity `src/entities/codex.js`, then register it in `src/game.js`.)

### P2
- [ ] Sound: the engine has an audio behavior. Search for it with the MCP.
- [ ] Keyboard input: keys 1–4 to pick a card. The `keyboard` entity is already registered; handle `keyboardKeyUp(entity, code)` with `Digit1`–`Digit4`.
- [ ] A "legacy" bonus: a small starting perk after 3+ lives.
- [ ] Mobile/touch check.

---

## Things to know before you code
- **Coordinates are y-up.** `position = [x, 0, z]` and z = 0 is the **bottom** of the canvas. Inside `render(entity, ctx, api)`, canvas y grows downward from the entity's position. Shared positions are in `src/layout.js`.
- **Events are how entities talk.** `api.notify("toast", { text, color })`. Existing events: `lifeStart`, `cardPick`, `cardChosen` (`{ cardId, slot, place }`), `statsChanged`, `personGo`, `toast`, `memoryLearned` (`{ id, name }`), `achievement`, `personDie`, `reincarnate`.
- **Effects** live in `src/entities/effects.js`. For a particle burst, use `emitBurst(api, { into: "sparks", count, position, spread, acceleration, lifetime, tint })`.
- **Test the death screen fast:** in `pnpm dev`, press **K** to end the current life. It only works in development builds.
- **Keep game rules in `src/logic/`** and test them. Put only sequencing and drawing in `src/entities/`.
- **New entity?** Add the type and the starting entity in `src/game.js`; the lead owns that file, so tell them.
- **Use the inglorious MCP**: `search` before using an engine API, and `validate-imports` after. The engine has no root import; always import a subpath like `@inglorious/engine/core/engine.js`.
- **Reset your save:** in the browser console, `localStorage.removeItem("reincarnation-save-v1")`.
- `pnpm test` should stay green before every push.
