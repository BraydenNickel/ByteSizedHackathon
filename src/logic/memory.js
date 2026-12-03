// What survives death: the ids of every card/event you've experienced,
// plus best score and number of lives lived. Persisted to localStorage.

export const SAVE_KEY = "reincarnation-save-v1"

export function emptySave() {
  return { known: [], bestScore: 0, lives: 0 }
}

export function loadSave(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY)
    if (!raw) return emptySave()
    const data = JSON.parse(raw)
    const valid =
      Array.isArray(data?.known) &&
      Number.isFinite(data.bestScore) &&
      Number.isFinite(data.lives)
    return valid ? { known: data.known, bestScore: data.bestScore, lives: data.lives } : emptySave()
  } catch {
    return emptySave()
  }
}

export function writeSave(storage, save) {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    // Private mode / quota: the game still works, it just won't remember.
  }
}

export function isKnown(save, id) {
  return save.known.includes(id)
}

export function remember(save, id) {
  if (isKnown(save, id)) return { save, isNew: false }
  return { save: { ...save, known: [...save.known, id] }, isNew: true }
}
