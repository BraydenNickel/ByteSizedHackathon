// Small canvas helpers shared by render functions.
// Inside a render, (0,0) is the entity's position and canvas y grows DOWN.

export const SANS = '"Trebuchet MS", sans-serif'
export const MONO = '"Cascadia Mono", Consolas, "Courier New", monospace' // matches the ASCII-art scenes

// Neon palette sampled from the ASCII scene art.
export const NEON = {
  cyan: "#5ce1e6",
  amber: "#ffd86b",
  magenta: "#c86bff",
  green: "#6fe0a8",
  red: "#ff6b81",
  blue: "#8ab4ff",
  ink: "#f4ecff",
  dim: "#a99fc4",
  shade: "rgba(4,4,10,0.82)", // translucent near-black behind text over busy art
}

// One label per stat, used everywhere a stat is shown (HUD, cards, toasts, floaters).
export const STAT_STYLE = {
  health: { icon: "HP", color: NEON.red },
  happiness: { icon: "CHA", color: NEON.green },
  money: { icon: "$", color: NEON.amber },
  skill: { icon: "SKL", color: NEON.blue },
  connections: { icon: "CON", color: "#ff7eb6" },
  moneyPct: { icon: "$", suffix: "%", color: NEON.amber }, // investment returns: +6% $
}

// --- Pointer cursor -----------------------------------------------------------
// Each clickable element owns a key (e.g. "card2", "overlay", "codex"); the page
// shows a pointer while any key is on. Sets both document.body and the canvas
// inline style, so it wins over the stylesheet's `canvas { cursor: default }`.
const hovered = new Set()
let cursor = ""

export function setHover(key, on) {
  if (on) hovered.add(key)
  else hovered.delete(key)
  const next = hovered.size ? "pointer" : ""
  if (next === cursor || typeof document === "undefined") return
  cursor = next
  if (document.body) document.body.style.cursor = next
  const canvas = document.getElementById("canvas")
  if (canvas) canvas.style.cursor = next
}

export function text(ctx, value, x, y, { size = 16, color = "#fff", align = "left", weight = "normal", baseline = "top", font = MONO } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(value, x, y)
  ctx.restore()
}

/** text() with a neon halo (shadowBlur) in `glow` (defaults to the text colour). */
export function glowText(ctx, value, x, y, { glow, blur = 12, ...options } = {}) {
  ctx.save()
  ctx.shadowColor = glow ?? options.color ?? "#fff"
  ctx.shadowBlur = blur
  text(ctx, value, x, y, options)
  ctx.restore()
}

export function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.restore()
}

/** [{ stat, n, label }] for each non-zero effect, e.g. { stat: "health", n: 5, label: "+5 HP" }, { stat: "connections", n: 2, label: "+2 👥" }. */
export function effectLines(effects = {}) {
  return Object.entries(effects)
    .filter(([, n]) => n)
    .map(([stat, n]) => {
      const style = STAT_STYLE[stat]
      return { stat, n, label: `${n > 0 ? "+" : "-"}${formatNumber(Math.abs(n))}${style?.suffix ?? ""} ${style?.icon ?? stat}` }
    })
}

export function formatEffects(effects = {}) {
  return effectLines(effects).map((line) => line.label)
}

