// CONTENT OWNER: checked after every turn. Each is worth +25 Life Score.
//   { id, name, test(life) -> boolean }

export const ACHIEVEMENTS = [
  { id: "first-k", name: "Five Figures", test: (life) => life.money >= 10000 },
  { id: "rich", name: "Comfortably Rich", test: (life) => life.money >= 250000 },
  { id: "social", name: "Social Butterfly", test: (life) => life.connections >= 20 },
  { id: "scholar", name: "Lifelong Learner", test: (life) => life.skill >= 20 },
  { id: "zen", name: "Inner Peace", test: (life) => life.happiness >= 95 && life.health >= 80 },
  { id: "debt", name: "In Over Your Head", test: (life) => life.money < 0 },
  { id: "elder", name: "Ripe Old Age", test: (life) => life.age >= 80 },
]
