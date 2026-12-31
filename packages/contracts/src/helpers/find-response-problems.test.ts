import { describe, expect, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "../define-route.js";
import { DESCRIBED_ROUTE } from "../test/constants/described-route.js";
import { nestSchema } from "../test/helpers/nest-schema.js";

const define = (response?: z.ZodType) => () =>
  defineRoute({ ...DESCRIBED_ROUTE, ...(response && { response }) });

const expectRefused = (schema: z.ZodType, problem: string) => {
  for (const response of nestSchema(schema)) {
    expect(define(response)).toThrow(problem);
  }
};

describe("a response description", () => {
  it("refuses a response object that refuses unlisted fields", () => {
    expectRefused(z.strictObject({}), "refuses unlisted fields");
  });

  it.each([
    ["a loose object", z.looseObject({})],
    ["an object with a catchall", z.object({}).catchall(z.string())],
    ["a loose map", z.looseRecord(z.string(), z.string())],
  ])("refuses %s, which lets unlisted fields through", (_name, schema) => {
    expectRefused(schema, "lets unlisted fields through");
  });

  it.each([
    ["a transform", z.string().transform((text) => text.length)],
    ["a transform on its own", z.transform((value) => value)],
    ["a pipe", z.string().pipe(z.string())],
    ["a preprocess", z.preprocess((value) => value, z.string())],
    ["a stringbool", z.stringbool()],
    ["a default", z.string().default("none")],
    ["a prefault", z.string().prefault("none")],
    ["a catch", z.string().catch("none")],
    ["a success", z.success(z.string())],
    ["trimming", z.string().trim()],
    ["a change of case", z.string().toLowerCase()],
    ["an overwrite", z.number().overwrite((amount) => amount + 1)],
    ["a URL type", z.url()],
    ["a URL check", z.string().url()],
  ])("refuses %s, which changes a value", (_name, schema) => {
    expectRefused(schema, "changes a value");
  });

  it("refuses an unsafe schema held by a property check", () => {
    const check = z.property("closed", z.strictObject({}));

    expectRefused(z.any().check(check), "refuses unlisted fields");
  });

  it("refuses an unsafe schema held by a properties check", () => {
    const check = z.properties({ closed: z.strictObject({}) });

    expectRefused(z.any().check(check), "refuses unlisted fields");
  });

  it("names the route and every kind of problem", () => {
    const response = z.object({
      closed: z.strictObject({}),
      open: z.looseObject({}),
      name: z.string().trim(),
      code: z.string().trim(),
    });

    expect(define(response)).toThrow(
      new Error(
        "GET /v1/contacts: the response refuses unlisted fields, lets unlisted fields through, changes a value",
      ),
    );
  });

  it.each([
    ["a map with any keys", z.record(z.string(), z.number())],
    ["a value of any type", z.object({ data: z.unknown(), json: z.json() })],
    ["a union", z.union([z.string(), z.number()])],
    ["a nullable field", z.object({ name: z.string().nullable() })],
    ["a missing response", undefined],
  ])("accepts %s", (_name, response) => {
    expect(define(response)).not.toThrow();
  });
});
