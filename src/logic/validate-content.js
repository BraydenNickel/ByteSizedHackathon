import { CARDS } from "../data/cards.js"
import { AGE_BANDS } from "../data/tuning.js"
import { DEV_LOG_CONFIG } from "../data/dev-logging.js"
import { PLACE_X } from "../layout.js"
import { log } from "./logger.js"

const KNOWN_FLAGS = new Set(["partner", "kids", "career", "criminalRecord", "inDebt", "grandkids"])
const KNOWN_SKILLS = new Set(["skill"])

export function validateContent() {
  if (!DEV_LOG_CONFIG.enabled) return
  const ids = new Set()
  for (const card of CARDS) {
    if (ids.has(card.id)) log("warn", "validation", "Duplicate choice id", { id: card.id })
    ids.add(card.id)
    if (!(card.place in PLACE_X)) log("warn", "validation", "Choice references missing scene/place", { choiceId: card.id, place: card.place, fallback: "choice remains in data but has no mapped destination" })
    const requirements = card.requires ?? {}
    const flagNames = [...(requirements.flag ? [requirements.flag] : []), ...(requirements.flags ?? [])]
    for (const flag of flagNames) if (!KNOWN_FLAGS.has(flag)) log("warn", "validation", "Unknown choice flag", { choiceId: card.id, flag })
    for (const skill of [...(requirements.skill ? [requirements.skill] : []), ...(card.skills ?? [])]) {
      if (!KNOWN_SKILLS.has(skill)) log("warn", "validation", "Unknown skill name", { choiceId: card.id, skill })
    }
  }
  for (const band of AGE_BANDS) {
    const cards = CARDS.filter((card) => card.band === band.id)
    if (cards.length < 12) log("warn", "validation", "Age band has fewer than 12 choices", { band: band.id, count: cards.length, minimum: 12 })
    if (!cards.some((card) => card.slot === "tempting" || card.tags?.includes("gambling") || card.sets?.criminalRecord)) {
      log("warn", "validation", "Age band has no immoral or gambling choice", { band: band.id })
    }
    if (!cards.some((card) => (card.requires?.minSkill ?? 0) > 0 || card.requires?.skill)) {
      log("warn", "validation", "Age band has no skill-gated choice", { band: band.id })
    }
  }
  log("info", "validation", "Choice data validation complete", { choices: CARDS.length, bands: AGE_BANDS.length })
}
