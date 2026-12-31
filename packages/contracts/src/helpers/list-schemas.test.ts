import { describe, expect, it } from "vitest";
import { z } from "zod";
import { listSchemas } from "./list-schemas.js";

describe("listSchemas", () => {
  it("ends for a schema that refers to itself", () => {
    const Getter = z.object({
      get children() {
        return z.array(Getter);
      },
    });
    const Lazy: z.ZodType = z.lazy(() => z.array(Lazy));

    for (const schema of [Getter, Lazy, z.json()]) {
      expect(listSchemas(schema)).toContain(schema);
    }
  });

  it("finds a schema inside one that refers to itself", () => {
    const name = z.string();
    const Getter = z.object({
      get parent() {
        return Getter.optional();
      },
      name,
    });
    const Lazy: z.ZodType = z.lazy(() => z.tuple([Lazy, name]));

    for (const schema of [Getter, Lazy]) {
      expect(listSchemas(schema)).toContain(name);
    }
  });

  it("fails for a schema that builds a new copy of itself without end", () => {
    const endless = (): z.ZodType => z.lazy(() => z.array(endless()));

    expect(() => listSchemas(endless())).toThrow(RangeError);
  });
});
