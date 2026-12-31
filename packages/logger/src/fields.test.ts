import { describe, expect, it } from "vitest";
import { ISO_TIME } from "./test/constants/iso-time.js";
import { SENSITIVE_EXAMPLES } from "./test/constants/sensitive-examples.js";
import { readEntry } from "./test/helpers/read-entry.js";
import { readFields } from "./test/helpers/read-fields.js";
import { spellName } from "./test/helpers/spell-name.js";

function createError(): Error {
  return Object.assign(new RangeError("Jane owes 10.50"), {
    code: "Jane owes 10.50",
    detail: "Jane owes 10.50",
  });
}

describe("fields", () => {
  it("keeps a field with line breaks on one line", () => {
    const fields = { note: "First\nsecond\r\nthird" };

    expect(readFields(fields)).toEqual(fields);
  });

  it("cannot replace the time, level or message", () => {
    const entry = readEntry((logger) =>
      logger.info("Real", { time: "never", level: "fatal", message: "Fake" }),
    );

    expect(entry).toEqual({
      time: expect.stringMatching(ISO_TIME),
      level: "info",
      message: "Real",
    });
  });

  it.each(SENSITIVE_EXAMPLES)("removes %s", (example) => {
    const names = spellName(example);

    const fields = readFields(
      Object.fromEntries(names.map((name) => [name, "private"])),
    );

    expect(fields).toEqual(
      Object.fromEntries(names.map((name) => [name, "[REDACTED]"])),
    );
  });

  it.each([42, true, null, undefined, 42n, { inner: "private" }, ["private"]])(
    "removes a sensitive field whose value is %o",
    (password) => {
      expect(readFields({ password })).toEqual({ password: "[REDACTED]" });
    },
  );

  it("keeps safe fields beside a sensitive one", () => {
    const safe = {
      requestId: "request-1",
      userId: "user-1",
      organisationId: "organisation-1",
      sessionId: "session-1",
      attempts: 3,
      retried: false,
      reason: null,
    };

    expect(readFields({ ...safe, token: "private" })).toEqual({
      ...safe,
      token: "[REDACTED]",
    });
  });

  it.each(["failure", "err", "error"])(
    "logs an error in %s only as its type",
    (name) => {
      expect(readFields({ [name]: createError() })).toEqual({
        [name]: { type: "RangeError" },
      });
    },
  );

  it("logs an error passed instead of fields only as its type", () => {
    expect(readFields(createError())).toEqual({
      error: { type: "RangeError" },
    });
  });

  it.each([
    ["string", "private"],
    ["object", { note: "private" }],
    ["null", null],
    ["undefined", undefined],
  ])("logs a thrown %s only as its type", (type, error) => {
    expect(readFields({ error })).toEqual({ error: { type } });
  });

  it("logs an object or array only as its type", () => {
    expect(readFields({ line: { note: "private" }, notes: ["a"] })).toEqual({
      line: { type: "object" },
      notes: { type: "object" },
    });
  });
});
