// Simulates many lives under a few play styles and reports how often, and how
// fast, each style reaches a win. Pacing target: a focused style wins in
// ~20–35 turns, which at SECONDS_PER_TURN is a 5–10 minute life.
// Usage: node scripts/balance.js [lives-per-style] (or bun run balance)
// The styles live in src/logic/simulate.js; test/wins.test.js guards each win.
// For the per-life logging harness, see scripts/balance-log.js.
import { BACKGROUNDS } from "../src/data/tuning.js"
import { setLoggerMode } from "../src/logic/logger.js"
import { playStyledLife, STYLES } from "../src/logic/simulate.js"

setLoggerMode("quiet")
const LIVES = Number(process.argv[2]) || 2000
const SECONDS_PER_TURN = 12 // two reads + clicks, the 1.4 s pause and a toast

// A seeded RNG keeps runs comparable while tuning.
function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function median(values) {
  if (!values.length) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}


const pct = (n) => `${((100 * n) / LIVES).toFixed(0)}%`.padStart(4)
const minutes = (turns) => `${((turns * SECONDS_PER_TURN) / 60).toFixed(1)}m`

console.log(`${LIVES} lives per style · ${BACKGROUNDS.length} backgrounds · ${SECONDS_PER_TURN}s per turn`)
console.log("style       win  millionaire connected centenarian  died  | turns(med) time  win-turn(med) | age  $med        👥med")
for (const style of Object.keys(STYLES)) {
  const rng = mulberry32(1234)
  const results = Array.from({ length: LIVES }, (_, i) => {
    const { life, turns } = playStyledLife(style, rng, { lifeNumber: i + 1 })
    return { ending: life.ending, won: life.won, turns, age: life.age, money: life.money, connections: life.connections }
  })
  const count = (ending) => results.filter((r) => r.ending === ending).length
  const wins = results.filter((r) => r.won)
  const turns = median(results.map((r) => r.turns))
  const winTurns = median(wins.map((r) => r.turns))
  console.log([
    style.padEnd(10),
    pct(wins.length),
    pct(count("millionaire")).padStart(11),
    pct(count("well-connected")).padStart(9),
    pct(count("centenarian")).padStart(11),
    pct(LIVES - wins.length).padStart(5),
    " |",
    String(turns).padStart(10),
    minutes(turns).padStart(5),
    `${winTurns} (${minutes(winTurns)})`.padStart(14),
    " |",
    String(median(results.map((r) => r.age))).padStart(4),
    String(median(results.map((r) => r.money))).padStart(10),
    String(median(results.map((r) => r.connections))).padStart(6),
  ].join(" "))
}
