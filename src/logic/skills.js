// Pure named-skill rules. life.skills is { [skillId]: level }; the levels always
// sum to life.skill, which still gates cards. No engine imports.
import { CARD_SKILLS, DEFAULT_SKILL } from "../data/skills.js"

/** The skill a card teaches (DEFAULT_SKILL when it isn't mapped). */
export function skillFor(cardId) {
  return CARD_SKILLS[cardId] ?? DEFAULT_SKILL
}

/**
 * New skills object after a change of `delta` total levels.
 * Gains go to `skillId`; losses rust the highest-level skill first, never below 0.
 */
export function adjustSkills(skills = {}, delta = 0, skillId = DEFAULT_SKILL) {
  const next = { ...skills }
  if (delta > 0) next[skillId] = (next[skillId] ?? 0) + delta
  let remaining = delta < 0 ? -delta : 0
  while (remaining > 0) {
    const top = highest(next)
    if (!top) break
    const taken = Math.min(remaining, next[top])
    next[top] -= taken
    remaining -= taken
    if (next[top] <= 0) delete next[top]
  }
  return next
}

/** Every card gated by a minimum skill, with whether this life has reached it. Sorted by minSkill. */
export function skillUnlocks(life, cards) {
  return cards
    .filter((card) => card.requires?.minSkill > 0)
    .map((card) => ({ card, minSkill: card.requires.minSkill, unlocked: life.skill >= card.requires.minSkill }))
    .sort((a, b) => a.minSkill - b.minSkill)
}

// Highest level wins; ties break by id so rust is deterministic.
function highest(skills) {
  const ids = Object.keys(skills).filter((id) => skills[id] > 0).sort()
  return ids.reduce((best, id) => (best == null || skills[id] > skills[best] ? id : best), null)
}
