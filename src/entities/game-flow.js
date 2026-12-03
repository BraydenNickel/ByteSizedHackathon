// The `game` entity's state machine: title → life → dead → reborn → life …
// All rules live in src/logic; this file only sequences them and fires events
// that the other entities (person, cards, hud, toasts) react to.
import { fsm } from "@inglorious/store/fsm"

import { ACHIEVEMENTS } from "@/data/achievements.js"
import { CARDS, CARDS_BY_ID } from "@/data/cards.js"
import { EVENTS, EVENTS_BY_ID } from "@/data/events.js"
import { awardAchievements, createLife, drawHand, endTurn, lifeScore, pickCard, PICKS_PER_TURN } from "@/logic/life.js"
import { isKnown, remember, writeSave } from "@/logic/memory.js"

import { formatEffects } from "./draw.js"

export const TURN_PAUSE = 1.4 // seconds between 2nd pick and the year's event
export const REBORN_SECONDS = 2.5
export const DEAD_CLICK_DELAY = 2 // long enough that a stray card click can't skip the death screen

const storage = () => globalThis.localStorage

export const Game = [
  fsm({
    title: {
      mouseClick(entity, _, api) {
        beginLife(entity, api)
      },
    },

    life: {
      cardPick(entity, cardId, api) {
        if (entity.turnTimer > 0) return
        const before = entity.life
        const life = pickCard(before, cardId, CARDS_BY_ID)
        if (life === before) return

        entity.life = life
        const card = CARDS_BY_ID[cardId]
        api.notify("cardChosen", { cardId, slot: before.hand.indexOf(cardId), place: card.place })
        learn(entity, cardId, card.name, api)
        api.notify("statsChanged", diff(before, life))
        api.notify("personGo", card.place)

        if (life.picked.length >= PICKS_PER_TURN) entity.turnTimer = TURN_PAUSE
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
      update(entity, dt) {
        entity.deadTime += dt
      },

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

function beginLife(entity, api) {
  entity.save = { ...entity.save, lives: entity.save.lives + 1 }
  writeSave(storage(), entity.save)
  entity.life = { ...createLife(entity.save.lives), hand: drawHand(Math.random, CARDS) }
  entity.learnedThisLife = 0
  entity.turnTimer = 0
  entity.state = "life"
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
  }

  const awarded = awardAchievements(life, ACHIEVEMENTS)
  life = awarded.life
  awarded.earned.forEach((a) => {
    api.notify("toast", { text: `🏆 ${a.name}  +25`, color: "#ffd86b" })
    api.notify("achievement", a.id)
  })

  api.notify("statsChanged", diff(before, life))

  if (!life.alive) {
    entity.life = life
    entity.score = lifeScore(life)
    entity.newBest = entity.score > entity.save.bestScore
    entity.save = { ...entity.save, bestScore: Math.max(entity.save.bestScore, entity.score) }
    writeSave(storage(), entity.save)
    entity.deadTime = 0
    entity.state = "dead"
    api.notify("personDie")
    return
  }

  entity.life = { ...life, hand: drawHand(Math.random, CARDS) }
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

function diff(before, after) {
  const out = {}
  for (const stat of ["health", "money", "happiness", "skill"]) {
    const delta = after[stat] - before[stat]
    if (delta) out[stat] = delta
  }
  return out
}
