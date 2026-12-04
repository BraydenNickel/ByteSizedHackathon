// The game entity sequences pure rules and notifies the existing entities.
import { fsm } from "@inglorious/store/fsm"

import { ACHIEVEMENTS } from "@/data/achievements.js"
import { AMBITIONS, TUNING } from "@/data/tuning.js"
import { DEV_LOG_CONFIG } from "@/data/dev-logging.js"
import { CARDS, CARDS_BY_ID } from "@/data/cards.js"
import { EVENTS, EVENTS_BY_ID } from "@/data/events.js"
import { applyAmbitions, applyEffects, awardAchievements, createLife, drawHand, endTurn, endingForLife, getChoiceFilterReasons, lifeScore, pickCard, PICKS_PER_TURN } from "@/logic/life.js"
import { demoHand } from "@/logic/demo.js"
import { calculateLegacyReport, clearSave, emptySave, isKnown, journalProgress, recordEnding, remember, spendLegacy, writeSave } from "@/logic/memory.js"
import { createSeededRandom } from "@/logic/rng.js"
import { ENDINGS } from "@/logic/codex.js"
import { rollConnection } from "@/logic/connections.js"
import { skillFor } from "@/logic/skills.js"
import { SKILLS } from "@/data/skills.js"
import { beginTrace, endTrace, log, setLogContext } from "@/logic/logger.js"

import { CODEX_BUTTON, hits } from "./codex.js"
import { formatEffects, STAT_STYLE } from "./draw.js"
import { inRect, MENU_BOX, MENU_BUTTON, MENU_CANCEL, MENU_CONFIRM, MENU_RESET, MENU_RESTART, shopItemAt } from "./hover.js"

export const TURN_PAUSE = 1.4
export const REBORN_SECONDS = 2.5
export const DEAD_CLICK_DELAY = 2 // long enough that a stray card click can't skip the death screen

// Demo runs never touch the player's real save.
const storage = (entity) => entity.demo ? null : entity.saveStorage ?? globalThis.localStorage

