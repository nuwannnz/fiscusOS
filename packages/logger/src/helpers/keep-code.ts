import { POSTGRES_CODE, SYSTEM_CODES } from "../constants/error-codes.js";

export function keepCode(code: unknown): string | undefined {
  return typeof code === "string" &&
    (POSTGRES_CODE.test(code) || SYSTEM_CODES.has(code))
    ? code
    : undefined;
}
