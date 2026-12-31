import { RESERVED_NAMES } from "../constants/reserved-names.js";
import type { LogFields } from "../logger.js";
import { cleanValue } from "./clean-value.js";
import { isError } from "./is-error.js";

export function cleanFields(fields: LogFields = {}): LogFields {
  const named = isError(fields) ? { error: fields } : fields;
  const around = new Set<object>([fields]);
  return Object.fromEntries(
    Object.entries(named)
      .filter(([name]) => !RESERVED_NAMES.includes(name))
      .map(([name, value]) => [name, cleanValue(name, value, around)]),
  );
}