export const Game = [
  fsm({
    title: {
      mouseClick(entity, position, api) {
        if (handleMenuClick(entity, position, api)) return
        if (codexOpen(api)) api.notify("codexClick", position)
        else if (hits(CODEX_BUTTON, position)) api.notify("codexOpen")
        else {
          // a click on a legacy shop item buys it instead of starting a life
          const index = shopItemAt(position, entity.save)
          if (index >= 0) buyShopItem(entity, index, api)
          else beginLife(entity, api)
        }
      },
      keyboardKeyDown(entity, code, api) {
        if (codexOpen(api)) return
        if (!/^Digit[1-9]$/.test(code)) return
        buyShopItem(entity, Number(code.slice(-1)) - 1, api)
      },
      legacySpend(entity, itemId, api) {
        const result = spendLegacy(entity.save, itemId)
        if (!result.purchased) return
        entity.save = result.save
        writeSave(storage(entity), entity.save)
        api.notify("toast", { text: `Legacy spent: ${itemId}`, color: "#ffd86b" })
      },
    },
    life: {
      mouseClick(entity, position, api) {
        handleMenuClick(entity, position, api)
      },
      cardPick(entity, cardId, api) {
        if (entity.menuOpen || entity.turnTimer > 0 || skillsOpen(api)) return
        const before = entity.life
        const life = pickCard(before, cardId, CARDS_BY_ID, entity.save)
        if (life === before) {
          const card = CARDS_BY_ID[cardId]
          if (card) {
            const reasons = getChoiceFilterReasons(card, entity.life, entity.save, false)
            log("debug", "draw", "Choice blocked at pick time", { choiceId: cardId, reasons: reasons.length ? reasons : ["hand state or turn limit"] })
            for (const reason of reasons.filter((item) => item.type === "flag")) log("debug", "flags", "Choice blocked by flag check", { choiceId: cardId, flag: reason.flag })
          }
          return
        }
        entity.life = life
        const card = CARDS_BY_ID[cardId]
        const wasKnown = isKnown(entity.save, cardId)
        api.notify("cardChosen", { cardId, slot: before.hand.indexOf(cardId), place: card.place })
        learn(entity, cardId, card.name, api)
        entity.life = { ...entity.life, discoveries: [...new Set([...entity.life.discoveries, cardId])] }
        meetPeople(entity, cardId, api)
        if (life.skill > before.skill) announceSkill(entity, cardId, life.skill - before.skill, api)
        if (!wasKnown) log("info", "hiddenEffects", "Choice went from hidden to revealed", { choiceId: cardId, name: card.name })
        api.notify("statsChanged", diff(before, life))
        api.notify("personGo", card.place)
        if (life.picked.length >= PICKS_PER_TURN) entity.turnTimer = TURN_PAUSE
      },
      // Keys 1–4 pick the card in that slot (on the title screen 1–6 buy legacy items). S toggles the skills menu.
      keyboardKeyDown(entity, code, api) {
        if (code === "KeyS") {
          api.notify("skillsMenuToggle")
          return
        }
        if (skillsOpen(api) || !/^Digit[1-4]$/.test(code)) return
        const cardId = entity.life?.hand?.[Number(code.slice(-1)) - 1]
        if (cardId) api.notify("cardPick", cardId)
      },
      // DEV and ?demo only: press K to die now (death/reborn screens, live demos).
      keyboardKeyUp(entity, code, api) {
        if (!(import.meta.env?.DEV || entity.demo) || code !== "KeyK") return
        entity.life = { ...entity.life, health: -100, picked: [] }
        finishTurn(entity, api)
      },
      update(entity, dt, api) {
        if (entity.menuOpen) return
        if (entity.turnTimer <= 0) return
        entity.turnTimer -= dt
        if (entity.turnTimer <= 0) finishTurn(entity, api)
      },
    },
    dead: {
      update(entity, dt) { entity.deadTime += dt },
      mouseClick(entity, position, api) {
        if (handleMenuClick(entity, position, api)) return
        if (entity.deadTime < DEAD_CLICK_DELAY) return
        log("info", "sceneFlow", "Death scene ended", { from: "dead", to: "reborn", lifeNumber: entity.life?.lifeNumber, elapsedMs: entity.deadSceneStartedAt == null ? null : now() - entity.deadSceneStartedAt, montage: "none; no montage assets are configured" })
        entity.state = "reborn"
        entity.rebornTimer = REBORN_SECONDS
        entity.rebornSceneStartedAt = now()
        api.notify("reincarnate")
      },
    },
    reborn: {
      mouseClick(entity, position, api) {
        handleMenuClick(entity, position, api)
      },
      update(entity, dt, api) {
        if (entity.menuOpen) return
        entity.rebornTimer -= dt
        if (entity.rebornTimer <= 0) {
          log("info", "sceneFlow", "Rebirth scene ended", { from: "reborn", to: "life", elapsedMs: entity.rebornSceneStartedAt == null ? null : now() - entity.rebornSceneStartedAt, montage: "none; no montage assets are configured" })
          beginLife(entity, api)
        }
      },
    },
  }),
]

function handleMenuClick(entity, position, api) {
  if (!entity.menuOpen) {
    if (!inRect(MENU_BUTTON, position)) return false
    entity.menuOpen = true
    entity.menuConfirm = false
    return true
  }

  if (!inRect(MENU_BOX, position)) {
    entity.menuOpen = false
    entity.menuConfirm = false
    return true
  }

  if (entity.menuConfirm) {
    if (inRect(MENU_CONFIRM, position)) {
      entity.save = emptySave()
      clearSave(storage(entity))
      entity.life = null
      entity.report = null
      entity.menuOpen = false
      entity.menuConfirm = false
      entity.state = "title"
      api.notify("codexClose")
      api.notify("reincarnate")
    } else if (inRect(MENU_CANCEL, position)) {
      entity.menuConfirm = false
    }
    return true
  }

  if (inRect(MENU_RESTART, position)) {
    entity.menuOpen = false
    entity.menuConfirm = false
    beginLife(entity, api)
  } else if (inRect(MENU_RESET, position)) {
    entity.menuConfirm = true
  }
  return true
}

/**
 * Pure: try to buy legacy shop item `index` (0-based, the same order as keys 1–6).
 * Returns { save, purchased, toast } where toast is the message to show.
 */
