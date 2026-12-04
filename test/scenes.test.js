import { describe, expect, test } from "vitest"

import { CARDS } from "@/data/cards.js"
import { CARD_SCENES, PLACE_SCENES, TITLE_REEL } from "@/data/scenes.js"
import { endingScene, homeScene, isScene, RICH_MONEY, sceneForCard } from "@/logic/scenes.js"

const life = (over = {}) => ({ age: 20, health: 80, money: 500, happiness: 50, flags: {}, ending: null, ...over })

describe("scene data", () => {
  test("every card cuts to a scene that exists", () => {
    for (const card of CARDS) expect(isScene(sceneForCard(card)), card.id).toBe(true)
  })

  test("every mapped, fallback and title-reel scene exists", () => {
    for (const id of [...Object.values(CARD_SCENES), ...Object.values(PLACE_SCENES), ...TITLE_REEL]) expect(isScene(id), id).toBe(true)
  })

  test("unknown cards fall back to their place, then the street", () => {
    expect(sceneForCard({ id: "new-card", place: "gym" })).toBe("gym")
    expect(sceneForCard({ id: "new-card", place: "moon" })).toBe("street")
  })
})

describe("homeScene", () => {
  test("follows the stage of life", () => {
    expect(homeScene(life({ age: 18 }))).toBe("bedroom")
    expect(homeScene(life({ age: 30 }))).toBe("living-room")
    expect(homeScene(life({ age: 45 }))).toBe("kitchen")
    expect(homeScene(life({ age: 60 }))).toBe("porch")
  })

  test("sickness and wealth override the stage", () => {
    expect(homeScene(life({ health: 20 }))).toBe("hospital")
    expect(homeScene(life({ money: RICH_MONEY }))).toBe("ending-mansion")
  })
})

describe("endingScene", () => {
  test("a criminal record always ends in prison", () => {
    expect(endingScene(life({ flags: { criminalRecord: true }, ending: "millionaire" })).scene).toBe("ending-prison")
  })

  test("each ending has its own closing shot", () => {
    expect(endingScene(life({ ending: "millionaire" })).scene).toBe("ending-mansion")
    expect(endingScene(life({ age: 100, ending: "old-age" })).scene).toBe("ending-centenarian")
    expect(endingScene(life({ age: 80, happiness: 70, ending: "old-age" })).scene).toBe("ending-party")
    expect(endingScene(life({ health: -5, ending: "health-crisis" })).scene).toBe("hospital")
    expect(endingScene(life({ age: 80, ending: "old-age" })).scene).toBe("porch")
  })
})
