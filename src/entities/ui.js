// UI OWNER: HUD (stats bar + pick prompt), toasts, and the title / death screens.
import { ACHIEVEMENTS } from "@/data/achievements.js"
import { CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { TUNING } from "@/data/tuning.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { journalProgress } from "@/logic/memory.js"
import { COLORS, HEIGHT, PANEL_TOP_Z, WIDTH } from "@/layout.js"
import { drawFrame } from "@/sprites/render-pixel-sprite.js"
import { SPRITES } from "@/sprites/registry.js"

import { SCENES } from "@/data/scenes.js"

import { MONO, roundRect, text, textWidth } from "./draw.js"
import { DEAD_CLICK_DELAY } from "./game-flow.js"
import { CUT_SECONDS, TITLE_CARD_SECONDS } from "./scene.js"
import { lifeStage } from "./world.js"

const ENDING_COUNT = 4
const TOTAL_MEMORIES = CARDS.length + EVENTS.length + ENDING_COUNT
const journal = (save) => journalProgress(save, CARDS.length + EVENTS.length, ENDING_COUNT)
const DELTA_SECONDS = 1.6
const TOAST_SECONDS = 3.2
const TOAST_SLIDE = 0.25
const MAX_TOASTS = 4
const HUD_H = 52

const STAGE_LABEL = { young: "Young", adult: "Adult", elder: "Elder" }

// --- HUD -------------------------------------------------------------------
const STATS = [
  { key: "health", icon: "♥", color: COLORS.health, bar: true },
  { key: "happiness", icon: "☺", color: COLORS.happiness, bar: true },
  { key: "money", icon: "$", color: COLORS.money },
  { key: "skill", icon: "★", color: COLORS.skill },
]

export const Hud = {
  statsChanged(entity, delta) {
    entity.delta = delta
    entity.deltaTimer = DELTA_SECONDS
  },

  update(entity, dt, api) {
    entity.time += dt
    if (entity.deltaTimer > 0) entity.deltaTimer -= dt
    // Bars ease toward the real value instead of jumping.
    const life = api.getEntity("game").life
    if (!life) return
    for (const key of ["health", "happiness"]) {
      const shown = entity.shown[key] ?? life[key]
      entity.shown = { ...entity.shown, [key]: shown + (life[key] - shown) * Math.min(1, dt * 6) }
    }
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state === "title" || !game.life) return
    const { life, save } = game

    const bg = ctx.createLinearGradient(0, 0, 0, HUD_H)
    bg.addColorStop(0, "rgba(13,11,26,0.92)")
    bg.addColorStop(1, "rgba(13,11,26,0.7)")
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, WIDTH, HUD_H)

    text(ctx, `Life #${life.lifeNumber}`, 16, 8, { size: 17, weight: "bold", color: COLORS.memory })
    text(ctx, `Age ${life.age}`, 16, 29, { size: 14, weight: "bold", color: COLORS.ink })
    text(ctx, STAGE_LABEL[lifeStage(life.age)], 80, 30, { size: 12, color: COLORS.dim })

    STATS.forEach(({ key, icon, color, bar }, i) => {
      const x = 170 + i * 165
      text(ctx, `${icon} ${life[key]}`, x, 8, { size: 18, weight: "bold", color })
      if (bar) {
        const value = Math.max(0, Math.min(100, entity.shown[key] ?? life[key]))
        roundRect(ctx, x, 33, 120, 8, 4, "rgba(255,255,255,0.12)")
        const danger = key === "health" && value < 25 && Math.sin(entity.time * 10) > 0
        if (value > 0) roundRect(ctx, x, 33, (120 * value) / 100, 8, 4, danger ? "#ffffff" : color)
      }
      const d = entity.deltaTimer > 0 ? entity.delta?.[key] : 0
      if (d) {
        const p = 1 - entity.deltaTimer / DELTA_SECONDS
        ctx.save()
        ctx.globalAlpha = 1 - p * p
        text(ctx, `${d > 0 ? "+" : ""}${d}`, x + 82, 10 - p * 8, { size: 14, weight: "bold", color: d > 0 ? "#9effa0" : "#ff8080" })
        ctx.restore()
      }
    })

    // memory counter as a small progress ring
    const ratio = save.known.length / TOTAL_MEMORIES
    const rx = WIDTH - 30
    ctx.lineWidth = 4
    ctx.strokeStyle = "rgba(200,107,255,0.25)"
    ctx.beginPath()
    ctx.arc(rx, 26, 15, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = COLORS.memory
    ctx.beginPath()
    ctx.arc(rx, 26, 15, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2)
    ctx.stroke()
    text(ctx, "✦", rx, 18, { size: 14, align: "center", color: COLORS.memory })
    text(ctx, `${save.known.length}/${TOTAL_MEMORIES} · ${journal(save)}%`, rx - 26, 18, { size: 16, weight: "bold", color: COLORS.memory, align: "right" })

    // pick prompt above the cards
    if (game.state === "life") {
      const picks = life.picked.length
      const prompt = picks >= PICKS_PER_TURN ? "Living out these years..." : `Choose how to spend your years  (${picks}/${PICKS_PER_TURN})`
      text(ctx, prompt, WIDTH / 2, HEIGHT - PANEL_TOP_Z + 6, { size: 13, align: "center", color: picks >= PICKS_PER_TURN ? COLORS.memory : COLORS.dim })
    }
  },
}

