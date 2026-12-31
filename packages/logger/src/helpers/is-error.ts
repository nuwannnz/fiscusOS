import { types } from "node:util";

export function isError(value: unknown): value is Error {
  return value instanceof Error || types.isNativeError(value);
}
