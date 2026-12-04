// UI OWNER: HUD (stats bar + pick prompt), toasts, and the title / death screens.
// Everything is drawn as neon ASCII to match the scene art.
import { ACHIEVEMENTS } from "@/data/achievements.js"
import { CARDS } from "@/data/cards.js"
import { EVENTS } from "@/data/events.js"
import { SCENES } from "@/data/scenes.js"
import { TUNING } from "@/data/tuning.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { ENDINGS } from "@/logic/codex.js"
import { journalProgress } from "@/logic/memory.js"
import { HEIGHT, PANEL_TOP_Z, WIDTH } from "@/layout.js"
import { drawFrame } from "@/sprites/render-pixel-sprite.js"
import { SPRITES } from "@/sprites/registry.js"

import { CODEX_BUTTON } from "./codex.js"
import { asciiArt, asciiBar, asciiBox, asciiRule, cellWidth, fitSize, formatNumber, glowText, NEON, setHover, STAT_STYLE, text, textWidth } from "./draw.js"
import { DEAD_CLICK_DELAY } from "./game-flow.js"
import { HUD_CONNECTIONS, HUD_SKILLS_BUTTON, inRect, MENU_BOX, MENU_BUTTON, MENU_CANCEL, MENU_CONFIRM, MENU_RESET, MENU_RESTART, SHOP_BOX, SHOP_INFO_Y, shopItemAt, shopItemEffect, shopItemRect, shopItemStatus, toastIndexAt } from "./hover.js"
import { CUT_SECONDS, TITLE_CARD_SECONDS } from "./scene.js"
import { connectionGoal, contactName, lifeContacts, PINK, skillBreakdown, skillsMenuOpen } from "./skills-menu.js"
import { lifeStage } from "./world.js"

const ENDING_COUNT = ENDINGS.length
const TOTAL_MEMORIES = CARDS.length + EVENTS.length + ENDING_COUNT
const journal = (save) => journalProgress(save, CARDS.length + EVENTS.length, ENDING_COUNT)
const DELTA_SECONDS = 1.6
const TOAST_SECONDS = 3.2
const TOAST_SLIDE = 0.25
const MAX_TOASTS = 4
const HUD_H = 52
const BAR_CELLS = 12

const CTA_HOT = "#bff8fb"

const STAGE_LABEL = { young: "YOUNG", adult: "ADULT", elder: "ELDER" }
const blink = (time, rate = 2) => Math.floor(time * rate) % 2 === 0

// --- HUD -------------------------------------------------------------------
const STATS = [
  { key: "health", bar: true },
  { key: "happiness", bar: true },
  { key: "money" },
  { key: "skill" },
]

// Hover areas (screen space) and the tooltip each one shows.
const SKILLS_LABEL = "[ SKILLS (S) ]"
const HEART_SECONDS = 0.9
const SKILL_PULSE_SECONDS = 1.6
const HUD_TIPS = [
  // listed before the stat columns they sit inside, so they win the hit-test
  { key: "connections", rect: HUD_CONNECTIONS, color: PINK, tip: `Connections — reach ${connectionGoal()} to win (Well Connected). Higher Charisma = bigger gains` },
  { key: "skillsButton", rect: HUD_SKILLS_BUTTON, color: STAT_STYLE.skill.color, tip: "Skills — what you've learned, card unlocks and connections" },
  { key: "life", rect: [8, 0, 150, HUD_H], color: NEON.magenta, tip: `Life # and age — each turn spends years; reach ${TUNING.wins.age} to win` },
  { key: "health", rect: [164, 0, 150, HUD_H], color: STAT_STYLE.health.color, tip: "Health — at 0 your life ends" },
  { key: "happiness", rect: [329, 0, 150, HUD_H], color: STAT_STYLE.happiness.color, tip: "Charisma — your joy. Scales CON gains and the odds of meeting people" },
  { key: "money", rect: [494, 0, 150, HUD_H], color: STAT_STYLE.money.color, tip: `Money — reach $${formatNumber(TUNING.wins.money)} to win (Millionaire)` },
  { key: "skill", rect: [659, 0, 120, HUD_H], color: STAT_STYLE.skill.color, tip: "Skill — unlocks choices; adds to life score" },
  { key: "memory", rect: [WIDTH - 140, 0, 132, HUD_H], color: NEON.magenta, tip: "Memories — choices you remember across lives (journal %)" },
]
const STAT_X = 170
const STAT_GAP = 128
const BAR_W = 100

