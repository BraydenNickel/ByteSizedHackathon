// The living scene: sky (the sun tracks your age), buildings, the person, and the soul.
import { HAIR_BY_STAGE } from "@/sprites/palette.js"
import { renderPixelSprite } from "@/sprites/render-pixel-sprite.js"
import { GROUND_Z, HEIGHT, PANEL_TOP_Z, PLACE_X, WIDTH } from "@/layout.js"

import { text } from "./draw.js"

const WALK_SPEED = 260
const HAPPY_SECONDS = 0.9

// --- Background ------------------------------------------------------------
const SKY = [
  { age: 18, top: "#7ec8ff", bottom: "#ffe3b0" }, // morning
  { age: 45, top: "#3d8bff", bottom: "#bfe4ff" }, // midday
  { age: 70, top: "#ff7e5f", bottom: "#feb47b" }, // sunset
  { age: 90, top: "#1b1442", bottom: "#5b3f8c" }, // night
]

// Fixed star positions (canvas px from the top), so they don't flicker.
const STARS = Array.from({ length: 40 }, (_, i) => [(i * 197) % WIDTH, 50 + ((i * 89) % (HEIGHT - GROUND_Z - 90))])

export const Background = {
  render(entity, ctx, api) {
    const game = api.getEntity("game")
    const age = game.life?.age ?? 18
    const sky = SKY.findLast((s) => age >= s.age) ?? SKY[0]

    const gradient = ctx.createLinearGradient(0, -HEIGHT, 0, -GROUND_Z)
    gradient.addColorStop(0, sky.top)
    gradient.addColorStop(1, sky.bottom)
    ctx.fillStyle = gradient
    ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT - GROUND_Z)

    // Stars come out late in life.
    if (age >= 70) {
      const alpha = Math.min((age - 70) / 15, 1)
      ctx.fillStyle = `rgba(255,255,255,${alpha})`
      for (const [sx, sy] of STARS) ctx.fillRect(sx, -HEIGHT + sy, 3, 3)
    }

    // The sun crosses the sky over a lifetime.
    const t = Math.min(Math.max((age - 18) / 72, 0), 1)
    const sunX = 60 + t * (WIDTH - 120)
    const sunY = -GROUND_Z - 40 - Math.sin(t * Math.PI) * 220
    ctx.fillStyle = age >= 85 ? "#e8e8ff" : "#fff3b0"
    ctx.beginPath()
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2)
    ctx.fill()

    // grass strip, sidewalk, road with dashes, then the card panel
    ctx.fillStyle = "#5fa86a"
    ctx.fillRect(0, -GROUND_Z - 4, WIDTH, 4)
    ctx.fillStyle = "#8c84a6"
    ctx.fillRect(0, -GROUND_Z, WIDTH, 8)
    ctx.fillStyle = "#3b3550"
    ctx.fillRect(0, -GROUND_Z + 8, WIDTH, GROUND_Z - PANEL_TOP_Z - 8)
    ctx.fillStyle = "#e8d77a"
    for (let x = 10; x < WIDTH; x += 48) ctx.fillRect(x, -GROUND_Z + 18, 24, 3)
    const panel = ctx.createLinearGradient(0, -PANEL_TOP_Z, 0, 0)
    panel.addColorStop(0, "#241d40")
    panel.addColorStop(1, "#130f24")
    ctx.fillStyle = panel
    ctx.fillRect(0, -PANEL_TOP_Z, WIDTH, PANEL_TOP_Z)
    ctx.fillStyle = "#3a3160"
    ctx.fillRect(0, -PANEL_TOP_Z, WIDTH, 2)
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
    entity.position = [PLACE_X.home, 0, GROUND_Z]
    entity.targetX = PLACE_X.home
    entity.dead = false
    entity.hidden = false
    entity.arrived = true
    entity.pose = "idle"
  },

  personGo(entity, place) {
    entity.targetX = PLACE_X[place] ?? entity.targetX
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
    ctx.fillStyle = "rgba(0,0,0,0.25)"
    ctx.beginPath()
    ctx.ellipse(0, -2, 18, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    renderPixelSprite(
      { ...entity, sprite: `person-${stage}`, scale: stage === "young" ? 3.5 : 4, colors: HAIR_BY_STAGE[stage], opacity: entity.dead ? 0.5 : 1 },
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
    const x = fromX + (PLACE_X.home - fromX) * t
    const z = GROUND_Z + 40 + Math.sin(t * Math.PI) * 200
    entity.position = [x, 0, z]
  },

  render(entity, ctx, api) {
    if (api.getEntity("game").state !== "reborn") return
    renderPixelSprite({ ...entity, sprite: "soul", scale: 5 }, ctx)
  },
}
