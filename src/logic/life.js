// Pure rules for one life. All balance values live in src/data/tuning.js.
import { AGE_BANDS, CARDS } from "../data/cards.js"
import { BACKGROUNDS, TUNING } from "../data/tuning.js"
import { DEV_LOG_CONFIG } from "../data/dev-logging.js"
import { DEFAULT_SKILL } from "../data/skills.js"
import { scaleConnectionGains } from "./connections.js"
import { adjustSkills, skillFor } from "./skills.js"
import { log, setLogContext } from "./logger.js"

export const START = TUNING.start
export const YEARS_PER_TURN = 4 // retained for callers migrating from fixed-year turns
export const HAND_SIZE = TUNING.handSize
export const PICKS_PER_TURN = TUNING.picksPerTurn
export const OLD_AGE = TUNING.oldAge
export const MAX_AGE = TUNING.maxAge
const STATS = ["health", "money", "happiness", "skill", "connections"]
const FLAGS = ["partner", "kids", "career", "criminalRecord", "inDebt", "grandkids"]

export function createLife(lifeNumber, rng = Math.random, save = null) {
  const background = randomItem(rng, BACKGROUNDS)
  let life = {
    lifeNumber, ...START, age: START.age,
    hand: [], picked: [], achievements: [], log: [], discoveries: [], timeline: [], turnChoices: [],
    flags: Object.fromEntries(FLAGS.map((flag) => [flag, false])),
    lastPicked: {}, oncePicked: [], turnYears: 0, ending: null, alive: true, won: false,
    background: background.id, backgroundName: background.name,
    ambitions: [], completedAmbitions: [],
    contacts: [], // named people met (flavour); the 👥 stat is the number `connections`
    skills: START.skill > 0 ? { [DEFAULT_SKILL]: START.skill } : {},
  }
  setLogContext({ lifeNumber, age: life.age })
  log("info", "backgrounds", "Birth background rolled", { id: background.id, name: background.name, effects: background.effects, flags: background.flags ?? {} })
  life = applyEffects(life, background.effects, `background:${background.id}`)
  return setFlags(life, background.flags, `background:${background.id}`)
}

export function drawHand(rng, cards = CARDS, n = HAND_SIZE, life = null, save = null) {
  if (life) setLogContext({ lifeNumber: life.lifeNumber, age: life.age })
  if (DEV_LOG_CONFIG.enabled && life) {
    const filtered = cards.filter((card) => !isChoiceEligible(card, life, save))
    log("debug", "draw", "Choice pool evaluated", { age: life.age, ageBand: getAgeBand(life.age)?.id ?? null, pool: cards.map((card) => card.id) })
    const filteredDetails = filtered.map((card) => ({ id: card.id, reasons: getChoiceFilterReasons(card, life, save) }))
    log("debug", "draw", "Choices filtered out", { choices: filteredDetails })
    const flagBlocks = filteredDetails.flatMap(({ id, reasons }) => reasons.filter((reason) => reason.type === "flag").map((reason) => ({ choiceId: id, flag: reason.flag, actual: false })))
    if (flagBlocks.length) log("debug", "flags", "Choices blocked by flag checks", { blocked: flagBlocks })
  }
  const eligible = cards.filter((card) => !life || isChoiceEligible(card, life, save))
  if (eligible.length <= n) {
    const selected = shuffle(rng, eligible)
    const usedRoles = new Set()
    const offers = selected.map((card) => {
      const slotRule = ["safe", "risky", "tempting"].includes(card.slot) && !usedRoles.has(card.slot) ? card.slot : "wild"
      usedRoles.add(card.slot)
      return { id: card.id, slot: card.slot, slotRule }
    })
    const missingRoles = ["safe", "risky", "tempting"].filter((slot) => !usedRoles.has(slot))
    if (DEV_LOG_CONFIG.enabled && life) log("info", "draw", "Final offers selected", { offers, fallbackNeeded: missingRoles.length > 0, wildFallbackUsed: offers.some((item) => item.slotRule === "wild"), missingRoles, reason: "eligible pool is no larger than the hand size" })
    return selected.map((card) => card.id)
  }

  const selected = []
  const slotRules = new Map()
  for (const slot of ["safe", "risky", "tempting"]) {
    const options = shuffle(rng, eligible.filter((card) => card.slot === slot))
    const pick = options.find((card) => !selected.includes(card))
    if (pick && selected.length < n) {
      selected.push(pick)
      slotRules.set(pick.id, slot)
    }
  }
  const wild = shuffle(rng, eligible.filter((card) => !selected.includes(card)))
  const missingRoles = ["safe", "risky", "tempting"].filter((slot) => !slotRules.has(slot))
  while (selected.length < n && wild.length) {
    const pick = wild.pop()
    selected.push(pick)
    slotRules.set(pick.id, "wild")
  }
  const offer = shuffle(rng, selected).map((card) => card.id)
  if (DEV_LOG_CONFIG.enabled && life) {
    log("info", "draw", "Final offers selected", {
      offers: offer.map((id) => ({ id, slotRule: slotRules.get(id) ?? "wild" })),
      fallbackNeeded: missingRoles.length > 0,
      wildFallbackUsed: [...slotRules.values()].includes("wild"),
      missingRoles,
    })
  }
  return offer
}

