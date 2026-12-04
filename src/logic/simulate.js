// Headless lives for balance checks. Pure: pass a seeded rng for repeatable runs.
import { ACHIEVEMENTS } from "../data/achievements.js"
import { CARDS, CARDS_BY_ID } from "../data/cards.js"
import { EVENTS } from "../data/events.js"
import { AMBITIONS, TUNING } from "../data/tuning.js"
import { scaleConnectionGains } from "./connections.js"
import { applyAmbitions, applyEffects, awardAchievements, createLife, drawHand, endTurn, lifeScore, pickCard, PICKS_PER_TURN } from "./life.js"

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
    // A1 targets: a typical life lasts 60–90 years and scores 150–300 (docs/balance-targets.md).
    age: stats(ages, 60, 90),
    score: stats(scores, 150, 300),
    endings,
    picks,
  }
}

// --- Focused play styles -------------------------------------------------------
// Shared by scripts/balance.js and test/wins.test.js. Each focused style greedily
// picks the cards that best serve its goal and keeps itself alive.

/** The win each focused style is aiming for. */
export const STYLE_GOALS = { money: "millionaire", social: "well-connected", longevity: "centenarian" }

// What a card would do to this life right now, including flag side effects.
function preview(life, card) {
  const after = applyEffects(life, scaleConnectionGains(card.effects, life.happiness))
  return {
    money: after.money - life.money,
    health: after.health - life.health,
    happiness: after.happiness - life.happiness,
    skill: after.skill - life.skill,
    connections: after.connections - life.connections,
    career: card.sets?.career && !life.flags.career,
    partner: card.sets?.partner === true && !life.flags.partner,
    losesPartner: card.sets?.partner === false && life.flags.partner,
    kids: card.sets?.kids && !life.flags.kids,
    debt: card.sets?.inDebt,
  }
}

// Every style keeps itself alive: low health or happiness dominates the score.
function survival(life, d) {
  const healthNeed = life.health < 45 ? 6 : life.health < 65 || life.age >= 60 ? 2.5 : 0.6
  const moodNeed = life.happiness < 25 ? 3 : life.happiness < 40 ? 1 : 0.2
  return d.health * healthNeed + d.happiness * moodNeed - (d.debt ? 20 : 0)
}

export const STYLES = {
  random: null,
  money: (life, d) => {
    const yearsLeftAtWork = Math.max(0, 60 - life.age)
    const skillValue = TUNING.economy.salaryPerSkill * yearsLeftAtWork / 1500
    return d.money / Math.max(1500, life.money * 0.04) + d.skill * skillValue + (d.career ? 25 : 0) + survival(life, d)
  },
  social: (life, d) =>
    d.connections * 6 + (d.partner ? 12 : 0) - (d.losesPartner ? 20 : 0) + (d.kids ? 6 : 0) + d.money / 3000 + survival(life, d),
  longevity: (life, d) => d.health * 3 + d.happiness * 0.8 + d.money / 20000 + survival(life, d),
}

function choose(life, style, rng) {
  if (!STYLES[style]) return shuffle(rng, life.hand).slice(0, TUNING.picksPerTurn)
  return [...life.hand]
    .map((id) => ({ id, score: STYLES[style](life, preview(life, CARDS_BY_ID[id])) + rng() * 0.01 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TUNING.picksPerTurn)
    .map(({ id }) => id)
}

/** Plays one life with a play style through the real rules (createLife, pickCard, endTurn). Returns { life, turns }. */
export function playStyledLife(style, rng, { lifeNumber = 1 } = {}) {
  if (!(style in STYLES)) throw new Error(`Unknown play style: ${style}`)
  let life = createLife(lifeNumber, rng)
  life.hand = drawHand(rng, CARDS, undefined, life)
  let turns = 0
  while (life.alive) {
    turns++
    // Picks are re-scored after each one, as a player would.
    for (let pick = 0; pick < TUNING.picksPerTurn; pick++) {
      const options = { ...life, hand: life.hand.filter((id) => !life.picked.includes(id)) }
      const [id] = choose(options, style, rng)
      if (id) life = pickCard(life, id, CARDS_BY_ID)
    }
    life = endTurn(life, rng, EVENTS).life
    if (life.alive) life.hand = drawHand(rng, CARDS, undefined, life)
  }
  return { life, turns }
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