// --- Toasts ----------------------------------------------------------------
export const Toasts = {
  toast(entity, { text: value, color = "#fff" }) {
    entity.items = [...entity.items, { text: value, color, age: 0 }].slice(-MAX_TOASTS)
  },

  reincarnate(entity) {
    entity.items = []
  },

  update(entity, dt) {
    if (!entity.items.length) return
    entity.items = entity.items.map((item) => ({ ...item, age: item.age + dt })).filter((item) => item.age < TOAST_SECONDS)
  },

  render(entity, ctx, api) {
    if (api.getEntity("game").state === "dead") return
    entity.items.forEach((item, i) => {
      const slideIn = Math.min(item.age / TOAST_SLIDE, 1)
      const fadeOut = Math.min((TOAST_SECONDS - item.age) / 0.5, 1)
      const ease = 1 - (1 - slideIn) ** 3
      ctx.save()
      ctx.globalAlpha = Math.min(ease, fadeOut)
      ctx.translate(0, i * 40 - (1 - ease) * 20)
      const font = { size: 16, weight: "bold" }
      const w = Math.min(Math.max(textWidth(ctx, item.text, font) + 48, 320), WIDTH - 40)
      roundRect(ctx, -w / 2, 0, w, 34, 10, "rgba(4,4,10,0.88)", item.color)
      roundRect(ctx, -w / 2, 0, 8, 34, [10, 0, 0, 10], item.color)
      text(ctx, item.text, 4, 9, { ...font, align: "center", color: item.color })
      ctx.restore()
    })
  },
}

// --- Overlay: title + death screens ---------------------------------------
export const Overlay = {
  update(entity, dt) {
    entity.time += dt
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state === "life") renderFilmText(ctx, api.getEntity("scene"))
    if (game.state === "title") renderTitle(ctx, game, entity.time)
    if (game.state === "dead") renderDeath(ctx, { ...game, ending: api.getEntity("scene").ending }, entity.time)
    if (game.state === "reborn") renderReborn(ctx, game, entity.time)
  },
}

