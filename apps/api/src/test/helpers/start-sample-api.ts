import { vi } from "vitest";
import { STARTUP_TIMEOUT_MS } from "../constants/startup.js";
import { findFreePort } from "./find-free-port.js";
import { spawnApi } from "./spawn-api.js";

export const startSampleApi = async () => {
  const port = await findFreePort();
  const api = spawnApi("test/sample-api/main.js", { PORT: String(port) });
  const url = `http://127.0.0.1:${port}`;
  try {
    await vi.waitFor(() => fetch(url), { timeout: STARTUP_TIMEOUT_MS });
  } catch (error) {
    api.child.kill("SIGKILL");
    throw new Error(`The sample API did not start: ${api.output.stderr}`, {
      cause: error,
    });
  }
  return { ...api, url };
};
