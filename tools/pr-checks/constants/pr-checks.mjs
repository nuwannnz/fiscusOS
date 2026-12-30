import { fileURLToPath } from "node:url";

export const MAX_CHANGED_LINES = 200;
export const VALID_EXAMPLE = "feat: add sign-in";
export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
