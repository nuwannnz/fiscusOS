import { createLogger } from "../../helpers/create-logger.js";
import type { Logger } from "../../logger.js";

export async function readEntries(
  work: (logger: Logger) => unknown,
): Promise<Record<string, unknown>[]> {
  const entries: Record<string, unknown>[] = [];
  await work(
    createLogger({ write: (entry) => entries.push(JSON.parse(entry)) }),
  );
  return entries;
}
