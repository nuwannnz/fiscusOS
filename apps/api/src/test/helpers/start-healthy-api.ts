import { vi } from "vitest";
import { STARTUP_TIMEOUT_MS } from "../constants/startup.js";
import { findFreePort } from "./find-free-port.js";
import { startApi } from "./start-api.js";

export const startHealthyApi = async (applicationUrl: string) => {
  const port = await findFreePort();
  const api = startApi({
    PORT: String(port),
    DATABASE_APPLICATION_URL: applicationUrl,
  });
  const url = `http://127.0.0.1:${port}`;
  const health = await vi.waitFor(() => fetch(`${url}/health`), {
    timeout: STARTUP_TIMEOUT_MS,
  });
  return { ...api, url, health };
};
