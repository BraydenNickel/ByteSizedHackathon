# Reincarnation Life Sim — Design

**Hackathon:** ByteSized, 3 hours. Theme: *create a gamified experience*.
**Status:** approved 2026-12-03.

## Intent
A life sim roguelike in which real life is told as a game. One run is one life. When you die you reincarnate, and **you keep what you learned**: card and event effects you've already experienced stay revealed in every later life, so each life is better informed than the last.

## Goals
- A complete loop: title → life → death summary → reincarnation → next life.
- Hidden knowledge ("Memory") as the core hook, saved across page refreshes.
- 2D pixel-art sprites with animation: the character ages and walks to the place you picked.
- Gamified feedback: XP-style stat popups, achievements, a Life Score.
- A codebase split into files with clear owners, so a team can work in parallel.

## Non-goals
Sound, mobile layout, settings menus, multiple characters, any backend.

## Anti-goals
- Anything that blocks a playable demo at T+2:30.
- Art or content that needs license checks: all art is drawn in code.

## Constraints
- **Must use Inglorious Engine** (`@inglorious/engine`, `@inglorious/renderer-2d`, `@inglorious/store`, `@inglorious/utils`), set up by hand rather than with the preset command.
- Plain JavaScript, Vite, Vitest. Node 26, pnpm 12.
- Canvas 960×600.

## Approaches considered
| Approach | Trade-off | Verdict |
|---|---|---|
| Engine + pixel sprites drawn in code | No asset pipeline or licenses; quick to change | **Chosen** |
| Engine + PNG sprite sheets | Looks better, but costs art-making time and license checks | Rejected for time |
| Plain canvas, no engine | Nothing new to learn | Rejected: the framework is required |
| Walk-around town (real-time) | Feels more like a game | Rejected: the time goes to movement, not content. The walking is kept as animation only |

## Design
- **Screens** (an `fsm` state on the `game` entity): `title` → `life` → `dead` → `reborn` → `life`.
- **A turn = one year step** (about 4 years). Ages run from 18 up to about 80. Each turn deals 4 cards, the player clicks 2, then one random event fires.
- **Stats:** health, money, happiness, skill. Health ≤ 0 means death, and so does old age (the death chance rises after 70).
- **Life Score** = years lived + happiness + skill×5 + money/100 + achievements×25.
- **Memory:** a set of card and event ids the player has experienced. A card's effects show as `???` until its id is in Memory. Memory, best score and life count are saved in `localStorage` under `reincarnation-save-v1`.
- **Content** is plain data in `src/data/cards.js` and `src/data/events.js`. Trap cards look good but hurt you, and only Memory reveals them.
- **Sprites:** grids of characters mapped to a palette, drawn by one `renderPixelSprite` function. There are 3 life stages (young, adult, elder), each with idle, walk, happy and hurt frames. Places: Office, Gym, School, Bar, Home. There's also a soul sprite.
- **Feel:** the character walks to the place on the card. Floating numbers show stat changes, toasts announce achievements and new memories, and particles mark death and rebirth.

## File ownership (for delegation)
| File | Owner area |
|---|---|
| `src/data/cards.js`, `src/data/events.js` | Content and balance |
| `src/data/achievements.js` | Content |
| `src/sprites/*.js` | Art |
| `src/logic/*.js` | Game rules (pure functions, unit tested) |
| `src/entities/*.js` | Engine types and rendering |
| `src/game.js` | Wiring (lead) |

## Left to the builder
Exact numbers for each card, sprite pixel layouts, visual polish.