export function isChoiceEligible(card, life, save = null, checkBand = true) {
  return getChoiceFilterReasons(card, life, save, checkBand).length === 0
}

export function getChoiceFilterReasons(card, life, save = null, checkBand = true) {
  const reasons = []
  const band = getAgeBand(life.age)
  const req = card.requires ?? {}
  if (checkBand && card.band && card.band !== band?.id) reasons.push({ type: "age-band", required: card.band, actual: band?.id ?? null })
  if (life.age < (card.minAge ?? 0) || life.age > (card.maxAge ?? MAX_AGE)) reasons.push({ type: "age", min: card.minAge ?? 0, max: card.maxAge ?? MAX_AGE })
  for (const flag of [...(req.flag ? [req.flag] : []), ...(req.flags ?? [])]) if (!life.flags?.[flag]) reasons.push({ type: "flag", flag })
  if (req.minSkill != null && life.skill < req.minSkill) reasons.push({ type: "skill", minimum: req.minSkill, actual: life.skill })
  if (req.maxSkill != null && life.skill > req.maxSkill) reasons.push({ type: "skill", maximum: req.maxSkill, actual: life.skill })
  if (card.oncePerLife && life.oncePicked?.includes(card.id)) reasons.push({ type: "once-per-life" })
  const yearsSince = life.age - (life.lastPicked?.[card.id] ?? -Infinity)
  if (yearsSince < TUNING.repeatCooldownYears) reasons.push({ type: "repeat-window", yearsSince, cooldown: TUNING.repeatCooldownYears })
  if (card.unlock && !save?.purchases?.includes(card.unlock)) reasons.push({ type: "legacy-unlock", unlock: card.unlock })
  return reasons
}

// skillId names the skill a gain teaches (picked cards pass skillFor(card.id)); losses rust the top skill.
export function applyEffects(life, effects = {}, source = "unspecified", skillId = DEFAULT_SKILL) {
  const next = { ...life }
  // Percentage returns use the savings you had before the flat change.
  if (effects.moneyPct) next.money += Math.floor(Math.max(0, life.money ?? 0) * effects.moneyPct / 100)
  for (const stat of STATS) next[stat] = (next[stat] ?? 0) + (effects[stat] ?? 0)
  next.happiness = clamp(next.happiness, 0, 100)
  next.health = Math.min(next.health, 100)
  next.skill = Math.max(next.skill, 0)
  next.connections = Math.max(next.connections, 0)
  next.skills = syncSkills(life, next.skill - life.skill, skillId)
  next.flags = { ...life.flags, inDebt: next.money < 0 || life.flags?.inDebt }
  if (DEV_LOG_CONFIG.enabled) {
    setLogContext({ lifeNumber: life.lifeNumber, age: life.age })
    for (const stat of STATS) {
      const raw = life[stat] + (effects[stat] ?? 0)
      if (raw !== life[stat]) log("info", "statChanges", "Stat changed", { stat, before: life[stat], after: next[stat], delta: next[stat] - life[stat], source, clamped: raw !== next[stat], raw })
    }
    const oldSkill = life.skill
    if (next.skill > oldSkill) {
      log("info", "skills", "Skill training progress", { source, from: oldSkill, to: next.skill, training: next.skill - oldSkill })
      for (let level = Math.floor(oldSkill) + 1; level <= Math.floor(next.skill); level++) log("info", "skills", "Skill level reached", { level, source })
      const unlocked = CARDS.filter((card) => card.requires?.minSkill > oldSkill && card.requires.minSkill <= next.skill)
      for (const card of unlocked) log("info", "skills", "Skill requirement reached for choice", { choiceId: card.id, requiredSkill: card.requires.minSkill })
    }
    if (!life.flags?.inDebt && next.flags.inDebt) log("info", "flags", "Life flag set", { flag: "inDebt", value: true, cause: source })
  }
  return next
}

