import {
  SENSITIVE_ANYWHERE,
  SENSITIVE_ENDING,
} from "../constants/sensitive-names.js";

export function isSensitiveName(name: string): boolean {
  const simplified = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return (
    SENSITIVE_ANYWHERE.test(simplified) || SENSITIVE_ENDING.test(simplified)
  );
}
