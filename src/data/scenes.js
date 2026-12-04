// Scene backdrops (AI-generated ASCII art, 1280x720 WebP in public/scenes/).
// Pixel characters are drawn on top; `floorY` is where feet stand, as a
// fraction of the image height from the top (tune per scene if needed).
// Originals + prompts: Figma file "Again – Scene Art" (aria team).
// To add one: generate in the same style, drop the PNG in public/scenes/,
// run `node scripts/optimize-scenes.mjs`, then add a row here.

export const SCENES = {
  // teen
  bedroom: { file: "bedroom.webp", label: "Bedroom", floorY: 0.86 },
  classroom: { file: "classroom.webp", label: "Classroom", floorY: 0.88 },
  "school-hallway": { file: "school-hallway.webp", label: "School hallway", floorY: 0.88 },
  cafeteria: { file: "cafeteria.webp", label: "Cafeteria", floorY: 0.88 },
  "sports-field": { file: "sports-field.webp", label: "Football field", floorY: 0.86 },
  garage: { file: "garage.webp", label: "Garage", floorY: 0.88 },
  street: { file: "street.webp", label: "Suburban street", floorY: 0.9 },
  "animal-shelter": { file: "animal-shelter.webp", label: "Animal shelter", floorY: 0.88 },
  "convenience-store": { file: "convenience-store.webp", label: "Convenience store", floorY: 0.88 },
  park: { file: "park.webp", label: "Park", floorY: 0.88 },
  "plaza-fountain": { file: "plaza-fountain.webp", label: "Plaza fountain", floorY: 0.88 },
  kitchen: { file: "kitchen.webp", label: "Kitchen", floorY: 0.9 },
  // young adult / adult
  university: { file: "university.webp", label: "University", floorY: 0.9 },
  office: { file: "office.webp", label: "Office", floorY: 0.9 },
  stadium: { file: "stadium.webp", label: "Stadium", floorY: 0.9 },
  nightclub: { file: "nightclub.webp", label: "Nightclub", floorY: 0.9 },
  beach: { file: "beach.webp", label: "Beach (travel)", floorY: 0.9 },
  restaurant: { file: "restaurant.webp", label: "Restaurant", floorY: 0.9 },
  gym: { file: "gym.webp", label: "Gym", floorY: 0.9 },
  "living-room": { file: "living-room.webp", label: "Living room", floorY: 0.9 },
  ballroom: { file: "ballroom.webp", label: "Hotel ballroom", floorY: 0.9 },
  // midlife / elder
  hospital: { file: "hospital.webp", label: "Hospital", floorY: 0.9 },
  "town-hall": { file: "town-hall.webp", label: "Town hall", floorY: 0.9 },
  library: { file: "library.webp", label: "Library", floorY: 0.9 },
  sky: { file: "sky.webp", label: "Sky (skydiving)", floorY: 0.55 },
  porch: { file: "porch.webp", label: "Porch", floorY: 0.88 },
  // endings
  "ending-prison": { file: "ending-prison.webp", label: "Ending: Fallen", floorY: 0.9 },
  "ending-mansion": { file: "ending-mansion.webp", label: "Ending: Millionaire", floorY: 0.92 },
  "ending-party": { file: "ending-party.webp", label: "Ending: Beloved", floorY: 0.92 },
  "ending-centenarian": { file: "ending-centenarian.webp", label: "Ending: Centenarian", floorY: 0.9 },
}

const BASE = import.meta.env?.BASE_URL ?? "/"
export const sceneUrl = (id) => `${BASE}scenes/${SCENES[id].file}`

// Which scene each choice cuts to. Cards not listed fall back to PLACE_SCENES.
export const CARD_SCENES = {
  // young adult
  "work-shift": "office", "night-school": "classroom", "gym-session": "gym", party: "nightclub",
  "family-dinner": "kitchen", "side-hustle": "garage", meditate: "park", "read-books": "library",
  crypto: "bedroom", "energy-drinks": "convenience-store", "doom-scroll": "bedroom", karaoke: "nightclub",
  apprentice: "garage", shoplift: "convenience-store", "rent-room": "kitchen", "credit-card": "plaza-fountain",
  // adult
  promotion: "office", parenting: "living-room", childcare: "kitchen", marathon: "street",
  mortgage: "living-room", "career-study": "university", "office-politics": "office", "sports-bet": "stadium",
  "family-trip": "beach", freelance: "cafeteria", affair: "restaurant", "community-class": "town-hall",
  "tax-fraud": "office", "side-business": "plaza-fountain",
  // midlife
  mentor: "office", "coach-kids": "sports-field", "care-parent": "hospital", retrain: "university",
  consulting: "ballroom", "walk-daily": "park", casino: "nightclub", embezzle: "office",
  grandkids: "living-room", "affair-midlife": "beach", volunteer: "animal-shelter", "teach-night": "classroom",
  "retirement-fund": "office", "insider-trade": "ballroom",
  // elder
  garden: "porch", "teach-grandkids": "library", "slow-travel": "beach", "book-memoir": "library",
  "grandkid-coach": "sports-field", "consult-again": "ballroom", "community-garden": "park",
  lottery: "convenience-store", "will-swindle": "living-room", "affair-elder": "restaurant",
  swim: "beach", "grandkids-gift": "university", "teach-library": "library",
}

export const PLACE_SCENES = { home: "living-room", school: "classroom", office: "office", gym: "gym", bar: "nightclub" }

// The title screen plays these like a trailer.
export const TITLE_REEL = ["plaza-fountain", "nightclub", "beach", "library", "stadium", "porch", "sky"]
