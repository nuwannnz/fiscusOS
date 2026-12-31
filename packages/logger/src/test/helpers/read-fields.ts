import { RESERVED_NAMES } from "../../constants/reserved-names.js";
import type { LogFields } from "../../logger.js";
import { readEntry } from "./read-entry.js";

export function readFields(fields: object): Record<string, unknown> {
  const entry = readEntry((logger) =>
    logger.info("Something happened", fields as LogFields),
  );
  return Object.fromEntries(
    Object.entries(entry).filter(([name]) => !RESERVED_NAMES.includes(name)),
  );
}
