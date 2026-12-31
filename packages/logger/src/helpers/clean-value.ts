import { REDACTED } from "../constants/placeholders.js";
import { describeType } from "./describe-type.js";
import { isError } from "./is-error.js";
import { isSensitiveName } from "./is-sensitive-name.js";
import { visitOnce } from "./visit-once.js";

export function cleanValue(
  name: string,
  value: unknown,
  around: Set<object>,
): unknown {
  if (isSensitiveName(name)) {
    return REDACTED;
  }
  if (name === "error") {
    return describeType(value);
  }
  if (!isObject(value) || isError(value)) {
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
    return describeType(value);
  }
  if (typeof value === "function") {
    return undefined;
  }
  if (!isObject(value)) {
    return value;
  }
  if (Array.isArray(value)) {
    return Array.from(value, (item) => cleanValue("", item, around));
  }
  return Object.fromEntries(
    Object.entries(value).map(([name, inner]) => [
      name,
      cleanValue(name, inner, around),
    ]),
  );
}
