# AGAIN: Interactive Film Redesign

**Status:** agreed in conversation 2026-12-03 (replaces the street-and-cards layout in `2026-12-03-reincarnation-life-sim-design.md`; the reincarnation and memory core is unchanged).
**Content:** `docs/choices.md` (choices, scenes, skills, events, endings)
**Art:** 30 AI-generated ASCII scenes in `public/scenes/`, listed in `src/data/scenes.js`

## Intent
The game should play like a **2D film of one life that changes based on your choices**, not a side-scroller or a board. Each year is a shot in the film. You make one choice, you age one year, and the film cuts to what happened. When you die you reincarnate, and you keep what you learned (hidden effects become revealed) **and what you can do** (skills).

## How a year plays
1. **Establishing shot:** the scene for this year fills the screen in letterbox (black bars top and bottom). The pixel character, sized for their age, stands in it. The camera slowly pushes in (a subtle zoom or pan) and subtitles set up the moment.
2. **Decision beat:** the film pauses and **3 choices** fade in, drawn from the pool for that age band. Choices you haven't lived yet show `???`. Choices that need a skill only appear once you have it.
3. **Outcome shot:** a hard cut to the chosen choice's scene. The character acts out success (cheer or jump) or failure (slump or shake), with particles, floating stat numbers and screen shake. A caption names the result.
4. **Transition:** fade to black, then an **"Age N" title card**, then the next year. **Age +1.**
5. **Pacing:** the first time you see a choice, its outcome shot plays in full (about 2 s). After that, a remembered choice plays a quick version (about 0.6 s). Replays get faster, which fits the memory theme.

## The world remembers you
- Skills add props to backdrops: trophies in the bedroom for an Athlete, engine parts for a Mechanic.
- Wealth swaps locations: a rich life gets the living room, then the mansion.
- Connections show up in frame: more friend sprites at parties and dinners as 👥 grows.

## Rules
- Start at **age 12**. Each choice is **+1 year**.
- **Stats:** ♥ Health, $ Money, ☺ Happiness, ✦ Charisma, 🍀 Luck, ⚖ Morality (−100 to +100), 👥 Connections.
- **Hidden effects:** a choice's effects and odds stay `???` until you've lived it in any life.
- **Odds:** base% + luck/4, +25% if you have the related skill, + charisma/4 on social choices.
- **Skills (kept forever):** learned by doing the training choice **twice in one life**. They unlock skill-gated choices and add +25% to the odds.
- **Endings** (checked after every year):
  - ⚖ **Fallen:** Morality ≤ −50 (prison)
  - $ **Millionaire:** Money ≥ $1,000,000 (mansion)
  - 👥 **Beloved:** Connections ≥ 50 (party hall)
  - 🎂 **Centenarian:** reach age 100 (cake with 100 candles)
- **Death:** health reaches 0, or old age (a chance each year from age 75). This is a 5th outcome with no ending: tombstone, then reincarnation.

## Approaches considered
| Approach | Verdict |
|---|---|
| Street scene with a card row (the first build) | Replaced: it didn't feel like a film |
| Road of life (a scrolling world) | Rejected by the user ("not a side-scroller") |
| Flip book with page turns | Rejected in favour of a film |
| **A shot per year with cuts and title cards (interactive film)** | **Chosen** |

**Assets:** AI-generated backdrops (one fixed ASCII style prompt, made through Figma) with the existing pixel characters on top. Code-drawn backdrops and CC0 packs were rejected because they're too slow or don't match the look.

## What carries over from the current build
Engine setup, `fsm` screen flow, memory and saving, pixel sprites (all ages and poses), particles, screen shake, floating numbers, toasts, the title, death and reincarnation screens (restyled to match the ASCII look), and the dev-only **K** cheat.

## What gets replaced
The street, buildings and sun backdrop, the 4-card row, 4 years per turn, the old 12 cards, and the old stats (skill is no longer a number; it's now learned skills).

## Build order
1. **Rules** (`src/logic/`, with tests): the new stats, age 12 +1, choices with odds, skills, the 4 endings, saving skills.
2. **Data:** convert `docs/choices.md` into `src/data/choices.js` (the content teammate's format).
3. **Film player** (`src/entities/film.js`): the backdrop entity, letterbox, camera push-in, subtitles, cuts, fades, title cards.
4. **Decision UI:** 3 choice buttons over the film.
5. **Endings:** a longer sequence for each, then reincarnation.
6. **The world remembers you:** props and location swaps.

## Left to the builder
Exact camera moves for each shot, subtitle wording, where the character stands in each scene (`floorY` in `scenes.js`), and balance numbers.
