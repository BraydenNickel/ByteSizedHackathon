import { fileURLToPath } from "node:url"

import { defineConfig } from "vite"

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: [
      { find: /^(?:\.\/logger\.js|@\/logic\/logger\.js)$/, replacement: fileURLToPath(new URL(mode === "production" ? "./src/logic/logger.production.js" : "./src/logic/logger.js", import.meta.url)) },
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
    ],
  },
  test: {
    environment: "jsdom",
  },
}))
