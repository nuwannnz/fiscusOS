import { pino } from "pino";
import { STANDARD_OUTPUT } from "../constants/standard-output.js";
import type { EntryOutput } from "./create-logger.js";

export function openStandardOutput(): EntryOutput {
  // Otherwise the library flushes at exit, and retries forever if the output is closed.
  return pino.destination({ dest: STANDARD_OUTPUT, sync: true });
}
