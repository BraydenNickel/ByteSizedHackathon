// The game entity sequences pure rules and notifies the existing entities.
import { fsm } from "@inglorious/store/fsm"

import { ACHIEVEMENTS } from "@/data/achievements.js"
import { AMBITIONS, TUNING } from "@/data/tuning.js"
import { CARDS, CARDS_BY_ID } from "@/data/cards.js"
import { EVENTS, EVENTS_BY_ID } from "@/data/events.js"
import { applyAmbitions, applyEffects, awardAchievements, createLife, drawHand, endTurn, endingForLife, lifeScore, pickCard, PICKS_PER_TURN } from "@/logic/life.js"
import { calculateLegacyReport, isKnown, journalProgress, recordEnding, remember, spendLegacy, writeSave } from "@/logic/memory.js"

import { CODEX_BUTTON, hits } from "./codex.js"
import { formatEffects } from "./draw.js"

export const TURN_PAUSE = 1.4
export const REBORN_SECONDS = 2.5
export const DEAD_CLICK_DELAY = 2 // long enough that a stray card click can't skip the death screen

const storage = () => globalThis.localStorage

export const Game = [
  fsm({
    title: {
      mouseClick(entity, position, api) {
        if (codexOpen(api)) api.notify("codexClick", position)
        else if (hits(CODEX_BUTTON, position)) api.notify("codexOpen")
        else beginLife(entity, api)
      },
      keyboardKeyDown(entity, code, api) {
        if (codexOpen(api)) return
        const index = Number(code.slice(-1)) - 1
        if (!/^Digit[1-6]$/.test(code)) return
        const item = TUNING.legacy.shop[index]
        const result = spendLegacy(entity.save, item.id)
        if (!result.purchased) {
          api.notify("toast", { text: `Need ${item.cost} legacy points for ${item.name}`, color: "#ffd86b" })
          return
        }
        entity.save = result.save
        writeSave(storage(), entity.save)
        api.notify("toast", { text: `Purchased: ${item.name}`, color: "#ffd86b" })
      },
      legacySpend(entity, itemId, api) {
        const result = spendLegacy(entity.save, itemId)
        if (!result.purchased) return
        entity.save = result.save
        writeSave(storage(), entity.save)
        api.notify("toast", { text: `Legacy spent: ${itemId}`, color: "#ffd86b" })
      },
    },
    life: {
      cardPick(entity, cardId, api) {
        if (entity.turnTimer > 0) return
        const before = entity.life
        const life = pickCard(before, cardId, CARDS_BY_ID, entity.save)
        if (life === before) return
        entity.life = life
        const card = CARDS_BY_ID[cardId]
        api.notify("cardChosen", { cardId, slot: before.hand.indexOf(cardId), place: card.place })
        learn(entity, cardId, card.name, api)
        entity.life = { ...entity.life, discoveries: [...new Set([...entity.life.discoveries, cardId])] }
        api.notify("statsChanged", diff(before, life))
        api.notify("personGo", card.place)
        if (life.picked.length >= PICKS_PER_TURN) entity.turnTimer = TURN_PAUSE
      },
      // Keys 1–4 pick the card in that slot. (On the title screen 1–6 buy legacy items.)
      keyboardKeyDown(entity, code, api) {
        if (!/^Digit[1-4]$/.test(code)) return
        const cardId = entity.life?.hand?.[Number(code.slice(-1)) - 1]
        if (cardId) api.notify("cardPick", cardId)
      },
      // DEV ONLY: press K to die now (for testing the death/reborn screens).
      keyboardKeyUp(entity, code, api) {
        if (!import.meta.env?.DEV || code !== "KeyK") return
        entity.life = { ...entity.life, health: -100, picked: [] }
        finishTurn(entity, api)
      },
      update(entity, dt, api) {
        if (entity.turnTimer <= 0) return
        entity.turnTimer -= dt
        if (entity.turnTimer <= 0) finishTurn(entity, api)
      },
    },
    dead: {
      update(entity, dt) { entity.deadTime += dt },
      mouseClick(entity, _, api) {
        if (entity.deadTime < DEAD_CLICK_DELAY) return
        entity.state = "reborn"
        entity.rebornTimer = REBORN_SECONDS
        api.notify("reincarnate")
      },
    },
    reborn: {
      update(entity, dt, api) {
        entity.rebornTimer -= dt
        if (entity.rebornTimer <= 0) beginLife(entity, api)
      },
    },
  }),
]

