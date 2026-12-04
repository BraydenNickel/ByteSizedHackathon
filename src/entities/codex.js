// Memory codex: a full-screen ASCII list of every card, event and ending, on the title screen.
// Open with C or the [ MEMORIES ] button; ←/→ or the < > boxes turn pages; clicking
// an entry shows its details; Esc, [ X ] or a click on empty space closes. Game-flow routes title clicks here while it is open,
// so the click that closes the codex never also starts a life.
//
// Everything is drawn on a monospace character grid (CELL_W × CELL_H), so the
// frames and columns line up like a terminal.
import { AGE_BANDS, CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { codexPages, codexTotals, turnPage } from "@/logic/codex.js"
import { HEIGHT, PLACE_COLORS, WIDTH } from "@/layout.js"

import { asciiBar, formatEffects, MONO, NEON, setHover } from "./draw.js"

const CELL_W = 9
const CELL_H = 18
const GRID_COLS = 100
const GRID_ROWS = 32
const X0 = (WIDTH - GRID_COLS * CELL_W) / 2
const Y0 = (HEIGHT - GRID_ROWS * CELL_H) / 2
const ENTRY_W = 43
const ENTRY_COLS = [5, 51]
const ENTRY_ROW0 = 5
const ENTRY_ROWS = 8 // per column
const PER_PAGE = ENTRY_ROWS * ENTRY_COLS.length

const BUTTON_LABEL = "[ ✦ MEMORIES (C) ]"
const BUTTON_COL = GRID_COLS - BUTTON_LABEL.length - 1
const BUTTON_ROW = GRID_ROWS - 2

const cellRect = (col, row, cols, rows) => [X0 + col * CELL_W, Y0 + row * CELL_H, cols * CELL_W, rows * CELL_H]

// Screen-space (y-down) rectangles: [x, y, w, h].
export const CODEX_BUTTON = cellRect(BUTTON_COL, BUTTON_ROW, BUTTON_LABEL.length, 1)
const CLOSE_LABEL = "[ X ]"
const CLOSE_COL = GRID_COLS - CLOSE_LABEL.length - 3
const CLOSE = cellRect(CLOSE_COL, 0, CLOSE_LABEL.length, 1)
const PREV = cellRect(1, 15, 3, 3)
const NEXT = cellRect(GRID_COLS - 4, 15, 3, 3)

const KIND_COLOR = { event: NEON.cyan, ending: NEON.amber }
const FRAME = NEON.cyan
const FAINT = "#3b3550"

const pagesFor = (save) => codexPages(save, { cards: CARDS, events: EVENTS, bands: AGE_BANDS, perPage: PER_PAGE })

// Where entry i of a page sits on the grid: its first text row and column.
function entrySlot(i) {
  const col = ENTRY_COLS[Math.floor(i / ENTRY_ROWS)]
  return col === undefined ? null : { col, row: ENTRY_ROW0 + 1 + (i % ENTRY_ROWS) * 3 }
}

// The entry's hover area: its two rows plus the gap above, so the areas tile.
function entryRect({ col, row }) {
  return cellRect(col - 1, row - 1, ENTRY_W + 2, 3)
}

// What the pointer is over: "button" | "close" | "prev" | "next" | entry index | null.
export function hoverTarget(open, position, entryCount) {
  if (!open) return hits(CODEX_BUTTON, position) ? "button" : null
  if (hits(CLOSE, position)) return "close"
  if (hits(PREV, position)) return "prev"
  if (hits(NEXT, position)) return "next"
  for (let i = 0; i < entryCount; i++) {
    const slot = entrySlot(i)
    if (slot && hits(entryRect(slot), position)) return i
  }
  return null
}


function setOpen(entity, open) {
  entity.open = open
  entity.selected = null
}

function turnTo(entity, page) {
  entity.page = page
  entity.selected = null
}

// World position (y-up) → is it inside a screen rect?
export function hits([x, y, w, h], [px, , pz]) {
  const sy = HEIGHT - pz
  return px >= x && px <= x + w && sy >= y && sy <= y + h
}

export const Codex = {
  codexOpen(entity) {
    setOpen(entity, true)
    entity.time = 0
  },

  codexClose(entity) {
    setOpen(entity, false)
  },

  // Sent by game-flow for title-screen clicks while the codex is open.
  codexClick(entity, position, api) {
    const count = pagesFor(api.getEntity("game").save).length
    const page = pagesFor(api.getEntity("game").save)[entity.page]
    const target = hoverTarget(true, position, page?.entries.length ?? 0)
    if (target === "prev") turnTo(entity, turnPage(entity.page, -1, count))
    else if (target === "next") turnTo(entity, turnPage(entity.page, 1, count))
    else if (typeof target === "number") entity.selected = target // shows its details; taps have no hover
    else setOpen(entity, false) // [ X ] or empty space
  },

  keyboardKeyDown(entity, code, api) {
    const game = api.getEntity("game")
    if (game.state !== "title") return
    if (!entity.open) {
      if (code === "KeyC") api.notify("codexOpen")
      return
    }
    const count = pagesFor(game.save).length
    if (code === "Escape" || code === "KeyC") setOpen(entity, false)
    if (code === "ArrowLeft") turnTo(entity, turnPage(entity.page, -1, count))
    if (code === "ArrowRight") turnTo(entity, turnPage(entity.page, 1, count))
  },

  mouseMove(entity, position) {
    entity.pointer = position
  },

  // Hover is recomputed every frame from the last pointer position, so it is also
  // right straight after the codex opens, closes or turns a page under a still mouse.
  update(entity, dt, api) {
    entity.time += dt
    const game = api.getEntity("game")
    if (game.state !== "title") entity.open = false
    const page = entity.open ? pagesFor(game.save)[entity.page] : null
    const hover = game.state === "title" && entity.pointer
      ? hoverTarget(entity.open, entity.pointer, page?.entries.length ?? 0)
      : null
    if (hover === entity.hover) return
    entity.hover = hover
    setHover("codex", hover !== null) // every target is clickable
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state !== "title") return
    if (!entity.open) {
      renderButton(ctx, entity)
      return
    }
    renderCodex(ctx, entity, pagesFor(game.save))
  },
}

