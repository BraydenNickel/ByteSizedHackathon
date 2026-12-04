// Small canvas helpers shared by render functions.
// Inside a render, (0,0) is the entity's position and canvas y grows DOWN.

export const SANS = '"Trebuchet MS", sans-serif'
export const MONO = '"Cascadia Mono", Consolas, "Courier New", monospace' // matches the ASCII-art scenes

export function text(ctx, value, x, y, { size = 16, color = "#fff", align = "left", weight = "normal", baseline = "top", font = SANS } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(value, x, y)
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

export function formatEffects(effects = {}) {
  const icons = { health: "♥", money: "$", happiness: "☺", skill: "★" }
  return Object.entries(effects)
    .filter(([, n]) => n)
    .map(([stat, n]) => `${n > 0 ? "+" : ""}${n} ${icons[stat]}`)
}

export function textWidth(ctx, value, { size = 16, weight = "normal", font = SANS } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px ${font}`
  const width = ctx.measureText(value).width
  ctx.restore()
  return width
}
