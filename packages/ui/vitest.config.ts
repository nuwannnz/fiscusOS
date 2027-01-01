import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["{src,gallery}/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    css: true,
    allowOnly: false,
    // Checking the whole gallery takes seconds on a busy machine.
    testTimeout: 30_000,
  },
});
