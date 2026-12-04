import { fileURLToPath } from "node:url"

import { defineConfig } from "vite"

export default defineConfig({
  // Relative base so the build works under the GitHub Pages project path.
  base: "./",
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
  },
})
