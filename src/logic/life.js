// Pure rules for one life. No engine imports here: everything is unit-testable.
// `rng` is any function returning a float in [0, 1), e.g. Math.random.

export const START = { age: 18, health: 80, money: 500, happiness: 50, skill: 0 }
export const YEARS_PER_TURN = 4
export const HAND_SIZE = 4
export const PICKS_PER_TURN = 2
export const OLD_AGE = 70
export const MAX_AGE = 100

const STATS = ["health", "money", "happiness", "skill"]

export function createLife(lifeNumber) {
  return {
    lifeNumber,
    ...START,
    hand: [],
    picked: [],
    achievements: [],
    log: [],
    alive: true,
  }
}

export function drawHand(rng, cards, n = HAND_SIZE) {
  const ids = cards.map((card) => card.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, n)
}

export function applyEffects(life, effects = {}) {
  const next = { ...life }
  for (const stat of STATS) next[stat] += effects[stat] ?? 0
  next.happiness = clamp(next.happiness, 0, 100)
  next.health = Math.min(next.health, 100)
  next.skill = Math.max(next.skill, 0)
  return next
}

export function pickCard(life, cardId, cardsById) {
  const card = cardsById[cardId]
  const canPick =
    card &&
    life.alive &&
    life.hand.includes(cardId) &&
    !life.picked.includes(cardId) &&
    life.picked.length < PICKS_PER_TURN
  if (!canPick) return life

  const next = applyEffects(life, card.effects)
  next.picked = [...life.picked, cardId]
  next.log = [...life.log, `Age ${life.age}: ${card.name ?? cardId}`]
  return next
}

export function endTurn(life, rng, events) {
  let next = { ...life, age: life.age + YEARS_PER_TURN, picked: [] }

  const eligible = events.filter((event) => next.age >= (event.minAge ?? 0))
  const event = eligible.length
    ? eligible[Math.floor(rng() * eligible.length)]
    : null
  if (event) {
    next = applyEffects(next, event.effects)
    next.log = [...next.log, `Age ${next.age}: ${event.name ?? event.id}`]
  }

  next.alive = !checkDeath(next, rng)
  return { life: next, eventId: event?.id ?? null }
}

export function checkDeath(life, rng) {
  if (life.health <= 0) return true
  if (life.age >= MAX_AGE) return true
  if (life.age >= OLD_AGE) return rng() < (life.age - OLD_AGE) / 40
  return false
}

export function lifeScore(life) {
  return (
    life.age +
    life.happiness +
    life.skill * 5 +
    Math.floor(life.money / 100) +
    life.achievements.length * 25
  )
}

/** Returns the life with newly earned achievements added, plus which ones are new. */
export function awardAchievements(life, achievements) {
  const earned = achievements.filter(
    (a) => !life.achievements.includes(a.id) && a.test(life),
  )
  if (!earned.length) return { life, earned }
  return {
    life: { ...life, achievements: [...life.achievements, ...earned.map((a) => a.id)] },
    earned,
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}
