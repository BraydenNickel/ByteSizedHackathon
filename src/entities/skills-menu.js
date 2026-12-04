// Skills & connections menu: a full-screen ASCII overlay during a life.
// Opens and closes on "skillsMenuToggle" (S key from game-flow, or the HUD's
// [ SKILLS (S) ] button); Esc, [ X ] or a click on empty space also close it.
// Two tabs, SKILLS and CONNECTIONS, switched by clicking or Tab / ← →.
// While open it swallows clicks: closing happens on a queued event, so every
// other entity still sees `open` for the click that closes it.
//
// Same monospace character grid as the codex, so frames and columns line up.
import { CARDS } from "@/data/cards.js"
import { CONTACTS, SOCIAL_CARDS } from "@/data/connections.js"
import { SKILLS } from "@/data/skills.js"
import { TUNING } from "@/data/tuning.js"
import { charismaFactor, connectionChance, connectionOdds } from "@/logic/connections.js"
import { skillUnlocks } from "@/logic/skills.js"
import { HEIGHT, WIDTH } from "@/layout.js"

import { asciiBar, MONO, NEON, setHover, STAT_STYLE } from "./draw.js"
import { HUD_SKILLS_BUTTON, inRect } from "./hover.js"

// --- rules adapters (missing life fields read as empty) ------------------------
export const PINK = "#ff7eb6"
export const connectionGoal = () => TUNING.wins.connections // 👥 needed for the Well Connected win
export const lifeSkills = (life) => life?.skills ?? {}
export const lifeContacts = (life) => life?.contacts ?? [] // named people met (flavour)

/** { chance, possible } for a card; possible is false for non-social cards. */
export function cardConnectionOdds(life, cardId) {
  if (!life || !cardId) return { chance: 0, possible: false }
  if (!SOCIAL_CARDS[cardId]) return { chance: 0, possible: false }
  return connectionOdds({ ...life, contacts: lifeContacts(life) }, cardId)
}

export function chanceFor(happiness) {
  return connectionChance(happiness)
}

/** "42%" whether the rules give 0..1 or 0..100; "?%" when unknown. */
export function formatChance(chance) {
  if (chance == null || Number.isNaN(chance)) return "?%"
  return `${Math.round(chance <= 1 ? chance * 100 : chance)}%`
}

export function unlocksFor(life) {
  return skillUnlocks(life, CARDS)
}

/** "Study 3 · Trade 1" (learned skills only, highest first). */
export function skillBreakdown(life) {
  const levels = lifeSkills(life)
  return SKILLS.filter((s) => levels[s.id] > 0)
    .sort((a, b) => levels[b.id] - levels[a.id])
    .map((s) => `${s.name} ${levels[s.id]}`)
    .join(" · ")
}

export const contactName = (id) => CONTACTS.find((c) => c.id === id)?.name ?? id

// --- grid -------------------------------------------------------------------
const CELL_W = 9
const CELL_H = 18
const GRID_COLS = 100
const GRID_ROWS = 32
const X0 = (WIDTH - GRID_COLS * CELL_W) / 2
const Y0 = (HEIGHT - GRID_ROWS * CELL_H) / 2
const cellRect = (col, row, cols, rows) => [X0 + col * CELL_W, Y0 + row * CELL_H, cols * CELL_W, rows * CELL_H]

export const TABS = ["skills", "connections"]
const TAB_LABELS = ["[ SKILLS ]", "[ CONNECTIONS ]"]
const TAB_COLS = [4, 16]
export const TAB_RECTS = TAB_LABELS.map((label, i) => cellRect(TAB_COLS[i], 2, label.length, 1))
const CLOSE_LABEL = "[ X ]"
const CLOSE_COL = GRID_COLS - CLOSE_LABEL.length - 3
export const CLOSE_RECT = cellRect(CLOSE_COL, 0, CLOSE_LABEL.length, 1)

const SKILL_ROW0 = 6
const UNLOCK_ROW0 = 15
const UNLOCK_ROWS = 12
const UNLOCK_COLS = [4, 51]
const UNLOCK_W = 44
const CONTACT_ROW0 = 9
const CONTACT_SLOTS = 9 // per column, two rows each
const CONTACT_COLS = [4, 51]
const CONTACT_W = 44
const FRAME = NEON.cyan
const FAINT = "#3b3550"
const SKL = STAT_STYLE.skill.color

