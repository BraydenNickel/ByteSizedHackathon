import { describe, expect, test } from "vitest"

import {
  checkDeath,
  createLife,
  drawHand,
  endTurn,
  lifeScore,
  pickCard,
  START,
} from "@/logic/life.js"
import { BACKGROUNDS } from "@/data/tuning.js"

const CARDS = [
  { id: "work", place: "office", effects: { money: 300, happiness: -5 } },
  { id: "gym", place: "gym", effects: { health: 10, money: -50 } },
  { id: "party", place: "bar", effects: { happiness: 80, health: -5 } },
  { id: "study", place: "school", effects: { skill: 2 } },
]
const BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]))
const EVENTS = [{ id: "rain", effects: { happiness: -1 } }]
const alwaysLow = () => 0
// rng 0.99 always rolls the last background (Quiet Home: +4 happiness, +3 health)
const lastBackground = () => 0.99

describe("createLife", () => {
  test("starts at the starting stats plus the rolled background", () => {
    const background = BACKGROUNDS.at(-1)
    const life = createLife(3, lastBackground)
    expect(life).toMatchObject({ age: START.age, money: START.money, lifeNumber: 3, alive: true, background: background.id })
    expect(life.happiness).toBe(START.happiness + background.effects.happiness)
    expect(life.health).toBe(START.health + background.effects.health)
    expect(life.picked).toEqual([])
  })
})

describe("drawHand", () => {
  test("never returns duplicates, even when asked for more than exist", () => {
    const hand = drawHand(Math.random, CARDS, 10)
    expect(new Set(hand).size).toBe(hand.length)
    expect(hand.length).toBe(CARDS.length)
  })
})

describe("pickCard", () => {
  const life = { ...createLife(1, lastBackground), hand: ["work", "gym", "party", "study"] }

  test("applies the card's effects", () => {
    const next = pickCard(life, "work", BY_ID)
    expect(next.money).toBe(life.money + 300)
    expect(next.age).toBe(life.age + 1)
    expect(next.picked).toEqual(["work"])
  })

  test("picking the same card twice counts once", () => {
    const next = pickCard(pickCard(life, "work", BY_ID), "work", BY_ID)
    expect(next.money).toBe(life.money + 300)
    expect(next.picked).toEqual(["work"])
  })

  test("ignores cards not in the hand", () => {
    const gymOnly = { ...life, hand: ["gym"] }
    expect(pickCard(gymOnly, "work", BY_ID)).toBe(gymOnly)
  })

  test("clamps happiness to 0..100, lets money go negative", () => {
    const happy = pickCard(life, "party", BY_ID)
    expect(happy.happiness).toBe(100)
    const broke = pickCard({ ...life, money: 10 }, "gym", BY_ID)
    expect(broke.money).toBe(-40)
  })
})

describe("endTurn", () => {
  test("a turn with no picks still ages one year and applies one event", () => {
    const start = createLife(1, lastBackground)
    const { life, eventId } = endTurn(start, alwaysLow, EVENTS)
    expect(life.age).toBe(start.age + 1)
    expect(eventId).toBe("rain")
    expect(life.happiness).toBe(start.happiness - 1)
    expect(life.picked).toEqual([])
  })
})

describe("checkDeath", () => {
  test("dies when health hits zero", () => {
    expect(checkDeath({ ...createLife(1), health: 0 }, alwaysLow)).toBe(true)
  })

  test("young and healthy survives", () => {
    expect(checkDeath(createLife(1), alwaysLow)).toBe(false)
  })

  test("always dies at 100", () => {
    expect(checkDeath({ ...createLife(1), age: 100 }, () => 0.99)).toBe(true)
  })
})

describe("lifeScore", () => {
  test("age + happiness/2 + skill*2 + money/1000 (capped) + achievements*25", () => {
    const life = {
      ...createLife(1),
      age: 60,
      happiness: 40,
      skill: 4,
      money: 12500,
      achievements: ["a", "b"],
    }
    expect(lifeScore(life)).toBe(60 + 20 + 8 + 12 + 50)
  })

  test("caps money points so a millionaire stays on the same scale", () => {
    const base = { ...createLife(1), age: 70, happiness: 50, skill: 0, achievements: [] }
    expect(lifeScore({ ...base, money: 5000000 })).toBe(70 + 25 + 60)
    expect(lifeScore({ ...base, money: -900 })).toBe(70 + 25)
  })
})
