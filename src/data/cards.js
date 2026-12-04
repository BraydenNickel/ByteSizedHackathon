// Choice data keeps the master-list fields: id, name, place, effects, text.
// Optional rules add age bands, years, slot, flags, and discovery metadata.
import { AGE_BANDS } from "./tuning.js"

export { AGE_BANDS }

const choice = (id, name, place, effects, text, band, slot = "safe", extra = {}) => ({
  id, name, place, effects, text, band, slot, years: 1, ...extra,
})

export const CARDS = [
  // Young adult: 18–29
  choice("work-shift", "Work Overtime", "office", { money: 260, happiness: -5, health: -2 }, "Grind for the bag.", "young", "risky", { years: 2, sets: { career: true } }),
  choice("night-school", "Night School", "school", { skill: 2, money: -100, happiness: -2 }, "Learn something new.", "young", "safe", { requires: { maxSkill: 2 } }),
  choice("gym-session", "Hit the Gym", "gym", { health: 6, happiness: 2, money: -30 }, "Sweat it out.", "young"),
  choice("party", "Big Night Out", "bar", { happiness: 8, health: -4, money: -80 }, "You only live once. Or do you?", "young", "tempting"),
  choice("family-dinner", "Family Dinner", "home", { happiness: 6, health: 1 }, "Call your mom.", "young"),
  choice("side-hustle", "Side Hustle", "office", { money: 160, skill: 1, happiness: -3 }, "Monetize the hobby.", "young", "risky"),
  choice("meditate", "Meditate", "home", { happiness: 5, health: 2 }, "Breathe in. Breathe out.", "young"),
  choice("read-books", "Read Books", "school", { skill: 1, happiness: 2 }, "A quiet afternoon.", "young", "safe", { requires: { minSkill: 0 } }),
  choice("crypto", "Crypto Gamble", "office", { money: -350, happiness: -6 }, "Number go up?", "young", "tempting", { years: 2, tags: ["gambling"] }),
  choice("energy-drinks", "Energy Drink Diet", "gym", { health: -10, skill: 1 }, "Infinite productivity!", "young", "risky"),
  choice("doom-scroll", "Just Relax Online", "home", { happiness: -6, skill: -1 }, "Just five more minutes...", "young", "tempting"),
  choice("karaoke", "Karaoke Night", "bar", { happiness: 10, money: -40 }, "Secretly great.", "young"),
  choice("apprentice", "Take an Apprenticeship", "office", { skill: 2, money: -50 }, "Earn while you learn.", "young", "safe", { requires: { minSkill: 1 }, sets: { career: true } }),
  choice("shoplift", "Lift from the Corner Store", "home", { money: 180, happiness: -8 }, "Nobody saw a thing.", "young", "tempting", { sets: { criminalRecord: true } }),
  choice("rent-room", "Rent with Friends", "home", { happiness: 5, money: 50 }, "Shared rent, shared dinners.", "young", "safe", { sets: { partner: true } }),
  choice("credit-card", "Max the Credit Card", "office", { money: 300, happiness: 5 }, "Future you can deal with it.", "young", "tempting", { sets: { inDebt: true } }),
  // Adult: 30–44
  choice("promotion", "Chase a Promotion", "office", { money: 450, happiness: -4 }, "Take the bigger title.", "adult", "risky", { years: 2, requires: { flag: "career" }, sets: { career: true } }),
  choice("parenting", "Make Time for Family", "home", { happiness: 7, health: -1 }, "Put the phone away.", "adult", "safe", { sets: { kids: true } }),
  choice("childcare", "Find Childcare", "home", { money: -120, happiness: 5 }, "It takes a village.", "adult", "safe", { requires: { flag: "kids" } }),
  choice("marathon", "Train for a Marathon", "gym", { health: 7, happiness: 3 }, "One mile at a time.", "adult", "safe"),
  choice("mortgage", "Buy a Modest Home", "home", { money: -220, happiness: 7 }, "A place to put down roots.", "adult", "risky", { sets: { partner: true } }),
  choice("career-study", "Earn a Certification", "school", { skill: 2, money: -100 }, "Make your experience count.", "adult", "safe", { requires: { minSkill: 1 }, sets: { career: true } }),
  choice("office-politics", "Take Credit for Their Work", "office", { money: 300, happiness: -10 }, "It was your idea, apparently.", "adult", "tempting", { requires: { flag: "career" }, sets: { criminalRecord: true } }),
  choice("sports-bet", "Bet on the Big Game", "bar", { money: -220, happiness: -3 }, "You have a system.", "adult", "tempting", { tags: ["gambling"] }),
  choice("family-trip", "Take a Family Trip", "home", { happiness: 9, money: -160 }, "The photos are worth it.", "adult", "safe", { requires: { flag: "kids" } }),
  choice("freelance", "Go Freelance", "office", { money: 260, skill: 1, happiness: 2 }, "Be your own boss.", "adult", "risky", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("affair", "Start an Affair", "bar", { happiness: 8, money: -80 }, "A secret with a short shelf life.", "adult", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("community-class", "Teach a Community Class", "school", { happiness: 5, skill: 1 }, "Pass along what you know.", "adult", "safe", { requires: { minSkill: 2 } }),
  choice("tax-fraud", "Cook the Books", "office", { money: 500, happiness: -12 }, "The numbers almost add up.", "adult", "tempting", { sets: { criminalRecord: true } }),
  choice("side-business", "Open a Small Business", "office", { money: -180, skill: 2 }, "Bet on your own idea.", "adult", "risky", { requires: { minSkill: 2 }, sets: { career: true }, unlock: "unlock-business" }),
  // Midlife: 45–59
  choice("mentor", "Mentor a Colleague", "office", { happiness: 5, skill: 1 }, "Help someone find their feet.", "midlife", "safe", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("coach-kids", "Coach the Kids", "gym", { happiness: 8, health: 2 }, "Practice makes a team.", "midlife", "safe", { requires: { flag: "kids" } }),
  choice("care-parent", "Care for a Parent", "home", { happiness: 4, health: -3 }, "Show up while you can.", "midlife", "risky"),
  choice("retrain", "Retrain for a New Field", "school", { skill: 2, money: -120 }, "It is never too late.", "midlife", "safe", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("consulting", "Take a Consulting Gig", "office", { money: 380, happiness: -2 }, "Experience has a rate.", "midlife", "risky", { requires: { flag: "career" } }),
  choice("walk-daily", "Walk Every Morning", "gym", { health: 5, happiness: 3 }, "Keep a steady pace.", "midlife"),
  choice("casino", "Weekend at the Casino", "bar", { money: -260, happiness: -4 }, "One more hand.", "midlife", "tempting", { tags: ["gambling"] }),
  choice("embezzle", "Borrow from the Company", "office", { money: 550, happiness: -14 }, "You will put it back.", "midlife", "tempting", { requires: { flag: "career" }, sets: { criminalRecord: true } }),
  choice("grandkids", "Visit the Grandkids", "home", { happiness: 10, money: -40 }, "Best kind of noise.", "midlife", "safe", { requires: { flag: "kids" } }),
  choice("affair-midlife", "Secret Weekend Away", "bar", { happiness: 7, money: -130 }, "Old sparks, new trouble.", "midlife", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("volunteer", "Volunteer Locally", "home", { happiness: 6, health: 1 }, "Your time matters.", "midlife", "safe"),
  choice("teach-night", "Teach Night School", "school", { skill: 1, happiness: 5 }, "Your hard-won lessons help.", "midlife", "safe", { requires: { minSkill: 3 } }),
  choice("retirement-fund", "Catch Up on Retirement", "office", { money: -100, happiness: 2 }, "Future you says thanks.", "midlife", "risky", { requires: { minSkill: 1 } }),
  choice("insider-trade", "Trade on a Secret Tip", "office", { money: 700, happiness: -10 }, "Nobody can prove it.", "midlife", "tempting", { sets: { criminalRecord: true } }),
  // Elder: 60+
  choice("garden", "Tend the Garden", "home", { health: 3, happiness: 5 }, "Something good is growing.", "elder"),
  choice("teach-grandkids", "Teach the Grandkids", "school", { happiness: 7, skill: 1 }, "Pass the story along.", "elder", "safe", { requires: { flag: "grandkids", minSkill: 1 } }),
  choice("slow-travel", "Take a Slow Train Trip", "home", { happiness: 8, money: -150 }, "See the country pass by.", "elder", "safe", { unlock: "unlock-travel" }),
  choice("book-memoir", "Write Your Memoir", "school", { skill: 2, happiness: 4 }, "Put the years on paper.", "elder", "safe", { requires: { minSkill: 2 } }),
  choice("grandkid-coach", "Coach a Grandkid", "gym", { health: 2, happiness: 6 }, "A little encouragement goes far.", "elder", "safe", { requires: { flag: "kids" } }),
  choice("consult-again", "Consult One Last Year", "office", { money: 300, happiness: -2 }, "They still need your advice.", "elder", "risky", { requires: { flag: "career" } }),
  choice("community-garden", "Join the Garden Club", "home", { health: 2, happiness: 5 }, "Good soil, good company.", "elder"),
  choice("lottery", "Buy a Stack of Tickets", "bar", { money: -180, happiness: -4 }, "Someone has to win.", "elder", "tempting", { tags: ["gambling"] }),
  choice("will-swindle", "Hide an Heir's Inheritance", "home", { money: 400, happiness: -12 }, "They will never notice.", "elder", "tempting", { requires: { flag: "kids" }, sets: { criminalRecord: true } }),
  choice("affair-elder", "Rekindle an Old Flame", "bar", { happiness: 6, money: -60 }, "A secret can still hurt.", "elder", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("swim", "Swim a Few Laps", "gym", { health: 4, happiness: 2 }, "Move gently, keep moving.", "elder"),
  choice("grandkids-gift", "Help with Tuition", "home", { happiness: 7, money: -200 }, "Give them a head start.", "elder", "risky", { requires: { flag: "kids" } }),
  choice("teach-library", "Teach at the Library", "school", { happiness: 4, skill: 1 }, "Your experience is still useful.", "elder", "safe", { requires: { minSkill: 3 } }),
]

export const CARDS_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]))
