// CONTENT OWNER: add/tune cards here. Shape:
//   { id, name, place, effects: { health?, money?, happiness?, skill? }, text }
// place ∈ "home" | "school" | "office" | "gym" | "bar"  (where the character walks)
// Effects are HIDDEN ("???") until the player has played the card in any life.
// Traps: names that sound good but hurt. Memory is what protects players from them.

export const CARDS = [
  { id: "work-shift", name: "Work Overtime", place: "office", effects: { money: 400, happiness: -8, health: -3 }, text: "Grind for the bag." },
  { id: "night-school", name: "Night School", place: "school", effects: { skill: 2, money: -150, happiness: -3 }, text: "Learn something new." },
  { id: "gym-session", name: "Hit the Gym", place: "gym", effects: { health: 8, happiness: 3, money: -40 }, text: "Sweat it out." },
  { id: "party", name: "Big Night Out", place: "bar", effects: { happiness: 12, health: -6, money: -120 }, text: "You only live once. Or do you?" },
  { id: "family-dinner", name: "Family Dinner", place: "home", effects: { happiness: 8, health: 2 }, text: "Call your mom." },
  { id: "side-hustle", name: "Side Hustle", place: "office", effects: { money: 250, skill: 1, happiness: -4 }, text: "Monetize the hobby." },
  { id: "meditate", name: "Meditate", place: "home", effects: { happiness: 6, health: 3 }, text: "Breathe in. Breathe out." },
  { id: "read-books", name: "Read Books", place: "school", effects: { skill: 1, happiness: 2 }, text: "A quiet afternoon." },
  // --- traps ---
  { id: "crypto", name: "Crypto Gamble", place: "office", effects: { money: -600, happiness: -10 }, text: "Number go up?" },
  { id: "energy-drinks", name: "Energy Drink Diet", place: "gym", effects: { health: -15, skill: 1 }, text: "Infinite productivity!" },
  { id: "doom-scroll", name: "Just Relax Online", place: "home", effects: { happiness: -8, skill: -1 }, text: "Just five more minutes..." },
  { id: "karaoke", name: "Karaoke Night", place: "bar", effects: { happiness: 15, money: -60 }, text: "Secretly great." },
]

export const CARDS_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]))
