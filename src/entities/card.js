// Four fixed card slots (card0..card3). Each draws game.life.hand[slot].
// Unknown cards show "???" — the reincarnation hook.
import { CARDS_BY_ID } from "@/data/cards.js"
import { CARD_SKILLS, SKILLS } from "@/data/skills.js"
import { SCENES } from "@/data/scenes.js"
import { sceneForCard } from "@/logic/scenes.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { CARD_H, CARD_W, CARD_XS, CARD_Z, PLACE_COLORS } from "@/layout.js"

import { asciiBox, effectLines, fitSize, glowText, NEON, setHover, STAT_STYLE, text, textWidth, wrapText } from "./draw.js"
import { skillGate } from "./hover.js"
import { cardConnectionOdds, formatChance, PINK, skillsMenuOpen } from "./skills-menu.js"

const SOCIAL_TIP = "Chance to meet someone — higher Charisma, better odds"

/** Draws coloured pieces on one centred line, shrinking the font until they fit. */
function drawSegments(ctx, segments, y, maxWidth) {
  const GAP = 6
  let size = 11
  const widthAt = (s) => segments.reduce((sum, seg) => sum + textWidth(ctx, seg.value, { size: s, weight: seg.weight }), 0) + GAP * (segments.length - 1)
  while (size > 8 && widthAt(size) > maxWidth) size--
  let x = -widthAt(size) / 2
  for (const seg of segments) {
    text(ctx, seg.value, x, y, { size, weight: seg.weight, color: seg.color })
    x += textWidth(ctx, seg.value, { size, weight: seg.weight }) + GAP
  }
}

function teachesLabel(cardId) {
  const skillId = CARD_SKILLS[cardId]
  if (!skillId) return null
  return `teaches ${(SKILLS.find((s) => s.id === skillId)?.name ?? skillId).toUpperCase()}`
}

const FRAME_IDLE = "rgba(150,140,210,0.7)"
const FRAME_HOT = "#9ff8fb" // brighter than NEON.cyan so the hovered card pops
const GLYPHS = "#@%*+=-:."
const DEAL_SECONDS = 0.45
const DEAL_STAGGER = 0.09
const HOVER_LIFT = 10

function isInside(entity, [px, , pz]) {
  const [x, , z] = entity.position
  return Math.abs(px - x) <= CARD_W / 2 && Math.abs(pz - z) <= CARD_H / 2
}

function cardIn(entity, game) {
  return game.life?.hand?.[entity.slot]
}

// Overshoots slightly then settles: cards "land" in place.
function easeOutBack(t) {
  const c = 1.7
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}

// A short line of flickering glyphs: the memory that isn't there yet.
function scramble(time, slot) {
  const tick = Math.floor(time * 8)
  let out = ""
  for (let i = 0; i < 13; i++) out += GLYPHS[(i * 7 + slot * 3 + tick * (i % 3 + 1)) % GLYPHS.length]
  return out
}

