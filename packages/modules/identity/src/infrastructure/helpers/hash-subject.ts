import { createHash } from "node:crypto";
import type { FREE_ATTEMPTS } from "../../domain/constants/sign-in-limits.js";

export const hashSubject = (
  kind: keyof typeof FREE_ATTEMPTS,
  ...parts: { toString(): string }[]
): string =>
  createHash("sha256")
    .update(JSON.stringify([kind, ...parts.map(String)]))
    .digest("hex");
