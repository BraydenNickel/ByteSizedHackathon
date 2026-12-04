import { describe, expect, test } from "vitest"

import { ageLook, AGE_STAGES, stageForAge } from "@/sprites/aging.js"
import { SPRITES } from "@/sprites/registry.js"

const brightness = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0)

describe("stageForAge", () => {
  test("steps through young, adult, midlife, elder", () => {
    expect([18, 29, 30, 49, 50, 69, 70, 100].map((age) => stageForAge(age).id))
      .toEqual(["young", "young", "adult", "adult", "midlife", "midlife", "elder", "elder"])
  })

  test("every stage has a registered sprite", () => {
    for (const stage of AGE_STAGES) expect(SPRITES[stage.sprite], stage.sprite).toBeDefined()
  })
})

describe("ageLook", () => {
  test("hair keeps getting lighter from the 40s on", () => {
    const ages = [42, 50, 60, 70, 80, 90]
    const levels = ages.map((age) => brightness(ageLook(age).colors.h))
    for (let i = 1; i < levels.length; i++) expect(levels[i], `age ${ages[i]}`).toBeGreaterThanOrEqual(levels[i - 1])
    expect(levels.at(-1)).toBeGreaterThan(levels[0] + 300)
  })

  test("grows into adulthood, then shrinks a little in old age", () => {
    expect(ageLook(18).scale).toBeLessThan(ageLook(30).scale)
    expect(ageLook(95).scale).toBeLessThan(ageLook(60).scale)
  })

  test("slows down and leans forward late in life", () => {
    expect(ageLook(90).walkSpeed).toBeLessThan(ageLook(30).walkSpeed)
    expect(ageLook(90).animRate).toBeLessThan(ageLook(30).animRate)
    expect(ageLook(60).lean).toBe(0)
    expect(ageLook(90).lean).toBeGreaterThan(0)
  })

  test("clamps outside the keyframes", () => {
    expect(ageLook(5)).toEqual(ageLook(18))
    expect(ageLook(150).scale).toBe(ageLook(95).scale)
  })

  test("colors are valid hex", () => {
    for (const age of [18, 33, 57, 77, 99]) {
      for (const color of Object.values(ageLook(age).colors)) expect(color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })
})
