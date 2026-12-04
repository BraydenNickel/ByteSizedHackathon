// Pure scene choice: which backdrop the film shows for a card, a year at home, or an ending.
import { CARD_SCENES, PLACE_SCENES, SCENES } from "../data/scenes.js"

export const RICH_MONEY = 1000000
export const SICK_HEALTH = 20

export function sceneForCard(card) {
  return CARD_SCENES[card?.id] ?? PLACE_SCENES[card?.place] ?? "street"
}

/** Where the film rests between choices — the world remembers how you're living. */
export function homeScene(life) {
  if (!life) return "street"
  if (life.health <= SICK_HEALTH) return "hospital"
  if (life.money >= RICH_MONEY) return "ending-mansion"
  if (life.age < 30) return "bedroom"
  if (life.age < 45) return "living-room"
  if (life.age < 60) return "kitchen"
  return "porch"
}

/** The closing shot behind the death screen. */
export function endingScene(life) {
  // A win always closes on its own scene.
  if (life.won && life.ending === "millionaire") return { scene: "ending-mansion", title: "Millionaire" }
  if (life.won && life.ending === "centenarian") return { scene: "ending-centenarian", title: "Centenarian" }
  if (life.won && life.ending === "well-connected") return { scene: "ending-party", title: "Well Connected" }
  if (life.flags?.criminalRecord) return { scene: "ending-prison", title: "Fallen" }
  if (life.ending === "millionaire" || life.money >= RICH_MONEY) return { scene: "ending-mansion", title: "Millionaire" }
  if (life.age >= 100) return { scene: "ending-centenarian", title: "Centenarian" }
  if (life.ending === "well-connected") return { scene: "ending-party", title: "Well Connected" }
  if (life.happiness >= 70) return { scene: "ending-party", title: "Beloved" }
  if (life.ending === "health-crisis" || life.health <= 0) return { scene: "hospital", title: "Gone Too Soon" }
  return { scene: "porch", title: "A Quiet End" }
}

export const isScene = (id) => Object.hasOwn(SCENES, id)
