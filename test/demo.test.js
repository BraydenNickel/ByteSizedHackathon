import { describe, expect, test } from "vitest"

import { CARDS } from "@/data/cards.js"
import { demoHand, DEMO_KNOWN_IN_HAND, isDemo } from "@/logic/demo.js"
import { createLife, HAND_SIZE } from "@/logic/life.js"
import { emptySave } from "@/logic/memory.js"
import { seededRng } from "@/logic/simulate.js"
import { createConfig } from "@/game.js"

describe("isDemo", () => {
  test("reads the ?demo flag", () => {
    expect(isDemo("?demo")).toBe(true)
    expect(isDemo("?foo=1&demo=1")).toBe(true)
    expect(isDemo("")).toBe(false)
  })
})

describe("demoHand", () => {
  const life = createLife(2, () => 0)
  const young = CARDS.filter((card) => card.band === "young" && !card.requires)

  test("leads with remembered cards", () => {
    const save = { ...emptySave(), known: young.slice(0, 3).map((card) => card.id) }
    for (let seed = 1; seed <= 20; seed++) {
      const hand = demoHand(seededRng(seed), CARDS, life, save)
      expect(hand).toHaveLength(HAND_SIZE)
      expect(new Set(hand).size).toBe(HAND_SIZE)
      expect(hand.filter((id) => save.known.includes(id)).length).toBeGreaterThanOrEqual(DEMO_KNOWN_IN_HAND)
    }
  })

  test("works with an empty memory", () => {
    expect(demoHand(seededRng(1), CARDS, life, emptySave())).toHaveLength(HAND_SIZE)
  })
})

describe("createConfig in demo mode", () => {
  test("starts from an empty save and ignores storage", () => {
    const storage = { getItem: () => JSON.stringify({ ...emptySave(), known: ["party"], lives: 9 }) }
    const { game } = createConfig(storage, true).entities
    expect(game.demo).toBe(true)
    expect(game.save.known).toEqual([])
    expect(createConfig(storage, false).entities.game.save.lives).toBe(9)
  })
})
