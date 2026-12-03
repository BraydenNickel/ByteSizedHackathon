// Every sprite the game can draw, by key. Entities set `sprite: "<key>"`.
import { PERSON, SOUL } from "./character.js"
import { BAR, GYM, HOME, OFFICE, SCHOOL } from "./places.js"

export const SPRITES = {
  person: PERSON,
  soul: SOUL,
  home: HOME,
  school: SCHOOL,
  office: OFFICE,
  gym: GYM,
  bar: BAR,
}