const skillRowRect = (i) => cellRect(3, SKILL_ROW0 + i, GRID_COLS - 6, 1)
function contactSlot(i) {
  const col = CONTACT_COLS[Math.floor(i / CONTACT_SLOTS)]
  return col === undefined ? null : { col, row: CONTACT_ROW0 + (i % CONTACT_SLOTS) * 2 }
}

/** What the pointer is over: "close" | "tab:N" | "skill:N" | "contact:N" | null. */
export function menuTarget(tab, position, contactCount = 0) {
  if (!position) return null
  if (inRect(CLOSE_RECT, position)) return "close"
  const t = TAB_RECTS.findIndex((rect) => inRect(rect, position))
  if (t >= 0) return `tab:${t}`
  if (tab === 0) {
    const s = SKILLS.findIndex((_, i) => inRect(skillRowRect(i), position))
    return s >= 0 ? `skill:${s}` : null
  }
  for (let i = 0; i < contactCount; i++) {
    const slot = contactSlot(i)
    if (slot && inRect(cellRect(slot.col - 1, slot.row, CONTACT_W + 2, 2), position)) return `contact:${i}`
  }
  return null
}

const clickable = (target) => target === "close" || target?.startsWith("tab:")

export const SkillsMenu = {
  skillsMenuToggle(entity, _, api) {
    if (entity.open) {
      entity.open = false
      return
    }
    if (api.getEntity("game").state !== "life") return
    entity.open = true
    entity.time = 0
  },

  skillsMenuClose(entity) {
    entity.open = false
  },

  mouseClick(entity, position, api) {
    const game = api.getEntity("game")
    if (game.state !== "life") return
    if (!entity.open) {
      if (inRect(HUD_SKILLS_BUTTON, position)) api.notify("skillsMenuToggle")
      return
    }
    const target = menuTarget(entity.tab, position, lifeContacts(game.life).length)
    if (target?.startsWith("tab:")) entity.tab = Number(target.slice(4))
    else if (target === null || target === "close") api.notify("skillsMenuClose") // queued: this click stays swallowed
  },

  keyboardKeyDown(entity, code) {
    if (!entity.open) return
    if (code === "Escape") entity.open = false
    if (code === "Tab" || code === "ArrowRight") entity.tab = (entity.tab + 1) % TABS.length
    if (code === "ArrowLeft") entity.tab = (entity.tab + TABS.length - 1) % TABS.length
  },

  mouseMove(entity, position) {
    entity.pointer = position
  },

  update(entity, dt, api) {
    entity.time += dt
    const game = api.getEntity("game")
    if (game.state !== "life") entity.open = false
    const hover = entity.open ? menuTarget(entity.tab, entity.pointer, lifeContacts(game.life).length) : null
    if (hover === entity.hover) return
    entity.hover = hover
    setHover("skills", clickable(hover))
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (!entity.open || game.state !== "life" || !game.life) return
    renderMenu(ctx, entity, game)
  },
}

// --- drawing ------------------------------------------------------------------
function put(ctx, col, row, value, color) {
  ctx.fillStyle = color
  ctx.fillText(value, X0 + col * CELL_W, Y0 + row * CELL_H)
}

let fontSize = 0
function begin(ctx) {
  ctx.save()
  if (!fontSize) {
    ctx.font = `20px ${MONO}`
    const advance = ctx.measureText("M".repeat(10)).width / 10
    fontSize = advance > 0 ? Math.min(18, (20 * CELL_W) / advance) : 15
  }
  ctx.font = `${fontSize}px ${MONO}`
  ctx.textAlign = "left"
  ctx.textBaseline = "top"
}

const fit = (value, width) => (value.length > width ? `${value.slice(0, width - 1)}…` : value)

function box(ctx, col, row, cols, rows, color) {
  const edge = `+${"-".repeat(cols - 2)}+`
  put(ctx, col, row, edge, color)
  put(ctx, col, row + rows - 1, edge, color)
  for (let r = row + 1; r < row + rows - 1; r++) {
    put(ctx, col, r, "|", color)
    put(ctx, col + cols - 1, r, "|", color)
  }
}

function glow(ctx, col, row, value, color, blur = 12) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = blur
  put(ctx, col, row, value, color)
  ctx.restore()
}

const rule = (ctx, row, color) => put(ctx, 0, row, `+${"-".repeat(GRID_COLS - 2)}+`, color)
const centered = (ctx, row, value, color) => put(ctx, Math.floor((GRID_COLS - value.length) / 2), row, value, color)

