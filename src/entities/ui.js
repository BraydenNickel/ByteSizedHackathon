// HUD (top stats bar), toasts (memories / events / achievements), and the
// full-screen overlays for the title and death screens.
import { ACHIEVEMENTS } from "@/data/achievements.js"
import { CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { journalProgress } from "@/logic/memory.js"
import { COLORS, HEIGHT, WIDTH } from "@/layout.js"

import { roundRect, text } from "./draw.js"

const TOTAL_MEMORIES = CARDS.length + EVENTS.length + 4
const DELTA_SECONDS = 1.6
const TOAST_SECONDS = 3
const MAX_TOASTS = 4

// --- HUD -------------------------------------------------------------------
const STATS = [
  { key: "health", icon: "♥", color: COLORS.health },
  { key: "money", icon: "$", color: COLORS.money },
  { key: "happiness", icon: "☺", color: COLORS.happiness },
  { key: "skill", icon: "★", color: COLORS.skill },
]

export const Hud = {
  statsChanged(entity, delta) {
    entity.delta = delta
    entity.deltaTimer = DELTA_SECONDS
  },

  update(entity, dt) {
    if (entity.deltaTimer > 0) entity.deltaTimer -= dt
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state === "title" || !game.life) return
    const { life, save } = game

    ctx.fillStyle = "rgba(13,11,26,0.75)"
    ctx.fillRect(0, 0, WIDTH, 44)

    text(ctx, `Life #${life.lifeNumber}`, 16, 12, { size: 18, weight: "bold", color: COLORS.memory })
    text(ctx, `Age ${life.age}`, 120, 12, { size: 18, weight: "bold", color: COLORS.ink })

    STATS.forEach(({ key, icon, color }, i) => {
      const x = 230 + i * 150
      text(ctx, `${icon} ${life[key]}`, x, 12, { size: 18, weight: "bold", color })
      const d = entity.deltaTimer > 0 ? entity.delta?.[key] : 0
      if (d) {
        const rise = (1 - entity.deltaTimer / DELTA_SECONDS) * 14
        text(ctx, `${d > 0 ? "+" : ""}${d}`, x + 72, 14 - rise, { size: 14, weight: "bold", color: d > 0 ? "#9effa0" : "#ff8080" })
      }
    })

    const progress = journalProgress(save, CARDS.length + EVENTS.length, 4)
    text(ctx, `✦ ${save.known.length}/${TOTAL_MEMORIES} · ${progress}%`, WIDTH - 16, 12, { size: 18, weight: "bold", color: COLORS.memory, align: "right" })
  },
}

// --- Toasts ----------------------------------------------------------------
export const Toasts = {
  toast(entity, { text: value, color = "#fff" }) {
    entity.items = [...entity.items, { text: value, color, ttl: TOAST_SECONDS }].slice(-MAX_TOASTS)
  },

  update(entity, dt) {
    if (!entity.items.length) return
    entity.items = entity.items.map((item) => ({ ...item, ttl: item.ttl - dt })).filter((item) => item.ttl > 0)
  },

  render(entity, ctx) {
    entity.items.forEach((item, i) => {
      ctx.save()
      ctx.globalAlpha = Math.min(item.ttl, 1)
      roundRect(ctx, -230, i * 40, 460, 34, 10, "rgba(13,11,26,0.85)")
      text(ctx, item.text, 0, i * 40 + 8, { size: 17, weight: "bold", align: "center", color: item.color })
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
    if (game.state === "title") renderTitle(ctx, game, entity.time)
    if (game.state === "dead") renderDeath(ctx, game)
  },
}

function dim(ctx) {
  ctx.fillStyle = "rgba(13,11,26,0.82)"
  ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT)
}

function renderTitle(ctx, game, time) {
  dim(ctx)
  const cx = WIDTH / 2
  const top = -HEIGHT
  text(ctx, "AGAIN", cx, top + 110, { size: 96, weight: "bold", align: "center", color: COLORS.ink })
  text(ctx, "Live. Die. Remember.", cx, top + 220, { size: 26, align: "center", color: COLORS.memory })
  text(ctx, "Every life, you choose how to spend your years.", cx, top + 290, { size: 18, align: "center", color: COLORS.dim })
  text(ctx, "You won't know what a choice does... until you've lived it.", cx, top + 316, { size: 18, align: "center", color: COLORS.dim })
  const { lives, known, bestScore } = game.save
  if (lives > 0) {
    const progress = journalProgress(game.save, CARDS.length + EVENTS.length, 4)
    text(ctx, `Lives ${lives} · Journal ${progress}% · Legacy ${game.save.legacyPoints} · 1 Health  2 Skill  3 Nest Egg  4 Hope  5 Travel  6 Business · Best ${bestScore}`, cx, top + 380, { size: 14, align: "center", color: COLORS.money })
  }
  ctx.save()
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3)
  text(ctx, "Click to be born", cx, top + 450, { size: 28, weight: "bold", align: "center", color: COLORS.ink })
  ctx.restore()
}

function renderDeath(ctx, game) {
  dim(ctx)
  const cx = WIDTH / 2
  const top = -HEIGHT
  const { life } = game
  const cause = {
    "health-crisis": "Your body gave out.",
    "old-age": "You passed peacefully of old age.",
    millionaire: "You built a fortune before your time ran out.",
    "early-death": "Your life ended unexpectedly.",
  }[life.ending] ?? "Your life came to a close."
  const names = life.achievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter(Boolean)

  text(ctx, `Life #${life.lifeNumber} ended at age ${life.age}`, cx, top + 90, { size: 40, weight: "bold", align: "center", color: COLORS.ink })
  text(ctx, cause, cx, top + 148, { size: 20, align: "center", color: COLORS.dim })
  text(ctx, `Life Score: ${game.score}${game.newBest ? "  — NEW BEST!" : ""}   ·   Legacy +${game.report?.total ?? 0}`, cx, top + 200, { size: 27, weight: "bold", align: "center", color: COLORS.money })
  text(ctx, `$ ${life.money}   ☺ ${life.happiness}   ★ ${life.skill}`, cx, top + 252, { size: 20, align: "center", color: COLORS.ink })
  const report = game.report ?? {}
  const ambitions = life.completedAmbitions.map((id) => life.ambitions.find((item) => item.id === id)?.name).filter(Boolean)
  text(ctx, names.length ? `🏆 ${names.join(" · ")}` : "No achievements this time.", cx, top + 292, { size: 17, align: "center", color: COLORS.money })
  text(ctx, `Legacy: age ${report.agePoints ?? 0} · stats ${report.statPoints ?? 0} · discoveries ${report.discoveryPoints ?? 0} · goals ${report.ambitionPoints ?? 0}`, cx, top + 322, { size: 15, align: "center", color: COLORS.dim })
  const journal = journalProgress(game.save, CARDS.length + EVENTS.length, 4)
  text(ctx, `✦ ${game.learnedThisLife} new discoveries · Journal ${journal}%${ambitions.length ? ` · Goals: ${ambitions.join(", ")}` : ""}`, cx, top + 350, { size: 18, weight: "bold", align: "center", color: COLORS.memory })
  if (game.deadTime >= 1) {
    text(ctx, "Click to reincarnate", cx, top + 430, { size: 28, weight: "bold", align: "center", color: COLORS.ink })
  }
}
