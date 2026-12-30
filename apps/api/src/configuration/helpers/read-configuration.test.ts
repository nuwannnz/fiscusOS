import { describe, expect, it } from "vitest";
import { z } from "zod";
import { readConfiguration } from "./read-configuration.js";

describe("readConfiguration", () => {
  it("lists two invalid settings in one error", () => {
    const schema = z.object({
      FIRST: z.string().regex(/^\d+$/, { error: "Expected digits" }),
      SECOND: z.enum(["on", "off"], { error: "Expected on or off" }),
    });
    const environment = { FIRST: "secret-first", SECOND: "secret-second" };

    expect(() => readConfiguration(schema, environment)).toThrow(
      new Error(
        "Invalid configuration:\n- FIRST: Expected digits\n- SECOND: Expected on or off",
      ),
    );
  });

  it("counts an empty setting as missing", () => {
    const schema = z.object({ OPTIONAL: z.string().optional() });

    expect(readConfiguration(schema, { OPTIONAL: "" })).toEqual({});
  });
});
