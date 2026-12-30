import { execFileSync } from "node:child_process";

export const runGit = (args, options) =>
  execFileSync("git", args, { encoding: "utf8", ...options });
