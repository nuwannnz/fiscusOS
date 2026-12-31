import { createLogger } from "../../helpers/create-logger.js";
import type { Logger } from "../../logger.js";

export function readEntry(
  log: (logger: Logger) => void,
): Record<string, unknown> {
  let written = "";
  log(createLogger({ write: (entry) => (written += entry) }));
  if (!/^[^\n]+\n$/.test(written)) {
    throw new Error(`Expected one entry on one line, but got: ${written}`);
  }
  return JSON.parse(written);
}
