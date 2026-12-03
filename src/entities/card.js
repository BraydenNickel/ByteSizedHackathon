// Four fixed card slots (card0..card3). Each draws game.life.hand[slot].
// Unknown cards show "???" — the reincarnation hook.
import { CARDS_BY_ID } from "@/data/cards.js"
import { PICKS_PER_TURN } from "@/logic/life.js"
import { CARD_H, CARD_W, CARD_XS, CARD_Z, COLORS, PLACE_COLORS } from "@/layout.js"

import { formatEffects, roundRect, text } from "./draw.js"

const STAT_COLOR = { "♥": COLORS.health, $: COLORS.money, "☺": COLORS.happiness, "★": COLORS.skill }

function isInside(entity, [px, , pz]) {
  const [x, , z] = entity.position
  return Math.abs(px - x) <= CARD_W / 2 && Math.abs(pz - z) <= CARD_H / 2
}

function cardIn(entity, game) {
  return game.life?.hand?.[entity.slot]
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

  render(entity, ctx, api) {
    const game = api.getEntity("game")
    if (game.state !== "life") return
    const card = CARDS_BY_ID[cardIn(entity, game)]
    if (!card) return

    const known = game.save.known.includes(card.id)
    const picked = game.life.picked.includes(card.id)
    const locked = game.life.picked.length >= PICKS_PER_TURN
    const lift = entity.hover && !picked && !locked ? -8 : 0
    const left = -CARD_W / 2
    const top = -CARD_H / 2 + lift

    roundRect(ctx, left, top, CARD_W, CARD_H, 14, "#2a2445", picked ? "#ffd86b" : entity.hover && !locked ? "#ffffff" : "#4a4170")
    roundRect(ctx, left, top, CARD_W, 34, [14, 14, 0, 0], PLACE_COLORS[card.place])

    text(ctx, card.name, 0, top + 9, { size: 16, weight: "bold", align: "center", color: "#fff" })
    text(ctx, card.place.toUpperCase(), 0, top + 42, { size: 11, align: "center", color: COLORS.dim })

    if (known) {
      formatEffects(card.effects).forEach((line, i) => {
        const icon = line.split(" ").at(-1)
        text(ctx, line, 0, top + 64 + i * 24, { size: 20, weight: "bold", align: "center", color: STAT_COLOR[icon] })
      })
      text(ctx, card.text, 0, top + CARD_H - 24, { size: 12, align: "center", color: COLORS.dim })
    } else {
      text(ctx, "???", 0, top + 76, { size: 42, weight: "bold", align: "center", color: COLORS.memory })
      text(ctx, "Not yet remembered", 0, top + CARD_H - 24, { size: 12, align: "center", color: COLORS.dim })
    }

    if (picked) {
      ctx.fillStyle = "rgba(0,0,0,0.45)"
      ctx.fillRect(left, top, CARD_W, CARD_H)
      text(ctx, "CHOSEN", 0, top + CARD_H / 2 - 12, { size: 24, weight: "bold", align: "center", color: "#ffd86b" })
    }
  },
}

export function createCard(slot) {
  return { type: "Card", slot, position: [CARD_XS[slot], 0, CARD_Z], layer: 5, hover: false }
}
