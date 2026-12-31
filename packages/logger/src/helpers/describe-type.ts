import { isError } from "./is-error.js";

export function describeType(value: unknown): { type: string } {
  if (isError(value)) {
    // Any code can set an error's own name, so only its class is trusted.
    const { name } = Object.getPrototypeOf(value).constructor;
    return { type: typeof name === "string" && name !== "" ? name : "Error" };
  }
  return { type: value === null ? "null" : typeof value };
}
