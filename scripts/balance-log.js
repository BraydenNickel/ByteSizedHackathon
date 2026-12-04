// Logging harness: plays random lives and writes a JSON summary (and an optional
// JSONL trace of one life) to reports/. For win pacing per play style, see balance.js.
import { mkdir, writeFile } from "node:fs/promises"
import { CARDS, CARDS_BY_ID } from "../src/data/cards.js"
import { EVENTS } from "../src/data/events.js"
import { AMBITIONS, TUNING } from "../src/data/tuning.js"
import { DEV_LOG_CONFIG } from "../src/data/dev-logging.js"
import { applyAmbitions, createLife, drawHand, endTurn, pickCard } from "../src/logic/life.js"
import { createSeededRandom } from "../src/logic/rng.js"
import { beginTrace, endTrace, log, setLogContext, setLoggerMode } from "../src/logic/logger.js"

const LIFE_COUNT = 1000
const MILLIONAIRE_AGE = 40 // reported: how many lives reach the money win by this age
const traceLife = Number(process.env.BALANCE_TRACE_LIFE) || null
const baseSeed = DEV_LOG_CONFIG.seedOverride ?? Date.now()
const seedSource = createSeededRandom(baseSeed)
const pickCounts = Object.fromEntries(CARDS.map(({ id }) => [id, 0]))
const endingCounts = {}
const lives = []
let totalAge = 0
let millionairesByForty = 0
let millionaires = 0
let trace = []
setLoggerMode("quiet")
setLogContext({ lifeNumber: null, age: null })
log("info", "harness", "Balance run started", { lives: LIFE_COUNT, baseSeed, traceLife })

for (let n = 1; n <= LIFE_COUNT; n++) {
  const seed = Math.floor(seedSource() * 0x100000000)
  const rng = createSeededRandom(seed)
  setLogContext({ lifeNumber: n, age: TUNING.start.age })
  if (n === traceLife) beginTrace(n)
  let life = createLife(n, rng)
  life.seed = rng.seed
  life.ambitions = sample(rng, AMBITIONS, 3)
  life.hand = drawHand(rng, CARDS, undefined, life)
  let triggeredByForty = false

  while (life.alive) {
    const choices = sample(rng, life.hand, 2)
    for (const id of choices) {
      life = pickCard(life, id, CARDS_BY_ID)
      if (life.picked.at(-1) === id) {
        pickCounts[id]++
        if (life.age <= MILLIONAIRE_AGE && life.money >= TUNING.wins.money) triggeredByForty = true
      }
    }
    const turn = endTurn(life, rng, EVENTS)
    life = applyAmbitions(turn.life)
    if (life.ending === "millionaire") triggeredByForty = true
    if (life.alive) life.hand = drawHand(rng, CARDS, undefined, life)
  }

  setLogContext({ lifeNumber: n, age: life.age })
  log("info", "death", "End-of-life trace", { seed: life.seed, ending: life.ending, finalStats: { health: life.health, money: life.money, happiness: life.happiness, skill: life.skill }, timeline: life.timeline })
  totalAge += life.age
  endingCounts[life.ending] = (endingCounts[life.ending] ?? 0) + 1
  if (triggeredByForty) millionairesByForty++
  if (life.ending === "millionaire") millionaires++
  lives.push({ lifeNumber: n, seed: life.seed, age: life.age, ending: life.ending, triggeredByForty })
  if (n === traceLife) trace = endTrace()
}

const summary = {
  createdAt: new Date().toISOString(),
  seed: baseSeed,
  lives: LIFE_COUNT,
  averageAgeAtDeath: totalAge / LIFE_COUNT,
  endingDistribution: endingCounts,
  choicePicks: pickCounts,
  millionaireByAge40: { count: millionairesByForty, percent: 100 * millionairesByForty / LIFE_COUNT },
  millionaireEndings: millionaires,
  replayLife: traceLife ? lives[traceLife - 1] ?? null : null,
}
setLogContext({ lifeNumber: traceLife ?? LIFE_COUNT, age: lives.at(-1)?.age ?? null })
log("info", "summary", "Balance harness completed", summary)

const timestamp = new Date().toISOString().replaceAll(":", "-")
await mkdir("reports", { recursive: true })
await writeFile(`reports/balance-${timestamp}.json`, `${JSON.stringify(summary, null, 2)}\n`)
if (traceLife && trace.length) {
  const jsonl = trace.map((entry) => JSON.stringify(entry)).join("\n")
  await writeFile(`reports/balance-life-${traceLife}-${timestamp}.jsonl`, `${jsonl}\n`)
}

console.log(`Lives: ${summary.lives}`)
console.log(`Average age at death: ${summary.averageAgeAtDeath.toFixed(1)}`)
console.log(`Endings: ${JSON.stringify(summary.endingDistribution)}`)
console.log(`Choice picks: ${JSON.stringify(Object.fromEntries(Object.entries(pickCounts).sort((a, b) => b[1] - a[1])))}`)
console.log(`Millionaire by age 40: ${millionairesByForty}/${LIFE_COUNT} (${summary.millionaireByAge40.percent.toFixed(1)}%)`)
console.log(`Millionaire ending: ${millionaires}/${LIFE_COUNT}`)
console.log(`Summary file: reports/balance-${timestamp}.json`)
if (traceLife) console.log(`Trace file: reports/balance-life-${traceLife}-${timestamp}.jsonl`)

function sample(rng, items, n) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}
