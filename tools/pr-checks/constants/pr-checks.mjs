import { fileURLToPath } from "node:url";

export const MAX_CHANGED_LINES = 1000;
export const VALID_EXAMPLE = "feat: add sign-in";
export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
// Missing type, unknown type and empty description, for the tests.
export const INVALID_MESSAGES = [
  "add sign-in",
  "feature: add sign-in",
  "feat: ",
];
