import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { securityPolicy } from "./src/build/security-policy.js";

const proxy = {
  "/v1": {
    target: process.env.API_ADDRESS ?? "http://127.0.0.1:3000",
    // The API compares the page's address with the one it was called at.
    changeOrigin: false,
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), securityPolicy()],
  // One address for the page and the API, as sessions and the policy need.
  server: { proxy },
  preview: { proxy },
  // An inlined file has a data: address, which the policy blocks.
  build: { outDir: "dist/app", assetsInlineLimit: 0 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    allowOnly: false,
  },
});
