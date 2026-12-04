import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, test } from "vitest"

import { createConfig } from "@/game.js"
import { DEAD_CLICK_DELAY, REBORN_SECONDS, TURN_PAUSE } from "@/entities/game-flow.js"
import { CARDS_BY_ID } from "@/data/cards.js"
import { START } from "@/logic/life.js"
import { TUNING } from "@/data/tuning.js"

const CLICK = [480, 0, 300]

function memoryStorage() {
  const data = {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) }
}

describe("reincarnation loop", () => {
  let game

  beforeEach(() => {
    game = createGame(createConfig(memoryStorage()))
  })

  test("clicking the title starts life #1 with a hand of 4", () => {
    game.notify("mouseClick", CLICK).step()

    const { state, life } = game.entity("game")
    game.check(state === "life", "a life begins")
    game.check(life.lifeNumber === 1, "it is life #1")
    game.check(life.hand.length === 4, "with four cards")
  })

  test("two picks end the turn: older by both cards' years, and both are remembered", () => {
    game.notify("mouseClick", CLICK).step()
    const [a, b] = game.entity("game").life.hand

    game.notify("cardPick", a).notify("cardPick", b).step()
    game.advance(TURN_PAUSE + 0.2)

    const { life, save } = game.entity("game")
    const years = CARDS_BY_ID[a].years + CARDS_BY_ID[b].years
    game.check(life.age === START.age + years, "each card's years pass")
    game.check(save.known.includes(a) && save.known.includes(b), "both cards are memories now")
  })

  test("memories survive death and reincarnation", () => {
    game.notify("mouseClick", CLICK).step()
    const [a] = game.entity("game").life.hand
    game.notify("cardPick", a).step()

    // force death at the end of the year
    game.entity("game").life.health = -100
    game.notify("cardPick", game.entity("game").life.hand[1]).step()
    game.advance(TURN_PAUSE + 0.2)
    game.check(game.entity("game").state === "dead", "the life ends")

    game.advance(DEAD_CLICK_DELAY + 0.1)
    game.notify("mouseClick", CLICK).step()
    game.advance(REBORN_SECONDS + 0.2)

    const { state, life, save } = game.entity("game")
    game.check(state === "life", "reborn into a new life")
    game.check(life.lifeNumber === 2, "life #2")
    game.check(life.age === START.age && life.health >= START.health, "with fresh stats")
    game.check(save.known.includes(a), "but still remembering the first card")
  })

  test("reaching $1M ends the life as a win and pays the win legacy bonus", () => {
    game.notify("mouseClick", CLICK).step()
    game.entity("game").life.money = TUNING.wins.money * 2 // headroom for a gambling pick
    const [a, b] = game.entity("game").life.hand
    game.notify("cardPick", a).notify("cardPick", b).step()
    game.advance(TURN_PAUSE + 0.2)

    const { state, life, report } = game.entity("game")
    game.check(state === "dead", "the life is over")
    game.check(life.won && life.ending === "millionaire", "as a millionaire win")
    game.check(report.winPoints === TUNING.legacy.winPoints, "with the win bonus")
  })
})
