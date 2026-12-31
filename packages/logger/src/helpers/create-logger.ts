import { pino } from "pino";
import type { Logger } from "../logger.js";
import { cleanFields } from "./clean-fields.js";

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
    info: (message, fields) => library.info(cleanFields(fields), message),
    warn: (message, fields) => library.warn(cleanFields(fields), message),
    error: (message, fields) => library.error(cleanFields(fields), message),
  };
}
