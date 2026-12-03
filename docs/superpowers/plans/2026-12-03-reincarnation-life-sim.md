# Reincarnation Life Sim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable life-sim roguelike in which reincarnation keeps your *knowledge* (revealed card and event effects) across lives.

**Architecture:** The rules are pure functions in `src/logic/` and are unit tested without the engine. The engine `game` entity holds the current `life` and `memory` and moves between screens with `fsm()`. Four fixed card-slot entities change their content each turn rather than being added and removed. Sprites are character grids drawn by one renderer.

**Tech Stack:** `@inglorious/engine`, `@inglorious/renderer-2d`, `@inglorious/store`, `@inglorious/utils`, Vite, Vitest, plain JS.

**Spec:** `docs/superpowers/specs/2026-12-03-reincarnation-life-sim-design.md`

## Global Constraints
- Use Inglorious Engine. No other game or render libraries.
- World coordinates are y-up with the origin at the bottom-left: `position = v(x, 0, z)`, and z grows **up** the screen.
- Canvas 960×600. Save key `reincarnation-save-v1`.
- Stats: `health`, `money`, `happiness`, `skill`. Start: health 80, money 500, happiness 50, skill 0, age 18.
- Each turn adds `YEARS_PER_TURN = 4` to age. Hand size 4, picks per turn 2.

## Review Focus
1. A corrupt or missing save in localStorage: the game starts fresh and doesn't crash (`loadSave` test).
2. Clicking the same card twice in one turn counts only once (`pickCard` test).
3. Stats go below zero: money may go negative (debt), health ≤ 0 means death, happiness is clamped to 0–100.
4. A hand with fewer unique cards than 4: `drawHand` never returns duplicates.
5. Memory must survive reincarnation: `startNewLife` keeps memory and resets stats.

---

## Phase 1 — Foundation (lead builds; this makes delegation possible)

### Task 1: Project scaffold
**Files:** Create `package.json`, `index.html`, `vite.config.js`, `public/style.css`, `src/main.js`, `src/game.js`
- [ ] Install the dependencies listed above, plus `vite` and `vitest` (dev). Set up `@` → `src` alias in `vite.config.js` for both Vite and Vitest.
- [ ] Have `src/main.js` mount `new Engine(createRenderer(canvas), game)` as the JS template does.
- [ ] Verify: `pnpm dev` serves a blank 960×600 canvas with no console errors.

### Task 2: Rules (pure logic)
**Files:** Create `src/logic/life.js`, `src/logic/memory.js`. Test: `test/life.test.js`, `test/memory.test.js`
**Produces:**
- `createLife(lifeNumber) -> Life`, where `Life = { lifeNumber, age, health, money, happiness, skill, hand: string[], picked: string[], achievements: string[], log: string[], alive }`
- `drawHand(rng, cards, n=4) -> string[]` (unique card ids)
- `pickCard(life, cardId, cardsById) -> Life` (applies effects, records in `picked`, ignores duplicates)
- `endTurn(life, rng, events) -> { life, eventId }` (age += 4, rolls one event, applies it, checks death)
- `checkDeath(life, rng) -> boolean` (health ≤ 0, or age ≥ 70 with chance `(age-70)/40`, or age ≥ 100)
- `lifeScore(life) -> number` = `age + happiness + skill*5 + floor(money/100) + achievements.length*25`
- `remember(memory, id) -> { memory, isNew }`, `isKnown(memory, id)`, `loadSave(storage) -> Save`, `writeSave(storage, save)`, where `Save = { known: string[], bestScore, lives }`
- [ ] Write tests for the Review Focus items 1–5, plus the lifeScore formula. Run `pnpm test` and confirm they fail.
- [ ] Implement, run `pnpm test` → PASS, commit.

### Task 3: Content data
**Files:** Create `src/data/cards.js`, `src/data/events.js`, `src/data/achievements.js`
**Produces:** `CARDS: Card[]`, where `Card = { id, name, place: 'office'|'gym'|'school'|'bar'|'home', effects: {health?,money?,happiness?,skill?}, text }`. `EVENTS: Event[]`, where `Event = { id, name, effects, text, minAge? }`. `ACHIEVEMENTS: { id, name, test(life) }[]`.
- [ ] A starter set: about 12 cards, including at least 2 traps, about 8 events and 5 achievements.

### Task 4: Sprite system
**Files:** Create `src/sprites/render-pixel-sprite.js`, `src/sprites/palette.js`, `src/sprites/character.js`, `src/sprites/places.js`
**Produces:** `renderPixelSprite(entity, ctx)`. It draws `entity.frames[entity.frame]` (an array of strings; each char is a key into `PALETTE`, `.` is transparent) at pixel scale `entity.scale`, with its feet on the entity's position. `CHARACTER = { young|adult|elder: { idle: Frame[], walk: Frame[], happy: Frame[], hurt: Frame[] } }`, `SOUL: Frame[]`, `PLACES = { office, gym, school, bar, home }` (one frame each).

### Task 5: Engine wiring — playable loop
**Files:** Create `src/entities/*.js`. Modify `src/game.js`
- [ ] `Game` type: `fsm` states `title → life → dead → reborn → life`. Click or Space on the title starts a life. Two picks end the turn. Death goes to `dead`, which shows the score, and a click goes to `reborn`. The reborn animation lasts 2 s and then a new life starts.
- [ ] `Card` slots `card0..card3`: drawn as boxes showing name, place and effects, or `???` if not known. Clicking one notifies `cardPick`.
- [ ] `Hud` (text for stats, age and Life #), `Person` (sprite that walks to the picked place), `Place` ×5, `Toast` (centre text that fades).
- [ ] Engine test in `test/game.test.js`: `game.notify("cardPick", id)` twice ages the life by 4.
- [ ] Verify by hand: play one full life through to reincarnation, and check that a seen card is revealed in the next life.

## Phase 2 — Delegated (parallel, one owner per row)
| Task | Owner files | Done when |
|---|---|---|
| A. Content: 25 cards, 15 events, 10 achievements, balance a life to about 60–90 years | `src/data/*` | `pnpm test` passes and an average life scores 150–300 |
| B. Art: full frames for every stage and pose, nicer places and background | `src/sprites/*` | Each pose has at least 2 frames |
| C. Juice: floating stat numbers, card deal animation, particles on death and rebirth | `src/entities/floaters.js`, `src/entities/card.js` | Visible in play |
| D. Memory screen: a "Memories 12/40" codex view on the title screen | `src/entities/codex.js` | Lists known cards |
| E. Deploy and demo script | `README.md`, Vercel | URL works |
