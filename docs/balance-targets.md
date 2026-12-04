# Balance Targets: A1 and the Win Model

**Question:** Task A1 says *a life should last 60–90 years and score 150–300*. The PR #4 rebalance says *a focused life should win in 20–35 turns*. Do these conflict?

**Answer: no. They describe the same window.** A turn is not a year:

- A life starts at **age 18**.
- A turn is **2 picks** (`TUNING.picksPerTurn`), and each pick is at least 1 year. Only 3 cards take 2 years.
- So one turn is **about 2.1 years**, and 20–35 turns ends a life at roughly **age 60–92**.

| | A1 (shipped) | PR #4 win model |
|---|---|---|
| Unit | years of life | turns (about 12 s each) |
| Window | age 60–90 | 20–35 turns ≈ age 60–92 |
| Who it describes | a typical (random) life | a player chasing one goal |
| Score | 150–300 | not set |

The two models need to agree on one thing: **wins should come late in life, not early.** A $1M or 50 👥 win at age 35 would break both A1 and the 5–10 minute pacing.

## Proposed targets after the blend

Measured with a seeded simulator: 2,000 lives per play style. All of these become tests in `test/balance.test.js`.

| # | Target | Why |
|---|---|---|
| 1 | **Random play:** median age at death 60–90, and at least 55% of lives in that range | A1, the default experience (see the trade-off below) |
| 2 | **Random play:** median Life Score 150–300 | A1 |
| 3 | **Random play:** wins are under 25% of lives | Unfocused play should rarely win |
| 4 | **Each focused style** (money, social, longevity) wins its own goal in at least 40% of lives | All three wins must be reachable (requested scope) |
| 5 | **Focused wins:** median turns to win 20–35, which also means median age at the win ≥ 55 | PR #4 pacing, with no early-life wins |
| 6 | **Life Score:** money points stay capped, so a millionaire isn't off the scale (p90 < 450) | Keeps the death screen comparable |

**Retired:** the "goal ending under 25%" test from the 8- or 12-contact ending is replaced by #3 and #4.

## Notes for tuning

- If focused wins land before turn 20, slow the faucet (salary, `networkRate`) instead of raising the goal, so the goal numbers on screen stay round.
- Score uses `happiness` (shown as CHA) ×0.5. If charisma now scales 👥, check that target #2 still holds.
- A win ends the life early, so it lowers the median age for focused styles. Target #1 applies to random play only.

## Trade-off: lives past 90 and the age-100 win (measured after the blend)

With the blended rules, random play has a median age of **87** and a median score of **285**, both inside A1. But only about **60%** of random lives end between 60 and 90, because healthy lives often run past 90. Making old age harsher brings more lives into the window, but it starves the centenarian win:

| `oldAgeDeathChancePerYear` / `minHealthFactor` / `healthFactorSpan` | Random: median age | Random: in 60–90 | Random: wins | Longevity style reaches 100 |
|---|---|---|---|---|
| **0.009 / 0.15 / 40 (shipped)** | **87** | **61%** | **24%** | **18%** |
| 0.015 / 0.15 / 40 | 83 | 72% | 15% | 10% |
| 0.02 / 0.08 / 40 | 81 | 76% | 10% | 11% |
| 0.03 / 0.05 / 30 | 78 | 89% | 4% | 4% |

The shipped values keep all three wins reachable, so the in-range test floor is 55%. If A1's "most lives end by 90" matters more than the age-100 win, use the 0.02 row.

Achievements were also rescaled for the ×10 money economy: Six Figures at $100k, Comfortably Rich at $500k, and Ripe Old Age at 90. This brought the median score down from 316 to 285.
