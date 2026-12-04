// Converts AI scene art in public/scenes/*.png to web-sized WebP (1280x720).
// Originals live in the Figma file "Again – Scene Art"; only WebP is committed.
// Usage: node scripts/optimize-scenes.mjs
import { readdir, rm } from "node:fs/promises"
import { join } from "node:path"

import sharp from "sharp"

const DIR = "public/scenes"
const files = (await readdir(DIR)).filter((f) => f.endsWith(".png"))

for (const file of files) {
  const out = join(DIR, file.replace(/\.png$/, ".webp"))
  await sharp(join(DIR, file)).resize(1280, 720).webp({ quality: 82 }).toFile(out)
  await rm(join(DIR, file))
  console.log("✓", out)
}
