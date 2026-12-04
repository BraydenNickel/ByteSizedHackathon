// Shared screen layout. Inglorious world coords are y-up: position = v(x, 0, z),
// z = 0 is the BOTTOM of the canvas and grows upward.

export const WIDTH = 960
export const HEIGHT = 600

export const GROUND_Z = 270 // top of the street the character walks on
export const PANEL_TOP_Z = 240 // top of the card panel
export const STAGE_X = WIDTH / 2 // where the person stands in every shot

export const PLACE_X = {
  home: 110,
  school: 290,
  office: 480,
  gym: 670,
  bar: 850,
}

export const CARD_W = 200
export const CARD_H = 190
export const CARD_Z = 120 // card centre
export const CARD_XS = [140, 365, 595, 820]

export const COLORS = {
  ink: "#f4ecff",
  dim: "#a99fc4",
  panel: "#1d1833",
  health: "#ff6b81",
  money: "#ffd86b",
  happiness: "#6fe0a8",
  skill: "#8ab4ff",
  connections: "#ff9fd2",
  memory: "#c86bff",
}

export const PLACE_COLORS = {
  home: "#c0392b",
  school: "#2f7a3a",
  office: "#5c6578",
  gym: "#d9822b",
  bar: "#7b3fa0",
}
