import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.integration.test.ts"],
    allowOnly: false,
    globalSetup: ["src/infrastructure/test/global-setup.ts"],
    // No limit, so a slow first image download cannot time out.
    hookTimeout: 0,
  },
});
