# Win conditions and pacing

A life ends as a **win** the moment, at the end of a turn, the player has any of:

| Win | Goal | Ending id |
|---|---|---|
| Millionaire | $1,000,000 | `millionaire` |
| Well Connected | 70 👥 connections | `well-connected` |
| Centenarian | age 100 with health left | `centenarian` |

Dying of poor health is never a win. Goals live in `TUNING.wins` (`src/data/tuning.js`).

## Pacing target

A turn is two picks, a 1.4 s pause and an event toast, about **12 s** in practice.
A focused life should win in **20–35 turns (5–10 minutes)**. Unfocused play should rarely win.

## What drives each goal

- **Money:** a career (`career` flag) pays `salaryBase + salaryPerSkill × skill` per year, and savings earn
  `interestRate` per year. Both stop at `retireAge` (65), so $1M needs deliberate saving and investing
  before old age. `moneyPct` effects on investment cards compound savings. Gambling cards take a
  percentage, so they hurt more the richer you are.
- **Connections:** social cards add 👥, and every gain (cards, events, network growth) is scaled by charisma:
  `clamp(0.5 + happiness / 100, 0.5, 1.5)`, rounded, at least +1. Losses are not scaled. Social cards may also
  introduce a named contact (`life.contacts`), which is flavour only and never changes 👥.
  The goal was 50 in the first pass; with charisma scaling, 50 ended almost every happy life by ~65 and the
  age-100 win fell to ~1%, so it is 70. Knobs live in `TUNING.connections`. Betrayal and crime remove them. Each year adds
  `networkRate × connections` (friends of friends), plus `partnerPerYear` with a partner. From 75 on,
  you lose one per turn as old friends pass away.
- **Age 100:** each year past 70 is a death roll:
  `(age − 69) × oldAgeDeathChancePerYear × healthFactor`. The health factor is `(100 − health) / 40`, clamped to
  0.15–2.5, so staying healthy keeps the risk low. Health drops 2 per turn from 60 on.

## Simulated results

`node scripts/balance.js` (or `bun run balance`) plays 2,000 lives per play style with a seeded RNG. Each focused style greedily picks the
cards that best serve its goal and keeps itself alive.

| Style | Wins | Main win | Median turns to win | ≈ time |
|---|---|---|---|---|
| random | 16% | centenarian 16% | 37 | 7.4 min |
| money | 81% | millionaire 80% | 27 | 5.4 min |
| social | 96% | well-connected 96% | 20 | 4.0 min |
| longevity | 69% | well-connected 49%, centenarian 17% | 32 | 6.4 min |

`oldAgeDeathChancePerYear` is 0.0035 (was 0.0045). Focused players who want 100 must avoid the 👥 win
by skipping social cards; `test/wins.test.js` guards that every win stays reachable.

Real first-life players sit between random and focused, because unknown cards show `???`. Legacy perks
(Nest Egg, Friendly Face, Robust Start) make later lives easier. Re-run the script after any tuning
change and keep the focused rows inside the 20–35 turn window.