// "👥 12/50" beside the CHA bar (the Well Connected win); a heart burst when someone is met by name.
function renderConnections(ctx, entity, life) {
  const [x] = HUD_CONNECTIONS
  const goal = connectionGoal()
  const met = life.connections ?? 0
  const p = (entity.heartTime ?? 0) / HEART_SECONDS // 1 → 0
  glowText(ctx, `CON ${met}/${goal}`, x + 4, 30, { size: 11, weight: "bold", color: p > 0 || met >= goal ? "#ffd1e6" : PINK, glow: PINK, blur: 6 + p * 18 })
  if (p <= 0) return
  ctx.save()
  ctx.globalAlpha = p
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2 - Math.PI / 2
    const dist = 6 + (1 - p) * 22
    text(ctx, "♥", x + 20 + Math.cos(angle) * dist, 36 + Math.sin(angle) * dist, { size: 10, align: "center", baseline: "middle", color: PINK })
  }
  ctx.restore()
}

// [ SKILLS (S) ] under the SKL number; pulses for a moment after a skill is learned.
function renderSkillsButton(ctx, entity, hot) {
  const [x] = HUD_SKILLS_BUTTON
  const color = STAT_STYLE.skill.color
  const pulse = entity.skillPulse ?? 0
  const lit = pulse > 0 && Math.sin(pulse * 14) > -0.2
  if (hot || lit) {
    glowText(ctx, SKILLS_LABEL, x + 4, 30, { size: 12, weight: "bold", color: hot ? NEON.ink : "#d6e4ff", glow: color, blur: hot ? 14 : 10 + pulse * 6 })
  } else {
    text(ctx, SKILLS_LABEL, x + 4, 30, { size: 12, weight: "bold", color })
  }
}

function renderHudTip(ctx, { rect, color, tip }) {
  const [x, y, w, h] = rect
  // tint the hovered stat, then a small ASCII tooltip just under the HUD
  ctx.save()
  ctx.globalAlpha = 0.14
  ctx.fillStyle = color
  ctx.fillRect(x, y + 3, w, h - 6)
  ctx.restore()
  const tw = textWidth(ctx, tip, { size: 13 }) + 32
  const left = Math.min(Math.max(x, 8), WIDTH - 8 - tw)
  asciiBox(ctx, left, HUD_H + 10, tw, 26, { color, fill: "rgba(4,4,10,0.94)", size: 13, glow: 8 })
  text(ctx, tip, left + tw / 2, HUD_H + 23, { size: 13, align: "center", baseline: "middle", color: NEON.ink })
}

export const Hud = {
  mouseMove(entity, position) {
    entity.mouse = position
  },

  statsChanged(entity, delta) {
    entity.delta = delta
    entity.deltaTimer = DELTA_SECONDS
  },

  connectionMade(entity) {
    entity.heartTime = HEART_SECONDS
  },

  skillLearned(entity) {
    entity.skillPulse = SKILL_PULSE_SECONDS
  },

  update(entity, dt, api) {
    entity.time += dt
    if (entity.deltaTimer > 0) entity.deltaTimer -= dt
    entity.heartTime = Math.max(0, (entity.heartTime ?? 0) - dt)
    entity.skillPulse = Math.max(0, (entity.skillPulse ?? 0) - dt)
    const state = api.getEntity("game").state
    setHover("hud", state === "life" && !skillsMenuOpen(api) && inRect(HUD_SKILLS_BUTTON, entity.mouse))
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
    const tip = game.state === "life" && !skillsMenuOpen(api) ? HUD_TIPS.find(({ rect }) => inRect(rect, entity.mouse)) : null

    glowText(ctx, `LIFE #${life.lifeNumber}`, 16, 8, { size: 16, weight: "bold", color: NEON.magenta, blur: 10 })
    text(ctx, `AGE ${life.age}`, 16, 29, { size: 13, weight: "bold", color: NEON.ink })
    text(ctx, STAGE_LABEL[lifeStage(life.age)], 16 + cellWidth(ctx, 13) * 7, 29, { size: 13, color: NEON.dim })

    STATS.forEach(({ key, bar }, i) => {
      const { icon, color } = STAT_STYLE[key]
      const x = 170 + i * 165
      glowText(ctx, `${icon} ${formatNumber(life[key])}`, x, 8, { size: 16, weight: "bold", color, blur: 8 })
      if (key === "money") {
        // savings fill toward the Millionaire win
        text(ctx, asciiBar(Math.max(0, life.money), TUNING.wins.money, BAR_CELLS, { full: "$", empty: "." }), x, 30, { size: 12, weight: "bold", color })
      } else if (bar) {
        const value = Math.max(0, Math.min(100, entity.shown[key] ?? life[key]))
        const danger = key === "health" && value < 25 && Math.sin(entity.time * 10) > 0
        text(ctx, asciiBar(value, 100, BAR_CELLS), x, 30, { size: 12, weight: "bold", color: danger ? "#ffffff" : color })
      }
      const d = entity.deltaTimer > 0 ? entity.delta?.[key] : 0
      if (d) {
        const p = 1 - entity.deltaTimer / DELTA_SECONDS
        ctx.save()
        ctx.globalAlpha = 1 - p * p
        glowText(ctx, `${d > 0 ? "+" : "-"}${formatNumber(Math.abs(d))}`, x + 96, 10 - p * 8, { size: 14, weight: "bold", color: d > 0 ? "#9effa0" : "#ff8080", blur: 6 })
        ctx.restore()
      }
    })

    renderConnections(ctx, entity, life)
    renderSkillsButton(ctx, entity, tip?.key === "skillsButton")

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

    if (tip) renderHudTip(ctx, tip)
  },
}