// --- character grid ---------------------------------------------------------
function put(ctx, col, row, value, color) {
  ctx.fillStyle = color
  ctx.fillText(value, X0 + col * CELL_W, Y0 + row * CELL_H)
}

// Size the font so one glyph advances exactly CELL_W, whatever mono font loaded,
// so frames, columns and the click rectangles all stay on the same grid.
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

function fit(value, width) {
  return value.length > width ? `${value.slice(0, width - 1)}…` : value
}

function box(ctx, col, row, cols, rows, color) {
  const edge = `+${"-".repeat(cols - 2)}+`
  put(ctx, col, row, edge, color)
  put(ctx, col, row + rows - 1, edge, color)
  for (let r = row + 1; r < row + rows - 1; r++) {
    put(ctx, col, r, "|", color)
    put(ctx, col + cols - 1, r, "|", color)
  }
}

function glow(ctx, col, row, value, color) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  put(ctx, col, row, value, color)
  ctx.restore()
}

// The cards' own labels ("+260 $", "+6% $", "+3 CON"), so the codex always
// matches them, including new stats and suffixes. Non-numeric values are flags.
export function effectsText(effects = {}) {
  const numeric = Object.fromEntries(Object.entries(effects).filter(([, n]) => typeof n === "number"))
  return formatEffects(numeric).join("  ")
}

function rule(ctx, row, color) {
  put(ctx, 0, row, `+${"-".repeat(GRID_COLS - 2)}+`, color)
}

function centered(ctx, row, value, color) {
  put(ctx, Math.floor((GRID_COLS - value.length) / 2), row, value, color)
}

// --- screens ----------------------------------------------------------------
function renderButton(ctx, entity) {
  begin(ctx)
  const hovered = entity.hover === "button"
  if (hovered) {
    glow(ctx, BUTTON_COL, BUTTON_ROW, BUTTON_LABEL, NEON.ink)
    if (Math.sin(entity.time * 8) > -0.3) put(ctx, BUTTON_COL - 2, BUTTON_ROW, ">", NEON.cyan)
  } else {
    put(ctx, BUTTON_COL, BUTTON_ROW, BUTTON_LABEL, NEON.magenta)
  }
  ctx.restore()
}

