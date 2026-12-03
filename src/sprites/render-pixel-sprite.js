import { PALETTE } from "./palette.js"
import { SPRITES } from "./registry.js"

const DEFAULT_SCALE = 4
const DEFAULT_FPS = 6

/**
 * Engine render function for pixel-art entities.
 *
 * Entity fields:
 *   sprite   key into SPRITES (e.g. "person", "home", "soul")
 *   pose     animation name inside that sprite (default "idle")
 *   animTime seconds, advanced by the entity's own update; picks the frame
 *   scale    screen pixels per art pixel
 *   flip     true to face left
 *   colors   optional { paletteKey: cssColor } overrides (e.g. hair by age)
 *   opacity  0..1
 *
 * Drawn with feet on the entity's position, centred horizontally.
 */
export function renderPixelSprite(entity, ctx) {
  const sprite = SPRITES[entity.sprite]
  if (!sprite) return

  const frames = sprite[entity.pose ?? "idle"] ?? sprite.idle
  const fps = sprite.fps ?? DEFAULT_FPS
  const frame = frames[Math.floor((entity.animTime ?? 0) * fps) % frames.length]
  drawFrame(ctx, frame, entity)
}

export function drawFrame(ctx, frame, { scale = DEFAULT_SCALE, flip = false, colors, opacity = 1 } = {}) {
  const height = frame.length
  const width = Math.max(...frame.map((row) => row.length))

  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate((-width * scale) / 2, -height * scale)

  frame.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x]
      const color = colors?.[key] ?? PALETTE[key]
      if (!color) continue
      ctx.fillStyle = color
      const drawX = flip ? width - 1 - x : x
      ctx.fillRect(drawX * scale, y * scale, scale, scale)
    }
  })

  ctx.restore()
}
