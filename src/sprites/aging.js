// How the person looks at a given age. Pure: no engine imports, easy to test.
// Discrete sprite stages (young → adult → midlife → elder) plus continuous
// changes inside each stage: hair greys, height peaks then shrinks, skin pales,
// movement slows and the body leans forward late in life.

export const AGE_STAGES = [
  { id: "young", from: 0, label: "Young adulthood", sprite: "person-young", shirt: "#f25f5c", cap: "#3a7bd5" },
  { id: "adult", from: 30, label: "Adulthood", sprite: "person-adult", shirt: "#4fa3e0" },
  { id: "midlife", from: 50, label: "Midlife", sprite: "person-midlife", shirt: "#3fae8c" },
  { id: "elder", from: 70, label: "The golden years", sprite: "person-elder", shirt: "#9b7fd1", cane: "#8a5a32" },
]

// [age, value] keyframes, linearly interpolated and clamped at both ends.
const HAIR = [[18, "#e0a458"], [28, "#7a4a2c"], [42, "#6b3e26"], [55, "#8f8178"], [68, "#c6c6ce"], [85, "#f4f4f8"]]
const SKIN = [[18, "#f2c79b"], [60, "#ecc29c"], [90, "#e3c3ad"]]
const SCALE = [[18, 4.7], [28, 5.5], [60, 5.5], [95, 5.0]]
const ANIM_RATE = [[18, 1.15], [45, 1], [95, 0.65]]
const WALK_SPEED = [[18, 300], [45, 260], [95, 140]]
const LEAN = [[70, 0], [95, 0.09]]

export function stageForAge(age) {
  return AGE_STAGES.findLast((stage) => age >= stage.from) ?? AGE_STAGES[0]
}

export function ageLook(age) {
  const stage = stageForAge(age)
  return {
    stage: stage.id,
    sprite: stage.sprite,
    scale: lerpKeys(SCALE, age),
    animRate: lerpKeys(ANIM_RATE, age),
    walkSpeed: lerpKeys(WALK_SPEED, age),
    lean: lerpKeys(LEAN, age),
    colors: {
      h: lerpColorKeys(HAIR, age),
      s: lerpColorKeys(SKIN, age),
      c: stage.shirt,
      ...(stage.cap && { r: stage.cap }),
      ...(stage.cane && { d: stage.cane }),
    },
  }
}

function lerpKeys(keys, x) {
  if (x <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [x1, y1] = keys[i]
    if (x <= x1) {
      const [x0, y0] = keys[i - 1]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
  }
  return keys.at(-1)[1]
}

function lerpColorKeys(keys, x) {
  const channels = [0, 1, 2].map((c) => lerpKeys(keys.map(([k, hex]) => [k, parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16)]), x))
  return `#${channels.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
}
