import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "./define-route.js";
import { numberFromText } from "./number-from-text.js";
import type {
  RouteInputs,
  RouteRequest,
  RouteResult,
} from "./route-description.js";

const description = {
  method: "POST" as const,
  path: "/v1/contacts/:id",
  parameters: z.object({ id: numberFromText }),
  query: z.object({ archived: z.stringbool() }),
  body: z.object({ name: z.string().transform((name) => name.length) }),
  response: z.object({ createdAt: z.iso.datetime() }),
};
const full = defineRoute(description);
const minimal = defineRoute({ method: "GET", path: "/v1/contacts" });

describe("defineRoute", () => {
  it("returns a description with every part", () => {
    expect(full).toBe(description);
  });

  it("returns a description with only a method and a path", () => {
    expect(minimal).toEqual({ method: "GET", path: "/v1/contacts" });
  });

  it("types what a caller sends, with a number for a numeric parameter", () => {
    expectTypeOf<RouteRequest<typeof full>>().toEqualTypeOf<{
      parameters: { id: number };
      query: { archived: string };
      body: { name: string };
    }>();
  });

  it("types what the route receives and returns", () => {
    expectTypeOf<RouteInputs<typeof full>>().toEqualTypeOf<{
      parameters: { id: number };
      query: { archived: boolean };
      body: { name: number };
    }>();
    expectTypeOf<RouteResult<typeof full>>().toEqualTypeOf<{
      createdAt: string;
    }>();
  });

  it("leaves out the types of parts that are not described", () => {
    expectTypeOf<keyof RouteRequest<typeof minimal>>().toEqualTypeOf<never>();
    expectTypeOf<keyof RouteInputs<typeof minimal>>().toEqualTypeOf<never>();
    expectTypeOf<RouteResult<typeof minimal>>().toEqualTypeOf<undefined>();
  });
});
