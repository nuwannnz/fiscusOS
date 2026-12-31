import { describe, expect, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "../define-route.js";
import { numberFromText } from "../number-from-text.js";
import type { RouteDescription } from "../route-description.js";
import { DESCRIBED_ROUTE } from "../test/constants/described-route.js";
import { nestSchema } from "../test/helpers/nest-schema.js";

const define = (parts: Partial<RouteDescription>) => () =>
  defineRoute({ ...DESCRIBED_ROUTE, ...parts });

const expectRefusedBody = (schema: z.ZodType, problem: string) => {
  for (const body of nestSchema(schema, z.strictObject)) {
    expect(define({ body })).toThrow(`the body ${problem}`);
  }
};

const unlisted: [string, z.ZodType, string][] = [
  ["a plain object", z.object({}), "ignores unlisted fields"],
  ["a loose object", z.looseObject({}), "lets unlisted fields through"],
  [
    "an object with a catchall",
    z.object({}).catchall(z.string()),
    "lets unlisted fields through",
  ],
  [
    "a loose map",
    z.looseRecord(z.string(), z.string()),
    "lets unlisted fields through",
  ],
];

const coercions = [
  ["text", z.coerce.string()],
  ["number", z.coerce.number()],
  ["boolean", z.coerce.boolean()],
  ["big integer", z.coerce.bigint()],
  ["date", z.coerce.date()],
] as const;

describe("a request description", () => {
  it.each(unlisted)("refuses a body with %s", (_name, schema, problem) => {
    expectRefusedBody(schema, problem);
  });

  it.each(unlisted.slice(0, 3))(
    "refuses a query that is %s, or holds one",
    (_name, schema, problem) => {
      const nested = nestSchema(schema, z.strictObject).map((filter) =>
        z.strictObject({ filter }),
      );
      for (const query of [schema as z.ZodObject, ...nested]) {
        expect(define({ query })).toThrow(`the query ${problem}`);
      }
    },
  );

  it.each(coercions)("refuses %s coercion", (_name, schema) => {
    expectRefusedBody(schema, "uses coercion");
  });

  it.each(["parameters", "query", "body", "response"])(
    "refuses coercion in the %s",
    (part) => {
      const schema = z.strictObject({ id: z.coerce.number() });

      expect(define({ [part]: schema })).toThrow(`the ${part} uses coercion`);
    },
  );

  it("refuses coercion inside a pipe", () => {
    const body = z.string().pipe(z.coerce.number());

    expect(define({ body })).toThrow("the body uses coercion");
  });

  it("accepts safe requests", () => {
    const tree = z.strictObject({
      get child() {
        return tree.optional();
      },
    });
    const body = z.strictObject({
      amount: numberFromText,
      archived: z.stringbool(),
      length: z.string().transform((text) => text.length),
      kind: z.string().default("none"),
      name: z.string().trim(),
      labels: z.record(z.string(), z.string()),
      data: z.unknown(),
      json: z.json(),
      tree,
    });

    expect(define({ query: body, body })).not.toThrow();
  });
});
