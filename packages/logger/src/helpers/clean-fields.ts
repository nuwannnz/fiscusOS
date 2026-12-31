import { UNREADABLE } from "../constants/placeholders.js";
import { RESERVED_NAMES } from "../constants/reserved-names.js";
import type { LogFields } from "../logger.js";
import { cleanValue } from "./clean-value.js";
import { isError } from "./is-error.js";

export function cleanFields(fields: LogFields = {}): LogFields {
  try {
    const named: LogFields = isError(fields) ? { error: fields } : fields;
    const around = new Set<object>([fields]);
    return Object.fromEntries(
      Object.keys(named)
        .filter((name) => !RESERVED_NAMES.includes(name))
        .map((name) => [name, cleanValue(name, () => named[name], around)]),
    );
  } catch {
    return { fields: UNREADABLE };
  }
}
