// EFFECTS OWNER: particles, screen shake, floating numbers, ambient scenery.
// Reacts to game events only — never changes game rules.
import { emitBurst, particles } from "@inglorious/engine/behaviors/particles.js"
import { renderParticles } from "@inglorious/renderer-2d/particles.js"

import { CARD_XS, CARD_Z, COLORS, GROUND_Z, HEIGHT, PLACE_COLORS, PLACE_X, WIDTH } from "@/layout.js"
import { renderPixelSprite } from "@/sprites/render-pixel-sprite.js"

import { text } from "./draw.js"

const STAT_STYLE = {
  health: { icon: "♥", color: COLORS.health },
  money: { icon: "$", color: COLORS.money },
  happiness: { icon: "☺", color: COLORS.happiness },
  skill: { icon: "★", color: COLORS.skill },
}

// --- Particles ---------------------------------------------------------------
// Two pools: "sparks" draws above the world, "smoke" behind the person.
export const Particles = [{ render: renderParticles }, particles()]

/** Listens to game events and turns them into particle bursts. */
export const Effects = {
  cardChosen(entity, { slot, place }, api) {
    emitBurst(api, {
      into: "sparks",
      count: 28,
      position: [CARD_XS[slot], 0, CARD_Z + 30],
      spread: [70, 0, 50],
      acceleration: [[-260, 0, -60], [260, 0, 380]],
      lifetime: [0.35, 0.8],
      tint: PLACE_COLORS[place],
    })
  },

  memoryLearned(entity, { id }, api) {
    const slot = api.getEntity("game").life?.hand?.indexOf(id) ?? -1
    const [x, z] = slot >= 0 ? [CARD_XS[slot], CARD_Z] : [WIDTH / 2, HEIGHT - 90]
    for (const tint of [COLORS.memory, "#ffffff"]) {
      emitBurst(api, {
        into: "sparks",
        count: 22,
        position: [x, 0, z],
        spread: [60, 0, 60],
        acceleration: [[-120, 0, 60], [120, 0, 420]],
        lifetime: [0.6, 1.2],
        tint,
      })
    }
  },

  achievement(entity, _, api) {
    for (const tint of ["#ffd86b", "#ff6b81", "#6fe0a8", "#8ab4ff"]) {
      emitBurst(api, {
        into: "sparks",
        count: 18,
        position: [WIDTH / 2, 0, HEIGHT - 20],
        spread: [320, 0, 10],
        acceleration: [[-80, 0, -420], [80, 0, -160]],
        lifetime: [1, 1.8],
        tint,
      })
    }
  },

  personDie(entity, _, api) {
    const [x] = api.getEntity("person").position
    emitBurst(api, {
      into: "sparks",
      count: 60,
      position: [x, 0, GROUND_Z + 30],
      spread: [20, 0, 30],
      acceleration: [[-40, 0, 80], [40, 0, 260]],
      lifetime: [1, 2.2],
      tint: "#bfe9ff",
    })
  },

  lifeStart(entity, _, api) {
    emitBurst(api, {
      into: "sparks",
      count: 50,
      position: [PLACE_X.home, 0, GROUND_Z + 30],
      spread: [30, 0, 30],
      acceleration: [[-300, 0, -200], [300, 0, 300]],
      lifetime: [0.4, 1],
      tint: "#fff3b0",
    })
  },

  update(entity, dt, api) {
    entity.time += dt
    const game = api.getEntity("game")

    // soul trail while reincarnating
    if (game.state === "reborn") {
      const [x, , z] = api.getEntity("soul").position
      emitBurst(api, {
        into: "sparks",
        count: 2,
        position: [x, 0, z + 10],
        spread: [10, 0, 6],
        acceleration: [[-20, 0, -60], [20, 0, 10]],
        lifetime: [0.4, 0.9],
        tint: entity.time % 0.2 < 0.1 ? "#bfe9ff" : "#7fc8f0",
      })
    }

    // chimney smoke from home
    entity.smokeTimer -= dt
    if (entity.smokeTimer <= 0) {
      entity.smokeTimer = 0.25
      emitBurst(api, {
        into: "smoke",
        count: 1,
        position: [PLACE_X.home + 22, 0, GROUND_Z + 56],
        spread: [2, 0, 2],
        acceleration: [[4, 0, 20], [18, 0, 40]],
        lifetime: [1.6, 2.4],
        opacity: 0.6,
        tint: "#e8e4f0",
      })
    }
  },
}