function codexOpen(api) {
  return Boolean(api.getEntity("codex")?.open)
}

function beginLife(entity, api) {
  entity.save = { ...entity.save, lives: entity.save.lives + 1 }
  let life = createLife(entity.save.lives, Math.random, entity.save)
  for (const item of TUNING.legacy.shop.filter((shopItem) => entity.save.purchases.includes(shopItem.id) && shopItem.effects)) {
    life = applyEffects(life, item.effects)
  }
  life.ambitions = sample(Math.random, AMBITIONS, 3)
  life.hand = drawHand(Math.random, CARDS, undefined, life, entity.save)
  entity.life = life
  entity.learnedThisLife = 0
  entity.turnTimer = 0
  entity.report = null
  entity.state = "life"
  writeSave(storage(), entity.save)
  api.notify("toast", { text: `Background: ${life.backgroundName}`, color: "#c86bff" })
  api.notify("toast", { text: `Ambitions: ${life.ambitions.map((item) => item.name).join(" · ")}`, color: "#ffd86b" })
  api.notify("lifeStart")
}

function finishTurn(entity, api) {
  const before = entity.life
  let { life, eventId } = endTurn(before, Math.random, EVENTS)
  if (eventId) {
    const event = EVENTS_BY_ID[eventId]
    const known = isKnown(entity.save, eventId)
    const detail = known ? `  ${formatEffects(event.effects).join("  ")}` : ""
    api.notify("toast", { text: `${event.name}${detail}`, color: "#ffffff" })
    learn(entity, eventId, event.name, api)
    life = { ...life, discoveries: [...new Set([...life.discoveries, eventId])] }
  }
  const awarded = awardAchievements(life, ACHIEVEMENTS)
  life = applyAmbitions(awarded.life)
  awarded.earned.forEach((a) => {
    api.notify("toast", { text: `🏆 ${a.name}  +25`, color: "#ffd86b" })
    api.notify("achievement", a.id)
  })
  const completedNow = life.completedAmbitions.filter((id) => !before.completedAmbitions.includes(id))
  completedNow.forEach((id) => {
    const ambition = life.ambitions.find((item) => item.id === id)
    api.notify("toast", { text: `Ambition complete: ${ambition.name}  +${TUNING.legacy.endingPoints} legacy`, color: "#ffd86b" })
    api.notify("achievement", id)
  })
  api.notify("statsChanged", diff(before, life))
  if (!life.alive) {
    finishLife(entity, life, api)
    return
  }
  entity.life = { ...life, hand: drawHand(Math.random, CARDS, undefined, life, entity.save) }
}

function finishLife(entity, life, api) {
  life.ending = endingForLife(life)
  const ending = recordEnding(entity.save, life.ending)
  entity.save = ending.save
  const cardsAndEvents = CARDS.length + EVENTS.length
  const completion = journalProgress(entity.save, cardsAndEvents, 5)
  const report = calculateLegacyReport(life, {
    newDiscoveries: entity.learnedThisLife,
    newEnding: ending.isNew,
    completion,
  })
  report.completion = completion
  report.ending = life.ending
  report.discoveries = entity.learnedThisLife
  report.ambitions = life.completedAmbitions.length
  entity.report = report
  entity.life = life
  entity.score = lifeScore(life)
  entity.newBest = entity.score > entity.save.bestScore
  entity.save = {
    ...entity.save,
    bestScore: Math.max(entity.save.bestScore, entity.score),
    legacyPoints: entity.save.legacyPoints + report.total,
    reports: [...entity.save.reports, { age: life.age, ending: life.ending, points: report.total }].slice(-100),
  }
  writeSave(storage(), entity.save)
  entity.deadTime = 0
  entity.state = "dead"
  api.notify("personDie")
}

function learn(entity, id, name, api) {
  const { save, isNew } = remember(entity.save, id)
  if (!isNew) return
  entity.save = save
  entity.learnedThisLife += 1
  writeSave(storage(), save)
  api.notify("toast", { text: `✦ New memory: ${name}`, color: "#c86bff" })
  api.notify("memoryLearned", { id, name })
}

function sample(rng, items, n) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

function diff(before, after) {
  const out = {}
  for (const stat of ["health", "money", "happiness", "skill"]) {
    const delta = after[stat] - before[stat]
    if (delta) out[stat] = delta
  }
  return out
}
