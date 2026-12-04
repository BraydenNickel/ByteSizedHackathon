// The film: one full-width AI backdrop per shot. Cuts dip through black, each
// shot slowly pushes in, and the title screen plays a trailer reel.
import { CARDS_BY_ID } from "@/data/cards.js"
import { SCENES, sceneUrl, TITLE_REEL } from "@/data/scenes.js"
import { endingScene, homeScene, sceneForCard } from "@/logic/scenes.js"
import { GROUND_Z, HEIGHT, PANEL_TOP_Z, WIDTH } from "@/layout.js"

export const CUT_SECONDS = 0.6
export const TITLE_CARD_SECONDS = 2
const REEL_SECONDS = 4.5
const PUSH_IN = 0.06 // how far each shot zooms over PUSH_SECONDS
const PUSH_SECONDS = 12
const SHOT_H = (WIDTH * 9) / 16

// --- image cache (browser only; tests run without images) -------------------
const images = {}

function image(id) {
  if (!id || !SCENES[id] || typeof Image === "undefined") return null
  if (!images[id]) {
    const img = new Image()
    img.src = sceneUrl(id)
    images[id] = img
  }
  const img = images[id]
  return img.complete && img.naturalWidth ? img : null
}

/** 0 → black, 1 → the shot fully visible. Characters fade with the shot. */
export function shotVisibility(scene) {
  if (!scene) return 1
  const t = scene.cutTime / CUT_SECONDS
  if (t >= 1) return 1
  if (!scene.previous) return t
  return t < 0.5 ? 1 - t * 2 : t * 2 - 1
}

function cut(entity, id) {
  if (id === entity.current) return
  entity.previous = entity.current
  entity.prevShot = entity.shotTime
  entity.current = id
  entity.cutTime = 0
  entity.shotTime = 0
}

function titleCard(entity, title, subtitle) {
  entity.titleCard = { title, subtitle }
  entity.titleTime = 0
}

export const Scene = {
  lifeStart(entity, _, api) {
    const life = api.getEntity("game").life
    cut(entity, homeScene(life))
    entity.caption = null
    entity.ending = null
    titleCard(entity, `Life #${life.lifeNumber}`, `Age ${life.age} · ${life.backgroundName ?? ""}`)
  },

  cardChosen(entity, { cardId }) {
    const card = CARDS_BY_ID[cardId]
    cut(entity, sceneForCard(card))
    entity.caption = { title: card.name, text: card.text }
  },

  turnEnded(entity, _, api) {
    const life = api.getEntity("game").life
    cut(entity, homeScene(life))
    entity.caption = null
    titleCard(entity, `Age ${life.age}`, null)
  },

  personDie(entity, _, api) {
    entity.ending = endingScene(api.getEntity("game").life)
    entity.caption = null
    cut(entity, entity.ending.scene)
  },

  reincarnate(entity) {
    cut(entity, null)
  },

  update(entity, dt, api) {
    if (!entity.preloaded) {
      Object.keys(SCENES).forEach(image)
      entity.preloaded = true
    }
    entity.cutTime += dt
    entity.shotTime += dt
    entity.titleTime += dt

    if (api.getEntity("game").state === "title") {
      entity.reelTime += dt
      if (entity.reelIndex < 0 || entity.reelTime >= REEL_SECONDS) {
        entity.reelIndex = (entity.reelIndex + 1) % TITLE_REEL.length
        entity.reelTime = 0
        cut(entity, TITLE_REEL[entity.reelIndex])
      }
    }
  },

  render(entity, ctx, api) {
    // During a life the shot sits above the card panel; title/death/reborn get the full screen.
    const full = api.getEntity("game").state !== "life"
    ctx.fillStyle = "#000"
    ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT)

    const t = entity.cutTime / CUT_SECONDS
    const showingPrevious = t < 0.5 && entity.previous
    const id = showingPrevious ? entity.previous : entity.current
    drawShot(ctx, id, showingPrevious ? entity.prevShot + entity.cutTime : entity.shotTime, full)

    vignette(ctx, full ? 0 : PANEL_TOP_Z)
    const black = 1 - shotVisibility(entity)
    if (black > 0) {
      ctx.fillStyle = `rgba(0,0,0,${black})`
      ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT)
    }
  },
}

function drawShot(ctx, id, time, full) {
  const img = image(id)
  if (!img) return
  const zoom = 1 + PUSH_IN * Math.min(time / PUSH_SECONDS, 1)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  if (full) {
    // cover the whole canvas, pushing in on the centre
    const w = (HEIGHT * 16) / 9
    ctx.translate(WIDTH / 2, -HEIGHT / 2)
    ctx.scale(zoom, zoom)
    ctx.drawImage(img, -w / 2, -HEIGHT / 2, w, HEIGHT)
  } else {
    // pin the scene's floor to the ground line the person stands on
    const groundY = -GROUND_Z
    const top = groundY - SCENES[id].floorY * SHOT_H
    ctx.translate(WIDTH / 2, groundY)
    ctx.scale(zoom, zoom)
    ctx.translate(-WIDTH / 2, -groundY)
    ctx.drawImage(img, 0, top, WIDTH, SHOT_H)
  }
  ctx.restore()
}

// Darkened edges + faint scanlines: a CRT film frame around the ASCII art.
function vignette(ctx, panelTop) {
  const bandBottom = -panelTop
  const glow = ctx.createRadialGradient(WIDTH / 2, -HEIGHT + 200, 120, WIDTH / 2, -HEIGHT + 200, 620)
  glow.addColorStop(0, "rgba(0,0,0,0)")
  glow.addColorStop(1, "rgba(0,0,0,0.6)")
  ctx.fillStyle = glow
  ctx.fillRect(0, -HEIGHT, WIDTH, HEIGHT - panelTop)
  ctx.fillStyle = "rgba(0,0,0,0.12)"
  for (let y = -HEIGHT; y < bandBottom; y += 3) ctx.fillRect(0, y, WIDTH, 1)
}

export function createScene() {
  return {
    type: "Scene",
    position: [0, 0, 0],
    layer: -20,
    current: null,
    previous: null,
    cutTime: CUT_SECONDS,
    shotTime: 0,
    prevShot: 0,
    reelTime: 0,
    reelIndex: -1,
    caption: null,
    titleCard: null,
    titleTime: TITLE_CARD_SECONDS,
    ending: null,
    preloaded: false,
  }
}
