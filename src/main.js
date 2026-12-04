import { Engine } from "@inglorious/engine/core/engine.js"
import { createRenderer } from "@inglorious/renderer-2d/index.js"

import { log } from "@/logic/logger.js"
import { validateContent } from "./logic/validate-content.js"
import game from "./game.js"

validateContent()
log("info", "sceneFlow", "Application startup", { scene: "title", montage: "none; scenes and montage assets are not used by this project" })
const canvas = document.getElementById("canvas")
const engine = new Engine(createRenderer(canvas), game)
await engine.init()
engine.start()
log("info", "sceneFlow", "Engine started", { scene: "title" })
