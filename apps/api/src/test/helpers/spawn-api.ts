import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export const spawnApi = (entry: string, environment: NodeJS.ProcessEnv) => {
  const main = fileURLToPath(
    new URL(`../../../dist/${entry}`, import.meta.url),
  );
  const child = spawn(process.execPath, [main], { env: environment });
  const output = { stdout: "", stderr: "" };
  child.stdout.on("data", (chunk) => (output.stdout += chunk));
  child.stderr.on("data", (chunk) => (output.stderr += chunk));
  const closed = new Promise<{
    code: number | null;
    signal: NodeJS.Signals | null;
  }>((resolve) => {
    child.on("close", (code, signal) => resolve({ code, signal }));
  });
  return { child, output, closed };
};