// --- Toasts ----------------------------------------------------------------
export const Toasts = {
  mouseMove(entity, position) {
    entity.mouse = position
  },

  toast(entity, { text: value, color = "#fff" }) {
    entity.items = [...entity.items, { text: value, color, age: 0 }].slice(-MAX_TOASTS)
  },

  reincarnate(entity) {
    entity.items = []
  },

  update(entity, dt, api) {
    if (!entity.items.length) return
    // Hovering a toast holds every toast on screen (fully visible) until the pointer leaves.
    const [ox, , oz] = entity.position
    const visible = api.getEntity("game").state !== "dead"
    entity.hoverIndex = visible ? toastIndexAt(entity.mouse, entity.items, [ox, HEIGHT - oz]) : -1
    const hold = entity.hoverIndex >= 0
    entity.items = entity.items
      .map((item) => ({ ...item, age: hold && item.age >= TOAST_SLIDE ? Math.min(item.age, TOAST_SECONDS - 0.5) : item.age + dt }))
      .filter((item) => item.age < TOAST_SECONDS)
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
      const hot = i === entity.hoverIndex
      asciiBox(ctx, -w / 2, 6, w, 24, { color: item.color, fill: "rgba(4,4,10,0.9)", size: 12, glow: hot ? 10 : 0 })
      glowText(ctx, line, 0, 18, { size, weight: "bold", align: "center", baseline: "middle", color: item.color, blur: hot ? 14 : 6 })
      ctx.restore()
    })
  },
}

// --- Overlay: title + death screens ---------------------------------------
export const Overlay = {
  mouseMove(entity, position) {
    entity.mouse = position
  },

  // Title and (once clickable) death screens: a click anywhere acts, so the whole
  // screen gets the pointer and the call-to-action lights up while the mouse is over it.
  update(entity, dt, api) {
    entity.time += dt
    const game = api.getEntity("game")
    const pointer = entity.mouse
    const title = game.state === "title" && !api.getEntity("codex")?.open
    const deadReady = game.state === "dead" && game.deadTime >= DEAD_CLICK_DELAY
    entity.hoverShop = title ? shopItemAt(pointer, game.save) : -1
    const onButton = title && inRect(CODEX_BUTTON, pointer)
    entity.hoverCta = Boolean(pointer) && ((title && entity.hoverShop < 0 && !onButton) || deadReady)
    entity.menuHover = !game.menuOpen
      ? inRect(MENU_BUTTON, pointer) ? "button" : null
      : inRect(game.menuConfirm ? MENU_CONFIRM : MENU_RESET, pointer) ? "primary" : inRect(game.menuConfirm ? MENU_CANCEL : MENU_RESTART, pointer) ? "secondary" : null
    setHover("overlay", Boolean(pointer) && (title || deadReady || entity.menuHover !== null || game.menuOpen))
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    const hover = { shop: entity.hoverShop ?? -1, cta: Boolean(entity.hoverCta), mouse: entity.mouse }
    if (game.state === "life") renderFilmText(ctx, api.getEntity("scene"), hover)
    if (game.state === "title") renderTitle(ctx, game, entity.time, hover)
    if (game.state === "dead") renderDeath(ctx, { ...game, ending: api.getEntity("scene").ending }, entity.time, hover)
    if (game.state === "reborn") renderReborn(ctx, game, entity.time)
    renderGameMenu(ctx, game, entity.menuHover)
  },
}

