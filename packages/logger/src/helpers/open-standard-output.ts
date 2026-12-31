import { pino } from "pino";
import {
  MAX_UNWRITTEN_LENGTH,
  STANDARD_OUTPUT,
} from "../constants/standard-output.js";
import type { EntryOutput } from "./create-logger.js";

export function openStandardOutput(): EntryOutput {
  const output = pino.destination({
    dest: STANDARD_OUTPUT,
    // Otherwise the library flushes at exit, and retries forever if the output is closed.
    sync: true,
    maxLength: MAX_UNWRITTEN_LENGTH,
  });
  // Without a listener, any fault other than a closed output ends the process.
  output.on("error", () => {});
  return output;
}
