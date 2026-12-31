import { REDACTED, UNREADABLE } from "../constants/placeholders.js";
import { cleanError } from "./clean-error.js";
import { describeType } from "./describe-type.js";
import { isError } from "./is-error.js";
import { isSensitiveName } from "./is-sensitive-name.js";
import { visitOnce } from "./visit-once.js";

export function cleanValue(
  name: string,
  read: () => unknown,
  around: Set<object>,
): unknown {
  if (isSensitiveName(name)) {
    return REDACTED;
  }
  try {
    return cleanReadable(name, read(), around);
  } catch {
    return UNREADABLE;
  }
}

function cleanReadable(
  name: string,
  value: unknown,
  around: Set<object>,
): unknown {
  if (isError(value)) {
    return cleanError(value, around);
  }
  if (name === "error") {
    return describeType(value);
  }
  if (!isObject(value)) {
    return cleanContents(value, around);
  }
  return visitOnce(value, around, () =>
    cleanContents(convertToJson(name, value), around),
  );
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function convertToJson(name: string, value: object): unknown {
  return "toJSON" in value && typeof value.toJSON === "function"
    ? value.toJSON(name)
    : value;
}

function cleanContents(value: unknown, around: Set<object>): unknown {
  if (isError(value)) {
    return cleanError(value, around);
  }
  if (typeof value === "function") {
    return undefined;
  }
  if (typeof value === "bigint") {
    return String(value);
  }
  if (!isObject(value)) {
    return value;
  }
  if (Array.isArray(value)) {
    return Array.from({ length: value.length }, (_item, index) =>
      cleanValue("", () => value[index], around),
    );
  }
  const properties = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(properties).map((key) => [
      key,
      cleanValue(key, () => properties[key], around),
    ]),
  );
}
