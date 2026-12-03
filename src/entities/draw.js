// Small canvas helpers shared by render functions.
// Inside a render, (0,0) is the entity's position and canvas y grows DOWN.

export function text(ctx, value, x, y, { size = 16, color = "#fff", align = "left", weight = "normal", baseline = "top" } = {}) {
  ctx.save()
  ctx.font = `${weight} ${size}px "Trebuchet MS", sans-serif`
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
