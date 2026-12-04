// Persistent journal, discoveries, legacy points, and purchased upgrades.
import { TUNING } from "@/data/tuning.js"
import { log } from "@/logic/logger.js"

export const SAVE_KEY = "reincarnation-save-v1"
export const SAVE_VERSION = 2

export function emptySave() {
  return {
    version: SAVE_VERSION,
    known: [], bestScore: 0, lives: 0, legacyPoints: 0,
    discoveries: [], endings: [], unlocks: [], purchases: [], reports: [],
  }
}

export function loadSave(storage) {
  let raw
  try {
    raw = storage?.getItem(SAVE_KEY)
    log("info", "saveLoad", "Persistent save read", { key: SAVE_KEY, version: SAVE_VERSION, found: Boolean(raw) })
    if (!raw) {
      log("info", "saveLoad", "Missing save; using fresh defaults", { fallback: "emptySave" })
      return emptySave()
    }
    const data = JSON.parse(raw)
    if (!Array.isArray(data?.known) || !Number.isFinite(data.bestScore) || !Number.isFinite(data.lives)) {
      log("warn", "saveLoad", "Corrupt save shape; using fresh defaults", { fallback: "emptySave" })
      return emptySave()
    }
    if (data.version !== SAVE_VERSION) log("info", "saveLoad", "Migrating save data", { fromVersion: data.version ?? 1, toVersion: SAVE_VERSION })
    const save = {
      ...emptySave(), ...data, version: SAVE_VERSION,
      known: data.known,
      discoveries: Array.isArray(data.discoveries) ? data.discoveries : data.known,
      endings: Array.isArray(data.endings) ? data.endings : [],
      unlocks: Array.isArray(data.unlocks) ? data.unlocks : [],
      purchases: Array.isArray(data.purchases) ? data.purchases : [],
      reports: Array.isArray(data.reports) ? data.reports : [],
      legacyPoints: Number.isFinite(data.legacyPoints) ? data.legacyPoints : 0,
    }
    log("info", "saveLoad", "Save loaded", { version: save.version, lives: save.lives, discoveries: save.discoveries.length, endings: save.endings.length })
    return save
  } catch (error) {
    log("error", "saveLoad", "Unable to read save; using fresh defaults", { key: SAVE_KEY, fallback: "emptySave", error: error?.message ?? String(error) })
    return emptySave()
  }
}

export function writeSave(storage, save) {
  try {
    const versioned = { ...save, version: SAVE_VERSION }
    storage?.setItem(SAVE_KEY, JSON.stringify(versioned))
    log("debug", "saveLoad", "Save written", { key: SAVE_KEY, version: SAVE_VERSION, lives: save.lives, discoveries: save.discoveries?.length ?? save.known?.length ?? 0, endings: save.endings?.length ?? 0, legacyPoints: save.legacyPoints ?? 0 })
  } catch (error) { log("warn", "saveLoad", "Save write failed", { key: SAVE_KEY, error: error?.message ?? String(error) }) }
}

export function clearSave(storage) {
  try {
    if (typeof storage?.removeItem === "function") storage.removeItem(SAVE_KEY)
    else storage?.setItem(SAVE_KEY, JSON.stringify(emptySave()))
    log("info", "saveLoad", "Persistent save cleared", { key: SAVE_KEY })
  } catch (error) {
    log("warn", "saveLoad", "Save clear failed", { key: SAVE_KEY, error: error?.message ?? String(error) })
  }
}

export function isKnown(save, id) { return save.known.includes(id) }

export function remember(save, id) {
  if (isKnown(save, id)) return { save, isNew: false }
  return { save: { ...save, known: [...save.known, id], discoveries: [...new Set([...(save.discoveries ?? save.known), id])] }, isNew: true }
}

export function recordEnding(save, ending) {
  if (save.endings.includes(ending)) return { save, isNew: false }
  const next = { ...save, endings: [...save.endings, ending] }
  log("info", "journal", "New ending recorded", { ending })
  return { save: next, isNew: true }
}

export function journalProgress(save, totalDiscoveries, totalEndings) {
  if (totalDiscoveries == null || totalEndings == null) return null
  const total = totalDiscoveries + totalEndings
  const seen = new Set([...(save.discoveries ?? save.known), ...(save.endings ?? [])]).size
  return total ? Math.floor((seen / total) * 100) : 100
}

export function calculateLegacyReport(life, { newDiscoveries = 0, newEnding = false, completion = 0 } = {}) {
  const agePoints = Math.floor(life.age / TUNING.legacy.agePointEvery)
  const statPoints = Math.floor((Math.max(0, life.health) + Math.max(0, life.happiness) + Math.max(0, life.skill * 5)) / TUNING.legacy.statPointEvery)
  const discoveryPoints = newDiscoveries * TUNING.legacy.discoveryPoints
  const endingPoints = newEnding ? TUNING.legacy.endingPoints : 0
  const ambitionPoints = (life.completedAmbitions?.length ?? 0) * TUNING.legacy.endingPoints
  const completionPoints = completion >= 100 ? TUNING.legacy.completionBonus : 0
  return { agePoints, statPoints, discoveryPoints, endingPoints, ambitionPoints, completionPoints,
    total: agePoints + statPoints + discoveryPoints + endingPoints + ambitionPoints + completionPoints }
}

export function spendLegacy(save, itemId) {
  const item = TUNING.legacy.shop.find((option) => option.id === itemId)
  if (!item || save.purchases.includes(itemId) || save.legacyPoints < item.cost) {
    log("warn", "legacy", "Legacy spend rejected", { itemId, knownItem: Boolean(item), alreadyPurchased: save.purchases.includes(itemId), available: save.legacyPoints, cost: item?.cost ?? null })
    return { save, purchased: false }
  }
  const next = {
      ...save,
      legacyPoints: save.legacyPoints - item.cost,
      purchases: [...save.purchases, itemId],
      unlocks: [...new Set([...save.unlocks, ...(item.choices ?? [])])],
  }
  log("info", "legacy", "Legacy spent", { itemId, name: item.name, cost: item.cost, before: save.legacyPoints, after: next.legacyPoints, unlockedChoices: item.choices ?? [] })
  return { save: next, purchased: true }
}
