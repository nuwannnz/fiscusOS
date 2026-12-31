import { NUMBER_TEXT } from "../constants/number-text.js";

export function parseNumberText(value: unknown): number {
  if (typeof value !== "string" || !NUMBER_TEXT.test(value)) return Number.NaN;
  const number = Number(value);
  // Rounding can drop a decimal part, which would also hide a passed limit.
  const lostFraction = Number.isInteger(number) && /\.\d*[1-9]/.test(value);
  return lostFraction ? Number.NaN : number;
}
