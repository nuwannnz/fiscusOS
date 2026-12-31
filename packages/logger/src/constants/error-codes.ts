import { getSystemErrorMap } from "node:util";

export const POSTGRES_CODE = /^[A-Z0-9]{5}$/;

export const SYSTEM_CODES = new Set(
  Array.from(getSystemErrorMap().values(), ([code]) => code),
);
