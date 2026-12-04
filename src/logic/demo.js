// Demo mode (`?demo` in the URL): a fresh memory every load, nothing saved, and
// the next life's hand leads with cards you already lived so the reveal shows on stage.
import { drawHand, HAND_SIZE, isChoiceEligible } from "./life.js"

export const DEMO_KNOWN_IN_HAND = 2

export function isDemo(search = globalThis.location?.search ?? "") {
  return new URLSearchParams(search).has("demo")
}

/** Like drawHand, but up to DEMO_KNOWN_IN_HAND remembered cards are guaranteed a slot. */
export function demoHand(rng, cards, life, save, n = HAND_SIZE) {
  const eligible = cards.filter((card) => isChoiceEligible(card, life, save))
  const known = eligible.filter((card) => save?.known?.includes(card.id))
  const lead = drawHand(rng, known, Math.min(DEMO_KNOWN_IN_HAND, n), null)
  const rest = drawHand(rng, eligible.filter((card) => !lead.includes(card.id)), n - lead.length, null)
  return [...lead, ...rest]
}