// --- Screen shake ------------------------------------------------------------
// The 2D renderer applies the active "Camera" entity. Centered on the screen it's
// an identity transform; jittering it shakes everything.
const CENTER = [WIDTH / 2, 0, HEIGHT / 2]

export const Camera = {
  statsChanged(entity, delta) {
    if ((delta.health ?? 0) <= -10) shake(entity, 0.35, 7)
    else if ((delta.money ?? 0) <= -400) shake(entity, 0.25, 4)
  },

  personDie(entity) {
    shake(entity, 0.6, 10)
  },

  update(entity, dt) {
    if (entity.shakeTime <= 0) return
    entity.shakeTime -= dt
    const amp = entity.shakeTime > 0 ? entity.amplitude * (entity.shakeTime / entity.shakeDuration) : 0
    entity.position = [CENTER[0] + (Math.random() * 2 - 1) * amp, 0, CENTER[2] + (Math.random() * 2 - 1) * amp]
  },
}

function shake(entity, seconds, amplitude) {
  entity.shakeTime = seconds
  entity.shakeDuration = seconds
  entity.amplitude = amplitude
}

export function createCamera() {
  return { type: "Camera", isActive: true, zoom: 1, position: [...CENTER], shakeTime: 0, shakeDuration: 1, amplitude: 0 }
}

// --- Floating numbers over the person ------------------------------------------
const FLOAT_SECONDS = 1.3

export const Floaters = {
  statsChanged(entity, delta, api) {
    const [x] = api.getEntity("person").position
    const items = Object.entries(delta).map(([stat, n], i) => ({
      text: `${n > 0 ? "+" : ""}${n} ${STAT_STYLE[stat].icon}`,
      color: n > 0 ? STAT_STYLE[stat].color : "#ff8080",
      x: x + (i - (Object.keys(delta).length - 1) / 2) * 52,
      z: GROUND_Z + 90,
      age: -i * 0.08,
    }))
    entity.items = [...entity.items, ...items]
  },

  update(entity, dt) {
    if (!entity.items.length) return
    entity.items = entity.items.map((item) => ({ ...item, age: item.age + dt })).filter((item) => item.age < FLOAT_SECONDS)
  },

  render(entity, ctx) {
    for (const item of entity.items) {
      if (item.age < 0) continue
      const t = item.age / FLOAT_SECONDS
      const pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.6 : 1.2 - Math.min(t, 0.3)
      ctx.save()
      ctx.globalAlpha = 1 - t * t
      ctx.translate(item.x, -(item.z + t * 60))
      ctx.scale(pop, pop)
      text(ctx, item.text, 2, 2, { size: 18, weight: "bold", align: "center", color: "rgba(0,0,0,0.6)" })
      text(ctx, item.text, 0, 0, { size: 18, weight: "bold", align: "center", color: item.color })
      ctx.restore()
    }
  },
}

// --- Ambient scenery -----------------------------------------------------------
/** Static decoration (trees, lamps) that just animates in place. */
export const Prop = {
  update(entity, dt) {
    entity.animTime += dt
  },
  render: renderPixelSprite,
}

export function createProp(sprite, x, scale = 3) {
  return { type: "Prop", sprite, position: [x, 0, GROUND_Z], scale, animTime: Math.random(), layer: 0.5 }
}

/** Drifts horizontally and wraps around the screen. */
export const Drifter = {
  update(entity, dt, api) {
    entity.animTime += dt
    let [x, , z] = entity.position
    x += entity.speed * dt
    if (x > WIDTH + 100) {
      x = -100
      if (entity.sprite === "bird") z = GROUND_Z + 120 + Math.random() * 140
    }
    entity.position = [x, 0, z]
    const age = api.getEntity("game").life?.age ?? 30
    entity.opacity = entity.sprite === "cloud" ? (age >= 82 ? 0.25 : 0.9) : 1
  },
  render: renderPixelSprite,
}

export function createDrifter(sprite, x, z, speed, scale) {
  return { type: "Drifter", sprite, position: [x, 0, z], speed, scale, animTime: 0, opacity: 1, layer: -5 }
}
