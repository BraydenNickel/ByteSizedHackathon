// Central balance knobs for age bands, passive links, legacies and goals.
export const AGE_BANDS = [
  { id: "young", min: 18, max: 29 },
  { id: "adult", min: 30, max: 44 },
  { id: "midlife", min: 45, max: 59 },
  { id: "elder", min: 60, max: 100 },
]

export const TUNING = {
  start: { age: 18, health: 80, money: 500, happiness: 50, skill: 0 },
  handSize: 4,
  picksPerTurn: 2,
  repeatCooldownYears: 6,
  oldAge: 70,
  maxAge: 100,
  oldAgeDeathChancePerYear: 0.025,
  eventChance: { "startup-exit": 0.2 },
  links: [
    { id: "low-happiness", when: (life) => life.happiness < 20, effects: { health: -1 } },
    { id: "debt-stress", when: (life) => life.money < 0, effects: { happiness: -2 } },
    { id: "healthy-routine", when: (life) => life.health > 65 && life.happiness > 55, effects: { health: 1 } },
  ],
  millionaire: { money: 1000000, maxAge: 40 },
  // Social cards roll for a connection: chance = clamp(baseChance + (happiness - 50) * perPoint, min, max).
  connections: { endingCount: 8, baseChance: 0.3, perPoint: 0.008, minChance: 0.05, maxChance: 0.9 },
  // Life Score = age + happiness*h + skill*s + min(money/moneyPer, moneyCap) + achievements*a.
  // Tuned with `bun run balance` so a typical life scores 150–300.
  score: { happiness: 0.5, skill: 2, moneyPer: 1000, moneyCap: 60, achievement: 25 },
  legacy: {
    agePointEvery: 10,
    statPointEvery: 20,
    discoveryPoints: 3,
    endingPoints: 5,
    completionBonus: 10,
    shop: [
      { id: "robust-start", name: "Robust Start", cost: 8, kind: "perk", effects: { health: 8 } },
      { id: "old-soul", name: "Old Soul", cost: 8, kind: "perk", effects: { skill: 1 } },
      { id: "nest-egg", name: "Nest Egg", cost: 10, kind: "perk", effects: { money: 250 } },
      { id: "bright-outlook", name: "Bright Outlook", cost: 8, kind: "perk", effects: { happiness: 10 } },
      { id: "unlock-travel", name: "World Traveler", cost: 12, kind: "unlock", choices: ["slow-travel", "community-garden"] },
      { id: "unlock-business", name: "Business Connections", cost: 12, kind: "unlock", choices: ["side-business", "consulting"] },
    ],
  },
}

export const BACKGROUNDS = [
  { id: "bookish", name: "Bookish Home", effects: { skill: 1 } },
  { id: "close-knit", name: "Close-Knit Family", effects: { happiness: 8 }, flags: { partner: true } },
  { id: "hard-times", name: "Hard Times", effects: { money: -100 }, flags: { inDebt: true } },
  { id: "athletic", name: "Active Childhood", effects: { health: 8 } },
  { id: "streetwise", name: "Streetwise", effects: { money: 80 }, flags: { criminalRecord: true } },
  { id: "quiet-home", name: "Quiet Home", effects: { happiness: 4, health: 3 } },
]

export const AMBITIONS = [
  { id: "live-long", name: "Reach age 70", test: (life) => life.age >= 70 },
  { id: "stay-kind", name: "Keep happiness above 60", test: (life) => life.happiness >= 60 },
  { id: "learn", name: "Reach skill 5", test: (life) => life.skill >= 5 },
  { id: "build-family", name: "Raise a family", test: (life) => life.flags.kids },
  { id: "clear-debt", name: "End debt-free", test: (life) => life.money >= 0 },
  { id: "leave-legacy", name: "Discover five new things", test: (life) => life.discoveries.length >= 5 },
  { id: "millionaire", name: "Become a millionaire by 40", test: (life) => life.age <= 40 && life.money >= TUNING.millionaire.money },
  { id: "clean-record", name: "Keep a clean record", test: (life) => !life.flags.criminalRecord },
]
