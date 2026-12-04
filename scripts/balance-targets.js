// Balance report: `bun run balance:targets [lives] [seed]`. Target: a life lasts 60–90 years and scores 150–300.
import { setLoggerMode } from "../src/logic/logger.js"
import { seededRng, simulateLives } from "../src/logic/simulate.js"

setLoggerMode("quiet") // the dev logger traces every year; keep this report readable

const count = Number(process.argv[2] ?? 2000)
const seed = Number(process.argv[3] ?? 42)
const report = simulateLives(count, seededRng(seed))

const line = (label, s, low, high) => {
  const ok = s.median >= low && s.median <= high ? "OK " : "OFF"
  console.log(`${ok} ${label.padEnd(6)} median ${String(s.median).padStart(5)}  mean ${s.mean.toFixed(1).padStart(7)}  ` +
    `p10–p90 ${s.p10}–${s.p90}  in ${low}–${high}: ${(100 * s.inRange).toFixed(0)}%`)
}

console.log(`Lives: ${count} (seed ${seed})`)
line("Age", report.age, 60, 90)
line("Score", report.score, 150, 300)
console.log(`Endings: ${JSON.stringify(report.endings)}`)
const picks = Object.entries(report.picks).sort((a, b) => b[1] - a[1])
console.log(`Most picked: ${picks.slice(0, 5).map(([id, n]) => `${id} ${n}`).join(", ")}`)
console.log(`Never picked: ${picks.filter(([, n]) => n === 0).map(([id]) => id).join(", ") || "none"}`)
