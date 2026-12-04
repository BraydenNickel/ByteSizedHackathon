# Repository Guidelines

## Project Structure & Module Organization

This is a browser life sim built with Vite and Inglorious Engine. Put rules and persistence in `src/logic/`, entity behavior and UI in `src/entities/`, content in `src/data/`, and pixel sprites in `src/sprites/`. `src/game.js` wires entity types and starting entities; `src/layout.js` holds shared screen positions and colors. Tests live in `test/`; design and gameplay notes live in `docs/`. Keep rules independent of engine imports where practical so they remain easy to test.

## Build, Test, and Development Commands

Use Bun for package management and scripts (see `bun.lock`):

- `bun install` installs dependencies.
- `bun run dev` starts the local Vite server, usually at `http://localhost:5173`.
- `bun run test` runs the Vitest suite once.
- `bun run test:watch` runs Vitest interactively while developing.
- `bun run build` creates the production site in `dist/`; `bun run preview` serves that build locally.

## Coding Style & Naming Conventions

Use the existing JavaScript ES module style: two-space indentation, double-quoted strings, no semicolons, and trailing commas in multiline structures. Use `camelCase` for functions and variables, and descriptive kebab-case file names where appropriate (for example, `game-flow.js`). Keep game content as plain data in `src/data/`; place sequencing and drawing in entities and pure rules in `src/logic/`. Use the `@/` alias for imports from `src/`. No formatter or linter is configured, so follow nearby code.

## Testing Guidelines

Tests use Vitest with a `jsdom` environment. Name files `*.test.js` under `test/`, and group cases by function or behavior with clear descriptions. Cover rule boundaries and full game flows when changing those areas. Run `bun run test` before submitting; `bun run build` checks production bundling. No coverage threshold is configured. Keep randomness deterministic in tests by injecting a fixed RNG.

## Commit & Pull Request Guidelines

Recent commits use short, imperative subjects; feature and documentation changes often use prefixes such as `feat:` and `docs:`. Keep each commit focused. A pull request should explain the player-facing change, list notable implementation details, and include test/build results. Include screenshots or a short recording for visual changes, and link a related issue or task when one exists.

## Engine and Save Data Notes

World coordinates use y-up; canvas drawing uses y-down. Entities communicate through engine events; keep event names and payloads consistent with existing handlers. Import Inglorious packages from explicit subpaths rather than the package root. Persistent memory uses the `reincarnation-save-v1` localStorage key; preserve compatibility or document any save format change.
