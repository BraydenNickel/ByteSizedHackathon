// Central balance knobs for age bands, passive links, legacies and goals.
export const AGE_BANDS = [
  { id: "young", min: 18, max: 29 },
  { id: "adult", min: 30, max: 44 },
  { id: "midlife", min: 45, max: 59 },
  { id: "elder", min: 60, max: 100 },
]

// Pacing target: a turn (two picks + the pause) takes ~10–15 s, so a focused
// life should reach one of the three wins in ~20–35 turns (5–10 minutes).
// Run `bun run balance` after changing anything below.
export const TUNING = {
  start: { age: 18, health: 80, money: 1000, happiness: 50, skill: 0, connections: 0 },
  handSize: 4,
  picksPerTurn: 2,
  repeatCooldownYears: 6,
  oldAge: 70,
  maxAge: 100,
  // Yearly death chance past oldAge = (age - oldAge + 1) * perYear * health factor,
  // where the factor is (100 - health) / healthFactorSpan, clamped to the range below.
  oldAgeDeathChancePerYear: 0.009, // raised from the patch's 0.0045 to offset gentler random events (smaller health hits)
  healthFactorSpan: 40,
  minHealthFactor: 0.15,
  maxHealthFactor: 2.5,
  eventChance: { "startup-exit": 0.35, aging: 0.6 },
  // Applied once per turn after the event.
  links: [
    { id: "low-happiness", when: (life) => life.happiness < 20, effects: { health: -1, connections: -1 } },
    { id: "debt-stress", when: (life) => life.money < 0, effects: { happiness: -2 } },
    { id: "healthy-routine", when: (life) => life.health > 65 && life.happiness > 55, effects: { health: 1 } },
    { id: "wear-and-tear", when: (life) => life.age >= 60, effects: { health: -2 } },
    { id: "outliving-friends", when: (life) => life.age >= 75, effects: { connections: -1 } },
  ],
  // Named contacts: a social card may introduce someone. Chance = clamp(baseChance + (happiness - 50) * perPoint, min, max).
  // The 👥 stat: each year adds networkRate × connections (friends of friends), plus partnerPerYear with a partner.
  // Every 👥 gain (cards, events, network) is scaled by charisma: clamp(factorBase + happiness / factorSpan, minFactor, maxFactor).
  connections: {
    baseChance: 0.3, perPoint: 0.008, minChance: 0.05, maxChance: 0.9,
    networkRate: 0.005, // yearly friends-of-friends growth on current connections
    partnerPerYear: 0.15, // a partner keeps introducing you to people
    factorBase: 0.5, factorSpan: 100, minFactor: 0.5, maxFactor: 1.5,
  },
  // Life Score = age + happiness*h + skill*s + connections*c + min(money/moneyPer, moneyCap) + achievements*a + (won ? win : 0).
  // Kept on main's 150–300 scale: moneyPer follows the ×10 money rescale, a win adds a flat bonus.
  score: { happiness: 0.5, skill: 2, connection: 1, moneyPer: 10000, moneyCap: 60, achievement: 25, win: 100 },
  // Passive per-year income and growth, scaled by the years each turn covers.
  economy: {
    salaryBase: 1000, // per year with the career flag
    salaryPerSkill: 400, // per skill point per year with the career flag
    retireAge: 65, // no salary or interest from this age on: retirees live off savings
    interestRate: 0.02, // yearly return on positive savings, until retireAge
  },
  // Reaching any of these ends the life as a win (ending ids: millionaire, well-connected, centenarian).
  // connections was 50 in the patch: charisma-scaled gains reached 50 by ~age 65 in almost every
  // happy life, so the age-100 win became unreachable (1%). 70 keeps all three wins live.
  wins: { money: 1000000, connections: 70, age: 100 },
  legacy: {
    agePointEvery: 10,
    statPointEvery: 20,
    discoveryPoints: 3,
    endingPoints: 5,
    winPoints: 15,
    completionBonus: 10,
    shop: [
      { id: "robust-start", name: "Robust Start", cost: 8, kind: "perk", effects: { health: 8 } },
      { id: "old-soul", name: "Old Soul", cost: 8, kind: "perk", effects: { skill: 1 } },
      { id: "nest-egg", name: "Nest Egg", cost: 10, kind: "perk", effects: { money: 5000 } },
      { id: "friendly-face", name: "Friendly Face", cost: 10, kind: "perk", effects: { connections: 4 } },
      { id: "bright-outlook", name: "Bright Outlook", cost: 8, kind: "perk", effects: { happiness: 10 } },
      { id: "unlock-travel", name: "World Traveler", cost: 12, kind: "unlock", choices: ["slow-travel", "community-garden"] },
      { id: "unlock-business", name: "Business Connections", cost: 12, kind: "unlock", choices: ["side-business", "consulting"] },
    ],
  },
}

export const BACKGROUNDS = [
  { id: "bookish", name: "Bookish Home", effects: { skill: 1 } },
  { id: "close-knit", name: "Close-Knit Family", effects: { happiness: 8, connections: 3 }, flags: { partner: true } },
  { id: "hard-times", name: "Hard Times", effects: { money: -1500 }, flags: { inDebt: true } },
  { id: "athletic", name: "Active Childhood", effects: { health: 8 } },
  { id: "streetwise", name: "Streetwise", effects: { money: 1500, connections: 2 }, flags: { criminalRecord: true } },
  { id: "quiet-home", name: "Quiet Home", effects: { happiness: 4, health: 3 } },
]

export const AMBITIONS = [
  { id: "live-long", name: "Reach age 70", test: (life) => life.age >= 70 },
  { id: "stay-kind", name: "Keep happiness above 60", test: (life) => life.happiness >= 60 },
  { id: "learn", name: "Reach skill 5", test: (life) => life.skill >= 5 },
  { id: "build-family", name: "Raise a family", test: (life) => life.flags.kids },
  { id: "clear-debt", name: "End debt-free", test: (life) => life.money >= 0 },
  { id: "leave-legacy", name: "Discover five new things", test: (life) => life.discoveries.length >= 5 },
  { id: "millionaire", name: "Become a millionaire", test: (life) => life.money >= TUNING.wins.money },
  { id: "popular", name: "Make 25 connections", test: (life) => life.connections >= 25 },
  { id: "clean-record", name: "Keep a clean record", test: (life) => !life.flags.criminalRecord },
]

