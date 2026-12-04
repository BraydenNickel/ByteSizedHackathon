// Wiring only: which types exist and which entities start in the world.
// Lead owns this file. Add entities/types here when a teammate's piece is ready.
import { createKeyboardEntity, keyboard } from "@inglorious/engine/behaviors/input/keyboard.js"
import { createParticles } from "@inglorious/engine/behaviors/particles.js"

import { isDemo } from "@/logic/demo.js"
import { emptySave, loadSave } from "@/logic/memory.js"
import { GROUND_Z, HEIGHT, STAGE_X, WIDTH } from "@/layout.js"

import { Card, createCard } from "./entities/card.js"
import { Codex, createCodex } from "./entities/codex.js"
import { Camera, createCamera, Effects, Floaters, Particles } from "./entities/effects.js"
import { Game, REBORN_SECONDS } from "./entities/game-flow.js"
import { createSound, Sound } from "./entities/sound.js"
import { createTap, Tap } from "./entities/tap.js"
import { createSkillsMenu, SkillsMenu } from "./entities/skills-menu.js"
import { Hud, Overlay, Toasts } from "./entities/ui.js"
import { createScene, Scene } from "./entities/scene.js"
import { Background, Person, Soul } from "./entities/world.js"

export function createConfig(storage = globalThis.localStorage, demo = isDemo()) {
  return {
    types: {
      Game,
      Scene,
      Background,
      Person,
      Soul,
      Card,
      Hud,
      Toasts,
      Overlay,
      Particles,
      Effects,
      Camera,
      Floaters,
      Keyboard: [keyboard()],
      Codex,
      SkillsMenu,
      Sound,
      Tap,
    },

    entities: {
      game: {
        type: "Game",
        size: [WIDTH, HEIGHT],
        backgroundColor: "#0d0b1a",
        pixelated: true,
        state: "title",
        demo,
        save: demo ? emptySave() : loadSave(storage),
        saveStorage: demo ? null : storage,
        menuOpen: false,
        menuConfirm: false,
        life: null,
        turnTimer: 0,
        rebornTimer: 0,
        rebornSeconds: REBORN_SECONDS,
        deadTime: 0,
        score: 0,
        newBest: false,
        learnedThisLife: 0,
      },

      scene: createScene(),
      background: { type: "Background", position: [0, 0, 0], layer: -10 },
      camera: createCamera(),
      keyboard: createKeyboardEntity(),

      // effects
      sparks: createParticles({ id: "sparks", capacity: 512, size: [6, 6, 0], layer: 7 }),
      effects: { type: "Effects", time: 0, smokeTimer: 0 },
      floaters: { type: "Floaters", position: [0, 0, 0], items: [], layer: 6 },

      person: {
        type: "Person",
        position: [STAGE_X, 0, GROUND_Z],
        targetX: STAGE_X,
        pose: "idle",
        animTime: 0,
        happyTimer: 0,
        flip: false,
        arrived: true,
        enterLeft: false,
        dead: false,
        hidden: false,
        layer: 2,
      },
      soul: { type: "Soul", position: [STAGE_X, 0, GROUND_Z + 40], animTime: 0, layer: 3 },

      card0: createCard(0),
      card1: createCard(1),
      card2: createCard(2),
      card3: createCard(3),

      hud: { type: "Hud", position: [0, 0, HEIGHT], delta: {}, deltaTimer: 0, shown: {}, time: 0, layer: 8 },
      toasts: { type: "Toasts", position: [WIDTH / 2, 0, HEIGHT - 54], items: [], layer: 9 },
      overlay: { type: "Overlay", position: [0, 0, 0], time: 0, layer: 10 },
      codex: createCodex(),
      skills: createSkillsMenu(),
      sound: createSound(),
      tap: createTap(),
    },
  }
}

export default createConfig()