export function pickCard(life, cardId, cardsById, save = null) {
  const card = cardsById[cardId]
  const canPick = card && life.alive && life.hand.includes(cardId) &&
    !life.picked.includes(cardId) && life.picked.length < PICKS_PER_TURN &&
    isChoiceEligible(card, life, save, false)
  if (!canPick) return life

  const years = Math.max(1, Math.min(Math.floor(card.years ?? 1), MAX_AGE - life.age))
  const startAge = life.age
  const endAge = startAge + years
  setLogContext({ lifeNumber: life.lifeNumber, age: startAge })
  log("info", "choiceResolution", "Choice resolves deterministically", { choiceId: card.id, odds: { base: null, luckQuarter: null, skillBonus: null, charismaQuarter: null, finalChance: null }, roll: null, outcome: "effects applied; no success-roll mechanic exists" })
  // 👥 gains scale with charisma as it was before this pick.
  let next = applyEffects({ ...life, age: endAge, turnYears: life.turnYears + years }, scaleConnectionGains(card.effects, life.happiness), `choice:${card.id}`, skillFor(card.id))
  next = setFlags(next, card.sets, `choice:${card.id}`)
  next.picked = [...life.picked, cardId]
  next.turnStartAge = life.picked.length ? life.turnStartAge : startAge
  next.turnStartStats = life.picked.length ? life.turnStartStats : Object.fromEntries(STATS.map((stat) => [stat, life[stat]]))
  next.lastPicked = { ...life.lastPicked, [cardId]: next.age }
  if (card.oncePerLife) next.oncePicked = [...life.oncePicked, cardId]
  next.log = [...life.log, `Age ${life.age}–${next.age}: ${card.name ?? cardId}`]
  const startBand = getAgeBand(startAge)
  const endBand = getAgeBand(endAge)
  log("info", "duration", "Choice advanced age", { choiceId: card.id, years, startAge, endAge, boundaryCrossing: startBand?.id !== endBand?.id, fromBand: startBand?.id ?? null, toBand: endBand?.id ?? null, remainingOfferResolution: "choices already in this hand remain valid through the turn" })
  if (startBand?.id !== endBand?.id) log("info", "duration", "Age-band boundary crossed", { choiceId: card.id, from: startBand?.id ?? null, to: endBand?.id ?? null, resolution: "remaining offers from the current hand stay valid; the next hand uses the new band" })
  const deltas = Object.fromEntries(STATS.filter((stat) => next[stat] !== life[stat]).map((stat) => [stat, next[stat] - life[stat]]))
  next.turnChoices = [...(life.turnChoices ?? []), { choiceId: card.id, startAge, endAge, outcome: "effects applied", statDeltas: deltas }]
  log("info", "choiceResolution", "Choice effects applied", { choiceId: card.id, effects: card.effects, deltas })
  return next
}

