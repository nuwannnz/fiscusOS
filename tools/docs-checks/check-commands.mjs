import { readFileSync } from "node:fs";
import { PNPM_BUILT_INS } from "./constants/docs-checks.mjs";
import { findPnpmCommands } from "./helpers/find-pnpm-commands.mjs";

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));

for (const command of findPnpmCommands(readFileSync("README.md", "utf8"))) {
  if (PNPM_BUILT_INS.includes(command) || Object.hasOwn(scripts, command)) {
    continue;
  }
  console.error(`README.md: "pnpm ${command}" is not in package.json.`);
  process.exitCode = 1;
}