function cutOut(ctx, rect) {
  ctx.fillStyle = "rgba(4,4,10,1)"
  ctx.fillRect(rect[0], rect[1], rect[2], rect[3])
}

function highlight(ctx, col, row, cols, rows, color = "rgba(92,225,230,0.08)") {
  ctx.fillStyle = color
  ctx.fillRect(X0 + col * CELL_W, Y0 + row * CELL_H, cols * CELL_W, rows * CELL_H)
}

function renderMenu(ctx, entity, game) {
  const { life } = game
  begin(ctx)
  ctx.globalAlpha = Math.min(entity.time / 0.15, 1)
  ctx.fillStyle = "rgba(4,4,10,0.96)"
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  box(ctx, 0, 0, GRID_COLS, GRID_ROWS, FRAME)
  const title = "[ ✦ S K I L L S  &  F R I E N D S ✦ ]"
  cutOut(ctx, cellRect(3, 0, title.length, 1))
  glow(ctx, 3, 0, title, SKL)
  cutOut(ctx, CLOSE_RECT)
  if (entity.hover === "close") glow(ctx, CLOSE_COL, 0, CLOSE_LABEL, NEON.red)
  else put(ctx, CLOSE_COL, 0, CLOSE_LABEL, NEON.dim)

  TAB_LABELS.forEach((label, i) => {
    const active = entity.tab === i
    const hot = entity.hover === `tab:${i}`
    const color = i === 0 ? SKL : PINK
    if (active) highlight(ctx, TAB_COLS[i], 2, label.length, 1, i === 0 ? "rgba(138,180,255,0.18)" : "rgba(255,126,182,0.18)")
    if (active || hot) glow(ctx, TAB_COLS[i], 2, label, hot ? NEON.ink : color, hot ? 14 : 8)
    else put(ctx, TAB_COLS[i], 2, label, NEON.dim)
  })
  const count = lifeContacts(life).length
  put(ctx, GRID_COLS - 30, 2, `SKL ${life.skill}`, SKL)
  put(ctx, GRID_COLS - 20, 2, `♥ ${count}/${connectionGoal()}`, PINK)
  rule(ctx, 3, FRAME)

  const footer = entity.tab === 0 ? renderSkillsTab(ctx, entity, life, new Set(game.save?.known ?? [])) : renderConnectionsTab(ctx, entity, life)
  rule(ctx, GRID_ROWS - 3, FRAME)
  centered(ctx, GRID_ROWS - 2, fit(footer ?? "[ TAB / ←→ ] switch tab    [ S ] [ ESC ] or [ X ] to close", GRID_COLS - 4), footer ? NEON.ink : NEON.dim)
  ctx.restore()
}

// Returns the footer line for the hovered row (or null for the default hint).
function renderSkillsTab(ctx, entity, life, knownIds) {
  const levels = lifeSkills(life)
  const top = Math.max(5, ...SKILLS.map((s) => levels[s.id] ?? 0))
  glow(ctx, 4, 4, `SKL ${life.skill} total`, SKL, 8)
  put(ctx, 22, 4, "named skills always add up to your SKL", NEON.dim)

  let footer = null
  SKILLS.forEach((skill, i) => {
    const row = SKILL_ROW0 + i
    const level = levels[skill.id] ?? 0
    const hot = entity.hover === `skill:${i}`
    if (hot) {
      highlight(ctx, 3, row, GRID_COLS - 6, 1)
      footer = level > 0 ? `${skill.name} (level ${level}): ${skill.blurb}` : `${skill.name}: not learned yet. ${skill.blurb}`
    }
    if (level > 0) {
      put(ctx, 4, row, ">", SKL)
      put(ctx, 6, row, skill.name, hot ? NEON.ink : SKL)
      put(ctx, 20, row, asciiBar(level, top, 10), SKL)
      put(ctx, 33, row, `Lv ${level}`, NEON.ink)
      put(ctx, 40, row, fit(skill.blurb, GRID_COLS - 44), NEON.dim)
    } else {
      put(ctx, 6, row, skill.name, hot ? NEON.dim : FAINT)
      put(ctx, 20, row, asciiBar(0, top, 10, { empty: " " }), FAINT)
      put(ctx, 33, row, "not learned", hot ? NEON.dim : FAINT)
    }
  })

  // UNLOCKS: which cards your total SKL opens up
  const unlocks = unlocksFor(life)
  put(ctx, 1, UNLOCK_ROW0 - 2, `${"-".repeat(2)}[ UNLOCKS ]${"-".repeat(GRID_COLS - 15)}`, FAINT)
  glow(ctx, 3, UNLOCK_ROW0 - 2, "[ UNLOCKS ]", SKL, 6)
  put(ctx, 16, UNLOCK_ROW0 - 2, " cards that need skill -- learn more to open them ", NEON.dim)
  const max = UNLOCK_ROWS * UNLOCK_COLS.length
  unlocks.slice(0, max).forEach(({ card, minSkill, unlocked }, i) => {
    const col = UNLOCK_COLS[Math.floor(i / UNLOCK_ROWS)]
    const row = UNLOCK_ROW0 + (i % UNLOCK_ROWS)
    const known = knownIds.has(card.id) // names show so skills are clear; effects stay a mystery (magenta = not tried yet)
    const name = known ? card.name : `${card.name} ?`
    if (unlocked) {
      put(ctx, col, row, "✓", NEON.green)
      put(ctx, col + 3, row, fit(name, UNLOCK_W - 12), known ? NEON.ink : NEON.magenta)
      put(ctx, col + UNLOCK_W - 7, row, `SKL ${minSkill}`, SKL)
    } else {
      put(ctx, col, row, "🔒", NEON.dim)
      put(ctx, col + 3, row, fit(name, UNLOCK_W - 12), NEON.dim)
      put(ctx, col + UNLOCK_W - 7, row, `SKL ${minSkill}`, NEON.red)
    }
  })
  if (!unlocks.length) put(ctx, 4, UNLOCK_ROW0, "No skill-gated cards.", NEON.dim)
  if (unlocks.length > max) put(ctx, UNLOCK_COLS[1], UNLOCK_ROW0 + UNLOCK_ROWS, `+${unlocks.length - max} more`, NEON.dim)
  return footer
}

