import { pino } from "pino";
import { readLogContext } from "../log-context.js";
import type { LogFields, Logger } from "../logger.js";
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
      formatters: {
        level: (label) => ({ level: label }),
        log: ({ fields }) => fields as Record<string, unknown>,
      },
      serializers: { err: (value) => value },
    },
    output,
  );
  return {
    info: (message, fields) => library.info(wrap(fields), message),
    warn: (message, fields) => library.warn(wrap(fields), message),
    error: (message, fields) => library.error(wrap(fields), message),
  };
}

// The library rewrites fields that look like a request, so it is given one field instead.
function wrap(fields?: LogFields): { fields: LogFields } {
  return { fields: { ...cleanFields(fields), ...readLogContext() } };
}
