// Persistent journal, discoveries, legacy points, and purchased upgrades.
import { TUNING } from "@/data/tuning.js"

export const SAVE_KEY = "reincarnation-save-v1"

export function emptySave() {
  return {
    known: [], bestScore: 0, lives: 0, legacyPoints: 0,
    discoveries: [], endings: [], unlocks: [], purchases: [], reports: [],
  }
}

export function loadSave(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY)
    if (!raw) return emptySave()
    const data = JSON.parse(raw)
    if (!Array.isArray(data?.known) || !Number.isFinite(data.bestScore) || !Number.isFinite(data.lives)) return emptySave()
    return {
      ...emptySave(), ...data,
      known: data.known,
      discoveries: Array.isArray(data.discoveries) ? data.discoveries : data.known,
      endings: Array.isArray(data.endings) ? data.endings : [],
      unlocks: Array.isArray(data.unlocks) ? data.unlocks : [],
      purchases: Array.isArray(data.purchases) ? data.purchases : [],
      reports: Array.isArray(data.reports) ? data.reports : [],
      legacyPoints: Number.isFinite(data.legacyPoints) ? data.legacyPoints : 0,
    }
  } catch { return emptySave() }
}

export function writeSave(storage, save) {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(save)) } catch { /* Storage is optional. */ }
}

export function isKnown(save, id) { return save.known.includes(id) }

export function remember(save, id) {
  if (isKnown(save, id)) return { save, isNew: false }
  return { save: { ...save, known: [...save.known, id], discoveries: [...new Set([...(save.discoveries ?? save.known), id])] }, isNew: true }
}

export function recordEnding(save, ending) {
  if (save.endings.includes(ending)) return { save, isNew: false }
  return { save: { ...save, endings: [...save.endings, ending] }, isNew: true }
}

export function journalProgress(save, totalDiscoveries, totalEndings) {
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
  if (!item || save.purchases.includes(itemId) || save.legacyPoints < item.cost) return { save, purchased: false }
  return {
    save: {
      ...save,
      legacyPoints: save.legacyPoints - item.cost,
      purchases: [...save.purchases, itemId],
      unlocks: [...new Set([...save.unlocks, ...(item.choices ?? [])])],
    },
    purchased: true,
  }
}