export function legacyPurchase(save, index) {
  const item = TUNING.legacy.shop[index]
  if (!item) return { save, purchased: false, toast: null }
  const result = spendLegacy(save, item.id)
  if (result.purchased) return { save: result.save, purchased: true, toast: { text: `Purchased: ${item.name}`, color: "#ffd86b" } }
  const text = save.purchases.includes(item.id) ? `Already own ${item.name}` : `Need ${item.cost} legacy points for ${item.name}`
  return { save, purchased: false, toast: { text, color: "#ffd86b" } }
}

function buyShopItem(entity, index, api) {
  const result = legacyPurchase(entity.save, index)
  if (result.purchased) {
    entity.save = result.save
    writeSave(storage(entity), entity.save)
  }
  if (result.toast) api.notify("toast", result.toast)
}

function skillsOpen(api) {
  return Boolean(api.getEntity("skills")?.open)
}

// A social card may introduce someone by name; odds scale with charisma (happiness).
// Named contacts are flavour milestones: meeting someone never changes 👥.
function meetPeople(entity, cardId, api) {
  const { life, contact } = rollConnection(entity.life, cardId, entity.rng)
  if (!contact) return
  entity.life = life
  const total = life.contacts.length
  log("info", "connections", "Connection made", { cardId, contactId: contact.id, total, happiness: life.happiness })
  api.notify("connectionMade", { contact, total })
  api.notify("toast", { text: `♥ You met ${contact.name}`, color: "#ff7eb6" })
}

function announceSkill(entity, cardId, gained, api) {
  const skillId = skillFor(cardId)
  const name = SKILLS.find((skill) => skill.id === skillId)?.name ?? skillId
  const level = entity.life.skills?.[skillId] ?? 0
  api.notify("skillLearned", { skillId, name, level })
  api.notify("toast", { text: `+${gained} ${name} (Lv ${level})`, color: STAT_STYLE.skill.color })
}

function codexOpen(api) {
  return Boolean(api.getEntity("codex")?.open)
}

function beginLife(entity, api) {
  const previousState = entity.state
  entity.save = { ...entity.save, lives: entity.save.lives + 1 }
  const seed = DEV_LOG_CONFIG.seedOverride ?? randomSeed()
  entity.rng = createSeededRandom(seed)
  entity.seed = entity.rng.seed
  setLogContext({ lifeNumber: entity.save.lives, age: TUNING.start.age })
  entity.traceEnabled = DEV_LOG_CONFIG.traceLifeNumber === entity.save.lives
  if (entity.traceEnabled) beginTrace(entity.save.lives)
  log("info", "logger", "Life RNG seed selected", { seed: entity.seed, overridden: DEV_LOG_CONFIG.seedOverride != null })
  let life = createLife(entity.save.lives, entity.rng, entity.save)
  life.seed = entity.seed
  for (const item of TUNING.legacy.shop.filter((shopItem) => entity.save.purchases.includes(shopItem.id) && shopItem.effects)) {
    const before = life
    life = applyEffects(life, item.effects, `legacy-perk:${item.id}`)
    log("info", "legacy", "Legacy perk applied", { itemId: item.id, effects: item.effects, before: statsOf(before), after: statsOf(life) })
  }
  life.ambitions = sample(entity.rng, AMBITIONS, 3)
  life.hand = entity.demo
    ? demoHand(entity.rng, CARDS, life, entity.save)
    : drawHand(entity.rng, CARDS, undefined, life, entity.save)
  log("info", "ambitions", "Ambitions offered", { offered: life.ambitions.map(({ id, name }) => ({ id, name })), chosen: null, resolution: "the current game tracks all three; no single-choice control exists" })
  entity.life = life
  entity.learnedThisLife = 0
  entity.turnTimer = 0
  entity.report = null
  entity.lifeSceneStartedAt = now()
  entity.state = "life"
  writeSave(storage(entity), entity.save)
  api.notify("toast", { text: `Background: ${life.backgroundName}`, color: "#c86bff" })
  api.notify("toast", { text: `Ambitions: ${life.ambitions.map((item) => item.name).join(" · ")}`, color: "#ffd86b" })
  log("info", "sceneFlow", "Life scene started", { from: previousState, to: "life", lifeNumber: life.lifeNumber, montage: "none; no montage assets are configured", seed: life.seed })
  api.notify("lifeStart")
}