export function textWidth(ctx, value, { size = 16, weight = "normal", font = MONO } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${font}`
  const width = ctx.measureText(value).width
  ctx.restore()
  return width
}

/** Largest size (down to `min`) at which `value` fits in `maxWidth`. */
export function fitSize(ctx, value, maxWidth, { size = 16, min = 9, weight = "normal", font = MONO } = {}) {
  let s = size
  while (s > min && textWidth(ctx, value, { size: s, weight, font }) > maxWidth) s--
  return s
}

/** Greedy word wrap into at most `maxLines` lines (the last line keeps the rest). */
export function wrapText(ctx, value, maxWidth, { maxLines = 2, ...font } = {}) {
  const words = String(value).split(" ")
  const lines = []
  let line = ""
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && lines.length < maxLines - 1 && textWidth(ctx, next, font) > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

// --- ASCII drawing -------------------------------------------------------------
// Cached per font so hot render loops don't re-measure or rebuild strings.
const cellCache = new Map()
const runCache = new Map()

/** Advance width of one monospace character at this size. */
export function cellWidth(ctx, size, weight = "normal") {
  const key = `${weight} ${size}`
  let w = cellCache.get(key)
  if (w === undefined) {
    w = textWidth(ctx, "MMMMMMMMMM", { size, weight }) / 10
    cellCache.set(key, w)
  }
  return w
}

/** `char` repeated n times (cached). */
export function run(char, n) {
  const count = Math.max(0, Math.floor(n))
  const key = `${char}${count}`
  let s = runCache.get(key)
  if (s === undefined) {
    s = char.repeat(count)
    if (runCache.size > 400) runCache.clear()
    runCache.set(key, s)
  }
  return s
}

const BOX_STYLES = {
  ascii: { h: "-", v: "|", tl: "+", tr: "+", bl: "+", br: "+" },
  double: { h: "=", v: "|", tl: "#", tr: "#", bl: "#", br: "#" },
  dots: { h: ".", v: ":", tl: ".", tr: ".", bl: "'", br: "'" },
}

/**
 * A panel framed with ASCII characters, e.g.
 *   +--[ TITLE ]-----+
 *   |                |
 *   +----------------+
 * The frame snaps to the character grid and stays centred on (x, y, w, h).
 * Returns the snapped rect so callers can lay out content inside it.
 */
export function asciiBox(ctx, x, y, w, h, { color = NEON.cyan, fill = NEON.shade, size = 13, style = "ascii", glow = 0, title, titleColor } = {}) {
  const chars = BOX_STYLES[style] ?? BOX_STYLES.ascii
  const cw = cellWidth(ctx, size)
  const cols = Math.max(2, Math.round(w / cw))
  const rows = Math.max(1, Math.round(h / size))
  const bw = cols * cw
  const bh = rows * size
  const left = x + (w - bw) / 2
  const top = y + (h - bh) / 2

  ctx.save()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fillRect(left, top, bw, bh)
  }
  ctx.font = `normal ${size}px ${MONO}`
  ctx.fillStyle = color
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (glow) {
    ctx.shadowColor = color
    ctx.shadowBlur = glow
  }
  const edge = run(chars.h, cols - 1)
  ctx.textAlign = "left"
  ctx.fillText(chars.tl + edge + chars.tr, left - cw / 2, top)
  ctx.fillText(chars.bl + edge + chars.br, left - cw / 2, top + bh)
  ctx.textAlign = "center"
  for (let r = 1; r < rows; r++) {
    ctx.fillText(chars.v, left, top + r * size)
    ctx.fillText(chars.v, left + bw, top + r * size)
  }
  if (title) {
    // "[ TITLE ]" cut into the top edge, two cells in
    const label = `[ ${title} ]`
    const lw = label.length * cw
    ctx.fillStyle = fill ? "#04040a" : "rgba(0,0,0,0)"
    ctx.shadowBlur = 0
    ctx.fillRect(left + cw * 1.5, top - size / 2, lw, size)
    ctx.fillStyle = titleColor ?? color
    ctx.textAlign = "left"
    if (glow) ctx.shadowBlur = glow
    ctx.fillText(label, left + cw * 1.5, top)
  }
  ctx.restore()
  return { x: left, y: top, w: bw, h: bh, cw }
}

/** "[#######.......]" with `cells` inner cells. */
export function asciiBar(value, max, cells, { full = "#", empty = "." } = {}) {
  const filled = Math.round((Math.max(0, Math.min(value, max)) / max) * cells)
  return `[${run(full, filled)}${run(empty, cells - filled)}]`
}

/** A horizontal rule of repeated characters spanning `w` pixels starting at x. */
export function asciiRule(ctx, x, y, w, { char = "-", ends = "+", size = 13, color = NEON.cyan, glow = 0, baseline = "middle" } = {}) {
  const cw = cellWidth(ctx, size)
  const cols = Math.max(2, Math.round(w / cw))
  ctx.save()
  ctx.font = `normal ${size}px ${MONO}`
  ctx.fillStyle = color
  ctx.textAlign = "left"
  ctx.textBaseline = baseline
  if (glow) {
    ctx.shadowColor = color
    ctx.shadowBlur = glow
  }
  ctx.fillText(ends + run(char, cols - 2) + ends, x, y)
  ctx.restore()
}

/** Draws a block of equal-width lines centred on cx, one row every `lineHeight` px. */
export function asciiArt(ctx, lines, cx, y, { size = 14, lineHeight = size, color = NEON.ink, weight = "bold", glow = 0, glowColor } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${MONO}`
  ctx.fillStyle = color
  ctx.textAlign = "center"
  ctx.textBaseline = "top"
  if (glow) {
    ctx.shadowColor = glowColor ?? color
    ctx.shadowBlur = glow
  }
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], cx, y + i * lineHeight)
  ctx.restore()
}

/** 1234567 → "1,234,567" (rounded). */
export function formatNumber(n) {
  return Math.round(n).toLocaleString("en-US")
}
