import { PNPM_COMMAND } from "../constants/docs-checks.mjs";

export const findPnpmCommands = (markdown) =>
  Array.from(markdown.matchAll(PNPM_COMMAND), ([, command]) => command);
