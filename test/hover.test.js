import { createGame } from "@inglorious/engine/test.js"
import { describe, expect, test } from "vitest"

import { CARDS_BY_ID } from "@/data/cards.js"
import { TUNING } from "@/data/tuning.js"
import { setHover } from "@/entities/draw.js"
import { legacyPurchase } from "@/entities/game-flow.js"
import { inRect, shopItemAt, shopItemRect, skillGate } from "@/entities/hover.js"
import { createConfig } from "@/game.js"
import { HEIGHT } from "@/layout.js"
import { emptySave, SAVE_KEY } from "@/logic/memory.js"

const CLICK = [480, 0, 300]
const SHOP = TUNING.legacy.shop

function memoryStorage(save) {
  const data = save ? { [SAVE_KEY]: JSON.stringify(save) } : {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) }
}

// centre of shop item `i`, converted from screen (y-down) to world (y-up)
function shopPoint(i) {
  const [x, y, w, h] = shopItemRect(i)
  return [x + w / 2, 0, HEIGHT - (y + h / 2)]
}

const veteran = (legacyPoints) => ({ ...emptySave(), lives: 3, legacyPoints })

describe("legacyPurchase", () => {
  test("buys an affordable item and spends its cost", () => {
    const result = legacyPurchase(veteran(20), 0)
    expect(result.purchased).toBe(true)
    expect(result.save.purchases).toContain(SHOP[0].id)
    expect(result.save.legacyPoints).toBe(20 - SHOP[0].cost)
    expect(result.toast.text).toBe(`Purchased: ${SHOP[0].name}`)
  })

  test("refuses an item you can't afford", () => {
    const save = veteran(1)
    const result = legacyPurchase(save, 0)
    expect(result.purchased).toBe(false)
    expect(result.save).toBe(save)
    expect(result.toast.text).toMatch(/^Need/)
  })

  test("refuses an item you already own", () => {
    const save = { ...veteran(50), purchases: [SHOP[0].id] }
    const result = legacyPurchase(save, 0)
    expect(result.purchased).toBe(false)
    expect(result.toast.text).toBe(`Already own ${SHOP[0].name}`)
  })

  test("an index outside the shop does nothing", () => {
    const save = veteran(50)
    expect(legacyPurchase(save, 9)).toEqual({ save, purchased: false, toast: null })
  })
})

describe("shop hit-test", () => {
  test("each item's centre hits that item", () => {
    SHOP.forEach((_, i) => expect(shopItemAt(shopPoint(i), veteran(0))).toBe(i))
  })

  test("the shop is not clickable before the first life", () => {
    expect(shopItemAt(shopPoint(0), emptySave())).toBe(-1)
  })

  test("the usual title click is not on the shop", () => {
    expect(shopItemAt(CLICK, veteran(0))).toBe(-1)
    expect(inRect([0, 0, 10, 10], null)).toBe(false)
  })
})

describe("clicking the legacy shop on the title", () => {
  test("clicking an item buys it and does not start a life", () => {
    const game = createGame(createConfig(memoryStorage(veteran(20))))
    game.notify("mouseClick", shopPoint(2)).step()
    const { state, save } = game.entity("game")
    game.check(state === "title", "still on the title")
    game.check(save.purchases.includes(SHOP[2].id), "the item was bought")
    game.check(save.legacyPoints === 20 - SHOP[2].cost, "its cost was spent")
  })

  test("clicking an unaffordable item stays on the title without buying", () => {
    const game = createGame(createConfig(memoryStorage(veteran(0))))
    game.notify("mouseClick", shopPoint(0)).step()
    const { state, save } = game.entity("game")
    game.check(state === "title" && save.purchases.length === 0, "nothing bought, no life")
  })

  test("a click elsewhere still starts a life", () => {
    const game = createGame(createConfig(memoryStorage(veteran(20))))
    game.notify("mouseClick", CLICK).step()
    game.check(game.entity("game").state === "life", "a life begins")
  })

  test("the number key buys the same item as clicking it", () => {
    const game = createGame(createConfig(memoryStorage(veteran(20))))
    game.notify("keyboardKeyDown", "Digit3").step()
    game.check(game.entity("game").save.purchases.includes(SHOP[2].id), "Digit3 bought item 3")
  })
})

describe("skillGate", () => {
  const card = Object.values(CARDS_BY_ID).find((c) => c.requires?.minSkill > 0)
  const min = card.requires.minSkill

  test("cards without a skill requirement have no gate", () => {
    const plain = Object.values(CARDS_BY_ID).find((c) => c.requires?.minSkill == null && c.requires?.maxSkill == null)
    expect(skillGate(plain, { skill: 0, age: 30 })).toBeNull()
  })

  test("met when skill is high enough, with an explanation", () => {
    const gate = skillGate(card, { skill: min + 1, age: 30, flags: {} })
    expect(gate.met).toBe(true)
    expect(gate.tag).toBe(`REQ SKL ${min}`)
    expect(gate.explain).toBe(`Needs Skill ${min} — you have ${min + 1}`)
  })

  test("locked when skill is too low", () => {
    const gate = skillGate(card, { skill: min - 1, age: 30, flags: {} })
    expect(gate.met).toBe(false)
    expect(gate.lock).toBe(`NEEDS SKL ${min}`)
  })
})

describe("setHover", () => {
  test("shows a pointer while any key is on", () => {
    const canvas = document.createElement("canvas")
    canvas.id = "canvas"
    document.body.appendChild(canvas)
    setHover("a", true)
    setHover("b", true)
    setHover("a", false)
    expect(canvas.style.cursor).toBe("pointer")
    expect(document.body.style.cursor).toBe("pointer")
    setHover("b", false)
    expect(canvas.style.cursor).toBe("")
    canvas.remove()
  })
})