function renderConnectionsTab(ctx, entity, life) {
  const goal = connectionGoal()
  const count = life.connections ?? 0
  const met = lifeContacts(life)
  const happiness = life.happiness
  const factor = charismaFactor(happiness).toFixed(2).replace(/0$/, "")
  glow(ctx, 4, 4, `CON ${count}/${goal} connections`, PINK, 10)
  put(ctx, 30, 4, asciiBar(count, goal, 24), PINK)
  glow(ctx, 58, 4, `Well Connected win at ${goal}`, NEON.amber, 6)
  put(ctx, 4, 5, `Charisma ${happiness} → ×${factor} gains`, STAT_STYLE.happiness.color)
  put(ctx, 34, 5, "-- every CON gain from cards, events and friends-of-friends", NEON.dim)
  put(ctx, 4, 6, `${formatChance(chanceFor(happiness))} chance to meet someone new on a social (♥) card -- people met:`, NEON.ink)
  put(ctx, 1, 7, "-".repeat(GRID_COLS - 2), FAINT)

  if (!met.length) {
    centered(ctx, 12, "No one yet.", NEON.dim)
    centered(ctx, 14, "Cards tagged ♥ can introduce you to someone by name.", NEON.dim)
    return null
  }

  let footer = null
  met.forEach(({ id, age }, i) => {
    const slot = contactSlot(i)
    if (!slot) return
    const contact = CONTACTS.find((c) => c.id === id) ?? { name: id, blurb: "" }
    const hot = entity.hover === `contact:${i}`
    if (hot) {
      highlight(ctx, slot.col - 1, slot.row, CONTACT_W + 2, 2, "rgba(255,126,182,0.1)")
      footer = `${contact.name}, met at age ${age}: ${contact.blurb}`
    }
    const when = `met at age ${age}`
    put(ctx, slot.col, slot.row, "♥", PINK)
    put(ctx, slot.col + 2, slot.row, fit(contact.name, CONTACT_W - when.length - 3), hot ? NEON.ink : PINK)
    put(ctx, slot.col + CONTACT_W - when.length, slot.row, when, NEON.dim)
    put(ctx, slot.col + 2, slot.row + 1, fit(contact.blurb, CONTACT_W - 2), NEON.dim)
  })
  return footer
}

export function createSkillsMenu() {
  return {
    type: "SkillsMenu",
    position: [0, 0, HEIGHT],
    open: false,
    tab: 0,
    time: 0,
    pointer: null,
    hover: null,
    layer: 11,
  }
}

// Used by other entities to ignore input while the menu covers the screen.
export const skillsMenuOpen = (api) => Boolean(api.getEntity("skills")?.open)