function renderCodex(ctx, entity, pages) {
  const index = Math.min(entity.page, pages.length - 1)
  const page = pages[index]
  const totals = codexTotals(pages)

  begin(ctx)
  ctx.globalAlpha = Math.min(entity.time / 0.15, 1)
  ctx.fillStyle = "rgba(4,4,10,0.97)"
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  box(ctx, 0, 0, GRID_COLS, GRID_ROWS, FRAME)
  const title = "[ ✦ M E M O R I E S ✦ ]"
  ctx.fillStyle = "rgba(4,4,10,1)" // gap in the top edge for the title
  ctx.fillRect(X0 + 3 * CELL_W, Y0, title.length * CELL_W, CELL_H)
  glow(ctx, 3, 0, title, NEON.magenta)
  ctx.fillStyle = "rgba(4,4,10,1)" // and for the close button
  ctx.fillRect(CLOSE[0], CLOSE[1], CLOSE[2], CLOSE[3])
  if (entity.hover === "close") glow(ctx, CLOSE_COL, 0, CLOSE_LABEL, NEON.red)
  else put(ctx, CLOSE_COL, 0, CLOSE_LABEL, NEON.dim)
  const bar = asciiBar(totals.known, totals.total, 30)
  centered(ctx, 2, `${bar}  ${totals.known}/${totals.total} remembered`, NEON.dim)
  rule(ctx, 3, FRAME)
  centered(ctx, 4, `${page.title.toUpperCase()}  ·  ${page.known}/${page.entries.length}  ·  page ${index + 1}/${pages.length}`, NEON.ink)

  page.entries.forEach((entry, i) => {
    const slot = entrySlot(i)
    if (!slot) return
    if (entity.hover === i || entity.selected === i) {
      ctx.fillStyle = "rgba(92,225,230,0.07)"
      ctx.fillRect(X0 + slot.col * CELL_W, Y0 + slot.row * CELL_H, ENTRY_W * CELL_W, 2 * CELL_H)
      glowBox(ctx, slot.col - 1, slot.row - 1, ENTRY_W + 2, 4, entry.known ? NEON.cyan : NEON.magenta)
    }
    renderEntry(ctx, entry, slot.col, slot.row)
  })

  renderArrow(ctx, PREV, "<", entity.hover === "prev")
  renderArrow(ctx, NEXT, ">", entity.hover === "next")

  rule(ctx, GRID_ROWS - 3, FRAME)
  const focus = typeof entity.hover === "number" ? entity.hover : entity.selected
  const detail = focus === null ? null : page.entries[focus]
  if (detail) centered(ctx, GRID_ROWS - 2, fit(entryDetail(detail), GRID_COLS - 4), detail.known ? NEON.ink : NEON.magenta)
  else centered(ctx, GRID_ROWS - 2, "[ ←/→ ] turn page    [ ESC ] or [ X ] to close", NEON.dim)
  ctx.restore()
}

function glowBox(ctx, col, row, cols, rows, color) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 10
  box(ctx, col, row, cols, rows, color)
  ctx.restore()
}

function renderArrow(ctx, rect, glyph, hovered) {
  const [col, row] = gridOf(rect)
  if (hovered) {
    ctx.fillStyle = "rgba(92,225,230,0.15)"
    ctx.fillRect(rect[0], rect[1], rect[2], rect[3])
    glowBox(ctx, col, row, 3, 3, NEON.ink)
    glow(ctx, col + 1, row + 1, glyph, NEON.cyan)
  } else {
    box(ctx, col, row, 3, 3, FRAME)
    put(ctx, col + 1, row + 1, glyph, NEON.ink)
  }
}

// Footer line for a hovered entry: the full text the grid had to truncate.
function entryDetail(entry) {
  if (!entry.known) return `??? - ${entry.kind === "card" ? `something at the ${entry.place}` : `an ${entry.kind}`}. Live it to remember.`
  const effects = effectsText(entry.effects)
  return `${entry.name}: ${entry.text}${effects ? `  ${effects}` : ""}`
}

function gridOf([x, y, w, h]) {
  return [(x - X0) / CELL_W, (y - Y0) / CELL_H, w / CELL_W, h / CELL_H]
}

function renderEntry(ctx, entry, col, row) {
  const accent = PLACE_COLORS[entry.place] ?? KIND_COLOR[entry.kind] ?? NEON.magenta
  const tag = (entry.place ?? entry.kind).toUpperCase()

  if (!entry.known) {
    put(ctx, col, row, "[ ]", FAINT)
    put(ctx, col + 4, row, "???", NEON.magenta)
    put(ctx, col + ENTRY_W - tag.length - 2, row, `(${tag})`, FAINT)
    put(ctx, col + 4, row + 1, ". . . not yet lived . . .", FAINT)
    return
  }

  // Row 1: name + place. Row 2: the effects, which can run to ~36 characters
  // ("+8% $  +10,000 $  -14 CHA  -4 CON"). The description lives in the footer
  // on hover / tap, where it has the full width.
  const effects = effectsText(entry.effects)
  put(ctx, col, row, "[", FAINT)
  put(ctx, col + 1, row, "#", accent)
  put(ctx, col + 2, row, "]", FAINT)
  put(ctx, col + 4, row, fit(entry.name, ENTRY_W - tag.length - 7), NEON.ink)
  put(ctx, col + ENTRY_W - tag.length - 2, row, `(${tag})`, FAINT)
  if (effects) put(ctx, col + 4, row + 1, fit(effects, ENTRY_W - 4), NEON.amber)
  else put(ctx, col + 4, row + 1, fit(entry.text, ENTRY_W - 4), NEON.dim)
}

export function createCodex() {
  return {
    type: "Codex",
    position: [0, 0, HEIGHT],
    open: false,
    page: 0,
    time: 0,
    pointer: null,
    hover: null,
    selected: null,
    layer: 11,
  }
}
