// UI OWNER: HUD (stats bar + pick prompt), toasts, and the title / death screens.
// Everything is drawn as neon ASCII to match the scene art.
import { ACHIEVEMENTS } from "@/data/achievements.js"
import { CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { SCENES } from "@/data/scenes.js"
import { TUNING } from "@/data/tuning.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { journalProgress } from "@/logic/memory.js"
import { HEIGHT, PANEL_TOP_Z, WIDTH } from "@/layout.js"
import { drawFrame } from "@/sprites/render-pixel-sprite.js"
import { SPRITES } from "@/sprites/registry.js"

import { asciiArt, asciiBar, asciiBox, asciiRule, cellWidth, fitSize, glowText, NEON, STAT_STYLE, text, textWidth } from "./draw.js"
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
const BAR_CELLS = 12

const STAGE_LABEL = { young: "YOUNG", adult: "ADULT", elder: "ELDER" }
const blink = (time, rate = 2) => Math.floor(time * rate) % 2 === 0

// --- HUD -------------------------------------------------------------------
const STATS = [
  { key: "health", bar: true },
  { key: "happiness", bar: true },
  { key: "money" },
  { key: "skill" },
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

    ctx.fillStyle = "rgba(4,4,10,0.88)"
    ctx.fillRect(0, 0, WIDTH, HUD_H)
    asciiRule(ctx, -4, HUD_H, WIDTH + 8, { char: "-", size: 13, color: "rgba(92,225,230,0.6)", glow: 6 })

    glowText(ctx, `LIFE #${life.lifeNumber}`, 16, 8, { size: 16, weight: "bold", color: NEON.magenta, blur: 10 })
    text(ctx, `AGE ${life.age}`, 16, 29, { size: 13, weight: "bold", color: NEON.ink })
    text(ctx, STAGE_LABEL[lifeStage(life.age)], 16 + cellWidth(ctx, 13) * 7, 29, { size: 13, color: NEON.dim })

    STATS.forEach(({ key, bar }, i) => {
      const { icon, color } = STAT_STYLE[key]
      const x = 170 + i * 165
      glowText(ctx, `${icon} ${life[key]}`, x, 8, { size: 16, weight: "bold", color, blur: 8 })
      if (bar) {
        const value = Math.max(0, Math.min(100, entity.shown[key] ?? life[key]))
        const danger = key === "health" && value < 25 && Math.sin(entity.time * 10) > 0
        text(ctx, asciiBar(value, 100, BAR_CELLS), x, 30, { size: 12, weight: "bold", color: danger ? "#ffffff" : color })
      }
      const d = entity.deltaTimer > 0 ? entity.delta?.[key] : 0
      if (d) {
        const p = 1 - entity.deltaTimer / DELTA_SECONDS
        ctx.save()
        ctx.globalAlpha = 1 - p * p
        glowText(ctx, `${d > 0 ? "+" : ""}${d}`, x + 96, 10 - p * 8, { size: 14, weight: "bold", color: d > 0 ? "#9effa0" : "#ff8080", blur: 6 })
        ctx.restore()
      }
    })

    // memory counter as a character bar
    const right = WIDTH - 16
    glowText(ctx, `MEM ${save.known.length}/${TOTAL_MEMORIES} ${journal(save)}%`, right, 8, { size: 14, weight: "bold", color: NEON.magenta, align: "right", blur: 8 })
    text(ctx, asciiBar(save.known.length, TOTAL_MEMORIES, BAR_CELLS, { full: "@", empty: ":" }), right, 30, { size: 12, weight: "bold", color: NEON.magenta, align: "right" })

    // pick prompt cut into the panel's top rule, as a terminal line with a blinking cursor
    if (game.state === "life") {
      const picks = life.picked.length
      const done = picks >= PICKS_PER_TURN
      const prompt = done ? "> LIVING OUT THESE YEARS..." : `> CHOOSE HOW TO SPEND YOUR YEARS [${picks}/${PICKS_PER_TURN}]`
      const line = `[ ${prompt}${blink(entity.time) ? "_" : " "} ]`
      const y = HEIGHT - PANEL_TOP_Z
      const w = textWidth(ctx, line, { size: 13, weight: "bold" }) + 8
      ctx.fillStyle = "#04040a"
      ctx.fillRect(WIDTH / 2 - w / 2, y - 9, w, 18)
      glowText(ctx, line, WIDTH / 2, y, { size: 13, weight: "bold", align: "center", baseline: "middle", color: done ? NEON.magenta : NEON.cyan, blur: 6 })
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
      ctx.translate(0, i * 32 - (1 - ease) * 20)
      const line = `> ${item.text}`
      const size = fitSize(ctx, line, WIDTH - 80, { size: 15, min: 11, weight: "bold" })
      const w = Math.min(Math.max(textWidth(ctx, line, { size, weight: "bold" }) + 40, 320), WIDTH - 40)
      asciiBox(ctx, -w / 2, 6, w, 24, { color: item.color, fill: "rgba(4,4,10,0.9)", size: 12 })
      glowText(ctx, line, 0, 18, { size, weight: "bold", align: "center", baseline: "middle", color: item.color, blur: 6 })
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
  const y = -PANEL_TOP_Z - 46
  if (scene.current && appear > 0) {
    ctx.save()
    ctx.globalAlpha = appear
    const label = `> ${SCENES[scene.current].label.toUpperCase()}`
    const lw = textWidth(ctx, label, { size: 14, weight: "bold" }) + 36
    asciiBox(ctx, 14, y, lw, 26, { color: "rgba(92,225,230,0.8)", fill: "rgba(4,4,10,0.85)", size: 13 })
    glowText(ctx, label, 14 + lw / 2, y + 13, { size: 14, weight: "bold", align: "center", baseline: "middle", color: NEON.cyan, blur: 8 })
    if (scene.caption) {
      const line = `${scene.caption.title} -- "${scene.caption.text}"`
      const room = WIDTH - lw - 60
      const size = fitSize(ctx, line, room - 36, { size: 14, min: 10 })
      const cw = Math.min(textWidth(ctx, line, { size }) + 36, room)
      asciiBox(ctx, WIDTH - 14 - cw, y, cw, 26, { color: "rgba(244,236,255,0.45)", fill: "rgba(4,4,10,0.85)", size: 13 })
      text(ctx, line, WIDTH - 14 - cw / 2, y + 13, { size, align: "center", baseline: "middle", color: NEON.ink })
    }
    ctx.restore()
  }

  const card = scene.titleCard
  if (!card || scene.titleTime >= TITLE_CARD_SECONDS) return
  const t = scene.titleTime
  const alpha = Math.min(t / 0.25, 1, (TITLE_CARD_SECONDS - t) / 0.5)
  const cy = -HEIGHT + 230
  ctx.save()
  ctx.globalAlpha = alpha
  const band = ctx.createLinearGradient(0, cy - 60, 0, cy + 80)
  band.addColorStop(0, "rgba(0,0,0,0)")
  band.addColorStop(0.5, "rgba(0,0,0,0.75)")
  band.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = band
  ctx.fillRect(0, cy - 60, WIDTH, 140)
  // the rules type out from the centre as the card appears
  const title = card.title.toUpperCase()
  const tw = textWidth(ctx, title, { size: 52, weight: "bold" })
  const ruleW = (tw + 160) * Math.min(t / 0.35, 1)
  asciiRule(ctx, WIDTH / 2 - ruleW / 2, cy - 34, ruleW, { char: "=", ends: "<", size: 14, color: "rgba(92,225,230,0.7)", glow: 8 })
  glowText(ctx, title, WIDTH / 2, cy + 6 + (1 - Math.min(t / 0.4, 1)) * 10, { size: 52, weight: "bold", align: "center", baseline: "middle", color: NEON.ink, glow: NEON.cyan, blur: 18 })
  asciiRule(ctx, WIDTH / 2 - ruleW / 2, cy + 46, ruleW, { char: "=", ends: ">", size: 14, color: "rgba(92,225,230,0.7)", glow: 8 })
  if (card.subtitle) text(ctx, `-- ${card.subtitle} --`, WIDTH / 2, cy + 66, { size: 15, align: "center", color: NEON.cyan })
  ctx.restore()
}

function renderReborn(ctx, game, time) {
  const cx = WIDTH / 2
  const y = -PANEL_TOP_Z + 60
  const progress = 1 - Math.max(game.rebornTimer, 0) / game.rebornSeconds
  ctx.fillStyle = "rgba(4,4,10,0.7)"
  ctx.fillRect(cx - 300, y - 16, 600, 116)
  ctx.save()
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 4)
  glowText(ctx, `> REINCARNATING${blink(time, 3) ? "_" : " "}`, cx, y, { size: 28, weight: "bold", align: "center", color: "#bfe9ff", glow: NEON.cyan, blur: 16 })
  ctx.restore()
  text(ctx, asciiBar(progress, 1, 32, { full: "#", empty: "-" }), cx, y + 40, { size: 14, weight: "bold", align: "center", color: NEON.cyan })
  text(ctx, `✦ Carrying ${game.save.known.length} memories into life #${game.save.lives + 1}`, cx, y + 66, { size: 16, align: "center", color: NEON.magenta })
}

function dim(ctx, alpha = 0.82) {
  ctx.fillStyle = `rgba(4,4,10,${alpha})`
  ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT)
}

