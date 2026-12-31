import { POSTGRES_CODE } from "../constants/error-codes.js";
import { describeType } from "./describe-type.js";
import { isError } from "./is-error.js";
import { keepCode } from "./keep-code.js";
import { readStack } from "./read-stack.js";
import { visitOnce } from "./visit-once.js";

interface LoggableError extends Error {
  code?: unknown;
  table?: unknown;
  constraint?: unknown;
}

// Builds a new object, so that a property nobody thought of is never written.
export function cleanError(error: LoggableError, around: Set<object>): unknown {
  return visitOnce(error, around, () => {
    const code = keepCode(error.code);
    return {
      ...describeType(error),
      code,
      ...(code !== undefined && POSTGRES_CODE.test(code)
        ? {
            table: keepText(error.table),
            constraint: keepText(error.constraint),
          }
        : {}),
      stack: readStack(error),
      ...("cause" in error ? { cause: cleanCause(error.cause, around) } : {}),
    };
  });
}

function cleanCause(cause: unknown, around: Set<object>): unknown {
  return isError(cause) ? cleanError(cause, around) : describeType(cause);
}

function keepText(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