function drawMenuButton(ctx, rect, label, hot = false, color = NEON.cyan) {
  const [x, y, w, h] = rect
  asciiBox(ctx, x, y, w, h, { color, fill: "rgba(4,4,10,0.94)", size: 13, glow: hot ? 12 : 4 })
  glowText(ctx, label, x + w / 2, y + h / 2, { size: 13, weight: "bold", align: "center", baseline: "middle", color: hot ? CTA_HOT : NEON.ink, blur: hot ? 12 : 4 })
}

function renderGameMenu(ctx, game, hover) {
  ctx.save()
  ctx.translate(0, -HEIGHT)
  drawMenuButton(ctx, MENU_BUTTON, "[ MENU ]", hover === "button")
  if (!game.menuOpen) {
    ctx.restore()
    return
  }

  const [x, y, w, h] = MENU_BOX
  asciiBox(ctx, x, y, w, h, { color: game.menuConfirm ? NEON.red : NEON.cyan, fill: "rgba(4,4,10,0.97)", size: 13, glow: 12, title: game.menuConfirm ? "ERASE SAVE DATA?" : "LIFE MENU" })
  if (game.menuConfirm) {
    text(ctx, "This erases every life, memory, unlock, and score.", WIDTH / 2, y + 58, { size: 14, align: "center", color: NEON.ink })
    text(ctx, "This cannot be undone.", WIDTH / 2, y + 80, { size: 13, align: "center", color: NEON.red })
    drawMenuButton(ctx, MENU_CONFIRM, "ERASE ALL DATA", hover === "primary", NEON.red)
    drawMenuButton(ctx, MENU_CANCEL, "CANCEL", hover === "secondary", NEON.cyan)
    ctx.restore()
    return
  }

  text(ctx, "Restart from the beginning of this life?", WIDTH / 2, y + 54, { size: 14, align: "center", color: NEON.ink })
  drawMenuButton(ctx, MENU_RESTART, "START THIS LIFE OVER", hover === "secondary", NEON.cyan)
  drawMenuButton(ctx, MENU_RESET, "RESET ALL SAVED GAME DATA", hover === "primary", NEON.red)
  text(ctx, "Restart keeps your journal and upgrades.", WIDTH / 2, y + h - 18, { size: 12, align: "center", color: NEON.dim })
  ctx.restore()
}

