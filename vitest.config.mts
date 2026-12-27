import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    server: {
      deps: {
        inline: ["next-intl", /next\/headers/],
      },
    },
  },
  resolve: {
    alias: [
      { find: /^next\/navigation$/, replacement: path.resolve(import.meta.dirname, "node_modules/next/navigation.js") },
      { find: /^next\/headers$/, replacement: path.resolve(import.meta.dirname, "node_modules/next/headers.js") },
      { find: /^next\/font\/google$/, replacement: path.resolve(import.meta.dirname, "tests/mocks/next-font-google.js") },
      { find: "@auth", replacement: path.resolve(import.meta.dirname, "./src/modules/auth") },
      { find: "@feed", replacement: path.resolve(import.meta.dirname, "./src/modules/feed") },
      { find: "@insights", replacement: path.resolve(import.meta.dirname, "./src/modules/insights") },
      { find: "@marketplace", replacement: path.resolve(import.meta.dirname, "./src/modules/marketplace") },
      { find: "@profile", replacement: path.resolve(import.meta.dirname, "./src/modules/profile") },
      { find: "@settings", replacement: path.resolve(import.meta.dirname, "./src/modules/settings") },
      { find: "@", replacement: path.resolve(import.meta.dirname, "./src") },
    ],
  },
});
