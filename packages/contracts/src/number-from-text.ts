import { z } from "zod";
import { parseNumberText } from "./helpers/parse-number-text.js";

// A caller's type is a number, so the API document describes one, not text.
export const numberFromText = z.preprocess<number, z.ZodNumber, number>(
  parseNumberText,
  z.number().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER),
);