export const Card = {
  mouseMove(entity, position) {
    entity.inside = isInside(entity, position)
  },

  mouseClick(entity, position, api) {
    const game = api.getEntity("game")
    // the skills menu covers the cards and swallows clicks while it is open
    if (game.state !== "life" || skillsMenuOpen(api) || !isInside(entity, position)) return
    const cardId = cardIn(entity, game)
    // a card whose skill requirement isn't met can't be chosen (pickCard would refuse it anyway)
    if (cardId && skillGate(CARDS_BY_ID[cardId], game.life)?.met !== false) api.notify("cardPick", cardId)
  },

  cardChosen(entity, { slot }) {
    if (slot === entity.slot) entity.punch = 1
  },

  update(entity, dt, api) {
    const game = api.getEntity("game")
    const id = game.state === "life" ? cardIn(entity, game) : null
    entity.hover = Boolean(entity.inside) && !skillsMenuOpen(api)

    // A new card in this slot → deal it in, staggered by slot.
    if (id !== entity.cardId) {
      entity.cardId = id
      entity.dealTime = -entity.slot * DEAL_STAGGER
    }
    entity.dealTime += dt

    const gate = id && game.life ? skillGate(CARDS_BY_ID[id], game.life) : null
    const locked = !game.life || game.life.picked.length >= PICKS_PER_TURN || game.life.picked.includes(id) || gate?.met === false
    // Pointer only while a click would actually pick this card.
    setHover(`card${entity.slot}`, Boolean(id) && entity.hover && !locked && game.turnTimer <= 0 && entity.dealTime > 0)
    const target = entity.hover && !locked ? HOVER_LIFT : 0
    entity.lift += (target - entity.lift) * Math.min(1, dt * 14)
    entity.punch = Math.max(0, entity.punch - dt * 4)
  },

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state !== "life") return
    const card = CARDS_BY_ID[cardIn(entity, game)]
    if (!card) return

    const t = Math.min(Math.max(entity.dealTime / DEAL_SECONDS, 0), 1)
    if (t <= 0) return

    const known = game.save.known.includes(card.id)
    const picked = game.life.picked.includes(card.id)
    const gate = skillGate(card, game.life)
    const skillLocked = gate?.met === false && !picked
    const locked = game.life.picked.length >= PICKS_PER_TURN || skillLocked

    ctx.save()
    ctx.globalAlpha = Math.min(t * 2, 1)
    ctx.translate(0, (1 - easeOutBack(t)) * 200 - entity.lift)
    const scale = 1 + entity.punch * 0.08
    ctx.scale(scale, scale)
    ctx.rotate((1 - t) * (entity.slot - 1.5) * 0.12)

    const left = -CARD_W / 2
    const top = -CARD_H / 2
    const hot = entity.hover && !locked
    const frame = picked ? NEON.amber : hot ? FRAME_HOT : FRAME_IDLE

    // drop shadow grows as the card lifts
    ctx.fillStyle = "rgba(0,0,0,0.45)"
    ctx.fillRect(left + 4, top + 6 + entity.lift * 0.4, CARD_W, CARD_H)
    const box = asciiBox(ctx, left, top, CARD_W, CARD_H, {
      color: frame,
      fill: "rgba(6,6,14,0.94)",
      size: 13,
      style: picked ? "double" : "ascii",
      glow: hot && !picked ? 18 : picked ? 10 : 0,
    })
    if (hot && !picked) {
      ctx.fillStyle = "rgba(92,225,230,0.07)"
      ctx.fillRect(box.x, box.y, box.w, box.h)
    }

    // header band tinted with the place colour, name in bright mono
    ctx.save()
    ctx.globalAlpha *= 0.55
    ctx.fillStyle = PLACE_COLORS[card.place]
    ctx.fillRect(box.x + box.cw, box.y + 7, box.w - box.cw * 2, 24)
    ctx.restore()
    const nameSize = fitSize(ctx, card.name.toUpperCase(), CARD_W - 24, { size: 15, min: 10, weight: "bold" })
    glowText(ctx, card.name.toUpperCase(), 0, top + 19, { size: nameSize, weight: "bold", align: "center", baseline: "middle", color: "#fff", glow: PLACE_COLORS[card.place], blur: 8 })
    const place = `> ${SCENES[sceneForCard(card)].label.toUpperCase()}`
    // location, skill requirement and what it teaches share one line:
    // "> OFFICE  [REQ SKL 2 ✓]  teaches STUDY" (what it teaches stays hidden until remembered)
    const segments = [{ value: place, color: NEON.cyan }]
    if (gate) segments.push({ value: `[${gate.tag}${gate.met ? " ✓" : ""}]`, weight: "bold", color: gate.met ? STAT_STYLE.skill.color : NEON.red })
    const teaches = known ? teachesLabel(card.id) : null
    if (teaches) segments.push({ value: teaches, color: "rgba(138,180,255,0.85)" })
    drawSegments(ctx, segments, top + 38, CARD_W - 20)
    const social = cardConnectionOdds(game.life, card.id)

    if (known) {
      effectLines(card.effects).forEach(({ stat, n, label }, i) => {
        glowText(ctx, label, 0, top + 60 + i * 24, { size: 19, weight: "bold", align: "center", color: n > 0 ? STAT_STYLE[stat].color : "#ff8080", blur: 6 })
      })
      const lines = wrapText(ctx, card.text, CARD_W - 28, { size: 11, maxLines: 2 })
      lines.forEach((line, i) => {
        text(ctx, line, 0, top + CARD_H - 22 - (lines.length - 1 - i) * 13, { size: 11, align: "center", color: NEON.dim, baseline: "middle" })
      })
    } else {
      // gently pulsing, glowing question marks over a line of scrambled memory
      const pulse = 1 + Math.sin(entity.dealTime * 4 + entity.slot) * 0.06
      ctx.save()
      ctx.translate(0, top + 92)
      ctx.scale(pulse, pulse)
      glowText(ctx, "???", 0, 0, { size: 46, weight: "bold", align: "center", baseline: "middle", color: NEON.magenta, blur: 18 + Math.sin(entity.dealTime * 4) * 6 })
      ctx.restore()
      text(ctx, scramble(entity.dealTime, entity.slot), 0, top + 128, { size: 12, align: "center", color: "rgba(200,107,255,0.55)" })
      text(ctx, "NOT YET REMEMBERED", 0, top + CARD_H - 22, { size: 11, align: "center", baseline: "middle", color: NEON.dim })
    }

    if (picked) {
      // Light dim + a corner badge, so the effects stay readable.
      ctx.fillStyle = "rgba(0,0,0,0.2)"
      ctx.fillRect(box.x, top + 34, box.w, box.h - 34)
      ctx.fillStyle = NEON.amber
      ctx.shadowColor = NEON.amber
      ctx.shadowBlur = 12
      ctx.fillRect(left + CARD_W - 96, top - 12, 100, 22)
      ctx.shadowBlur = 0
      text(ctx, "[✓ CHOSEN]", left + CARD_W - 46, top - 1, { size: 13, weight: "bold", align: "center", baseline: "middle", color: "#14101e" })
    } else if (hot) {
      // "> PRESS n / CLICK" cut into the bottom edge of the frame
      const hint = `[ > PRESS ${entity.slot + 1} / CLICK ]`
      const hw = textWidth(ctx, hint, { size: 12, weight: "bold" }) + 8
      const hy = box.y + box.h
      ctx.fillStyle = "#04040a"
      ctx.fillRect(-hw / 2, hy - 8, hw, 16)
      glowText(ctx, hint, 0, hy, { size: 12, weight: "bold", align: "center", baseline: "middle", color: FRAME_HOT, glow: NEON.cyan, blur: 10 })
    } else if (locked) {
      ctx.fillStyle = "rgba(4,4,10,0.55)"
      ctx.fillRect(box.x - box.cw / 2, box.y - 7, box.w + box.cw, box.h + 14)
    }

    if (skillLocked) {
      // can't be chosen with the current skill: a lock badge across the middle
      const badge = `🔒 ${gate.lock}`
      const bw = textWidth(ctx, badge, { size: 14, weight: "bold" }) + 24
      asciiBox(ctx, -bw / 2, top + CARD_H / 2 - 13, bw, 26, { color: STAT_STYLE.skill.color, fill: "rgba(4,4,10,0.92)", size: 13, glow: 8 })
      glowText(ctx, badge, 0, top + CARD_H / 2, { size: 14, weight: "bold", align: "center", baseline: "middle", color: STAT_STYLE.skill.color, blur: 8 })
    }

    const gateTip = entity.hover && gate && !picked
    if (social.possible && !gateTip) {
      // social card: a small pink odds tag cut into the top-left of the frame
      const tag = social.chance == null ? "[♥]" : `[♥ ${formatChance(social.chance)}]`
      const tw = textWidth(ctx, tag, { size: 11, weight: "bold" }) + 6
      ctx.fillStyle = "#04040a"
      ctx.fillRect(box.x + 8, box.y - 8, tw, 16)
      glowText(ctx, tag, box.x + 11, box.y, { size: 11, weight: "bold", baseline: "middle", color: PINK, blur: entity.hover ? 12 : 6 })
    }

    if (entity.hover && social.possible && !picked) {
      // hover explains the ♥ tag in a small box above the card
      const lines = wrapText(ctx, SOCIAL_TIP, CARD_W + 20, { size: 11, maxLines: 2 })
      const w = Math.max(...lines.map((line) => textWidth(ctx, line, { size: 11 }))) + 30
      const h = lines.length * 14 + 14
      const y = box.y - 16 - h
      asciiBox(ctx, -w / 2, y, w, h, { color: PINK, fill: "rgba(4,4,10,0.94)", size: 12, glow: 8 })
      lines.forEach((line, i) => text(ctx, line, 0, y + 14 + i * 14, { size: 11, align: "center", baseline: "middle", color: NEON.ink }))
    }

    if (gateTip) {
      // hover explains the requirement, cut into the top edge of the frame
      const why = `[ ${gate.explain} ]`
      const size = fitSize(ctx, why, CARD_W - 12, { size: 11, min: 8, weight: "bold" })
      const ww = textWidth(ctx, why, { size, weight: "bold" }) + 6
      ctx.fillStyle = "#04040a"
      ctx.fillRect(-ww / 2, box.y - 8, ww, 16)
      text(ctx, why, 0, box.y, { size, weight: "bold", align: "center", baseline: "middle", color: gate.met ? STAT_STYLE.skill.color : NEON.red })
    }

    ctx.restore()
  },
}

export function createCard(slot) {
  return {
    type: "Card",
    slot,
    position: [CARD_XS[slot], 0, CARD_Z],
    layer: 5,
    hover: false,
    inside: false,
    cardId: null,
    dealTime: 0,
    lift: 0,
    punch: 0,
  }
}