// Location tag (bottom-left), the choice as a subtitle (bottom-right), and
// "Age N" title cards between turns — all fade in after a cut.
function renderFilmText(ctx, scene, { mouse } = {}) {
  const appear = Math.min(Math.max((scene.cutTime - CUT_SECONDS * 0.5) / 0.4, 0), 1)
  const y = -PANEL_TOP_Z - 46
  if (scene.current && appear > 0) {
    ctx.save()
    ctx.globalAlpha = appear
    const label = `> ${SCENES[scene.current].label.toUpperCase()}`
    const lw = textWidth(ctx, label, { size: 14, weight: "bold" }) + 36
    const tagHot = inRect([14, HEIGHT + y, lw, 26], mouse)
    asciiBox(ctx, 14, y, lw, 26, { color: tagHot ? NEON.cyan : "rgba(92,225,230,0.8)", fill: "rgba(4,4,10,0.85)", size: 13, glow: tagHot ? 10 : 0 })
    glowText(ctx, label, 14 + lw / 2, y + 13, { size: 14, weight: "bold", align: "center", baseline: "middle", color: tagHot ? CTA_HOT : NEON.cyan, blur: tagHot ? 14 : 8 })
    if (scene.caption) {
      const line = `${scene.caption.title} -- "${scene.caption.text}"`
      const room = WIDTH - lw - 60
      const size = fitSize(ctx, line, room - 36, { size: 14, min: 10 })
      const cw = Math.min(textWidth(ctx, line, { size }) + 36, room)
      const capHot = inRect([WIDTH - 14 - cw, HEIGHT + y, cw, 26], mouse)
      asciiBox(ctx, WIDTH - 14 - cw, y, cw, 26, { color: capHot ? NEON.ink : "rgba(244,236,255,0.45)", fill: "rgba(4,4,10,0.85)", size: 13, glow: capHot ? 8 : 0 })
      text(ctx, line, WIDTH - 14 - cw / 2, y + 13, { size, align: "center", baseline: "middle", color: capHot ? "#ffffff" : NEON.ink })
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

/** "> CLICK TO ..." prompt: pulses while idle, holds bright and underlined on hover. */
function renderCta(ctx, label, cx, y, time, { hot, size, alpha = 1 }) {
  ctx.save()
  ctx.globalAlpha = alpha * (hot ? 1 : 0.6 + 0.4 * Math.sin(time * 3))
  glowText(ctx, `${label}${blink(time) ? "_" : " "}`, cx, y, { size, weight: "bold", align: "center", color: hot ? CTA_HOT : NEON.ink, glow: NEON.cyan, blur: hot ? 24 : 14 })
  if (hot) {
    const w = textWidth(ctx, label, { size, weight: "bold" }) + 24
    asciiRule(ctx, cx - w / 2, y + size + 8, w, { char: "=", ends: "+", size: 13, color: NEON.cyan, glow: 10 })
  }
  ctx.restore()
}

function renderShop(ctx, game, cx, top, hoverIndex) {
  const { lives, bestScore, legacyPoints } = game.save
  const [bx, by, bw, bh] = SHOP_BOX
  asciiBox(ctx, bx, top + by, bw, bh, { color: "rgba(255,216,107,0.7)", fill: "rgba(4,4,10,0.85)", size: 13, title: `LEGACY SHOP // CLICK OR PRESS 1-${TUNING.legacy.shop.length}`, titleColor: NEON.amber })
  glowText(ctx, `LIVES ${lives}  |  ✦ JOURNAL ${journal(game.save)}%  |  LEGACY ${legacyPoints}  |  BEST ${bestScore}`, cx, top + 336, { size: 15, weight: "bold", align: "center", color: NEON.amber, blur: 8 })

  TUNING.legacy.shop.forEach((item, i) => {
    const [x, y, w, h] = shopItemRect(i)
    const owned = game.save.purchases.includes(item.id)
    const label = `${i + 1} ${item.name} (${owned ? "✓" : item.cost})`
    const midY = top + y + h / 2
    if (i !== hoverIndex) {
      text(ctx, label, x + w / 2, midY, { size: fitSize(ctx, label, w - 12, { size: 13, min: 9 }), align: "center", baseline: "middle", color: NEON.ink })
      return
    }
    // hovered: amber tint, bracket frame and glow
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.fillStyle = NEON.amber
    ctx.fillRect(x + 2, top + y, w - 4, h)
    ctx.restore()
    const framed = `[ ${label} ]`
    glowText(ctx, framed, x + w / 2, midY, { size: fitSize(ctx, framed, w - 4, { size: 13, min: 9, weight: "bold" }), weight: "bold", align: "center", baseline: "middle", color: NEON.amber, blur: 12 })
  })

  // one-line description of the hovered item (or a hint when nothing is hovered)
  const item = TUNING.legacy.shop[hoverIndex]
  let info = `Perks apply to every future life -- click an item or press 1-${TUNING.legacy.shop.length}`
  let color = NEON.dim
  if (item) {
    const { owned, affordable, status } = shopItemStatus(item, game.save)
    info = `${shopItemEffect(item)}  |  COST ${item.cost}  |  ${status}`
    color = owned ? NEON.green : affordable ? NEON.amber : NEON.red
  }
  text(ctx, info, cx, top + SHOP_INFO_Y, { size: fitSize(ctx, info, bw - 40, { size: 13, min: 9 }), align: "center", baseline: "middle", color })
}

function renderTitle(ctx, game, time, hover = {}) {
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

  const { lives } = game.save
  if (lives > 0) renderShop(ctx, game, cx, top, hover.shop ?? -1)

  const prompt = lives > 0 ? "> CLICK TO BE BORN AGAIN" : "> CLICK TO BE BORN"
  renderCta(ctx, prompt, cx, top + 456, time, { hot: hover.cta, size: 26 })
  const goals = `WIN: $${formatNumber(TUNING.wins.money)} | ${TUNING.wins.connections} CONNECTIONS | AGE ${TUNING.wins.age}`
  text(ctx, goals, cx, top + 500, { size: 14, weight: "bold", align: "center", color: NEON.amber })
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
  glowText(ctx, life.won ? "WON" : "R.I.P.", cx, y + 39, { size: 13, weight: "bold", align: "center", color: NEON.ink, blur: 8 })
  text(ctx, `${TUNING.start.age} - ${life.age}`, cx, y + 65, { size: 13, weight: "bold", align: "center", color: NEON.amber })
}

function renderDeath(ctx, game, time, hover = {}) {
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
    millionaire: "You made your first million. You win!",
    "well-connected": `${TUNING.wins.connections} people would cross town for you. You win!`,
    centenarian: "You lived to see 100. You win!",
    "early-death": "Your life ended unexpectedly.",
  }[life.ending] ?? "Your life came to a close."
  const report = game.report ?? {}
  const goals = life.completedAmbitions.map((id) => life.ambitions.find((item) => item.id === id)?.name).filter(Boolean)
  const names = life.achievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter(Boolean)

  const ending = game.ending
  if (ending) {
    const connected = life.ending === "well-connected"
    const title = (life.won ? ENDINGS.find((item) => item.id === life.ending)?.name ?? ending.title : ending.title).toUpperCase()
    const mark = connected ? "♥" : "★"
    const header = life.won ? `-=[ ${mark} YOU WON: ${title} ${mark} ]=-` : `-=[ ENDING: ${title} ]=-`
    glowText(ctx, header, cx, top, { size: 15, weight: "bold", align: "center", color: connected ? PINK : life.won ? NEON.amber : NEON.cyan, blur: 12 })
  }

  renderTombstone(ctx, cx, top + 20, life)

  glowText(ctx, `LIFE #${life.lifeNumber} ${life.won ? "WON" : "ENDED"} AT AGE ${life.age}`, cx, top + 132, { size: 28, weight: "bold", align: "center", color: NEON.ink, glow: NEON.magenta, blur: 12 })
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

  const stats = ["money", "happiness", "skill", "connections"].map((key) => `${STAT_STYLE[key].icon} ${formatNumber(life[key] ?? 0)}`).join("    ")
  text(ctx, stats, cx, top + 248, { size: 17, weight: "bold", align: "center", color: NEON.ink })
  const skillLine = `SKILLS: ${skillBreakdown(life) || "none learned"}`
  text(ctx, skillLine, cx, top + 272, { size: fitSize(ctx, skillLine, 720, { size: 13, min: 10 }), align: "center", color: STAT_STYLE.skill.color })
  const people = lifeContacts(life)
  const friends = people.slice(0, 8).map((c) => contactName(c.id))
  const peopleLine = people.length
    ? `♥ MET ${people.length}: ${friends.join(", ")}${people.length > 8 ? ", …" : ""}`
    : "♥ MET -- no one new this life"
  text(ctx, peopleLine, cx, top + 292, { size: fitSize(ctx, peopleLine, 720, { size: 13, min: 9 }), align: "center", color: PINK })
  const trophies = names.length ? `ACHIEVED: ${names.join(" | ")}` : "No achievements this time."
  text(ctx, trophies, cx, top + 314, { size: fitSize(ctx, trophies, 720, { size: 14, min: 10 }), align: "center", color: NEON.amber })
  const legacy = `Legacy: age ${report.agePoints ?? 0} | stats ${report.statPoints ?? 0} | discoveries ${report.discoveryPoints ?? 0} | goals ${report.ambitionPoints ?? 0}${report.winPoints ? ` | win ${report.winPoints}` : ""}`
  text(ctx, legacy, cx, top + 335, { size: fitSize(ctx, legacy, 720, { size: 12, min: 10 }), align: "center", color: NEON.dim })

  const memories = `✦ ${game.learnedThisLife} new memories | Journal ${journal(game.save)}%${goals.length ? ` | Goals: ${goals.join(", ")}` : ""}`
  const memSize = fitSize(ctx, memories, 680, { size: 17, min: 11, weight: "bold" })
  const memW = Math.min(textWidth(ctx, memories, { size: memSize, weight: "bold" }) + 60, 740)
  asciiBox(ctx, cx - memW / 2, top + 356, memW, 52, { color: "rgba(200,107,255,0.75)", fill: "rgba(4,4,10,0.85)", size: 13, glow: 6, title: "JOURNAL" })
  glowText(ctx, memories, cx, top + 383, { size: memSize, weight: "bold", align: "center", baseline: "middle", color: NEON.magenta, blur: 8 })

  if (game.deadTime >= DEAD_CLICK_DELAY) {
    ctx.globalAlpha = 1
    renderCta(ctx, "> CLICK TO REINCARNATE", cx, top + 440, time, { hot: hover.cta, size: 24, alpha: fade })
  }
  ctx.restore()
}
