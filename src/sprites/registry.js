// Every sprite the game can draw, by key. Entities set `sprite: "<key>"`.
import { BABY, PERSON, PERSON_ADULT, PERSON_MIDLIFE, PERSON_ELDER, PERSON_YOUNG, SOUL } from "./character.js"
import { BAR, GYM, HOME, OFFICE, SCHOOL } from "./places.js"
import { BIRD, CLOUD, LAMP, TOMBSTONE, TREE } from "./scenery.js"

export const SPRITES = {
  person: PERSON,
  "person-young": PERSON_YOUNG,
  "person-adult": PERSON_ADULT,
  "person-midlife": PERSON_MIDLIFE,
  "person-elder": PERSON_ELDER,
  soul: SOUL,
  baby: BABY,
  tree: TREE,
  cloud: CLOUD,
  lamp: LAMP,
  bird: BIRD,
  tombstone: TOMBSTONE,
  home: HOME,
  school: SCHOOL,
  office: OFFICE,
  gym: GYM,
  bar: BAR,
}
