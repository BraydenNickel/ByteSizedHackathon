import { createGame } from "@inglorious/engine/test.js"
import { describe, expect, test } from "vitest"

import { createConfig } from "@/game.js"
import { CONTACTS, SOCIAL_CARDS } from "@/data/connections.js"
import { CARD_SKILLS, DEFAULT_SKILL } from "@/data/skills.js"
import { TUNING } from "@/data/tuning.js"
import { CARDS_BY_ID } from "@/data/cards.js"
import { charismaFactor, connectionChance, connectionOdds, rollConnection, scaleConnectionGain, scaleConnectionGains } from "@/logic/connections.js"
import { applyEffects, createLife, endingForLife, endTurn, pickCard, winFor } from "@/logic/life.js"
import { endingScene } from "@/logic/scenes.js"
import { adjustSkills, skillFor, skillUnlocks } from "@/logic/skills.js"

const C = TUNING.connections
const always = () => 0
const never = () => 0.999
const sum = (skills) => Object.values(skills).reduce((total, n) => total + n, 0)
const baseLife = (over = {}) => ({ ...createLife(1, never), happiness: 50, connections: 0, contacts: [], ...over })

describe("connectionChance", () => {
  test("is the base chance at 50 charisma and scales per point", () => {
    expect(connectionChance(50)).toBeCloseTo(C.baseChance)
    expect(connectionChance(60)).toBeCloseTo(C.baseChance + 10 * C.perPoint)
  })

  test("clamps to the min and max chance", () => {
    expect(connectionChance(-1000)).toBe(C.minChance)
    expect(connectionChance(1000)).toBe(C.maxChance)
    expect(connectionChance(0)).toBeGreaterThanOrEqual(C.minChance)
    expect(connectionChance(100)).toBeLessThanOrEqual(C.maxChance)
  })
})

describe("connectionOdds", () => {
  test("non-social cards are impossible with zero chance", () => {
    expect(connectionOdds(baseLife(), "meditate")).toEqual({ chance: 0, possible: false })
  })

  test("social cards use charisma until every contact is met", () => {
    expect(connectionOdds(baseLife({ happiness: 80 }), "party")).toEqual({ chance: connectionChance(80), possible: true })
    const met = SOCIAL_CARDS.party.map((id) => ({ id, age: 20 }))
    expect(connectionOdds(baseLife({ contacts: met }), "party")).toEqual({ chance: 0, possible: false })
  })
})

describe("rollConnection", () => {
  test("a winning roll appends an unmet contact without mutating the input", () => {
    const life = baseLife({ age: 22 })
    const frozen = JSON.stringify(life)
    const result = rollConnection(life, "party", always)
    expect(JSON.stringify(life)).toBe(frozen)
    expect(result.contact).toEqual(CONTACTS.find((c) => c.id === SOCIAL_CARDS.party[0]))
    expect(result.life.connections).toBe(life.connections)
    expect(result.life.contacts).toEqual([{ id: SOCIAL_CARDS.party[0], age: 22 }])
    expect(life.contacts).toEqual([])
  })

  test("never repeats a contact and stops once the card's list is exhausted", () => {
    let life = baseLife()
    const seen = []
    for (let i = 0; i < SOCIAL_CARDS.party.length + 2; i++) {
      const result = rollConnection(life, "party", always)
      if (result.contact) seen.push(result.contact.id)
      life = result.life
    }
    expect(seen.sort()).toEqual([...SOCIAL_CARDS.party].sort())
    expect(rollConnection(life, "party", always)).toEqual({ life, contact: null })
  })

  test("returns null for non-social cards and losing rolls", () => {
    const life = baseLife()
    expect(rollConnection(life, "meditate", always)).toEqual({ life, contact: null })
    expect(rollConnection(life, "party", never)).toEqual({ life, contact: null })
  })
})

describe("skills", () => {
  test("skillFor maps cards and falls back to the default skill", () => {
    expect(skillFor("night-school")).toBe(CARD_SKILLS["night-school"])
    expect(skillFor("party")).toBe(DEFAULT_SKILL)
  })

  test("adjustSkills adds gains to the named skill without mutating", () => {
    const skills = { study: 1 }
    expect(adjustSkills(skills, 2, "trade")).toEqual({ study: 1, trade: 2 })
    expect(adjustSkills(skills, 1, "study")).toEqual({ study: 2 })
    expect(skills).toEqual({ study: 1 })
  })

  test("adjustSkills rusts the highest skill first and drops emptied entries", () => {
    expect(adjustSkills({ study: 3, trade: 1 }, -1)).toEqual({ study: 2, trade: 1 })
    expect(adjustSkills({ study: 2, trade: 1 }, -2)).toEqual({ trade: 1 })
    expect(adjustSkills({ study: 2, trade: 1 }, -3)).toEqual({})
  })

  test("adjustSkills never goes negative", () => {
    expect(adjustSkills({ study: 1 }, -5)).toEqual({})
    expect(adjustSkills({}, -1)).toEqual({})
  })

  test("skillUnlocks lists min-skill cards sorted by requirement", () => {
    const cards = [
      { id: "b", requires: { minSkill: 3 } },
      { id: "a", requires: { minSkill: 1 } },
      { id: "c", requires: { minSkill: 0 } },
      { id: "d" },
    ]
    expect(skillUnlocks({ skill: 2 }, cards).map(({ card, minSkill, unlocked }) => [card.id, minSkill, unlocked]))
      .toEqual([["a", 1, true], ["b", 3, false]])
  })
})

