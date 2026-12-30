import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { INSTALL_COMMAND } from "../constants/environment.js";

let emptyFolder: string | undefined;

afterEach(async () => {
  vi.unstubAllEnvs();
  if (emptyFolder) await rm(emptyFolder, { recursive: true });
});

test("names the install command when the browser is missing", async () => {
  emptyFolder = await mkdtemp(join(tmpdir(), "no-browsers-"));
  vi.stubEnv("PLAYWRIGHT_BROWSERS_PATH", emptyFolder);
  // Imported late: Playwright reads the variable when it loads.
  const { requireBrowser } = await import("./require-browser.js");

  await expect(requireBrowser()).rejects.toThrow(INSTALL_COMMAND);
});
