import { CARDS, CARDS_BY_ID } from "../src/data/cards.js"
import { EVENTS } from "../src/data/events.js"
import { AMBITIONS, TUNING } from "../src/data/tuning.js"
import { applyAmbitions, applyEffects, createLife, drawHand, endTurn, pickCard } from "../src/logic/life.js"

const LIFE_COUNT = 1000
const pickCounts = Object.fromEntries(CARDS.map(({ id }) => [id, 0]))
const endingCounts = {}
const aliveByFortyMillionaires = new Set()
let totalAge = 0
let millionairesByForty = 0
let millionaires = 0

for (let n = 1; n <= LIFE_COUNT; n++) {
  let life = createLife(n)
  life.ambitions = sample(AMBITIONS, 3)
  life.hand = drawHand(Math.random, CARDS, undefined, life)
  let triggeredByForty = false

  while (life.alive) {
    const choices = [...life.hand].sort(() => Math.random() - 0.5).slice(0, 2)
    for (const id of choices) {
      const next = pickCard(life, id, CARDS_BY_ID)
      if (next === life) continue
      life = next
      pickCounts[id]++
      if (life.age <= TUNING.millionaire.maxAge && life.money >= TUNING.millionaire.money) triggeredByForty = true
    }
    const turn = endTurn(life, Math.random, EVENTS)
    life = applyAmbitions(turn.life)
    if (life.ending === "millionaire") triggeredByForty = true
    if (life.alive) life.hand = drawHand(Math.random, CARDS, undefined, life)
  }

  totalAge += life.age
  endingCounts[life.ending] = (endingCounts[life.ending] ?? 0) + 1
  if (triggeredByForty) millionairesByForty++
  if (life.ending === "millionaire") millionaires++
}

console.log(`Lives: ${LIFE_COUNT}`)
console.log(`Average age at death: ${(totalAge / LIFE_COUNT).toFixed(1)}`)
console.log(`Endings: ${JSON.stringify(endingCounts)}`)
console.log(`Choice picks: ${JSON.stringify(Object.fromEntries(Object.entries(pickCounts).sort((a, b) => b[1] - a[1])))}`)
console.log(`Millionaire by age 40: ${millionairesByForty}/${LIFE_COUNT} (${(100 * millionairesByForty / LIFE_COUNT).toFixed(1)}%)`)
console.log(`Millionaire ending: ${millionaires}/${LIFE_COUNT}`)

function sample(items, n) {
  return [...items].sort(() => Math.random() - 0.5).slice(0, n)
}
