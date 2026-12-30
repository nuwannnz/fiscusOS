import { setTimeout as delay } from "node:timers/promises";
import {
  RELOAD_DEADLINE_MILLISECONDS,
  RELOAD_POLL_MILLISECONDS,
} from "../constants/dev-environment.mjs";

export async function waitFor(condition) {
  const deadline = Date.now() + RELOAD_DEADLINE_MILLISECONDS;
  while (!(await condition().catch(() => false))) {
    if (Date.now() > deadline) throw new Error("Timed out waiting.");
    await delay(RELOAD_POLL_MILLISECONDS);
  }
}