export function endTurn(life, rng, events) {
  const tickStart = typeof performance !== "undefined" ? performance.now() : Date.now()
  // Legacy callers that have not applied choice years still advance one year.
  let next = life.turnYears ? { ...life, picked: [] } : { ...life, age: Math.min(MAX_AGE, life.age + 1), picked: [] }
  setLogContext({ lifeNumber: next.lifeNumber, age: next.age })
  // Salary, interest and the friends-of-friends snowball for the years just lived.
  const years = life.turnYears || 1
  next = applyEffects(next, scaleConnectionGains(passiveEffects(next, years), next.happiness), "passive")
  const checked = events.map((event) => {
    const reasons = []
    if (next.age < (event.minAge ?? 0)) reasons.push({ type: "minAge", required: event.minAge, actual: next.age })
    for (const flag of event.requires ?? []) if (!next.flags?.[flag]) reasons.push({ type: "flag", flag })
    return { event, reasons }
  })
  const eligible = checked.filter((item) => item.reasons.length === 0).map((item) => item.event)
  const ineligibleEvents = checked.filter((entry) => entry.reasons.length).map((item) => ({ eventId: item.event.id, reasons: item.reasons }))
  if (ineligibleEvents.length) log("debug", "randomEvents", "Events ineligible", { events: ineligibleEvents })
  const selectionRoll = eligible.length ? rng() : null
  const event = eligible.length ? eligible[Math.floor(selectionRoll * eligible.length)] : null
  const chanceRoll = event ? rng() : null
  const chance = event ? (TUNING.eventChance[event.id] ?? 1) : 0
  const resolvedEvent = event && chanceRoll <= chance ? event : null
  log("info", "randomEvents", "Year event roll", { age: next.age, eligible: eligible.map((item) => item.id), selectionRoll, selected: event?.id ?? null, chance, chanceRoll, fired: resolvedEvent?.id ?? null })
  if (resolvedEvent) {
    next = applyEffects(next, scaleConnectionGains(resolvedEvent.effects, next.happiness), `event:${resolvedEvent.id}`)
    next = setFlags(next, resolvedEvent.sets, `event:${resolvedEvent.id}`)
    next.log = [...next.log, `Age ${next.age}: ${resolvedEvent.name ?? resolvedEvent.id}`]
  }
  for (const link of TUNING.links) {
    if (!link.when(next)) continue
    const before = Object.fromEntries(STATS.map((stat) => [stat, next[stat]]))
    next = applyEffects(next, link.effects, `stat-link:${link.id}`)
    log("info", "statLinks", "Stat link fired", { ruleId: link.id, before, after: Object.fromEntries(STATS.map((stat) => [stat, next[stat]])), effects: link.effects })
  }
  if (next.money < 0) next = setFlags(next, { inDebt: true }, "debt threshold")
  if (next.flags.kids && next.age >= 55) next = setFlags(next, { grandkids: true }, "age and kids condition")
  // Any goal in TUNING.wins ends the life as a win at once; dying of poor health never wins.
  const win = next.health > 0 ? winFor(next) : null
  if (win) {
    next = { ...next, alive: false, won: true, ending: win }
    log("info", "death", "Win reached", { ending: win, age: next.age, money: next.money, connections: next.connections })
  } else {
    next.alive = !checkDeath(next, rng, years)
  }
  if (!next.alive) next.ending = next.ending ?? endingForLife(next)
  const tickStartAge = life.turnStartAge ?? life.age
  const startStats = life.turnStartStats ?? Object.fromEntries(STATS.map((stat) => [stat, life[stat]]))
  const tickDeltas = Object.fromEntries(STATS.filter((stat) => next[stat] !== startStats[stat]).map((stat) => [stat, next[stat] - startStats[stat]]))
  const timelineEntry = {
    startAge: tickStartAge,
    endAge: next.age,
    choices: life.turnChoices?.map((item) => ({ ...item, name: CARDS.find((card) => card.id === item.choiceId)?.name ?? item.choiceId })) ?? [],
    eventId: resolvedEvent?.id ?? null,
    outcome: next.alive ? "year completed" : next.ending,
    statDeltas: tickDeltas,
  }
  next.timeline = [...(next.timeline ?? []), timelineEntry]
  next.turnChoices = []
  next.turnStartAge = null
  next.turnStartStats = null
  const tickMs = (typeof performance !== "undefined" ? performance.now() : Date.now()) - tickStart
  log("info", "performance", "Year tick completed", { age: next.age, tickMs })
  if (tickMs > DEV_LOG_CONFIG.performanceWarnMs) log("warn", "performance", "Year tick exceeded threshold", { age: next.age, tickMs, thresholdMs: DEV_LOG_CONFIG.performanceWarnMs })
  log("debug", "death", "Ending conditions checked", { age: next.age, alive: next.alive, health: next.health, maxAge: MAX_AGE, ending: next.ending })
  log("info", "death", "Year tick ending check", { age: next.age, cause: next.alive ? null : next.health <= 0 ? "health-crisis" : next.age >= MAX_AGE ? "max-age" : next.ending, ending: next.alive ? null : next.ending })
  if (!next.alive) log("info", "death", "Life ended", { cause: next.health <= 0 ? "health-crisis" : next.age >= MAX_AGE || next.age >= OLD_AGE ? "old-age" : "early-death", ending: next.ending, age: next.age })
  return { life: { ...next, turnYears: 0 }, eventId: resolvedEvent?.id ?? null }
}

