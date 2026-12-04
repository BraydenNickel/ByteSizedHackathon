import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, expect, test } from "vitest"

import { createConfig } from "@/game.js"
import { CODEX_BUTTON, hoverTarget } from "@/entities/codex.js"
import { HEIGHT } from "@/layout.js"

const CLICK = [480, 0, 300]
// centre of the codex button, converted from screen (y-down) to world (y-up)
const BUTTON = [CODEX_BUTTON[0] + CODEX_BUTTON[2] / 2, 0, HEIGHT - (CODEX_BUTTON[1] + CODEX_BUTTON[3] / 2)]

function memoryStorage() {
  const data = {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) }
}

describe("keys 1–4 pick cards", () => {
  let game
  beforeEach(() => {
    game = createGame(createConfig(memoryStorage()))
    game.notify("mouseClick", CLICK).step()
  })

  test("Digit2 picks the card in the second slot", () => {
    const second = game.entity("game").life.hand[1]
    game.notify("keyboardKeyDown", "Digit2").step()
    game.check(game.entity("game").life.picked.includes(second), "slot 2 was picked")
  })

  test("Digit5 does nothing during a life", () => {
    game.notify("keyboardKeyDown", "Digit5").step()
    game.check(game.entity("game").life.picked.length === 0, "no card picked")
  })
})

describe("memory codex", () => {
  let game
  beforeEach(() => {
    game = createGame(createConfig(memoryStorage()))
  })

  test("clicking the Memories button opens the codex instead of starting a life", () => {
    game.notify("mouseClick", BUTTON).step()
    game.check(game.entity("codex").open, "codex is open")
    game.check(game.entity("game").state === "title", "still on the title")
  })

  test("C opens it; clicking empty space closes it without starting a life", () => {
    game.notify("keyboardKeyDown", "KeyC").step()
    game.check(game.entity("codex").open, "C opens the codex")

    game.notify("mouseClick", [480, 0, HEIGHT - 40]).step() // header, between the title and the progress bar
    game.check(!game.entity("codex").open, "click closes it")
    game.check(game.entity("game").state === "title", "and no life began")

    game.notify("mouseClick", CLICK).step()
    game.check(game.entity("game").state === "life", "the next click starts a life")
  })

  test("arrow keys turn pages and wrap", () => {
    game.notify("keyboardKeyDown", "KeyC").step()
    game.notify("keyboardKeyDown", "ArrowLeft").step()
    game.check(game.entity("codex").page > 0, "left from page 1 wraps to the last page")
    game.notify("keyboardKeyDown", "ArrowRight").step()
    game.check(game.entity("codex").page === 0, "right wraps back to page 1")
  })

  test("legacy shop keys are ignored while the codex is open", () => {
    const before = game.entity("game").save
    game.notify("keyboardKeyDown", "KeyC").step()
    game.notify("keyboardKeyDown", "Digit1").step()
    game.check(game.entity("game").save === before, "save untouched")
  })
})

describe("codex hover", () => {
  // screen (x, y-down) → world (x, 0, z-up)
  const at = (x, y) => [x, 0, HEIGHT - y]

  test("hovering the button lights it and shows the pointer", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("mouseMove", BUTTON).step()
    game.check(game.entity("codex").hover === "button", "button is hovered")
    game.check(document.body.style.cursor === "pointer", "pointer cursor")

    game.notify("mouseMove", CLICK).step()
    // the rest of the title screen is clickable too (starts a life), so the pointer stays
    game.check(game.entity("codex").hover === null, "cleared off the button")
  })

  test("arrows and entries are hover targets inside the open codex", () => {
    expect(hoverTarget(true, at(50, 305), 16)).toBe("prev")
    expect(hoverTarget(true, at(905, 305), 16)).toBe("next")
    expect(hoverTarget(true, at(890, 20), 16)).toBe("close")
    // the first entry of the left column sits just under the page header
    expect(hoverTarget(true, at(200, 135), 16)).toBe(0)
    expect(hoverTarget(true, at(200, 135), 0)).toBe(null)
    expect(hoverTarget(false, at(200, 135), 16)).toBe(null)
  })

  test("clicking an entry selects it; [ X ] closes; hover follows a still mouse", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("mouseMove", BUTTON).step()
    game.notify("mouseClick", BUTTON).step().step()
    game.check(game.entity("codex").open && game.entity("codex").hover !== "button", "opened with no stale button hover")

    game.notify("mouseMove", [200, 0, HEIGHT - 135]).step()
    game.check(game.entity("codex").hover === 0, "first entry hovered")
    game.check(document.body.style.cursor === "pointer", "pointer over an entry")

    game.notify("mouseClick", [200, 0, HEIGHT - 135]).step()
    game.check(game.entity("codex").open, "still open after clicking an entry")
    game.check(game.entity("codex").selected === 0, "and that entry is selected")

    game.notify("keyboardKeyDown", "ArrowRight").step()
    game.check(game.entity("codex").selected === null, "turning the page clears the selection")

    game.notify("mouseClick", [890, 0, HEIGHT - 20]).step()
    game.check(!game.entity("codex").open, "[ X ] closes it")
  })
})

describe("sound and touch", () => {
  test("starting a life and picking a card play their cues", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("mouseClick", CLICK).step()
    game.notify("keyboardKeyDown", "Digit1").step().step()
    const { played } = game.entity("sound")
    game.check(played.includes("born") && played.includes("pick"), `played: ${played}`)
  })

  test("M mutes", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("keyboardKeyDown", "KeyM").step()
    game.notify("mouseClick", CLICK).step()
    game.check(game.entity("sound").muted && game.entity("sound").played.length === 0, "nothing played")
  })

  test("a tap acts as a click", () => {
    const game = createGame(createConfig(memoryStorage()))
    game.notify("touchEnd", { index: 0, position: CLICK }).step().step()
    game.check(game.entity("game").state === "life", "tap on the title starts a life")
  })
})
