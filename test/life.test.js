import { describe, expect, test } from "vitest"

import {
  applyEffects,
  checkDeath,
  createLife,
  drawHand,
  endTurn,
  lifeScore,
  passiveEffects,
  pickCard,
  START,
  winFor,
} from "@/logic/life.js"
import { CARDS as ALL_CARDS } from "@/data/cards.js"
import { BACKGROUNDS, TUNING } from "@/data/tuning.js"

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

  test("always ends at 100", () => {
    expect(checkDeath({ ...createLife(1), age: 100 }, () => 0.99)).toBe(true)
  })

  test("good health makes old age safer", () => {
    const old = { ...createLife(1), age: 90 }
    const roll = () => 0.9
    expect(checkDeath({ ...old, health: 100 }, roll, 3)).toBe(false)
    expect(checkDeath({ ...old, health: 10 }, roll, 3)).toBe(true)
  })
})

describe("wins", () => {
  const base = { ...createLife(1, lastBackground), flags: {} }

  test("each goal in TUNING.wins is a win", () => {
    expect(winFor({ ...base, money: TUNING.wins.money })).toBe("millionaire")
    expect(winFor({ ...base, connections: TUNING.wins.connections })).toBe("well-connected")
    expect(winFor({ ...base, age: TUNING.wins.age })).toBe("centenarian")
    expect(winFor(base)).toBe(null)
  })

  test("reaching a goal ends the life as a win", () => {
    const life = { ...base, money: TUNING.wins.money, turnYears: 1 }
    const { life: next } = endTurn(life, alwaysLow, [])
    expect(next).toMatchObject({ alive: false, won: true, ending: "millionaire" })
  })

  test("reaching 100 with health left is the centenarian win", () => {
    const life = { ...base, age: TUNING.wins.age, health: 50, turnYears: 1 }
    const { life: next } = endTurn(life, () => 0.99, [])
    expect(next).toMatchObject({ alive: false, won: true, ending: "centenarian" })
  })

  test("dying of poor health is never a win", () => {
    const life = { ...base, money: TUNING.wins.money, health: -5, turnYears: 1 }
    const { life: next } = endTurn(life, alwaysLow, [])
    expect(next).toMatchObject({ alive: false, won: false, ending: "health-crisis" })
  })
})

describe("passiveEffects", () => {
  const base = { ...createLife(1, lastBackground), money: 0, skill: 2, connections: 0, flags: {} }

  test("a career pays salary scaled by skill and years", () => {
    const { economy } = TUNING
    const pay = passiveEffects({ ...base, age: 30, flags: { career: true } }, 2)
    expect(pay.money).toBe(2 * (economy.salaryBase + economy.salaryPerSkill * 2))
  })

  test("retirees earn no salary and no interest", () => {
    const pay = passiveEffects({ ...base, age: TUNING.economy.retireAge, money: 100000, flags: { career: true } }, 2)
    expect(pay.money).toBe(0)
  })

  test("connections snowball and a partner adds more", () => {
    const alone = passiveEffects({ ...base, connections: 40 }, 10)
    const partnered = passiveEffects({ ...base, connections: 40, flags: { partner: true } }, 10)
    expect(alone.connections).toBeGreaterThan(0)
    expect(partnered.connections).toBeGreaterThan(alone.connections)
  })
})

describe("applyEffects", () => {
  test("moneyPct grows savings but never debt", () => {
    expect(applyEffects({ ...createLife(1), money: 10000 }, { moneyPct: 10 }).money).toBe(11000)
    expect(applyEffects({ ...createLife(1), money: -500 }, { moneyPct: 10 }).money).toBe(-500)
  })

  test("connections never drop below zero", () => {
    expect(applyEffects({ ...createLife(1), connections: 1 }, { connections: -5 }).connections).toBe(0)
  })
})

describe("card data", () => {
  test("every card fits on its face: at most four effect lines", () => {
    for (const card of ALL_CARDS) expect(Object.keys(card.effects).length, card.id).toBeLessThanOrEqual(4)
  })
})

describe("lifeScore", () => {
  test("age + happiness*h + skill*s + connections*c + money/moneyPer (capped) + achievements*a + win", () => {
    const life = {
      ...createLife(1),
      age: 60,
      happiness: 40,
      skill: 4,
      money: 12500,
      connections: 10,
      achievements: ["a", "b"],
    }
    const w = TUNING.score
    const expected = Math.round(60 + 40 * w.happiness + 4 * w.skill + 10 * w.connection + Math.min(Math.floor(12500 / w.moneyPer), w.moneyCap) + 2 * w.achievement)
    expect(lifeScore(life)).toBe(expected)
    expect(lifeScore({ ...life, won: true })).toBe(expected + w.win)
  })

  test("caps money points so a millionaire stays on the same scale", () => {
    const base = { ...createLife(1), age: 70, happiness: 50, skill: 0, connections: 0, achievements: [] }
    expect(lifeScore({ ...base, money: 5000000 })).toBe(Math.round(70 + 50 * TUNING.score.happiness) + TUNING.score.moneyCap)
    expect(lifeScore({ ...base, money: -900 })).toBe(Math.round(70 + 50 * TUNING.score.happiness))
  })
})
