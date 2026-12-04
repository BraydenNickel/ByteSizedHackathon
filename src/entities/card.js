// Four fixed card slots (card0..card3). Each draws game.life.hand[slot].
// Unknown cards show "???" — the reincarnation hook.
import { CARDS_BY_ID } from "@/data/cards.js"
import { SCENES } from "@/data/scenes.js"
import { sceneForCard } from "@/logic/scenes.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { CARD_H, CARD_W, CARD_XS, CARD_Z, COLORS, PLACE_COLORS } from "@/layout.js"

import { formatEffects, MONO, roundRect, text, textWidth } from "./draw.js"

const STAT_COLOR = { "♥": COLORS.health, $: COLORS.money, "☺": COLORS.happiness, "★": COLORS.skill }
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

export const Card = {
  mouseMove(entity, position) {
    entity.hover = isInside(entity, position)
  },

  mouseClick(entity, position, api) {
    const game = api.getEntity("game")
    if (game.state !== "life" || !isInside(entity, position)) return
    const cardId = cardIn(entity, game)
    if (cardId) api.notify("cardPick", cardId)
  },

  cardChosen(entity, { slot }) {
    if (slot === entity.slot) entity.punch = 1
  },

  update(entity, dt, api) {
    const game = api.getEntity("game")
    const id = game.state === "life" ? cardIn(entity, game) : null

    // A new card in this slot → deal it in, staggered by slot.
    if (id !== entity.cardId) {
      entity.cardId = id
      entity.dealTime = -entity.slot * DEAL_STAGGER
    }
    entity.dealTime += dt

    const locked = !game.life || game.life.picked.length >= PICKS_PER_TURN || game.life.picked.includes(id)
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
    const locked = game.life.picked.length >= PICKS_PER_TURN

    ctx.save()
    ctx.globalAlpha = Math.min(t * 2, 1)
    ctx.translate(0, (1 - easeOutBack(t)) * 200 - entity.lift)
    const scale = 1 + entity.punch * 0.08
    ctx.scale(scale, scale)
    ctx.rotate((1 - t) * (entity.slot - 1.5) * 0.12)

    const left = -CARD_W / 2
    const top = -CARD_H / 2
    const border = picked ? "#ffd86b" : entity.hover && !locked ? "#5ce1e6" : "#3a3560"

    // drop shadow grows as the card lifts
    roundRect(ctx, left + 4, top + 6 + entity.lift * 0.4, CARD_W, CARD_H, 14, "rgba(0,0,0,0.35)")
    roundRect(ctx, left, top, CARD_W, CARD_H, 14, "#11101c", border)
    roundRect(ctx, left, top, CARD_W, 34, [14, 14, 0, 0], PLACE_COLORS[card.place])

    // long names shrink to fit the header
    let nameSize = 16
    while (nameSize > 11 && textWidth(ctx, card.name, { size: nameSize, weight: "bold" }) > CARD_W - 16) nameSize--
    text(ctx, card.name, 0, top + 17, { size: nameSize, weight: "bold", align: "center", baseline: "middle", color: "#fff" })
    text(ctx, `▌ ${SCENES[sceneForCard(card)].label.toUpperCase()}`, 0, top + 42, { size: 11, font: MONO, align: "center", color: "#5ce1e6" })

    if (known) {
      formatEffects(card.effects).forEach((line, i) => {
        const icon = line.split(" ").at(-1)
        text(ctx, line, 0, top + 64 + i * 24, { size: 20, weight: "bold", align: "center", color: STAT_COLOR[icon] })
      })
      text(ctx, card.text, 0, top + CARD_H - 24, { size: 12, align: "center", color: COLORS.dim })
    } else {
      // gently pulsing question marks
      const pulse = 1 + Math.sin(entity.dealTime * 4 + entity.slot) * 0.06
      ctx.save()
      ctx.translate(0, top + 98)
      ctx.scale(pulse, pulse)
      text(ctx, "???", 0, -22, { size: 42, weight: "bold", align: "center", color: COLORS.memory })
      ctx.restore()
      text(ctx, "Not yet remembered", 0, top + CARD_H - 24, { size: 12, align: "center", color: COLORS.dim })
    }

    if (picked) {
      // Light dim + a corner badge, so the effects stay readable.
      ctx.fillStyle = "rgba(0,0,0,0.2)"
      ctx.fillRect(left, top + 34, CARD_W, CARD_H - 34)
      roundRect(ctx, left + CARD_W - 92, top - 12, 96, 24, 12, "#ffd86b")
      text(ctx, "✓ CHOSEN", left + CARD_W - 44, top - 7, { size: 13, weight: "bold", align: "center", color: "#1b1426" })
    } else if (locked) {
      roundRect(ctx, left, top, CARD_W, CARD_H, 14, "rgba(13,11,26,0.5)")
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
    cardId: null,
    dealTime: 0,
    lift: 0,
    punch: 0,
  }
}
