import { describe, expect, it } from "vitest";
import {
  DUPLICATE_VALUE,
  INVALID_VALUE,
} from "./test/constants/postgres-errors.js";
import { STACK } from "./test/constants/stack.js";
import { createDatabaseError } from "./test/helpers/create-database-error.js";
import { readFields } from "./test/helpers/read-fields.js";

const createCodedError = (code: unknown) =>
  Object.assign(new Error("private"), { code });

describe("errors", () => {
  it("keeps only the code, table and constraint of a duplicate value", () => {
    const failure = createDatabaseError(DUPLICATE_VALUE);

    expect(readFields({ failure })).toEqual({
      failure: {
        type: "DatabaseError",
        stack: STACK,
        code: "23505",
        table: "users",
        constraint: "users_email_key",
      },
    });
  });

  it("keeps only the code of an invalid value", () => {
    const failure = createDatabaseError(INVALID_VALUE);

    expect(readFields({ failure })).toEqual({
      failure: { type: "DatabaseError", stack: STACK, code: "22P02" },
    });
  });

  it("shows no SQL or parameters of an error that wraps a database error", () => {
    const query = "insert into users (email) values ($1)";
    const params = ["jane@example.com"];
    const error = Object.assign(
      new Error(`Failed query: ${query}\nparams: ${params}`, {
        cause: createDatabaseError(INVALID_VALUE),
      }),
      { query, params },
    );

    expect(readFields({ error })).toEqual({
      error: {
        type: "Error",
        stack: STACK,
        cause: { type: "DatabaseError", stack: STACK, code: "22P02" },
      },
    });
  });

  it("does not write the message of an error or its cause", () => {
    const error = new Error("private", { cause: new TypeError("private") });

    expect(JSON.stringify(readFields({ error }))).not.toContain("private");
  });

  it.each(["23505", "ECONNREFUSED"])("keeps the code %s", (code) => {
    expect(readFields({ error: createCodedError(code) })).toEqual({
      error: { type: "Error", stack: STACK, code },
    });
  });

  it.each(["22p02", "Jane owes 10.50", 23505, "ERR_INVALID_ARG_TYPE"])(
    "leaves out the code %s",
    (code) => {
      expect(readFields({ error: createCodedError(code) })).toEqual({
        error: { type: "Error", stack: STACK },
      });
    },
  );

  it("leaves out the table and constraint of an error without a Postgres code", () => {
    const names = { table: "private", constraint: "private" };
    const uncoded = Object.assign(new Error("private"), names);
    const refused = Object.assign(createCodedError("ECONNREFUSED"), names);

    expect(readFields({ uncoded, refused })).toEqual({
      uncoded: { type: "Error", stack: STACK },
      refused: { type: "Error", stack: STACK, code: "ECONNREFUSED" },
    });
  });

  it.each([
    ["string", "private"],
    ["object", { note: "private" }],
    ["null", null],
    ["undefined", undefined],
  ])("logs a cause that is a %s only as its type", (type, cause) => {
    expect(readFields({ error: new Error("private", { cause }) })).toEqual({
      error: { type: "Error", stack: STACK, cause: { type } },
    });
  });

  it("logs an error that is its own cause", () => {
    const error = new Error("private");
    error.cause = error;

    expect(readFields({ error })).toEqual({
      error: { type: "Error", stack: STACK, cause: "[CIRCULAR]" },
    });
  });

  it("does not write the errors inside an AggregateError", () => {
    const error = Object.assign(
      new AggregateError([createCodedError("ECONNREFUSED")], "private"),
      { code: "ECONNREFUSED" },
    );

    expect(readFields({ error })).toEqual({
      error: { type: "AggregateError", stack: STACK, code: "ECONNREFUSED" },
    });
  });

  it("logs errors in nested objects, in arrays and in place of fields the same way", () => {
    const failure = createDatabaseError(INVALID_VALUE);
    const cleaned = { type: "DatabaseError", stack: STACK, code: "22P02" };

    expect(
      readFields({ job: { failure, error: failure }, failures: [failure] }),
    ).toEqual({
      job: { failure: cleaned, error: cleaned },
      failures: [cleaned],
    });
    expect(readFields(failure)).toEqual({ error: cleaned });
  });

  it("replaces an error that cannot be read", () => {
    const failure = Object.defineProperty(new Error("private"), "code", {
      get() {
        throw new Error("private");
      },
    });

    expect(readFields({ failure, kept: 1 })).toEqual({
      failure: "[UNREADABLE]",
      kept: 1,
    });
  });
});
