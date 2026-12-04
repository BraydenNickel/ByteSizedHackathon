// Pure hit-tests and layout for hoverable / clickable UI.
// Rects are screen-space (y-down) [x, y, w, h]; pointer positions arrive as world
// [x, 0, z] (y-up, z = 0 at the bottom of the canvas).
import { CARDS_BY_ID } from "@/data/cards.js"
import { TUNING } from "@/data/tuning.js"
import { HEIGHT, WIDTH } from "@/layout.js"
import { getChoiceFilterReasons } from "@/logic/life.js"

/** True when the world-space pointer `position` is inside the screen-space rect. */
export function inRect([x, y, w, h], position) {
  if (!position) return false
  const [px, , pz] = position
  const sy = HEIGHT - pz
  return px >= x && px <= x + w && sy >= y && sy <= y + h
}

// Pause menu layout, shared by the UI renderer and game input routing.
export const MENU_BUTTON = [WIDTH - 104, 62, 92, 28]
export const MENU_BOX = [WIDTH / 2 - 220, HEIGHT / 2 - 112, 440, 224]
export const MENU_RESTART = [WIDTH / 2 - 190, HEIGHT / 2 - 52, 380, 36]
export const MENU_RESET = [WIDTH / 2 - 190, HEIGHT / 2 - 8, 380, 36]
export const MENU_CONFIRM = [WIDTH / 2 - 190, HEIGHT / 2 + 42, 184, 36]
export const MENU_CANCEL = [WIDTH / 2 + 6, HEIGHT / 2 + 42, 184, 36]

// --- Legacy shop (title screen) ----------------------------------------------
// Six items in a 3×2 grid inside the legacy box; keys 1–6 map to the same order.
export const SHOP_BOX = [WIDTH / 2 - 340, 316, 680, 112]
export const SHOP_COLS = 3
export const SHOP_CELL_W = 216
export const SHOP_CELL_H = 20
export const SHOP_ROW_Y = 357
export const SHOP_ROW_GAP = 4
export const SHOP_INFO_Y = 409 // centre of the one-line description under the grid

export function shopItemRect(index) {
  const col = index % SHOP_COLS
  const row = Math.floor(index / SHOP_COLS)
  const left = WIDTH / 2 - (SHOP_COLS * SHOP_CELL_W) / 2
  return [left + col * SHOP_CELL_W, SHOP_ROW_Y + row * (SHOP_CELL_H + SHOP_ROW_GAP), SHOP_CELL_W, SHOP_CELL_H]
}

/** Index of the shop item under the pointer, or -1. The shop only shows after the first life. */
export function shopItemAt(position, save) {
  if (!position || !(save?.lives > 0)) return -1
  return TUNING.legacy.shop.findIndex((_, i) => inRect(shopItemRect(i), position))
}

const STAT_LABEL = { health: "HP", happiness: "CHA", money: "$", skill: "SKL" }

/** What an item does, in a few words: "Start each life +8 HP" / "Unlocks: Take a Slow Train Trip, ...". */
export function shopItemEffect(item) {
  if (item.effects) {
    const parts = Object.entries(item.effects).map(([stat, n]) => `${n > 0 ? "+" : ""}${n} ${STAT_LABEL[stat] ?? stat}`)
    return `Start each life ${parts.join(" ")}`
  }
  const names = (item.choices ?? []).map((id) => CARDS_BY_ID[id]?.name ?? id)
  return `Unlocks: ${names.join(", ")}`
}

/** { owned, affordable, status } for the shop description line. */
export function shopItemStatus(item, save) {
  const owned = save.purchases.includes(item.id)
  const affordable = !owned && save.legacyPoints >= item.cost
  const status = owned ? "OWNED" : affordable ? "CLICK TO BUY" : `NEED ${item.cost - save.legacyPoints} MORE`
  return { owned, affordable, status }
}

// --- HUD hot spots -------------------------------------------------------------
// The connections counter next to the CHA bar, and the [ SKILLS (S) ] button
// under the SKL number (that column has no bar).
export const HUD_CONNECTIONS = [438, 24, 50, 24]
export const HUD_SKILLS_BUTTON = [662, 26, 108, 20]

// --- Toasts ------------------------------------------------------------------
// Mirrors the Toasts render: rows 32px apart under the entity's origin, boxes
// at least 320px wide. Width is estimated from the line length (no ctx in update).
const TOAST_CHAR_W = 9

export function toastIndexAt(position, items, [ox, oy]) {
  if (!position) return -1
  return items.findIndex((item, i) => {
    const chars = item.text.length + 2
    const w = Math.min(Math.max(chars * TOAST_CHAR_W + 40, 320), WIDTH - 40)
    return inRect([ox - w / 2, oy + 6 + i * 32, w, 24], position)
  })
}

// --- Card skill requirements ---------------------------------------------------
/**
 * A card's skill gate, or null when it has none:
 * { tag: "REQ SKL 2", met, lock: "NEEDS SKL 2", explain: "Needs Skill 2 — you have 3" }.
 * `met` uses the same rule as picking (getChoiceFilterReasons, ignoring age band).
 */
export function skillGate(card, life) {
  const { minSkill, maxSkill } = card?.requires ?? {}
  if (minSkill == null && maxSkill == null) return null
  const met = !getChoiceFilterReasons(card, life, null, false).some((reason) => reason.type === "skill")
  const have = life.skill
  if (minSkill != null && maxSkill != null) {
    return { tag: `REQ SKL ${minSkill}-${maxSkill}`, met, lock: `NEEDS SKL ${minSkill}-${maxSkill}`, explain: `Needs Skill ${minSkill}-${maxSkill} — you have ${have}` }
  }
  if (minSkill != null) return { tag: `REQ SKL ${minSkill}`, met, lock: `NEEDS SKL ${minSkill}`, explain: `Needs Skill ${minSkill} — you have ${have}` }
  return { tag: `SKL MAX ${maxSkill}`, met, lock: `SKL MAX ${maxSkill}`, explain: `Only up to Skill ${maxSkill} — you have ${have}` }
}
