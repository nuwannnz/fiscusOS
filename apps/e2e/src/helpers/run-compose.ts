import { execFileSync } from "node:child_process";
import { WORKSPACE_ROOT } from "../constants/environment.js";

export function runCompose(...args: string[]): string {
  return execFileSync("docker", ["compose", ...args], {
    cwd: WORKSPACE_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}