// Salary, savings interest and the social snowball for the years just lived.
export function passiveEffects(life, years = 1) {
  const { economy, connections: social } = TUNING
  const working = life.flags?.career && life.age < economy.retireAge
  const salary = working ? economy.salaryBase + economy.salaryPerSkill * life.skill : 0
  const interest = life.age < economy.retireAge ? Math.max(0, life.money) * ((1 + economy.interestRate) ** years - 1) : 0
  const network = life.connections * social.networkRate + (life.flags?.partner ? social.partnerPerYear : 0)
  return { money: Math.floor(salary * years + interest), connections: Math.floor(network * years) }
}

// The first goal reached this turn, checked in a fixed order.
export function winFor(life) {
  const { wins } = TUNING
  if (life.money >= wins.money) return "millionaire"
  if (life.connections >= wins.connections) return "well-connected"
  if (life.age >= wins.age) return "centenarian"
  return null
}

export function endingForLife(life) {
  if (life.won && life.ending) return life.ending
  if (life.health <= 0) return "health-crisis"
  return winFor(life) ?? (life.age >= OLD_AGE ? "old-age" : "early-death")
}

// Past OLD_AGE each year lived is a roll; good health makes each roll safer.
export function checkDeath(life, rng, years = 1) {
  setLogContext({ lifeNumber: life.lifeNumber, age: life.age })
  if (life.health <= 0) {
    log("info", "death", "Death condition met", { cause: "health-crisis", health: life.health })
    return true
  }
  if (life.age >= MAX_AGE) {
    log("info", "death", "Death condition met", { cause: "max-age", maxAge: MAX_AGE })
    return true
  }
  if (life.age < OLD_AGE) return false
  const healthFactor = clamp((100 - life.health) / TUNING.healthFactorSpan, TUNING.minHealthFactor, TUNING.maxHealthFactor)
  let survive = 1
  for (let age = life.age - years + 1; age <= life.age; age++) {
    if (age < OLD_AGE) continue
    survive *= 1 - Math.min(1, (age - OLD_AGE + 1) * TUNING.oldAgeDeathChancePerYear * healthFactor)
  }
  const roll = rng()
  const died = roll >= survive
  log("info", "death", "Old-age death roll", { chance: 1 - survive, healthFactor, years, roll, died })
  return died
}

export function applyAmbitions(life) {
  const completed = life.ambitions.filter((ambition) => ambition.test(life) &&
    !life.completedAmbitions.includes(ambition.id)).map((ambition) => ambition.id)
  return { ...life, completedAmbitions: [...life.completedAmbitions, ...completed] }
}

export function lifeScore(life) {
  const w = TUNING.score
  const money = Math.min(Math.floor(Math.max(0, life.money) / w.moneyPer), w.moneyCap)
  return Math.round(life.age + life.happiness * w.happiness + life.skill * w.skill + (life.connections ?? 0) * w.connection +
    money + life.achievements.length * w.achievement + (life.won ? w.win : 0))
}

export function awardAchievements(life, achievements) {
  const earned = achievements.filter((a) => !life.achievements.includes(a.id) && a.test(life))
  if (!earned.length) return { life, earned }
  return { life: { ...life, achievements: [...life.achievements, ...earned.map((a) => a.id)] }, earned }
}

function setFlags(life, flags = {}, cause = "unspecified") {
  if (!flags) return life
  const next = { ...life, flags: { ...life.flags } }
  for (const [key, value] of Object.entries(flags)) {
    if (!FLAGS.includes(key)) continue
    const before = next.flags[key]
    next.flags[key] = value
    if (before !== value) log("info", "flags", "Life flag changed", { flag: key, before, after: value, cause })
  }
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

// Keeps sum(life.skills) === life.skill. Lives from before named skills start with it all as DEFAULT_SKILL.
function syncSkills(life, delta, skillId) {
  const base = life.skills ?? (life.skill > 0 ? { [DEFAULT_SKILL]: life.skill } : {})
  return delta ? adjustSkills(base, delta, skillId) : base
}

function randomItem(rng, items) { return items[Math.floor(rng() * items.length)] }
function clamp(value, min, max) { return Math.min(Math.max(value, min), max) }
function getAgeBand(age) { return AGE_BANDS.find((band) => age >= band.min && age <= band.max) ?? null }