/** A near-black column behind a screen's text so it stays readable over the art. */
function column(ctx, halfWidth, alpha = 0.72) {
  const cx = WIDTH / 2
  const shade = ctx.createLinearGradient(cx - halfWidth, 0, cx + halfWidth, 0)
  shade.addColorStop(0, "rgba(4,4,10,0)")
  shade.addColorStop(0.18, `rgba(4,4,10,${alpha})`)
  shade.addColorStop(0.82, `rgba(4,4,10,${alpha})`)
  shade.addColorStop(1, "rgba(4,4,10,0)")
  ctx.fillStyle = shade
  ctx.fillRect(cx - halfWidth, -HEIGHT, halfWidth * 2, HEIGHT)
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

// FIGlet-style block letters, 7 rows tall. Each letter is a fixed-width column.
const LETTERS = {
  A: ["   ###   ", "  ## ##  ", " ##   ## ", "##     ##", "#########", "##     ##", "##     ##"],
  G: [" ####### ", "##     ##", "##       ", "##  #####", "##     ##", "##     ##", " ####### "],
  I: ["######", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "######"],
  N: ["##     ##", "###    ##", "####   ##", "## ##  ##", "##  ## ##", "##   ####", "##    ###"],
}
const LOGO = LETTERS.A.map((_, row) => [..."AGAIN"].map((ch) => LETTERS[ch][row]).join("  "))
const LOGO_SHADOW = LOGO.map((line) => line.replace(/#/g, ":"))
const LOGO_SIZE = 15

function renderLogo(ctx, cx, y, time) {
  const cw = cellWidth(ctx, LOGO_SIZE, "bold")
  // drop shadow: the same letters in ':' one cell down-right
  asciiArt(ctx, LOGO_SHADOW, cx + cw, y + LOGO_SIZE * 0.6, { size: LOGO_SIZE, color: "rgba(200,107,255,0.45)" })
  // a scanline sweeps down the logo, brightening the row it passes
  const sweep = Math.floor((time * 4) % (LOGO.length + 6))
  for (let i = 0; i < LOGO.length; i++) {
    const hot = i === sweep
    asciiArt(ctx, [LOGO[i]], cx, y + i * LOGO_SIZE, {
      size: LOGO_SIZE,
      color: hot ? "#ffffff" : i < 3 ? NEON.cyan : i < 5 ? "#9fb8ff" : NEON.magenta,
      glow: hot ? 22 : 14 + Math.sin(time * 2) * 4,
      glowColor: i < 4 ? NEON.cyan : NEON.magenta,
    })
  }
}

function renderTitle(ctx, game, time) {
  dim(ctx, 0.45)
  column(ctx, 420, 0.7)
  const cx = WIDTH / 2
  const top = -HEIGHT

  // a soul bobbing above the title, waiting to be born
  sprite(ctx, "soul", cx, top + 62 + Math.sin(time * 2) * 6, { scale: 5, time })
  renderLogo(ctx, cx, top + 86, time)

  glowText(ctx, "// LIVE. DIE. REMEMBER. //", cx, top + 212, { size: 22, weight: "bold", align: "center", color: NEON.magenta, blur: 12 })
  text(ctx, "Every life, you choose how to spend your years.", cx, top + 256, { size: 15, align: "center", color: NEON.dim })
  text(ctx, "You won't know what a choice does... until you've lived it.", cx, top + 278, { size: 15, align: "center", color: NEON.dim })

  const { lives, bestScore, legacyPoints, purchases } = game.save
  if (lives > 0) {
    asciiBox(ctx, cx - 340, top + 316, 680, 104, { color: "rgba(255,216,107,0.7)", fill: "rgba(4,4,10,0.85)", size: 13, title: "LEGACY // PRESS 1-6 TO BUY", titleColor: NEON.amber })
    glowText(ctx, `LIVES ${lives}  |  ✦ JOURNAL ${journal(game.save)}%  |  LEGACY ${legacyPoints}  |  BEST ${bestScore}`, cx, top + 336, { size: 15, weight: "bold", align: "center", color: NEON.amber, blur: 8 })
    // legacy shop: press 1–6 on the title screen to buy
    const items = TUNING.legacy.shop.map((item, i) => `${i + 1} ${item.name} (${purchases.includes(item.id) ? "✓" : item.cost})`)
    const half = Math.ceil(items.length / 2)
    const rows = [items.slice(0, half).join("   "), items.slice(half).join("   ")]
    rows.forEach((row, i) => {
      const size = fitSize(ctx, row, 640, { size: 13, min: 10 })
      text(ctx, row, cx, top + 368 + i * 20, { size, align: "center", color: NEON.ink })
    })
  }

  ctx.save()
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 3)
  const prompt = lives > 0 ? "> CLICK TO BE BORN AGAIN" : "> CLICK TO BE BORN"
  glowText(ctx, `${prompt}${blink(time) ? "_" : " "}`, cx, top + 456, { size: 26, weight: "bold", align: "center", color: NEON.ink, glow: NEON.cyan, blur: 14 })
  ctx.restore()
}

// An ASCII headstone with the years carved in.
const STONE = [
  "     _________     ",
  "    /         \\    ",
  "   /           \\   ",
  "  |             |  ",
  "  |             |  ",
  "  |             |  ",
  "  |   , ' , '   |  ",
  "__|_____________|__",
]

function renderTombstone(ctx, cx, y, life) {
  asciiArt(ctx, STONE, cx, y, { size: 13, lineHeight: 13, color: "#8f88b0", weight: "bold" })
  glowText(ctx, "R.I.P.", cx, y + 39, { size: 13, weight: "bold", align: "center", color: NEON.ink, blur: 8 })
  text(ctx, `${TUNING.start.age} - ${life.age}`, cx, y + 65, { size: 13, weight: "bold", align: "center", color: NEON.amber })
}

function renderDeath(ctx, game, time) {
  // fade in over the first second
  const fade = Math.min(game.deadTime, 1)
  ctx.save()
  ctx.globalAlpha = fade
  dim(ctx, 0.45)
  column(ctx, 400, 0.8)

  const cx = WIDTH / 2
  const top = -HEIGHT + 66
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
    glowText(ctx, `-=[ ENDING: ${ending.title.toUpperCase()} ]=-`, cx, top, { size: 15, weight: "bold", align: "center", color: NEON.cyan, blur: 12 })
  }

  renderTombstone(ctx, cx, top + 20, life)

  glowText(ctx, `LIFE #${life.lifeNumber} ENDED AT AGE ${life.age}`, cx, top + 132, { size: 28, weight: "bold", align: "center", color: NEON.ink, glow: NEON.magenta, blur: 12 })
  text(ctx, cause, cx, top + 166, { size: 15, align: "center", color: NEON.dim })

  // score counts up
  const shownScore = Math.round(game.score * Math.min(game.deadTime / 1.2, 1))
  glowText(ctx, `LIFE SCORE ${shownScore}  |  LEGACY +${report.total ?? 0}`, cx, top + 192, { size: 26, weight: "bold", align: "center", color: NEON.amber, blur: 14 })
  if (game.newBest && game.deadTime > 1.2) {
    ctx.save()
    ctx.globalAlpha *= 0.7 + 0.3 * Math.sin(time * 6)
    glowText(ctx, "*** NEW BEST ***", cx, top + 225, { size: 16, weight: "bold", align: "center", color: "#ff9f43", blur: 10 })
    ctx.restore()
  }

  const stats = ["money", "happiness", "skill"].map((key) => `${STAT_STYLE[key].icon} ${life[key]}`).join("    ")
  text(ctx, stats, cx, top + 248, { size: 17, weight: "bold", align: "center", color: NEON.ink })
  const trophies = names.length ? `ACHIEVED: ${names.join(" | ")}` : "No achievements this time."
  text(ctx, trophies, cx, top + 274, { size: fitSize(ctx, trophies, 720, { size: 14, min: 10 }), align: "center", color: NEON.amber })
  const legacy = `Legacy: age ${report.agePoints ?? 0} | stats ${report.statPoints ?? 0} | discoveries ${report.discoveryPoints ?? 0} | goals ${report.ambitionPoints ?? 0}`
  text(ctx, legacy, cx, top + 295, { size: fitSize(ctx, legacy, 720, { size: 12, min: 10 }), align: "center", color: NEON.dim })

  const memories = `✦ ${game.learnedThisLife} new memories | Journal ${journal(game.save)}%${goals.length ? ` | Goals: ${goals.join(", ")}` : ""}`
  const memSize = fitSize(ctx, memories, 680, { size: 17, min: 11, weight: "bold" })
  const memW = Math.min(textWidth(ctx, memories, { size: memSize, weight: "bold" }) + 60, 740)
  asciiBox(ctx, cx - memW / 2, top + 318, memW, 52, { color: "rgba(200,107,255,0.75)", fill: "rgba(4,4,10,0.85)", size: 13, glow: 6, title: "JOURNAL" })
  glowText(ctx, memories, cx, top + 345, { size: memSize, weight: "bold", align: "center", baseline: "middle", color: NEON.magenta, blur: 8 })

  if (game.deadTime >= DEAD_CLICK_DELAY) {
    ctx.globalAlpha = fade * (0.6 + 0.4 * Math.sin(time * 3))
    glowText(ctx, `> CLICK TO REINCARNATE${blink(time) ? "_" : " "}`, cx, top + 402, { size: 24, weight: "bold", align: "center", color: NEON.ink, glow: NEON.cyan, blur: 14 })
  }
  ctx.restore()
}