describe("skill sum invariant", () => {
  const cards = [
    { id: "night-school", effects: { skill: 2 } },
    { id: "energy-drinks", effects: { skill: 1 } },
    { id: "doom-scroll", effects: { skill: -1 } },
    { id: "burnout", effects: { skill: -10 } },
    { id: "apprentice", effects: { skill: 2 } },
  ]
  const byId = Object.fromEntries(cards.map((card) => [card.id, card]))

  test("createLife seeds skills that sum to the starting skill", () => {
    for (const roll of [0, 0.2, 0.5, 0.99]) {
      const life = createLife(1, () => roll)
      expect(sum(life.skills)).toBe(life.skill)
      expect(life.contacts).toEqual([])
    }
  })

  test("named levels always sum to life.skill across picks, rust and clamping", () => {
    let life = createLife(1, never)
    const order = ["night-school", "energy-drinks", "doom-scroll", "apprentice", "burnout", "night-school", "doom-scroll"]
    for (const id of order) {
      life = pickCard({ ...life, hand: [id], picked: [], lastPicked: {} }, id, byId)
      expect(life.picked).toEqual([id])
      expect(sum(life.skills)).toBe(life.skill)
      expect(Object.values(life.skills).every((n) => n > 0)).toBe(true)
    }
    expect(life.skills).toEqual({ study: 1 })
  })

  test("gains from non-card sources go to the default skill", () => {
    const life = applyEffects(createLife(1, never), { skill: 2 }, "legacy-perk:old-soul")
    expect(life.skills[DEFAULT_SKILL]).toBe(2)
    expect(sum(life.skills)).toBe(life.skill)
  })
})

describe("well-connected win", () => {
  test("50 👥 is the Well Connected win; named contacts alone end nothing", () => {
    expect(winFor(baseLife({ connections: TUNING.wins.connections }))).toBe("well-connected")
    expect(winFor(baseLife({ connections: TUNING.wins.connections - 1 }))).toBe(null)
    const eight = CONTACTS.slice(0, 8).map(({ id }) => ({ id, age: 30 }))
    expect(endingForLife(baseLife({ age: 50, contacts: eight }))).toBe("early-death")
    expect(endingForLife(baseLife({ won: true, ending: "well-connected" }))).toBe("well-connected")
  })

  test("reaching the goal at turn end ends the life as a win", () => {
    const life = { ...baseLife({ connections: TUNING.wins.connections }), turnYears: 1, flags: {} }
    expect(endTurn(life, never, []).life).toMatchObject({ alive: false, won: true, ending: "well-connected" })
  })

  test("closes on the party scene", () => {
    expect(endingScene(baseLife({ ending: "well-connected", happiness: 10 }))).toEqual({ scene: "ending-party", title: "Well Connected" })
  })
})

describe("game flow", () => {
  function memoryStorage() {
    const data = {}
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) }
  }

  test("a social card with rng 0 makes a connection and a skill card names its skill", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("mouseClick", [480, 0, 300]).step()
    const entity = game.entity("game")
    entity.rng = always
    entity.life = { ...entity.life, age: 20, hand: ["party", "read-books", "meditate", "karaoke"], picked: [] }

    const before = game.entity("game").life
    game.notify("cardPick", "party").step()
    const after = game.entity("game").life
    expect(after.contacts).toEqual([{ id: SOCIAL_CARDS.party[0], age: 21 }])
    // meeting someone is flavour: 👥 moves only by the card's own (charisma-scaled) effect
    expect(after.connections).toBe(before.connections + scaleConnectionGain(CARDS_BY_ID.party.effects.connections, before.happiness))

    const skillBefore = game.entity("game").life.skill
    game.notify("cardPick", "read-books").step()
    const { life } = game.entity("game")
    expect(life.skill).toBe(skillBefore + 1)
    expect(life.skills.study).toBe(1)
    expect(sum(life.skills)).toBe(life.skill)
  })
})

describe("charisma scales 👥 gains", () => {
  test("charismaFactor is 0.5 + happiness / 100, clamped to 0.5–1.5", () => {
    expect(charismaFactor(0)).toBe(0.5)
    expect(charismaFactor(50)).toBe(1)
    expect(charismaFactor(100)).toBe(1.5)
    expect(charismaFactor(-20)).toBe(0.5)
    expect(charismaFactor(150)).toBe(1.5)
  })

  test("gains round and never drop below +1; losses are not scaled", () => {
    expect(scaleConnectionGain(2, 100)).toBe(3)
    expect(scaleConnectionGain(2, 50)).toBe(2)
    expect(scaleConnectionGain(1, 0)).toBe(1)
    expect(scaleConnectionGain(3, 0)).toBe(2)
    expect(scaleConnectionGain(-4, 100)).toBe(-4)
    expect(scaleConnectionGain(0, 100)).toBe(0)
    const effects = { happiness: 2 }
    expect(scaleConnectionGains(effects, 100)).toBe(effects)
  })

  test("a picked card's 👥 gain uses charisma before the pick", () => {
    const card = { id: "network-test", effects: { connections: 2, happiness: 10 } }
    const byId = { [card.id]: card }
    const pick = (happiness) => pickCard({ ...baseLife({ happiness }), hand: [card.id], picked: [], lastPicked: {} }, card.id, byId)
    expect(pick(100).connections).toBe(3)
    expect(pick(0).connections).toBe(1)
    expect(pick(50).connections).toBe(2)
  })

  test("losses from a card are applied in full at any charisma", () => {
    const card = { id: "betray-test", effects: { connections: -3 } }
    const life = { ...baseLife({ happiness: 100, connections: 10 }), hand: [card.id], picked: [], lastPicked: {} }
    expect(pickCard(life, card.id, { [card.id]: card }).connections).toBe(7)
  })
})
