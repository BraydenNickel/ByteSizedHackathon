// Memory codex: a full-screen ASCII list of every card, event and ending, on the title screen.
// Open with C or the [ MEMORIES ] button; ←/→ or the < > boxes turn pages; Esc or
// a click elsewhere closes. Game-flow routes title clicks here while it is open,
// so the click that closes the codex never also starts a life.
//
// Everything is drawn on a monospace character grid (CELL_W × CELL_H), so the
// frames and columns line up like a terminal.
import { AGE_BANDS, CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { codexPages, codexTotals, turnPage } from "@/logic/codex.js"
import { HEIGHT, PLACE_COLORS, WIDTH } from "@/layout.js"

// Matches the film-redesign ASCII UI (MONO / NEON in draw.js once that lands).
const MONO = '"Cascadia Mono", Consolas, "Courier New", monospace'
const NEON = { cyan: "#5ce1e6", amber: "#ffd86b", magenta: "#c86bff", ink: "#f4ecff", dim: "#a99fc4" }
const STAT_LABEL = { health: "HP", happiness: "JOY", money: "$", skill: "SKL" }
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

const BUTTON_LABEL = "[ ✦ MEMORIES (C) ]"
const BUTTON_COL = GRID_COLS - BUTTON_LABEL.length - 1
const BUTTON_ROW = GRID_ROWS - 2

const cellRect = (col, row, cols, rows) => [X0 + col * CELL_W, Y0 + row * CELL_H, cols * CELL_W, rows * CELL_H]

// Screen-space (y-down) rectangles: [x, y, w, h].
export const CODEX_BUTTON = cellRect(BUTTON_COL, BUTTON_ROW, BUTTON_LABEL.length, 1)
const PREV = cellRect(1, 15, 3, 3)
const NEXT = cellRect(GRID_COLS - 4, 15, 3, 3)

const KIND_COLOR = { event: NEON.cyan, ending: NEON.amber }
const FRAME = NEON.cyan
const FAINT = "#3b3550"

const pagesFor = (save) => codexPages(save, { cards: CARDS, events: EVENTS, bands: AGE_BANDS })

// World position (y-up) → is it inside a screen rect?
export function hits([x, y, w, h], [px, , pz]) {
  const sy = HEIGHT - pz
  return px >= x && px <= x + w && sy >= y && sy <= y + h
}

export const Codex = {
  codexOpen(entity) {
    entity.open = true
    entity.time = 0
  },

  codexClose(entity) {
    entity.open = false
  },

  // Sent by game-flow for title-screen clicks while the codex is open.
  codexClick(entity, position, api) {
    const count = pagesFor(api.getEntity("game").save).length
    if (hits(PREV, position)) entity.page = turnPage(entity.page, -1, count)
    else if (hits(NEXT, position)) entity.page = turnPage(entity.page, 1, count)
    else entity.open = false
  },

  keyboardKeyDown(entity, code, api) {
    const game = api.getEntity("game")
    if (game.state !== "title") return
    if (!entity.open) {
      if (code === "KeyC") api.notify("codexOpen")
      return
    }
    const count = pagesFor(game.save).length
    if (code === "Escape" || code === "KeyC") entity.open = false
    if (code === "ArrowLeft") entity.page = turnPage(entity.page, -1, count)
    if (code === "ArrowRight") entity.page = turnPage(entity.page, 1, count)
  },

  mouseMove(entity, position) {
    entity.hoverButton = hits(CODEX_BUTTON, position)
  },

  update(entity, dt, api) {
    entity.time += dt
    if (entity.open && api.getEntity("game").state !== "title") entity.open = false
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

function effectsText(effects = {}) {
  return Object.entries(effects)
    .filter(([, n]) => n)
    .map(([stat, n]) => `${n > 0 ? "+" : ""}${n}${STAT_LABEL[stat]}`)
    .join(" ")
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
  const blink = entity.hoverButton || Math.sin(entity.time * 3) > -0.6
  if (entity.hoverButton) glow(ctx, BUTTON_COL, BUTTON_ROW, BUTTON_LABEL, NEON.ink)
  else put(ctx, BUTTON_COL, BUTTON_ROW, BUTTON_LABEL, NEON.magenta)
  if (entity.hoverButton && blink) put(ctx, BUTTON_COL - 2, BUTTON_ROW, ">", NEON.cyan)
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
  const bar = asciiBar(totals.known, totals.total, 30)
  centered(ctx, 2, `${bar}  ${totals.known}/${totals.total} remembered`, NEON.dim)
  rule(ctx, 3, FRAME)
  centered(ctx, 4, `${page.title.toUpperCase()}  ·  ${page.known}/${page.entries.length}  ·  page ${index + 1}/${pages.length}`, NEON.ink)

  page.entries.forEach((entry, i) => {
    const col = ENTRY_COLS[Math.floor(i / ENTRY_ROWS)]
    if (col === undefined) return
    renderEntry(ctx, entry, col, ENTRY_ROW0 + 1 + (i % ENTRY_ROWS) * 3)
  })

  box(ctx, ...gridOf(PREV), FRAME)
  put(ctx, 2, 16, "<", NEON.ink)
  box(ctx, ...gridOf(NEXT), FRAME)
  put(ctx, GRID_COLS - 3, 16, ">", NEON.ink)

  rule(ctx, GRID_ROWS - 3, FRAME)
  centered(ctx, GRID_ROWS - 2, "[ ←/→ ] turn page    [ ESC ] or click to close", NEON.dim)
  ctx.restore()
}

function asciiBar(value, max, cells) {
  const full = max ? Math.round((value / max) * cells) : 0
  return `[${"#".repeat(full)}${".".repeat(cells - full)}]`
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

  const effects = effectsText(entry.effects)
  put(ctx, col, row, "[", FAINT)
  put(ctx, col + 1, row, "#", accent)
  put(ctx, col + 2, row, "]", FAINT)
  put(ctx, col + 4, row, fit(entry.name, ENTRY_W - effects.length - 6), NEON.ink)
  if (effects) put(ctx, col + ENTRY_W - effects.length, row, effects, NEON.amber)
  put(ctx, col + 4, row + 1, fit(`${tag.toLowerCase()} - ${entry.text}`, ENTRY_W - 4), NEON.dim)
}

export function createCodex() {
  return {
    type: "Codex",
    position: [0, 0, HEIGHT],
    open: false,
    page: 0,
    time: 0,
    hoverButton: false,
    layer: 11,
  }
}
