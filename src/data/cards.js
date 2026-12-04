// Choice data keeps the master-list fields: id, name, place, effects, text.
// Optional rules add age bands, years, slot, flags, and discovery metadata.
import { AGE_BANDS } from "./tuning.js"

export { AGE_BANDS }

const choice = (id, name, place, effects, text, band, slot = "safe", extra = {}) => ({
  id, name, place, effects, text, band, slot, years: 1, ...extra,
})

export const CARDS = [
  // Young adult: 18–29
  choice("work-shift", "Work Overtime", "office", { money: 3000, happiness: -5, health: -2 }, "Grind for the bag.", "young", "risky", { years: 2, sets: { career: true } }),
  choice("night-school", "Night School", "school", { skill: 2, money: -1000, happiness: -2 }, "Learn something new.", "young", "safe", { requires: { maxSkill: 2 } }),
  choice("gym-session", "Hit the Gym", "gym", { health: 6, happiness: 2, money: -300 }, "Sweat it out.", "young"),
  choice("party", "Big Night Out", "bar", { happiness: 8, health: -4, money: -800, connections: 2 }, "You only live once. Or do you?", "young", "tempting"),
  choice("family-dinner", "Family Dinner", "home", { happiness: 6, health: 1, connections: 1 }, "Call your mom.", "young"),
  choice("side-hustle", "Side Hustle", "office", { money: 2000, skill: 1, happiness: -3 }, "Monetize the hobby.", "young", "risky"),
  choice("meditate", "Meditate", "home", { happiness: 5, health: 2 }, "Breathe in. Breathe out.", "young"),
  choice("read-books", "Read Books", "school", { skill: 1, happiness: 2 }, "A quiet afternoon.", "young", "safe", { requires: { minSkill: 0 } }),
  choice("crypto", "Crypto Gamble", "office", { moneyPct: -40, happiness: -6 }, "Number go up?", "young", "tempting", { years: 2, tags: ["gambling"] }),
  choice("energy-drinks", "Energy Drink Diet", "gym", { health: -10, skill: 1 }, "Infinite productivity!", "young", "risky"),
  choice("doom-scroll", "Just Relax Online", "home", { happiness: -6, skill: -1, connections: -1 }, "Just five more minutes...", "young", "tempting"),
  choice("karaoke", "Karaoke Night", "bar", { happiness: 10, money: -400, connections: 1 }, "Secretly great.", "young"),
  choice("apprentice", "Take an Apprenticeship", "office", { skill: 2, money: -500, connections: 1 }, "Earn while you learn.", "young", "safe", { requires: { minSkill: 1 }, sets: { career: true } }),
  choice("shoplift", "Lift from the Corner Store", "home", { money: 1500, happiness: -8, connections: -2 }, "Nobody saw a thing.", "young", "tempting", { sets: { criminalRecord: true } }),
  choice("rent-room", "Rent with Friends", "home", { happiness: 5, money: 500, connections: 2 }, "Shared rent, shared dinners.", "young", "safe", { sets: { partner: true } }),
  choice("credit-card", "Max the Credit Card", "office", { money: 4000, happiness: 5 }, "Future you can deal with it.", "young", "tempting", { sets: { inDebt: true } }),
  choice("index-fund", "Open an Index Fund", "office", { moneyPct: 10, money: -500, happiness: -1 }, "Boring, on purpose.", "young", "safe", { years: 2 }),
  choice("join-club", "Join a Club", "school", { happiness: 4, money: -200, connections: 2 }, "Same time every week.", "young"),
  // Adult: 30–44
  choice("promotion", "Chase a Promotion", "office", { money: 8000, skill: 1, happiness: -4 }, "Take the bigger title.", "adult", "risky", { years: 2, requires: { flag: "career" }, sets: { career: true } }),
  choice("parenting", "Make Time for Family", "home", { happiness: 7, health: -1, connections: 1 }, "Put the phone away.", "adult", "safe", { sets: { kids: true } }),
  choice("childcare", "Find Childcare", "home", { money: -2000, happiness: 5, connections: 1 }, "It takes a village.", "adult", "safe", { requires: { flag: "kids" } }),
  choice("marathon", "Train for a Marathon", "gym", { health: 7, happiness: 3 }, "One mile at a time.", "adult", "safe"),
  choice("mortgage", "Buy a Modest Home", "home", { money: -6000, moneyPct: 6, happiness: 7, connections: 1 }, "A place to put down roots.", "adult", "risky", { sets: { partner: true } }),
  choice("career-study", "Earn a Certification", "school", { skill: 2, money: -1500 }, "Make your experience count.", "adult", "safe", { requires: { minSkill: 1 }, sets: { career: true } }),
  choice("office-politics", "Take Credit for Their Work", "office", { money: 6000, happiness: -10, connections: -4 }, "It was your idea, apparently.", "adult", "tempting", { requires: { flag: "career" }, sets: { criminalRecord: true } }),
  choice("sports-bet", "Bet on the Big Game", "bar", { moneyPct: -30, happiness: -3, connections: 1 }, "You have a system.", "adult", "tempting", { tags: ["gambling"] }),
  choice("family-trip", "Take a Family Trip", "home", { happiness: 9, money: -3000, connections: 1 }, "The photos are worth it.", "adult", "safe", { requires: { flag: "kids" } }),
  choice("freelance", "Go Freelance", "office", { money: 6000, skill: 1, happiness: 2, connections: 1 }, "Be your own boss.", "adult", "risky", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("affair", "Start an Affair", "bar", { happiness: 8, money: -1000, connections: -5 }, "A secret with a short shelf life.", "adult", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("community-class", "Teach a Community Class", "school", { happiness: 5, skill: 1, connections: 2 }, "Pass along what you know.", "adult", "safe", { requires: { minSkill: 2 } }),
  choice("tax-fraud", "Cook the Books", "office", { moneyPct: 8, money: 5000, happiness: -12, connections: -3 }, "The numbers almost add up.", "adult", "tempting", { sets: { criminalRecord: true } }),
  choice("side-business", "Open a Small Business", "office", { money: -8000, moneyPct: 12, skill: 2, connections: 1 }, "Bet on your own idea.", "adult", "risky", { years: 2, requires: { minSkill: 2 }, sets: { career: true }, unlock: "unlock-business" }),
  choice("rental-property", "Buy a Rental Property", "home", { moneyPct: 12, money: -5000, happiness: -2 }, "Tenants pay the mortgage.", "adult", "risky", { years: 2, requires: { minSkill: 1 } }),
  choice("networking", "Work the Room", "bar", { connections: 2, money: -500, happiness: 2 }, "Business cards at the ready.", "adult", "safe"),
  // Midlife: 45–59
  choice("mentor", "Mentor a Colleague", "office", { happiness: 5, skill: 1, connections: 2 }, "Help someone find their feet.", "midlife", "safe", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("coach-kids", "Coach the Kids", "gym", { happiness: 8, health: 2, connections: 2 }, "Practice makes a team.", "midlife", "safe", { requires: { flag: "kids" } }),
  choice("care-parent", "Care for a Parent", "home", { happiness: 4, health: -3, connections: 1 }, "Show up while you can.", "midlife", "risky"),
  choice("retrain", "Retrain for a New Field", "school", { skill: 2, money: -2000 }, "It is never too late.", "midlife", "safe", { requires: { minSkill: 2 }, sets: { career: true } }),
  choice("consulting", "Take a Consulting Gig", "office", { money: 15000, moneyPct: 4, happiness: -2, connections: 1 }, "Experience has a rate.", "midlife", "risky", { requires: { flag: "career" } }),
  choice("walk-daily", "Walk Every Morning", "gym", { health: 5, happiness: 3 }, "Keep a steady pace.", "midlife"),
  choice("casino", "Weekend at the Casino", "bar", { moneyPct: -35, happiness: -4 }, "One more hand.", "midlife", "tempting", { tags: ["gambling"] }),
  choice("embezzle", "Borrow from the Company", "office", { moneyPct: 8, money: 10000, happiness: -14, connections: -4 }, "You will put it back.", "midlife", "tempting", { requires: { flag: "career" }, sets: { criminalRecord: true } }),
  choice("grandkids", "Visit the Grandkids", "home", { happiness: 10, money: -800, connections: 1 }, "Best kind of noise.", "midlife", "safe", { requires: { flag: "kids" } }),
  choice("affair-midlife", "Secret Weekend Away", "bar", { happiness: 7, money: -2000, connections: -5 }, "Old sparks, new trouble.", "midlife", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("volunteer", "Volunteer Locally", "home", { happiness: 6, health: 1, connections: 2 }, "Your time matters.", "midlife", "safe"),
  choice("teach-night", "Teach Night School", "school", { skill: 1, happiness: 5, connections: 1 }, "Your hard-won lessons help.", "midlife", "safe", { requires: { minSkill: 3 } }),
  choice("retirement-fund", "Catch Up on Retirement", "office", { moneyPct: 12, happiness: 2 }, "Future you says thanks.", "midlife", "risky", { years: 2, requires: { minSkill: 1 } }),
  choice("insider-trade", "Trade on a Secret Tip", "office", { moneyPct: 15, happiness: -10, connections: -3 }, "Nobody can prove it.", "midlife", "tempting", { sets: { criminalRecord: true } }),
  choice("block-party", "Host a Block Party", "home", { happiness: 6, money: -1500, connections: 3 }, "Everyone brings a dish.", "midlife"),
  choice("checkup", "Get a Full Checkup", "gym", { health: 8, money: -1500 }, "Better to know.", "midlife"),
  // Elder: 60+
  choice("garden", "Tend the Garden", "home", { health: 4, happiness: 5 }, "Something good is growing.", "elder"),
  choice("teach-grandkids", "Teach the Grandkids", "school", { happiness: 7, skill: 1, connections: 1 }, "Pass the story along.", "elder", "safe", { requires: { flag: "grandkids", minSkill: 1 } }),
  choice("slow-travel", "Take a Slow Train Trip", "home", { happiness: 8, money: -3000, connections: 1 }, "See the country pass by.", "elder", "safe", { unlock: "unlock-travel" }),
  choice("book-memoir", "Write Your Memoir", "school", { skill: 2, happiness: 4, connections: 1 }, "Put the years on paper.", "elder", "safe", { requires: { minSkill: 2 } }),
  choice("grandkid-coach", "Coach a Grandkid", "gym", { health: 3, happiness: 6 }, "A little encouragement goes far.", "elder", "safe", { requires: { flag: "kids" } }),
  choice("consult-again", "Consult One Last Year", "office", { money: 20000, moneyPct: 4, happiness: -2 }, "They still need your advice.", "elder", "risky", { requires: { flag: "career" } }),
  choice("community-garden", "Join the Garden Club", "home", { health: 3, happiness: 5, connections: 1 }, "Good soil, good company.", "elder"),
  choice("lottery", "Buy a Stack of Tickets", "bar", { moneyPct: -25, happiness: -4 }, "Someone has to win.", "elder", "tempting", { tags: ["gambling"] }),
  choice("will-swindle", "Hide an Heir's Inheritance", "home", { moneyPct: 10, happiness: -12, connections: -5 }, "They will never notice.", "elder", "tempting", { requires: { flag: "kids" }, sets: { criminalRecord: true } }),
  choice("affair-elder", "Rekindle an Old Flame", "bar", { happiness: 6, money: -1000, connections: -3 }, "A secret can still hurt.", "elder", "tempting", { requires: { flag: "partner" }, sets: { partner: false } }),
  choice("swim", "Swim a Few Laps", "gym", { health: 6, happiness: 2 }, "Move gently, keep moving.", "elder"),
  choice("grandkids-gift", "Help with Tuition", "home", { happiness: 7, money: -5000, connections: 1 }, "Give them a head start.", "elder", "risky", { requires: { flag: "kids" } }),
  choice("teach-library", "Teach at the Library", "school", { happiness: 4, skill: 1, connections: 1 }, "Your experience is still useful.", "elder", "safe", { requires: { minSkill: 3 } }),
  choice("trust-fund", "Set Up a Family Trust", "office", { moneyPct: 8, happiness: 1 }, "Let the money work.", "elder", "safe", { years: 2 }),
  choice("doctor-visits", "Keep Up with the Doctor", "gym", { health: 10, money: -2000, happiness: -1 }, "Small fixes, long life.", "elder"),
]

export const CARDS_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]))
