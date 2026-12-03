# AGAIN — Live. Die. Remember.

A life sim roguelike built on [Inglorious Engine](https://github.com/IngloriousCoderz/inglorious-forge), for the ByteSized hackathon (theme: *create a gamified experience*).

Each run is one life. Every few years you pick 2 of 4 cards (Gym, Night School, Crypto Gamble…). **You don't know what a card does until you've lived it.** When you die you reincarnate, and everything you experienced stays revealed. Each life you know more.

- Design: `docs/superpowers/specs/2026-12-03-reincarnation-life-sim-design.md`
- Plan and task list: `docs/superpowers/plans/2026-12-03-reincarnation-life-sim.md`

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # rules + full reincarnation loop, no browser
```

Needs Node ≥ 26 and pnpm ≥ 12. To reset your memories, open the browser console and run `localStorage.removeItem("reincarnation-save-v1")`.

## How the code is laid out (who owns what)

| Path | What it is | Owner |
|---|---|---|
| `src/data/cards.js` · `events.js` · `achievements.js` | All content, as plain data. Add cards here. | Content |
| `src/sprites/*.js` | Pixel art as text grids (`palette.js` maps each character to a colour). | Art |
| `src/logic/*.js` | Pure rules: life, death, score, memory and saving. Unit tested. | Rules |
| `src/entities/*.js` | Engine types: what each thing does on each event, and how it draws. | Gameplay / UI |
| `src/game.js` | Wiring: the list of types and starting entities. | Lead |
| `src/layout.js` | Screen positions and colours shared by everyone. | Lead |

### Engine concepts in 30 seconds

- The game is **one object**: `types` (behaviour) plus `entities` (plain data).
- A type is an object of **event handlers**: `update(entity, dt, api)`, `mouseClick(entity, position, api)`, or any custom event. Handlers mutate `entity` directly.
- Entities talk through events: `api.notify("toast", { text })` reaches every entity whose type handles `toast`.
- `render(entity, ctx, api)` draws at the entity's position. World coordinates are **y-up**: `position = [x, 0, z]` with z = 0 at the bottom. Inside `render`, canvas y grows downward as usual.
- `game.state` moves `title → life → dead → reborn → life` through `fsm()` from `@inglorious/store/fsm` (see `src/entities/game-flow.js`).

Events you can listen for: `lifeStart`, `cardPick`, `statsChanged` (a delta object), `personGo` (a place), `toast`, `personDie`, `reincarnate`.

## Team tasks (in parallel, one owner each)

- **A. Content:** grow to about 25 cards, 15 events and 10 achievements in `src/data/`. Balance so an average life lasts 60–90 years. Keep 3–4 traps that sound good but hurt.
- **B. Art:** more frames for each pose in `src/sprites/character.js`. Make the life stages look different (a cane for the elder?). Add clouds, trees and a nicer street.
- **C. Juice:** card deal-in animation, particles on death and rebirth, screen shake on big losses. Move the "CHOSEN" label so it doesn't cover the effects.
- **D. Memory codex:** a "✦ Memories 12/21" screen on the title page listing every card and event you know.
- **E. Ship:** `pnpm build` → deploy `dist/` (Vercel or Netlify). Write a 60-second demo script.

## AI tooling (optional)

`.claude/agents` and `.claude/skills` come from [claude-code-game-studios](https://github.com/donchitos/claude-code-game-studios) (MIT).

The Inglorious MCP server ([limidotu/inglorious-mcp](https://github.com/limidotu/inglorious-mcp)) lets Claude Code search the engine docs and **validate `@inglorious` imports**. To set it up on your machine:

```bash
git clone https://github.com/limidotu/inglorious-mcp ~/tools/inglorious-mcp
cd ~/tools/inglorious-mcp && npm install
claude mcp add inglorious -- node "<abs path>/node_modules/tsx/dist/cli.mjs" "<abs path>/src/index.ts"
```