// Location tag (bottom-left), the choice as a subtitle (bottom-right), and
// "Age N" title cards between turns — all fade in after a cut.
function renderFilmText(ctx, scene) {
  const appear = Math.min(Math.max((scene.cutTime - CUT_SECONDS * 0.5) / 0.4, 0), 1)
  const y = -PANEL_TOP_Z - 42
  if (scene.current && appear > 0) {
    ctx.save()
    ctx.globalAlpha = appear
    const label = `▌ ${SCENES[scene.current].label.toUpperCase()}`
    const w = textWidth(ctx, label, { size: 14, weight: "bold", font: MONO }) + 24
    roundRect(ctx, 14, y, w, 28, 6, "rgba(4,4,10,0.75)", "rgba(92,225,230,0.6)")
    text(ctx, label, 26, y + 7, { size: 14, weight: "bold", font: MONO, color: "#5ce1e6" })
    if (scene.caption) {
      const line = `${scene.caption.title} — “${scene.caption.text}”`
      const cw = textWidth(ctx, line, { size: 14, font: MONO }) + 24
      roundRect(ctx, WIDTH - 14 - cw, y, cw, 28, 6, "rgba(4,4,10,0.75)")
      text(ctx, line, WIDTH - 26, y + 7, { size: 14, font: MONO, align: "right", color: COLORS.ink })
    }
    ctx.restore()
  }

  const card = scene.titleCard
  if (!card || scene.titleTime >= TITLE_CARD_SECONDS) return
  const t = scene.titleTime
  const alpha = Math.min(t / 0.25, 1, (TITLE_CARD_SECONDS - t) / 0.5)
  const cy = -HEIGHT + 196
  ctx.save()
  ctx.globalAlpha = alpha
  const band = ctx.createLinearGradient(0, cy - 50, 0, cy + 70)
  band.addColorStop(0, "rgba(0,0,0,0)")
  band.addColorStop(0.5, "rgba(0,0,0,0.65)")
  band.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = band
  ctx.fillRect(0, cy - 50, WIDTH, 120)
  ctx.shadowColor = "#5ce1e6"
  ctx.shadowBlur = 18
  text(ctx, card.title, WIDTH / 2, cy - 22 + (1 - Math.min(t / 0.4, 1)) * 10, { size: 52, weight: "bold", font: MONO, align: "center", color: COLORS.ink })
  ctx.shadowBlur = 0
  if (card.subtitle) text(ctx, card.subtitle, WIDTH / 2, cy + 38, { size: 16, font: MONO, align: "center", color: "#5ce1e6" })
  ctx.restore()
}

function renderReborn(ctx, game, time) {
  const cx = WIDTH / 2
  const y = -PANEL_TOP_Z + 70
  ctx.save()
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 4)
  text(ctx, "Reincarnating...", cx, y, { size: 30, weight: "bold", align: "center", color: "#bfe9ff" })
  ctx.restore()
  text(ctx, `✦ Carrying ${game.save.known.length} memories into life #${game.save.lives + 1}`, cx, y + 48, { size: 18, align: "center", color: COLORS.memory })
}

