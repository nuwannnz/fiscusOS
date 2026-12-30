import { BUILD_FAILURE, SERVICES } from "../constants/test-services.js";

export function fakeCompose(running: string[], { failsUp = false } = {}) {
  const calls: string[] = [];
  const compose = (...args: string[]) => {
    const call = args.join(" ");
    if (call === "config --services") return `${SERVICES.join("\n")}\n`;
    if (call === "ps --services --status running") return running.join("\n");
    calls.push(call);
    if (failsUp && args[0] === "up") throw new Error(BUILD_FAILURE);
    return "";
  };
  return { calls, compose };
}
