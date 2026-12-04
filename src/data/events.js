// CONTENT OWNER: one random event fires at the end of every turn.
//   { id, name, effects, text, minAge? }  (minAge: only happens at or after this age)

export const EVENTS = [
  { id: "quiet-year", name: "A Quiet Year", effects: {}, text: "Nothing much happened. Nice." },
  { id: "promotion", name: "Promotion!", effects: { money: 500, happiness: 5 }, text: "Someone noticed your work." },
  { id: "car-trouble", name: "Car Broke Down", effects: { money: -400, happiness: -4 }, text: "That noise was not nothing." },
  { id: "flu", name: "Bad Flu", effects: { health: -12 }, text: "Bedridden for weeks." },
  { id: "new-friend", name: "New Best Friend", effects: { happiness: 10 }, text: "You clicked instantly." },
  { id: "inheritance", name: "Surprise Inheritance", effects: { money: 900 }, text: "A distant aunt remembered you.", minAge: 30 },
  { id: "startup-exit", name: "Startup Exit", effects: { money: 1000000, happiness: 12 }, text: "Your early stake finally paid off.", minAge: 32, requires: ["career"] },
  { id: "back-pain", name: "Back Pain", effects: { health: -10, happiness: -5 }, text: "Lift with your legs.", minAge: 40 },
  { id: "grandkids", name: "Grandkids Visit", effects: { happiness: 15 }, text: "They grow up so fast.", minAge: 55, requires: ["kids"], sets: { grandkids: true } },
  { id: "aging", name: "Feeling Your Age", effects: { health: -15 }, text: "Time catches everyone.", minAge: 60 },
]

export const EVENTS_BY_ID = Object.fromEntries(EVENTS.map((event) => [event.id, event]))
