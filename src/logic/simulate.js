// Headless lives for balance checks. Pure: pass a seeded rng for repeatable runs.
import { ACHIEVEMENTS } from "../data/achievements.js"
import { CARDS, CARDS_BY_ID } from "../data/cards.js"
import { EVENTS } from "../data/events.js"
import { AMBITIONS } from "../data/tuning.js"
import { applyAmbitions, awardAchievements, createLife, drawHand, endTurn, lifeScore, pickCard, PICKS_PER_TURN } from "./life.js"

/** Small deterministic PRNG (mulberry32) so balance runs and tests repeat exactly. */
export function seededRng(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A player who picks random cards from each hand. */
export const randomPolicy = (life, rng) => shuffle(rng, life.hand)

/** Plays one full life the same way the game entity does and returns the dead life. */
export function simulateLife(rng, { lifeNumber = 1, policy = randomPolicy, save = null } = {}) {
  let life = createLife(lifeNumber, rng, save)
  life.ambitions = shuffle(rng, AMBITIONS).slice(0, 3)
  life.hand = drawHand(rng, CARDS, undefined, life, save)
  const picks = []

  while (life.alive) {
    for (const id of policy(life, rng)) {
      if (life.picked.length >= PICKS_PER_TURN) break
      const next = pickCard(life, id, CARDS_BY_ID, save)
      if (next === life) continue
      life = next
      picks.push(id)
    }
    life = endTurn(life, rng, EVENTS).life
    life = applyAmbitions(awardAchievements(life, ACHIEVEMENTS).life)
    if (life.alive) life.hand = drawHand(rng, CARDS, undefined, life, save)
  }
  return { life, score: lifeScore(life), picks }
}

/** Runs many lives and summarises age at death, score and endings. */
export function simulateLives(count, rng, options = {}) {
  const lives = Array.from({ length: count }, (_, i) => simulateLife(rng, { ...options, lifeNumber: i + 1 }))
  const ages = lives.map(({ life }) => life.age)
  const scores = lives.map(({ score }) => score)
  const endings = {}
  const picks = Object.fromEntries(CARDS.map(({ id }) => [id, 0]))
  for (const { life, picks: chosen } of lives) {
    endings[life.ending] = (endings[life.ending] ?? 0) + 1
    for (const id of chosen) picks[id]++
  }
  return {
    count,
    age: stats(ages, 60, 90),
    score: stats(scores, 150, 300),
    endings,
    picks,
  }
}

function stats(values, low, high) {
  const sorted = [...values].sort((a, b) => a - b)
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
  return {
    mean: values.reduce((sum, v) => sum + v, 0) / values.length,
    median: at(0.5),
    p10: at(0.1),
    p90: at(0.9),
    inRange: values.filter((v) => v >= low && v <= high).length / values.length,
  }
}

function shuffle(rng, items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
