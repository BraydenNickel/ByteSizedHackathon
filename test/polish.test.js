import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, test } from "vitest"

import { createConfig } from "@/game.js"
import { CODEX_BUTTON } from "@/entities/codex.js"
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

  test("C opens it; a click closes it without starting a life", () => {
    game.notify("keyboardKeyDown", "KeyC").step()
    game.check(game.entity("codex").open, "C opens the codex")

    game.notify("mouseClick", CLICK).step()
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
