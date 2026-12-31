import { pino } from "pino";
import type { Logger } from "../logger.js";

export interface EntryOutput {
  write(entry: string): void;
}

export function createLogger(output: EntryOutput): Logger {
  const library = pino(
    {
      base: null,
      messageKey: "message",
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label) => ({ level: label }) },
    },
    output,
  );
  return {
    info: (message) => library.info(message),
    warn: (message) => library.warn(message),
    error: (message) => library.error(message),
  };
}
