import { z } from "zod";
import { NUMBER_TEXT } from "./constants/number-text.js";

// A caller's type is a number, so the API document describes one, not text.
export const numberFromText = z.preprocess<number, z.ZodNumber, number>(
  (value: unknown) =>
    typeof value === "string" && NUMBER_TEXT.test(value)
      ? Number(value)
      : Number.NaN,
  z.number().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER),
);
