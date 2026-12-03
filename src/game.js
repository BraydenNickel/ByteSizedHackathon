// Wiring only: which types exist and which entities start in the world.
// Lead owns this file. Add entities/types here when a teammate's piece is ready.
import { loadSave } from "@/logic/memory.js"
import { GROUND_Z, HEIGHT, PLACE_X, WIDTH } from "@/layout.js"

import { Card, createCard } from "./entities/card.js"
import { Game, REBORN_SECONDS } from "./entities/game-flow.js"
import { Hud, Overlay, Toasts } from "./entities/ui.js"
import { Background, createPlace, Person, Place, Soul } from "./entities/world.js"

export function createConfig(storage = globalThis.localStorage) {
  return {
    types: { Game, Background, Place, Person, Soul, Card, Hud, Toasts, Overlay },

    entities: {
      game: {
        type: "Game",
        size: [WIDTH, HEIGHT],
        backgroundColor: "#0d0b1a",
        pixelated: true,
        state: "title",
        save: loadSave(storage),
        life: null,
        turnTimer: 0,
        rebornTimer: 0,
        rebornSeconds: REBORN_SECONDS,
        deadTime: 0,
        score: 0,
        newBest: false,
        learnedThisLife: 0,
      },

      background: { type: "Background", position: [0, 0, 0], layer: -10 },

      home: createPlace("home", "HOME"),
      school: createPlace("school", "SCHOOL"),
      office: createPlace("office", "OFFICE"),
      gym: createPlace("gym", "GYM"),
      bar: createPlace("bar", "BAR"),

      person: {
        type: "Person",
        position: [PLACE_X.home, 0, GROUND_Z],
        targetX: PLACE_X.home,
        pose: "idle",
        animTime: 0,
        happyTimer: 0,
        flip: false,
        arrived: true,
        dead: false,
        hidden: false,
        layer: 2,
      },
      soul: { type: "Soul", position: [PLACE_X.home, 0, GROUND_Z + 40], animTime: 0, layer: 3 },

      card0: createCard(0),
      card1: createCard(1),
      card2: createCard(2),
      card3: createCard(3),

      hud: { type: "Hud", position: [0, 0, HEIGHT], delta: {}, deltaTimer: 0, layer: 8 },
      toasts: { type: "Toasts", position: [WIDTH / 2, 0, HEIGHT - 54], items: [], layer: 9 },
      overlay: { type: "Overlay", position: [0, 0, 0], time: 0, layer: 10 },
    },
  }
}

export default createConfig()
