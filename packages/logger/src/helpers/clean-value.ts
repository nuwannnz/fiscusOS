import { REDACTED } from "../constants/placeholders.js";
import { describeType } from "./describe-type.js";
import { isSensitiveName } from "./is-sensitive-name.js";

export function cleanValue(name: string, value: unknown): unknown {
  if (isSensitiveName(name)) {
    return REDACTED;
  }
  if (name === "error" || (typeof value === "object" && value !== null)) {
    return describeType(value);
  }
  return value;
}
