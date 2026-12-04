// Pure rules for one life. All balance values live in src/data/tuning.js.
import { AGE_BANDS, CARDS } from "../data/cards.js"
import { BACKGROUNDS, TUNING } from "../data/tuning.js"

export const START = TUNING.start
export const YEARS_PER_TURN = 4 // retained for callers migrating from fixed-year turns
export const HAND_SIZE = TUNING.handSize
export const PICKS_PER_TURN = TUNING.picksPerTurn
export const OLD_AGE = TUNING.oldAge
export const MAX_AGE = TUNING.maxAge
const STATS = ["health", "money", "happiness", "skill"]
const FLAGS = ["partner", "kids", "career", "criminalRecord", "inDebt", "grandkids"]

export function createLife(lifeNumber, rng = Math.random, save = null) {
  const background = randomItem(rng, BACKGROUNDS)
  let life = {
    lifeNumber, ...START, age: START.age,
    hand: [], picked: [], achievements: [], log: [], discoveries: [],
    flags: Object.fromEntries(FLAGS.map((flag) => [flag, false])),
    lastPicked: {}, oncePicked: [], turnYears: 0, ending: null, alive: true,
    background: background.id, backgroundName: background.name,
    ambitions: [], completedAmbitions: [],
  }
  life = applyEffects(life, background.effects)
  return setFlags(life, background.flags)
}

export function drawHand(rng, cards = CARDS, n = HAND_SIZE, life = null, save = null) {
  const eligible = cards.filter((card) => !life || isChoiceEligible(card, life, save))
  if (eligible.length <= n) return shuffle(rng, eligible).map((card) => card.id)

  const selected = []
  for (const slot of ["safe", "risky", "tempting"]) {
    const options = shuffle(rng, eligible.filter((card) => card.slot === slot))
    const pick = options.find((card) => !selected.includes(card))
    if (pick && selected.length < n) selected.push(pick)
  }
  const wild = shuffle(rng, eligible.filter((card) => !selected.includes(card)))
  while (selected.length < n && wild.length) selected.push(wild.pop())
  return shuffle(rng, selected).map((card) => card.id)
}

export function isChoiceEligible(card, life, save = null, checkBand = true) {
  const band = AGE_BANDS.find((item) => life.age >= item.min && life.age <= item.max)
  const req = card.requires ?? {}
  if (checkBand && card.band && card.band !== band?.id) return false
  if (life.age < (card.minAge ?? 0) || life.age > (card.maxAge ?? MAX_AGE)) return false
  if (req.flag && !life.flags?.[req.flag]) return false
  if (req.flags?.some((flag) => !life.flags?.[flag])) return false
  if (req.minSkill != null && life.skill < req.minSkill) return false
  if (req.maxSkill != null && life.skill > req.maxSkill) return false
  if (card.oncePerLife && life.oncePicked?.includes(card.id)) return false
  if (life.age - (life.lastPicked?.[card.id] ?? -Infinity) < TUNING.repeatCooldownYears) return false
  if (card.unlock && !save?.purchases?.includes(card.unlock)) return false
  return true
}

export function applyEffects(life, effects = {}) {
  const next = { ...life }
  for (const stat of STATS) next[stat] += effects[stat] ?? 0
  next.happiness = clamp(next.happiness, 0, 100)
  next.health = Math.min(next.health, 100)
  next.skill = Math.max(next.skill, 0)
  next.flags = { ...life.flags, inDebt: next.money < 0 || life.flags?.inDebt }
  return next
}

export function pickCard(life, cardId, cardsById, save = null) {
  const card = cardsById[cardId]
  const canPick = card && life.alive && life.hand.includes(cardId) &&
    !life.picked.includes(cardId) && life.picked.length < PICKS_PER_TURN &&
    isChoiceEligible(card, life, save, false)
  if (!canPick) return life

  const years = Math.max(1, Math.floor(card.years ?? 1))
  let next = applyEffects({ ...life, age: life.age + years, turnYears: life.turnYears + years }, card.effects)
  next = setFlags(next, card.sets)
  next.picked = [...life.picked, cardId]
  next.lastPicked = { ...life.lastPicked, [cardId]: next.age }
  if (card.oncePerLife) next.oncePicked = [...life.oncePicked, cardId]
  next.log = [...life.log, `Age ${life.age}–${next.age}: ${card.name ?? cardId}`]
  return next
}

export function endTurn(life, rng, events) {
  // Legacy callers that have not applied choice years still advance one year.
  let next = life.turnYears ? { ...life, picked: [] } : { ...life, age: life.age + 1, picked: [] }
  const eligible = events.filter((event) => next.age >= (event.minAge ?? 0) &&
    (!event.requires || event.requires.every((flag) => next.flags?.[flag])))
  const event = eligible.length ? eligible[Math.floor(rng() * eligible.length)] : null
  const resolvedEvent = event && rng() <= (TUNING.eventChance[event.id] ?? 1) ? event : null
  if (resolvedEvent) {
    next = applyEffects(next, resolvedEvent.effects)
    next = setFlags(next, resolvedEvent.sets)
    next.log = [...next.log, `Age ${next.age}: ${resolvedEvent.name ?? resolvedEvent.id}`]
  }
  for (const link of TUNING.links) if (link.when(next)) next = applyEffects(next, link.effects)
  if (next.money < 0) next.flags = { ...next.flags, inDebt: true }
  if (next.flags.kids && next.age >= 55) next.flags = { ...next.flags, grandkids: true }
  if (next.age <= TUNING.millionaire.maxAge && next.money >= TUNING.millionaire.money) next.ending = "millionaire"
  next.alive = !checkDeath(next, rng)
  if (!next.alive) next.ending = next.ending ?? endingForLife(next)
  return { life: { ...next, turnYears: 0 }, eventId: resolvedEvent?.id ?? null }
}

export function endingForLife(life) {
  if (life.ending === "millionaire") return "millionaire"
  if (life.health <= 0) return "health-crisis"
  if (life.age >= MAX_AGE || life.age >= OLD_AGE) return "old-age"
  return "early-death"
}

export function checkDeath(life, rng) {
  if (life.health <= 0 || life.age >= MAX_AGE) return true
  if (life.age >= OLD_AGE) return rng() < Math.min(1, (life.age - OLD_AGE + 1) * TUNING.oldAgeDeathChancePerYear)
  return false
}

export function applyAmbitions(life) {
  const completed = life.ambitions.filter((ambition) => ambition.test(life) &&
    !life.completedAmbitions.includes(ambition.id)).map((ambition) => ambition.id)
  return { ...life, completedAmbitions: [...life.completedAmbitions, ...completed] }
}

export function lifeScore(life) {
  const w = TUNING.score
  const money = Math.min(Math.floor(Math.max(0, life.money) / w.moneyPer), w.moneyCap)
  return Math.round(life.age + life.happiness * w.happiness + life.skill * w.skill + money + life.achievements.length * w.achievement)
}

export function awardAchievements(life, achievements) {
  const earned = achievements.filter((a) => !life.achievements.includes(a.id) && a.test(life))
  if (!earned.length) return { life, earned }
  return { life: { ...life, achievements: [...life.achievements, ...earned.map((a) => a.id)] }, earned }
}

function setFlags(life, flags = {}) {
  if (!flags) return life
  const next = { ...life, flags: { ...life.flags } }
  for (const [key, value] of Object.entries(flags)) if (FLAGS.includes(key)) next.flags[key] = value
  return next
}

function shuffle(rng, items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function randomItem(rng, items) { return items[Math.floor(rng() * items.length)] }
function clamp(value, min, max) { return Math.min(Math.max(value, min), max) }
