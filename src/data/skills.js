// Named skills. Every card that raises SKL teaches one of these, so the player
// can see *what* they learned. Total SKL (life.skill) still gates cards; the
// named levels always add up to it (see logic/skills.js).

export const SKILLS = [
  { id: "know-how", name: "Know-How", blurb: "General smarts you were born or raised with." },
  { id: "study", name: "Study", blurb: "Books, classes and certificates." },
  { id: "trade", name: "Trade", blurb: "Hands-on work learned on the job." },
  { id: "business", name: "Business", blurb: "Selling, deals and running your own thing." },
  { id: "teaching", name: "Teaching", blurb: "Passing on what you know." },
  { id: "hustle", name: "Hustle", blurb: "Grinding harder than is healthy." },
]

// card id → skill it teaches (only cards whose effects raise skill)
export const CARD_SKILLS = {
  "night-school": "study",
  "read-books": "study",
  "career-study": "study",
  retrain: "study",
  "book-memoir": "study",
  apprentice: "trade",
  "side-hustle": "business",
  freelance: "business",
  "side-business": "business",
  "energy-drinks": "hustle",
  "community-class": "teaching",
  mentor: "teaching",
  "teach-night": "teaching",
  "teach-grandkids": "teaching",
  "teach-library": "teaching",
}

// Skill from backgrounds, legacy perks and anything without a card goes here.
export const DEFAULT_SKILL = "know-how"
