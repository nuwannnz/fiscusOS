import { expect } from "vitest";

export const STACK = expect.stringMatching(/^ {4}at .+(\n {4}at .+)*$/);
