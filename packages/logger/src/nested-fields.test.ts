import { describe, expect, it } from "vitest";
import { STACK } from "./test/constants/stack.js";
import { readFields } from "./test/helpers/read-fields.js";

describe("nested fields", () => {
  it("removes a sensitive field ten levels deep", () => {
    const nest = (innermost: object) =>
      Array.from({ length: 10 }).reduce<object>(
        (inner) => ({ inner }),
        innermost,
      );

    expect(readFields(nest({ email: "private", lines: 2 }))).toEqual(
      nest({ email: "[REDACTED]", lines: 2 }),
    );
  });

  it("removes a sensitive field inside an array", () => {
    const lines = [{ amount: "10.50", quantity: 2 }, [{ Amount: 1 }]];

    expect(readFields({ lines })).toEqual({
      lines: [
        { amount: "[REDACTED]", quantity: 2 },
        [{ Amount: "[REDACTED]" }],
      ],
    });
  });

  it("removes a nested sensitive field whose value is an object or array", () => {
    const customer = { address: { city: "private" }, phones: ["private"] };

    expect(readFields({ customer })).toEqual({
      customer: { address: "[REDACTED]", phones: "[REDACTED]" },
    });
  });

  it("keeps nested fields named time, level and message", () => {
    const job = { time: "09:00", level: 3, message: "Queued" };

    expect(readFields({ job })).toEqual({ job });
  });

  it("keeps a type that hides itself hidden", () => {
    const hidden = { text: "private", toJSON: () => "[REDACTED]" };

    expect(readFields({ hidden, inside: { hidden }, items: [hidden] })).toEqual(
      {
        hidden: "[REDACTED]",
        inside: { hidden: "[REDACTED]" },
        items: ["[REDACTED]"],
      },
    );
  });

  it("removes sensitive fields returned by toJSON", () => {
    const user = { toJSON: () => ({ id: "user-1", email: "private" }) };

    expect(readFields({ user })).toEqual({
      user: { id: "user-1", email: "[REDACTED]" },
    });
  });

  it("writes a date as text", () => {
    const dueOn = new Date("2026-12-31T00:00:00.000Z");

    expect(readFields({ dueOn })).toEqual({
      dueOn: "2026-12-31T00:00:00.000Z",
    });
  });

  it("replaces a circular object or array", () => {
    const parent: Record<string, unknown> = { id: 1 };
    parent.child = { parent };
    const items: unknown[] = [1];
    items.push(items);
    const fields: Record<string, unknown> = { parent, items };
    fields.self = fields;

    expect(readFields(fields)).toEqual({
      parent: { id: 1, child: { parent: "[CIRCULAR]" } },
      items: [1, "[CIRCULAR]"],
      self: "[CIRCULAR]",
    });
  });

  it("writes an object that appears twice both times", () => {
    const account = { id: "account-1" };

    expect(readFields({ from: account, to: [account, account] })).toEqual({
      from: account,
      to: [account, account],
    });
  });

  it("leaves out a function that has a toJSON", () => {
    const work = Object.assign(() => {}, { toJSON: () => "private" });

    expect(readFields({ work, inside: { work } })).toEqual({ inside: {} });
  });

  it("logs fields that look like a request unchanged", () => {
    const fields = {
      method: "GET",
      headers: { accept: "text/html" },
      socket: { port: 3000 },
    };

    expect(readFields(fields)).toEqual(fields);
  });

  it("logs an object named err unchanged", () => {
    const err = { message: "Not an error", stack: "of papers", id: 1 };

    expect(readFields({ err })).toEqual({ err });
  });

  it("logs a nested error only as its type", () => {
    const failure = new RangeError("private");

    expect(
      readFields({
        job: { failure, error: "private" },
        failures: [failure],
        result: { toJSON: () => failure },
      }),
    ).toEqual({
      job: {
        failure: { type: "RangeError", stack: STACK },
        error: { type: "string" },
      },
      failures: [{ type: "RangeError", stack: STACK }],
      result: { type: "RangeError", stack: STACK },
    });
  });
});