function dim(ctx, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,11,26,${alpha})`
  ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT)
}

function sprite(ctx, key, x, y, options) {
  const def = SPRITES[key]
  const frames = def.idle
  const frame = frames[Math.floor((options.time ?? 0) * (def.fps ?? 4)) % frames.length]
  ctx.save()
  ctx.translate(x, y)
  drawFrame(ctx, frame, options)
  ctx.restore()
}

function renderTitle(ctx, game, time) {
  dim(ctx, 0.55)
  const cx = WIDTH / 2
  const top = -HEIGHT

  // a soul bobbing above the title, waiting to be born
  sprite(ctx, "soul", cx, top + 105 + Math.sin(time * 2) * 8, { scale: 6, time })

  // title with a soft purple glow
  ctx.save()
  ctx.shadowColor = COLORS.memory
  ctx.shadowBlur = 24 + Math.sin(time * 2) * 8
  text(ctx, "AGAIN", cx, top + 120, { size: 96, weight: "bold", font: MONO, align: "center", color: COLORS.ink })
  ctx.restore()

  text(ctx, "Live. Die. Remember.", cx, top + 228, { size: 26, align: "center", color: COLORS.memory })
  text(ctx, "Every life, you choose how to spend your years.", cx, top + 290, { size: 18, align: "center", color: COLORS.dim })
  text(ctx, "You won't know what a choice does... until you've lived it.", cx, top + 316, { size: 18, align: "center", color: COLORS.dim })

  const { lives, bestScore, legacyPoints, purchases } = game.save
  if (lives > 0) {
    roundRect(ctx, cx - 280, top + 352, 560, 64, 20, "rgba(255,216,107,0.1)", "rgba(255,216,107,0.4)")
    text(ctx, `Lives ${lives}   ✦ Journal ${journal(game.save)}%   Legacy ${legacyPoints}   Best ${bestScore}`, cx, top + 360, { size: 17, align: "center", color: COLORS.money })
    // legacy shop: press 1–6 on the title screen to buy
    const shop = TUNING.legacy.shop
      .map((item, i) => `${i + 1} ${item.name} (${purchases.includes(item.id) ? "✓" : item.cost}`)
      .join(")  ") + ")"
    text(ctx, shop, cx, top + 388, { size: 12, align: "center", color: COLORS.dim })
  }

  ctx.save()
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3)
  text(ctx, lives > 0 ? "Click to be born again" : "Click to be born", cx, top + 450, { size: 28, weight: "bold", align: "center", color: COLORS.ink })
  ctx.restore()
}

function renderDeath(ctx, game, time) {
  // fade in over the first second
  const fade = Math.min(game.deadTime, 1)
  ctx.save()
  ctx.globalAlpha = fade
  dim(ctx, 0.45)
  const column = ctx.createLinearGradient(WIDTH / 2 - 380, 0, WIDTH / 2 + 380, 0)
  column.addColorStop(0, "rgba(4,4,10,0)")
  column.addColorStop(0.2, "rgba(4,4,10,0.72)")
  column.addColorStop(0.8, "rgba(4,4,10,0.72)")
  column.addColorStop(1, "rgba(4,4,10,0)")
  ctx.fillStyle = column
  ctx.fillRect(WIDTH / 2 - 380, -HEIGHT, 760, HEIGHT)

  const cx = WIDTH / 2
  const top = -HEIGHT + 25
  const { life } = game
  const cause = {
    "health-crisis": "Your body gave out.",
    "old-age": "You passed peacefully of old age.",
    millionaire: "You built a fortune before your time ran out.",
    "early-death": "Your life ended unexpectedly.",
  }[life.ending] ?? "Your life came to a close."
  const report = game.report ?? {}
  const goals = life.completedAmbitions.map((id) => life.ambitions.find((item) => item.id === id)?.name).filter(Boolean)
  const names = life.achievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter(Boolean)

  const ending = game.ending
  if (ending) {
    ctx.save()
    ctx.shadowColor = "#5ce1e6"
    ctx.shadowBlur = 12
    text(ctx, `— ENDING: ${ending.title.toUpperCase()} —`, cx, top + 4, { size: 15, weight: "bold", font: MONO, align: "center", color: "#5ce1e6" })
    ctx.restore()
  }

  // tombstone with the years carved in
  sprite(ctx, "tombstone", cx, top + 150, { scale: 9, time })
  text(ctx, "R.I.P.", cx, top + 70, { size: 16, weight: "bold", align: "center", color: "#3b3550" })
  text(ctx, `${TUNING.start.age} – ${life.age}`, cx, top + 112, { size: 14, weight: "bold", align: "center", color: "#3b3550" })

  text(ctx, `Life #${life.lifeNumber} ended at age ${life.age}`, cx, top + 170, { size: 34, weight: "bold", align: "center", color: COLORS.ink })
  text(ctx, cause, cx, top + 214, { size: 18, align: "center", color: COLORS.dim })

  // score counts up
  const shownScore = Math.round(game.score * Math.min(game.deadTime / 1.2, 1))
  text(ctx, `Life Score: ${shownScore}   ·   Legacy +${report.total ?? 0}`, cx, top + 252, { size: 32, weight: "bold", align: "center", color: COLORS.money })
  if (game.newBest && game.deadTime > 1.2) {
    ctx.save()
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 6)
    text(ctx, "★ NEW BEST ★", cx, top + 292, { size: 18, weight: "bold", align: "center", color: "#ff9f43" })
    ctx.restore()
  }

  text(ctx, `$ ${life.money}    ☺ ${life.happiness}    ★ ${life.skill}`, cx, top + 324, { size: 19, align: "center", color: COLORS.ink })
  text(ctx, names.length ? `🏆 ${names.join(" · ")}` : "No achievements this time.", cx, top + 350, { size: 16, align: "center", color: COLORS.money })
  text(ctx, `Legacy: age ${report.agePoints ?? 0} · stats ${report.statPoints ?? 0} · discoveries ${report.discoveryPoints ?? 0} · goals ${report.ambitionPoints ?? 0}`, cx, top + 372, { size: 13, align: "center", color: COLORS.dim })

  roundRect(ctx, cx - 230, top + 394, 460, 44, 22, "rgba(200,107,255,0.12)", "rgba(200,107,255,0.5)")
  text(ctx, `✦ ${game.learnedThisLife} new memories · Journal ${journal(game.save)}%${goals.length ? ` · Goals: ${goals.join(", ")}` : ""}`, cx, top + 405, { size: 20, weight: "bold", align: "center", color: COLORS.memory })

  if (game.deadTime >= DEAD_CLICK_DELAY) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3)
    text(ctx, "Click to reincarnate", cx, top + 470, { size: 26, weight: "bold", align: "center", color: COLORS.ink })
  }
  ctx.restore()
}
