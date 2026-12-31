import { onTestFinished } from "vitest";
import { spawnApi } from "./spawn-api.js";

export const startApi = (environment: NodeJS.ProcessEnv) => {
  const api = spawnApi("main.js", environment);
  onTestFinished(() => {
    api.child.kill("SIGKILL");
  });
  return api;
};
