import { describe, expect, test } from "vitest"

import { seededRng, simulateLife, simulateLives } from "@/logic/simulate.js"

describe("balance (seeded random player)", () => {
  const report = simulateLives(400, seededRng(42))

  // Health-scaled old age and the age-100 win push lives past 90 (docs/balance.md).
  test("a typical life lasts 60–100 years", () => {
    expect(report.age.median).toBeGreaterThanOrEqual(60)
    expect(report.age.median).toBeLessThanOrEqual(95)
    expect(report.age.inRange).toBeGreaterThan(0.8)
  })

  // Longer lives and the flat win bonus lift the scale from 150–300 to 200–350.
  test("a typical life scores 200–350", () => {
    expect(report.score.median).toBeGreaterThanOrEqual(200)
    expect(report.score.median).toBeLessThanOrEqual(350)
    expect(report.score.inRange).toBeGreaterThan(0.5)
  })

  test("millionaires don't break the score scale", () => {
    expect(report.score.p90).toBeLessThan(550)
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
