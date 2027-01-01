import { vi } from "vitest";
import { MAIL_SETTINGS } from "../constants/mail.js";
import { STARTUP_TIMEOUT_MS } from "../constants/startup.js";
import { findFreePort } from "./find-free-port.js";
import { startApi } from "./start-api.js";

export const startHealthyApi = async (
  {
    applicationUrl,
    platformUrl,
  }: { applicationUrl: string; platformUrl: string },
  settings: NodeJS.ProcessEnv = {},
) => {
  const port = await findFreePort();
  const api = startApi({
    PORT: String(port),
    DATABASE_APPLICATION_URL: applicationUrl,
    DATABASE_PLATFORM_URL: platformUrl,
    ...MAIL_SETTINGS,
    ...settings,
  });
  const url = `http://127.0.0.1:${port}`;
  const health = await vi.waitFor(() => fetch(`${url}/health`), {
    timeout: STARTUP_TIMEOUT_MS,
  });
  return { ...api, url, health };
};