function finishTurn(entity, api) {
  const before = entity.life
  let { life, eventId } = endTurn(before, entity.rng, EVENTS)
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
  for (const ambition of life.ambitions) {
    log("debug", "ambitions", "Ambition progress", { id: ambition.id, complete: life.completedAmbitions.includes(ambition.id), age: life.age, health: life.health, money: life.money, happiness: life.happiness, skill: life.skill, discoveries: life.discoveries.length })
  }
  completedNow.forEach((id) => {
    const ambition = life.ambitions.find((item) => item.id === id)
    api.notify("toast", { text: `Ambition complete: ${ambition.name}  +${TUNING.legacy.endingPoints} legacy`, color: "#ffd86b" })
    log("info", "ambitions", "Ambition completed", { id, name: ambition.name, legacyBonus: TUNING.legacy.endingPoints })
    api.notify("achievement", id)
  })
  const timelineEntry = life.timeline.at(-1)
  if (timelineEntry) log("info", "death", "Year timeline", timelineEntry)
  api.notify("statsChanged", diff(before, life))
  if (!life.alive) {
    if (life.won) api.notify("toast", { text: `★ You won: ${ENDINGS.find((item) => item.id === life.ending)?.name}!`, color: "#ffd86b" })
    finishLife(entity, life, api)
    return
  }
  entity.life = { ...life, hand: drawHand(entity.rng, CARDS, undefined, life, entity.save) }
  api.notify("turnEnded", { age: entity.life.age })
}

function finishLife(entity, life, api) {
  life.ending = endingForLife(life)
  const ending = recordEnding(entity.save, life.ending)
  entity.save = ending.save
  const cardsAndEvents = CARDS.length + EVENTS.length
  const completion = journalProgress(entity.save, cardsAndEvents, ENDINGS.length)
  log("info", "journal", "Journal completion updated", { completionPercent: completion, discoveries: entity.save.discoveries.length, endings: entity.save.endings.length })
  const report = calculateLegacyReport(life, {
    newDiscoveries: entity.learnedThisLife,
    newEnding: ending.isNew,
    completion,
  })
  if (life.won) {
    report.winPoints = TUNING.legacy.winPoints
    report.total += report.winPoints
  }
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
  log("info", "legacy", "Legacy points awarded", { breakdown: report, previousTotal: entity.save.legacyPoints - report.total, newTotal: entity.save.legacyPoints })
  log("info", "death", "End-of-life trace", { seed: life.seed, finalStats: statsOf(life), ending: life.ending, timeline: life.timeline })
  log("info", "sceneFlow", "Life scene ended", { from: "life", to: "dead", elapsedMs: entity.lifeSceneStartedAt == null ? null : now() - entity.lifeSceneStartedAt, montage: "none; no montage assets are configured", fallback: "existing death overlay" })
  log("info", "summary", "Life summary", { lifeNumber: life.lifeNumber, age: life.age, ending: life.ending, stats: statsOf(life), seed: life.seed, legacyPoints: report.total })
  writeSave(storage(entity), entity.save)
  entity.deadTime = 0
  entity.deadSceneStartedAt = now()
  entity.state = "dead"
  api.notify("personDie")
  const trace = entity.traceEnabled ? endTrace() : []
  entity.traceEnabled = false
  if (trace.length) log("debug", "logger", "Captured life trace is available from the logger buffer", { lifeNumber: life.lifeNumber, capturedEntries: trace.length })
}

function learn(entity, id, name, api) {
  const { save, isNew } = remember(entity.save, id)
  if (!isNew) return
  entity.save = save
  entity.learnedThisLife += 1
  const completion = journalProgress(save, CARDS.length + EVENTS.length, ENDINGS.length)
  log("info", "journal", "New discovery recorded", { id, name, completionPercent: completion })
  writeSave(storage(entity), save)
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
  for (const stat of ["health", "money", "happiness", "skill", "connections"]) {
    const delta = after[stat] - before[stat]
    if (delta) out[stat] = delta
  }
  return out
}

function statsOf(life) {
  return { health: life.health, money: life.money, happiness: life.happiness, skill: life.skill, connections: life.connections }
}

function now() { return typeof performance !== "undefined" ? performance.now() : Date.now() }

function randomSeed() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0]
  return Math.floor(Math.random() * 0x100000000)
}
