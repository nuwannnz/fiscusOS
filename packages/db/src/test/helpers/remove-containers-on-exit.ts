import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { Socket } from "node:net";
import { REMOVE_ON_EXIT_SCRIPT, RUN_LABEL } from "../constants/docker.js";

let labels: Record<string, string> | undefined;

// Ryuk alone is shared between runs, and removes nothing until all of them end.
export const removeContainersOnExit = (): Record<string, string> => {
  if (labels) return labels;
  const run = randomUUID();
  // Detached, so that Ctrl+C does not stop it too.
  const watcher = spawn(
    "sh",
    ["-c", REMOVE_ON_EXIT_SCRIPT, "sh", `${RUN_LABEL}=${run}`],
    { detached: true, stdio: ["pipe", "ignore", "ignore"] },
  );
  watcher.unref();
  (watcher.stdin as Socket).unref();
  labels = { [RUN_LABEL]: run };
  return labels;
};
