import { describe, expect, test } from "vitest"

import { TUNING } from "@/data/tuning.js"
import { setLoggerMode } from "@/logic/logger.js"
import { playStyledLife, seededRng, STYLE_GOALS } from "@/logic/simulate.js"

// Every win in TUNING.wins must stay reachable through the real rules and data
// (createLife, pickCard, endTurn) by the focused style scripts/balance.js uses.
// A tuning change that makes a win impossible or rare fails here.
setLoggerMode("quiet")

const LIVES = 200
// Floors sit well under the simulated rates (see docs/balance.md) so only a real regression trips them.
const FLOOR = { millionaire: 0.4, "well-connected": 0.4, centenarian: 0.1 }

const play = (style, seed) => playStyledLife(style, seededRng(seed), { lifeNumber: 1 }).life

describe.each(Object.entries(STYLE_GOALS))("the %s style", (style, goal) => {
  test(`a seeded life ends with the ${goal} win`, () => {
    const seed = Array.from({ length: 40 }, (_, i) => i + 1).find((s) => play(style, s).ending === goal)
    expect(seed, `no seed in 1–40 reached ${goal}`).toBeDefined()
    const life = play(style, seed)
    expect(life).toMatchObject({ alive: false, won: true, ending: goal })
    // repeatable: the same seed plays the same life
    expect(play(style, seed)).toMatchObject({ ending: goal, age: life.age, money: life.money, connections: life.connections })
  })

  test(`wins ${goal} in at least ${FLOOR[goal] * 100}% of ${LIVES} seeded lives`, () => {
    const rng = seededRng(2024)
    const lives = Array.from({ length: LIVES }, (_, i) => playStyledLife(style, rng, { lifeNumber: i + 1 }).life)
    const rate = lives.filter((life) => life.won && life.ending === goal).length / LIVES
    expect(rate).toBeGreaterThanOrEqual(FLOOR[goal])
  }, 60000)
})

test("the connections goal is reachable at average charisma (×1.0 gains)", () => {
  // At 50 charisma gains are unscaled, so the goal is a plain count of 👥.
  expect(TUNING.wins.connections).toBeGreaterThan(0)
  const rng = seededRng(7)
  const lives = Array.from({ length: 60 }, (_, i) => playStyledLife("social", rng, { lifeNumber: i + 1 }).life)
  expect(lives.some((life) => life.ending === "well-connected")).toBe(true)
}, 60000)
