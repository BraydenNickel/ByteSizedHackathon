import { describe, expect, test } from "vitest"

import { setLoggerMode } from "@/logic/logger.js"
import { playStyledLife, seededRng, simulateLife, simulateLives, STYLE_GOALS } from "@/logic/simulate.js"

// Targets and reasoning: docs/balance-targets.md. Win reachability lives in test/wins.test.js.
setLoggerMode("quiet")

describe("balance (seeded random player)", () => {
  const report = simulateLives(400, seededRng(42))
  const wins = ["millionaire", "well-connected", "centenarian"]
    .reduce((sum, id) => sum + (report.endings[id] ?? 0), 0) / report.count

  test("a typical life lasts 60–90 years (A1)", () => {
    expect(report.age.median).toBeGreaterThanOrEqual(60)
    expect(report.age.median).toBeLessThanOrEqual(90)
    // ~60% land in 60–90; most of the rest are long, healthy lives heading for the age-100 win.
    // Tightening this means harsher old age, which makes the centenarian win unreachable
    // (see "Trade-off" in docs/balance-targets.md).
    expect(report.age.inRange).toBeGreaterThan(0.55)
  })

  test("a typical life scores 150–300 (A1)", () => {
    expect(report.score.median).toBeGreaterThanOrEqual(150)
    expect(report.score.median).toBeLessThanOrEqual(300)
    expect(report.score.inRange).toBeGreaterThan(0.5)
  })

  test("unfocused play rarely wins", () => {
    expect(wins).toBeLessThan(0.25)
  })

  test("wins and millionaires don't break the score scale", () => {
    expect(report.score.p90).toBeLessThan(500)
  })
})

describe.each(["money", "social"])("focused %s play", (style) => {
  const rng = seededRng(99)
  const won = Array.from({ length: 150 }, (_, i) => playStyledLife(style, rng, { lifeNumber: i + 1 }))
    .filter(({ life }) => life.won && life.ending === STYLE_GOALS[style])
  const median = (values) => [...values].sort((a, b) => a - b)[values.length >> 1]

  test("wins late in life, not in the first few turns", () => {
    expect(median(won.map(({ life }) => life.age))).toBeGreaterThanOrEqual(55)
    expect(median(won.map(({ turns }) => turns))).toBeGreaterThanOrEqual(18)
    expect(median(won.map(({ turns }) => turns))).toBeLessThanOrEqual(40)
  })
})

describe("simulateLife", () => {
  test("is repeatable with the same seed", () => {
    expect(simulateLife(seededRng(7)).score).toBe(simulateLife(seededRng(7)).score)
  })

  test("plays until death", () => {
    const { life } = simulateLife(seededRng(3))
    expect(life.alive).toBe(false)
    expect(life.ending).toBeTruthy()
  })
})
