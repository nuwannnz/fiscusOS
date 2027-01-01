import { defineConfig, devices } from "@playwright/test";
import { BUILT_ADDRESS, BUILT_COMMAND } from "./src/constants/built-page.js";
import { GALLERY_ADDRESS, GALLERY_COMMAND } from "./src/constants/gallery.js";

export default defineConfig({
  testDir: "src",
  testMatch: "**/*.spec.ts",
  outputDir: "dist/test-results",
  globalSetup: "./src/global-setup.ts",
  reporter: "list",
  forbidOnly: true,
  // A test that passes only on a retry must fail the run.
  retries: 0,
  failOnFlakyTests: true,
  webServer: [
    { command: GALLERY_COMMAND, url: GALLERY_ADDRESS },
    { command: BUILT_COMMAND, url: BUILT_ADDRESS },
  ],
  // Global setup sets the address.
  use: { baseURL: process.env.WEB_ADDRESS, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
});
