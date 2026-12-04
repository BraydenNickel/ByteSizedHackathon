// The living scene: sky (the sun tracks your age), buildings, the person, and the soul.
import { HAIR_BY_STAGE } from "@/sprites/palette.js"
import { renderPixelSprite } from "@/sprites/render-pixel-sprite.js"
import { GROUND_Z, PANEL_TOP_Z, PLACE_X, STAGE_X, WIDTH } from "@/layout.js"

import { asciiRule, text } from "./draw.js"
import { shotVisibility } from "./scene.js"

const WALK_SPEED = 260
const ENTER_FROM = 110 // each new shot, the person walks in from this far off-centre
const HAPPY_SECONDS = 0.9

// --- Card panel ----------------------------------------------------------------
// The scene backdrop is drawn by the film (scene.js); this is the panel the cards sit on.
export const Background = {
  render(entity, ctx, api) {
    if (api.getEntity("game").state !== "life") return
    const panel = ctx.createLinearGradient(0, -PANEL_TOP_Z - 30, 0, 0)
    panel.addColorStop(0, "rgba(4,4,10,0)")
    panel.addColorStop(0.18, "rgba(4,4,10,0.92)")
    panel.addColorStop(1, "#04040a")
    ctx.fillStyle = panel
    ctx.fillRect(0, -PANEL_TOP_Z - 30, WIDTH, PANEL_TOP_Z + 30)
    // neon rule, like a terminal divider, with a faint dotted floor under it
    asciiRule(ctx, -4, -PANEL_TOP_Z, WIDTH + 8, { char: "=", size: 13, color: "rgba(92,225,230,0.75)", glow: 8 })
    asciiRule(ctx, -4, -PANEL_TOP_Z + 12, WIDTH + 8, { char: ".", ends: ".", size: 13, color: "rgba(92,225,230,0.18)" })
  },
}

// --- Places ----------------------------------------------------------------
export const Place = {
  update(entity, dt) {
    entity.animTime += dt
  },

  render(entity, ctx) {
    renderPixelSprite(entity, ctx)
    text(ctx, entity.label, 0, 6, { size: 13, color: "#f4ecff", align: "center", weight: "bold" })
  },
}

export function createPlace(key, label) {
  return { type: "Place", sprite: key, label, position: [PLACE_X[key], 0, GROUND_Z], scale: 4, animTime: 0, layer: 1 }
}

// --- Person ----------------------------------------------------------------
export function lifeStage(age) {
  if (age < 30) return "young"
  if (age < 60) return "adult"
  return "elder"
}

export const Person = {
  update(entity, dt) {
    entity.animTime += dt
    if (entity.happyTimer > 0) entity.happyTimer -= dt
    if (entity.dead) return

    const [x] = entity.position
    const dx = entity.targetX - x
    if (Math.abs(dx) > 2) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), WALK_SPEED * dt)
      entity.position = [x + step, 0, GROUND_Z]
      entity.flip = dx < 0
      entity.pose = "walk"
      entity.arrived = false
    } else if (!entity.arrived) {
      entity.arrived = true
      entity.happyTimer = HAPPY_SECONDS
      entity.pose = "happy"
    } else if (entity.pose !== "hurt" || entity.happyTimer <= 0) {
      entity.pose = entity.happyTimer > 0 ? "happy" : "idle"
    }
  },

  lifeStart(entity) {
    entity.position = [STAGE_X, 0, GROUND_Z]
    entity.targetX = STAGE_X
    entity.dead = false
    entity.hidden = false
    entity.arrived = true
    entity.pose = "idle"
  },

  // A choice cuts to a new shot: walk in from the side, alternating sides.
  personGo(entity) {
    entity.enterLeft = !entity.enterLeft
    entity.position = [STAGE_X + (entity.enterLeft ? -ENTER_FROM : ENTER_FROM), 0, GROUND_Z]
    entity.targetX = STAGE_X
    entity.arrived = false
  },

  turnEnded(entity) {
    entity.position = [STAGE_X, 0, GROUND_Z]
    entity.targetX = STAGE_X
    entity.arrived = true
    entity.flip = false
  },

  statsChanged(entity, delta) {
    if ((delta.health ?? 0) <= -10) {
      entity.pose = "hurt"
      entity.happyTimer = 0.8
    }
  },

  personDie(entity) {
    entity.dead = true
    entity.pose = "hurt"
  },

  reincarnate(entity) {
    entity.hidden = true
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (entity.hidden || game.state === "title") return
    const stage = lifeStage(game.life?.age ?? 18)
    // soft shadow
    ctx.fillStyle = `rgba(0,0,0,${0.35 * shotVisibility(api.getEntity("scene"))})`
    ctx.beginPath()
    ctx.ellipse(0, -2, 26, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    renderPixelSprite(
      { ...entity, sprite: `person-${stage}`, scale: stage === "young" ? 5 : 5.5, colors: HAIR_BY_STAGE[stage], opacity: (entity.dead ? 0.5 : 1) * shotVisibility(api.getEntity("scene")) },
      ctx,
    )
  },
}

// --- Soul (shown while reincarnating) -------------------------------------
export const Soul = {
  update(entity, dt, api) {
    entity.animTime += dt
    const game = api.getEntity("game")
    if (game.state !== "reborn") return
    const fromX = api.getEntity("person").position[0]
    const t = 1 - Math.max(game.rebornTimer, 0) / game.rebornSeconds
    const x = fromX + (STAGE_X - fromX) * t
    const z = GROUND_Z + 40 + Math.sin(t * Math.PI) * 200
    entity.position = [x, 0, z]
  },

  render(entity, ctx, api) {
    if (api.getEntity("game").state !== "reborn") return
    renderPixelSprite({ ...entity, sprite: "soul", scale: 5 }, ctx)
  },
}
