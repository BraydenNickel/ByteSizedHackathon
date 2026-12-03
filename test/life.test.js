import { describe, expect, test } from "vitest"

import {
  checkDeath,
  createLife,
  drawHand,
  endTurn,
  lifeScore,
  pickCard,
  START,
  YEARS_PER_TURN,
} from "@/logic/life.js"

const CARDS = [
  { id: "work", place: "office", effects: { money: 300, happiness: -5 } },
  { id: "gym", place: "gym", effects: { health: 10, money: -50 } },
  { id: "party", place: "bar", effects: { happiness: 80, health: -5 } },
  { id: "study", place: "school", effects: { skill: 2 } },
]
const BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]))
const EVENTS = [{ id: "rain", effects: { happiness: -1 } }]
const alwaysLow = () => 0

describe("createLife", () => {
  test("starts at the starting stats", () => {
    const life = createLife(3)
    expect(life).toMatchObject({ ...START, lifeNumber: 3, alive: true })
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
  const life = { ...createLife(1), hand: ["work", "gym", "party", "study"] }

  test("applies the card's effects", () => {
    const next = pickCard(life, "work", BY_ID)
    expect(next.money).toBe(START.money + 300)
    expect(next.picked).toEqual(["work"])
  })

  test("picking the same card twice counts once", () => {
    const next = pickCard(pickCard(life, "work", BY_ID), "work", BY_ID)
    expect(next.money).toBe(START.money + 300)
    expect(next.picked).toEqual(["work"])
  })

  test("ignores cards not in the hand", () => {
    const next = pickCard({ ...life, hand: ["gym"] }, "work", BY_ID)
    expect(next.money).toBe(START.money)
    expect(next.picked).toEqual([])
  })

  test("clamps happiness to 0..100, lets money go negative", () => {
    const happy = pickCard(life, "party", BY_ID)
    expect(happy.happiness).toBe(100)
    const broke = pickCard({ ...life, money: 10 }, "gym", BY_ID)
    expect(broke.money).toBe(-40)
  })
})

describe("endTurn", () => {
  test("ages the life and applies one event", () => {
    const { life, eventId } = endTurn(createLife(1), alwaysLow, EVENTS)
    expect(life.age).toBe(START.age + YEARS_PER_TURN)
    expect(eventId).toBe("rain")
    expect(life.happiness).toBe(START.happiness - 1)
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
  test("age + happiness + skill*5 + money/100 + achievements*25", () => {
    const life = {
      ...createLife(1),
      age: 60,
      happiness: 40,
      skill: 4,
      money: 1250,
      achievements: ["a", "b"],
    }
    expect(lifeScore(life)).toBe(60 + 40 + 20 + 12 + 50)
  })
})
