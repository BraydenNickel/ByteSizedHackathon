import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, expect, test } from "vitest"

import { createConfig } from "@/game.js"
import { CLOSE_RECT, formatChance, menuTarget, skillBreakdown, TAB_RECTS } from "@/entities/skills-menu.js"
import { HUD_SKILLS_BUTTON } from "@/entities/hover.js"
import { STAT_STYLE } from "@/entities/draw.js"
import { HEIGHT } from "@/layout.js"

const CLICK = [480, 0, 300]
// screen rect centre (y-down) → world point (y-up)
const centre = ([x, y, w, h]) => [x + w / 2, 0, HEIGHT - (y + h / 2)]

function memoryStorage() {
  const data = {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) }
}

describe("skills menu toggle", () => {
  let game
  beforeEach(() => {
    game = createGame(createConfig(memoryStorage()))
  })

  test("does not open on the title screen", () => {
    game.notify("skillsMenuToggle").step()
    game.check(!game.entity("skills").open, "closed on the title")
  })

  test("opens and closes during a life", () => {
    game.notify("mouseClick", CLICK).step()
    game.notify("skillsMenuToggle").step()
    game.check(game.entity("skills").open, "toggle opens it")
    game.notify("skillsMenuToggle").step()
    game.check(!game.entity("skills").open, "toggle closes it")
  })

  test("Esc and [ X ] close it", () => {
    game.notify("mouseClick", CLICK).step()
    game.notify("skillsMenuToggle").step()
    game.notify("keyboardKeyDown", "Escape").step()
    game.check(!game.entity("skills").open, "Esc closes")

    game.notify("skillsMenuToggle").step()
    game.notify("mouseClick", centre(CLOSE_RECT)).step().step()
    game.check(!game.entity("skills").open, "[ X ] closes")
  })

  test("the HUD button opens it", () => {
    game.notify("mouseClick", CLICK).step()
    game.notify("mouseClick", centre(HUD_SKILLS_BUTTON)).step().step()
    game.check(game.entity("skills").open, "button opens the menu")
  })

  test("closes itself when the life ends", () => {
    game.notify("mouseClick", CLICK).step()
    game.notify("skillsMenuToggle").step()
    game.entity("game").state = "dead"
    game.step()
    game.check(!game.entity("skills").open, "closed outside the life state")
  })
})

describe("skills menu tabs", () => {
  let game
  beforeEach(() => {
    game = createGame(createConfig(memoryStorage()))
    game.notify("mouseClick", CLICK).step()
    game.notify("skillsMenuToggle").step()
  })

  test("Tab and arrow keys switch tabs and wrap", () => {
    game.notify("keyboardKeyDown", "Tab").step()
    game.check(game.entity("skills").tab === 1, "Tab → connections")
    game.notify("keyboardKeyDown", "ArrowRight").step()
    game.check(game.entity("skills").tab === 0, "→ wraps to skills")
    game.notify("keyboardKeyDown", "ArrowLeft").step()
    game.check(game.entity("skills").tab === 1, "← wraps to connections")
  })

  test("clicking a tab switches without closing", () => {
    game.notify("mouseClick", centre(TAB_RECTS[1])).step().step()
    game.check(game.entity("skills").open && game.entity("skills").tab === 1, "connections tab, still open")
    game.notify("mouseClick", centre(TAB_RECTS[0])).step().step()
    game.check(game.entity("skills").tab === 0, "back to skills")
  })

  test("tabs and close are hover targets; rows are only on their tab", () => {
    expect(menuTarget(0, centre(CLOSE_RECT))).toBe("close")
    expect(menuTarget(0, centre(TAB_RECTS[1]))).toBe("tab:1")
    expect(menuTarget(0, [200, 0, HEIGHT - (12 + 6 * 18 + 9)])).toBe("skill:0")
    expect(menuTarget(1, [200, 0, HEIGHT - (12 + 6 * 18 + 9)])).toBe(null)
  })
})

describe("skills menu swallows clicks", () => {
  test("a click on a card under the open menu closes the menu and picks nothing", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("mouseClick", CLICK).step()
    game.notify("skillsMenuToggle").step()
    const card = game.entity("card0")
    const onCard = [card.position[0], 0, card.position[2]]
    game.notify("mouseClick", onCard).step().step()
    game.check(game.entity("game").life.picked.length === 0, "no card picked")
    game.check(!game.entity("skills").open, "empty-space click closed the menu")

    game.notify("mouseClick", onCard).step()
    game.check(game.entity("game").life.picked.length === 1, "the next click picks the card")
  })
})

describe("charisma labels and helpers", () => {
  test("happiness shows as CHA", () => {
    expect(STAT_STYLE.happiness.icon).toBe("CHA")
  })

  test("formatChance handles fractions and percents", () => {
    expect(formatChance(0.42)).toBe("42%")
    expect(formatChance(42)).toBe("42%")
    expect(formatChance(null)).toBe("?%")
  })

  test("skillBreakdown lists learned skills, highest first", () => {
    expect(skillBreakdown({ skills: { trade: 1, study: 3, hustle: 0 } })).toBe("Study 3 · Trade 1")
    expect(skillBreakdown({})).toBe("")
  })
})
