import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.integration.test.ts"],
    allowOnly: false,
    globalSetup: ["src/test/global-setup.ts"],
    testTimeout: 30_000,
    // No limit, so a slow first image download cannot time out.
    hookTimeout: 0,
  },
});
