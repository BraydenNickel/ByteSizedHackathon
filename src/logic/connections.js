// Pure connection rules: social cards may introduce a contact. The odds scale
// with charisma (the happiness stat, shown in the UI as CHA). Named contacts are
// flavour stored in life.contacts; the numeric 👥 stat is life.connections, and
// charisma scales every 👥 gain. No engine imports.
import { CONTACTS, SOCIAL_CARDS } from "../data/connections.js"
import { TUNING } from "../data/tuning.js"

const CONTACTS_BY_ID = Object.fromEntries(CONTACTS.map((contact) => [contact.id, contact]))

/** Chance (0–1) that a social card makes a connection at this charisma. */
export function connectionChance(happiness) {
  const { baseChance, perPoint, minChance, maxChance } = TUNING.connections
  return clamp(baseChance + (happiness - 50) * perPoint, minChance, maxChance)
}

/** { chance, possible } for picking `cardId` now. Impossible when the card isn't social or everyone it introduces is met. */
export function connectionOdds(life, cardId) {
  const possible = unmetContacts(life, cardId).length > 0
  return { chance: possible ? connectionChance(life.happiness) : 0, possible }
}

/** Charisma multiplier on 👥 gains: 0 → ×0.5, 50 → ×1.0, 100 → ×1.5. */
export function charismaFactor(happiness) {
  const { factorBase, factorSpan, minFactor, maxFactor } = TUNING.connections
  return clamp(factorBase + (happiness ?? 0) / factorSpan, minFactor, maxFactor)
}

/** A 👥 delta after charisma: gains scale (at least +1), losses pass through unscaled. */
export function scaleConnectionGain(delta, happiness) {
  if (!(delta > 0)) return delta
  return Math.max(1, Math.round(delta * charismaFactor(happiness)))
}

/** `effects` with any 👥 gain scaled by charisma. Returns the same object when there is no gain. */
export function scaleConnectionGains(effects, happiness) {
  if (!(effects?.connections > 0)) return effects
  return { ...effects, connections: scaleConnectionGain(effects.connections, happiness) }
}

/** Roll for a new connection. Returns { life, contact } where contact is a CONTACTS entry or null; a hit appends to life.contacts and never changes 👥. Never mutates `life`. */
export function rollConnection(life, cardId, rng) {
  const unmet = unmetContacts(life, cardId)
  if (!unmet.length) return { life, contact: null }
  if (rng() >= connectionChance(life.happiness)) return { life, contact: null }
  const contact = CONTACTS_BY_ID[unmet[Math.floor(rng() * unmet.length)]] ?? null
  if (!contact) return { life, contact: null }
  return { life: { ...life, contacts: [...(life.contacts ?? []), { id: contact.id, age: life.age }] }, contact }
}

function unmetContacts(life, cardId) {
  const met = new Set((life.contacts ?? []).map((item) => item.id))
  return (SOCIAL_CARDS[cardId] ?? []).filter((id) => !met.has(id))
}

function clamp(value, min, max) { return Math.min(Math.max(value, min), max) }
