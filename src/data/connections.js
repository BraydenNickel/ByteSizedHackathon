// People you can meet. Social cards roll for a connection; the odds grow with
// charisma (the happiness stat, shown as CHA). Collect enough by the end of a
// life for the "Well Connected" ending.

export const CONTACTS = [
  { id: "best-friend", name: "A Best Friend", blurb: "Knows all your worst stories." },
  { id: "bandmate", name: "A Karaoke Bandmate", blurb: "Duets are a lifelong bond." },
  { id: "party-host", name: "A Party Host", blurb: "Everyone's on their list." },
  { id: "roommate", name: "An Old Roommate", blurb: "Still owes you for utilities." },
  { id: "mentor", name: "A Mentor", blurb: "Saw something in you early." },
  { id: "classmate", name: "A Study Buddy", blurb: "Got you through the exams." },
  { id: "coworker", name: "A Work Friend", blurb: "Lunch every Thursday." },
  { id: "business-partner", name: "A Business Partner", blurb: "Split the risk, split the wins." },
  { id: "client", name: "A Loyal Client", blurb: "Sends everyone your way." },
  { id: "running-buddy", name: "A Running Buddy", blurb: "Mile 20 makes friends for life." },
  { id: "coach", name: "A Team Coach", blurb: "Still calls you 'champ'." },
  { id: "neighbor", name: "A Good Neighbor", blurb: "Waters your plants." },
  { id: "parent-friend", name: "Another Parent", blurb: "Survived the school runs together." },
  { id: "student", name: "A Grateful Student", blurb: "Says you changed their life." },
  { id: "volunteer", name: "A Fellow Volunteer", blurb: "Shows up, every time." },
  { id: "gardener", name: "A Garden Friend", blurb: "Trades tomatoes for gossip." },
  { id: "travel-friend", name: "A Travel Companion", blurb: "Met on a slow train somewhere." },
  { id: "card-shark", name: "A Card Shark", blurb: "Not the best influence." },
]

// card id → contacts that card can introduce (an unmet one is picked at random)
export const SOCIAL_CARDS = {
  party: ["party-host", "best-friend"],
  karaoke: ["bandmate", "best-friend"],
  "rent-room": ["roommate"],
  "family-dinner": ["neighbor"],
  "night-school": ["classmate"],
  apprentice: ["mentor", "coworker"],
  "work-shift": ["coworker"],
  "community-class": ["student", "classmate"],
  marathon: ["running-buddy"],
  freelance: ["client"],
  "side-business": ["business-partner", "client"],
  consulting: ["client", "business-partner"],
  mentor: ["student", "coworker"],
  "coach-kids": ["coach", "parent-friend"],
  childcare: ["parent-friend"],
  volunteer: ["volunteer", "neighbor"],
  "teach-night": ["student"],
  "walk-daily": ["running-buddy", "neighbor"],
  garden: ["gardener", "neighbor"],
  "community-garden": ["gardener", "volunteer"],
  "slow-travel": ["travel-friend"],
  "teach-library": ["student"],
  "grandkid-coach": ["coach", "parent-friend"],
  casino: ["card-shark"],
  "sports-bet": ["card-shark"],
}
