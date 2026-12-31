import type { ErrorCode, InvalidField } from "../error-format.js";

// How a controller fails with one of the listed codes.
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly fields?: InvalidField[],
  ) {
    super(code);
  }
}
