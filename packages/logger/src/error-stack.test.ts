import { describe, expect, it } from "vitest";
import { STACK } from "./test/constants/stack.js";
import { readFields } from "./test/helpers/read-fields.js";

function failWith(message: string): Error {
  return new RangeError(message);
}

describe("error stack", () => {
  it("shows where the error happened, without its message", () => {
    const { error } = readFields({ error: failWith("private") });

    expect(error).toEqual({ type: "RangeError", stack: STACK });
    expect(error).toMatchObject({
      stack: expect.stringMatching(/^ {4}at failWith .*error-stack\.test\.ts/),
    });
    expect(JSON.stringify(error)).not.toContain("private");
  });

  it("keeps the stack of an error whose name includes its code", () => {
    let error: unknown;
    try {
      new URL("private");
    } catch (caught) {
      error = caught;
    }

    expect(readFields({ error })).toEqual({
      error: { type: "TypeError", stack: STACK },
    });
  });

  it.each([
    ["has several lines", "private\nprivate\n\nprivate"],
    ["looks like a stack", "private\n    at private (private.ts:1:1)"],
    ["is empty", ""],
  ])("does not write a message that %s", (_case, message) => {
    const { error } = readFields({ error: failWith(message) });

    expect(error).toEqual({ type: "RangeError", stack: STACK });
    expect(error).toMatchObject({
      stack: expect.stringMatching(/^ {4}at failWith /),
    });
    expect(JSON.stringify(error)).not.toContain("private");
  });

  it.each(["Something else", ""])(
    "leaves out the stack when the message was changed later to '%s'",
    (message) => {
      const error = failWith("private");
      // The stack is only written, with the message, when it is first read.
      expect(error.stack).toContain("private");
      error.message = message;

      expect(readFields({ error })).toEqual({ error: { type: "RangeError" } });
    },
  );

  it("writes the stack of a cause without its message", () => {
    const error = new Error("private", { cause: failWith("private") });

    const fields = readFields({ error });

    expect(fields).toEqual({
      error: {
        type: "Error",
        stack: STACK,
        cause: { type: "RangeError", stack: STACK },
      },
    });
    expect(JSON.stringify(fields)).not.toContain("private");
  });

  it.each([
    "private",
    "RangeError: private",
    "RangeError: private\n    at somewhere\nprivate",
    { note: "private" },
    undefined,
  ])("leaves out a stack that was replaced or is not text: %j", (stack) => {
    const error = Object.assign(failWith("private"), { stack });

    expect(readFields({ error })).toEqual({ error: { type: "RangeError" } });
  });
});
