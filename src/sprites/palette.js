// ART OWNER: one character = one color. "." (or any unmapped char) is transparent.
export const PALETTE = {
  k: "#1b1426", // outline / shoes
  s: "#f2c79b", // skin
  e: "#1b1426", // eyes
  m: "#b5524a", // mouth
  h: "#6b3e26", // hair (overridden per life stage)
  c: "#4fa3e0", // shirt
  p: "#2f3a5c", // pants
  w: "#ffffff",
  x: "#e04f5f", // hurt eyes
  // buildings
  r: "#c0392b", // red roof
  R: "#7a2318", // dark roof
  b: "#d9c6a5", // wall beige
  B: "#a8936f", // wall shade
  g: "#8a94a6", // grey wall
  G: "#5c6578", // dark grey
  y: "#ffd86b", // lit window
  Y: "#fff6c8", // bright lamp
  W: "#d6e4f5", // cloud shade
  d: "#5a3a22", // door
  n: "#c86bff", // neon
  N: "#3a1f4d", // dark purple
  o: "#ff9f43", // orange
  l: "#6fcf6f", // green
  L: "#2f7a3a", // dark green
  // soul
  S: "#bfe9ff",
  T: "#7fc8f0",
}

export const HAIR_BY_STAGE = {
  young: { h: "#e0a458", c: "#f25f5c", r: "#3a7bd5" },
  adult: { h: "#6b3e26", c: "#4fa3e0" },
  elder: { h: "#d8d8e0", c: "#9b7fd1", d: "#8a5a32" },
}
