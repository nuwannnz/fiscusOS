import { STACK_LINES, STACK_NAME } from "../constants/stack.js";

export function readStack(error: Error): string | undefined {
  const message: unknown = error.message;
  const stack: unknown = error.stack;
  if (typeof message !== "string" || typeof stack !== "string") {
    return undefined;
  }
  const described = stack.replace(STACK_NAME, "");
  if (!described.startsWith(message)) {
    return undefined;
  }
  const lines = described.slice(message.length);
  return STACK_LINES.test(lines) ? lines.slice(1) : undefined;
}
