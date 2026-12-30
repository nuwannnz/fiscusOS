import { afterEach, describe, expect, it, vi } from "vitest";
import { runCommand } from "./run-command.js";

describe("command runner", () => {
  const exitCode = process.exitCode;

  afterEach(() => {
    process.exitCode = exitCode;
    vi.restoreAllMocks();
  });

  it("prints the innermost cause, not the query, and sets a failing exit code", async () => {
    const print = vi.spyOn(console, "error").mockImplementation(() => {});
    const refused = Object.assign(new AggregateError([], ""), {
      code: "ECONNREFUSED",
    });

    await runCommand("db:migrate", async () => {
      throw new Error("Failed query: CREATE ROLE", {
        cause: new Error("relation already exists"),
      });
    });
    await runCommand("db:setup", async () => {
      throw refused;
    });

    expect(print.mock.calls).toEqual([
      ["db:migrate failed: relation already exists"],
      ["db:setup failed: ECONNREFUSED"],
    ]);
    expect(process.exitCode).toBe(1);
  });
});
