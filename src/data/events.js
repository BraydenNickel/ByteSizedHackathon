// CONTENT OWNER: one random event fires at the end of every turn.
//   { id, name, effects, text, minAge? }  (minAge: only happens at or after this age)

export const EVENTS = [
  { id: "quiet-year", name: "A Quiet Year", effects: {}, text: "Nothing much happened. Nice." },
  { id: "promotion", name: "Promotion!", effects: { money: 3000, happiness: 5 }, text: "Someone noticed your work." },
  { id: "car-trouble", name: "Car Broke Down", effects: { money: -2500, happiness: -4 }, text: "That noise was not nothing." },
  { id: "flu", name: "Bad Flu", effects: { health: -12 }, text: "Bedridden for weeks." },
  { id: "new-friend", name: "New Best Friend", effects: { happiness: 10, connections: 1 }, text: "You clicked instantly." },
  { id: "inheritance", name: "Surprise Inheritance", effects: { money: 10000 }, text: "A distant aunt remembered you.", minAge: 30 },
  { id: "startup-exit", name: "Startup Exit", effects: { money: 40000, happiness: 12, connections: 2 }, text: "Your early stake finally paid off.", minAge: 32, requires: ["career"] },
  { id: "reunion", name: "Class Reunion", effects: { happiness: 6, connections: 2 }, text: "Old faces, new stories.", minAge: 28 },
  { id: "back-pain", name: "Back Pain", effects: { health: -10, happiness: -5 }, text: "Lift with your legs.", minAge: 40 },
  { id: "grandkids", name: "Grandkids Visit", effects: { happiness: 15, connections: 1 }, text: "They grow up so fast.", minAge: 55, requires: ["kids"], sets: { grandkids: true } },
  { id: "aging", name: "Feeling Your Age", effects: { health: -15 }, text: "Time catches everyone.", minAge: 60 },
]

export const EVENTS_BY_ID = Object.fromEntries(EVENTS.map((event) => [event.id, event]))
