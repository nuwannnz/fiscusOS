import { requireBrowser } from "./helpers/require-browser.js";
import { runCompose } from "./helpers/run-compose.js";
import { startCompose } from "./helpers/start-compose.js";

export default async function globalSetup(): Promise<() => void> {
  await requireBrowser();
  const stop = startCompose();
  try {
    // Ask Compose, so that a changed WEB_PORT is followed.
    const address = runCompose("port", "web", "5173").trim();
    process.env.WEB_ADDRESS = `http://${address}`;
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}
