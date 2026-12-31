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
  access: { permission: "contacts.create" } as const,
  parameters: z.object({ id: numberFromText }),
  query: z.strictObject({ archived: z.stringbool() }),
  body: z.strictObject({ name: z.string().transform((name) => name.length) }),
  response: z.object({ createdAt: z.iso.datetime() }),
};
const full = defineRoute(description);
const minimal = defineRoute({
  method: "GET",
  path: "/v1/contacts",
  access: "public",
});

describe("defineRoute", () => {
  it("returns a description with every part", () => {
    expect(full).toBe(description);
  });

  it("returns a description with only a method, a path and access", () => {
    expect(minimal).toEqual({
      method: "GET",
      path: "/v1/contacts",
      access: "public",
    });
  });

  it("keeps the access of a description", () => {
    expect(full.access).toStrictEqual({ permission: "contacts.create" });
    expect(minimal.access).toBe("public");
  });

  it("does not compile without access, or with an empty permission", () => {
    const route = { method: "GET", path: "/v1/contacts" } as const;
    const define = () => {
      // @ts-expect-error: nothing says who may use the route
      defineRoute(route);
      // @ts-expect-error: the permission has no name
      defineRoute({ ...route, access: { permission: "" } });
    };

    expect(define).not.toThrow();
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

const definePath = (path: string, names: string[] = []) => {
  const shape = Object.fromEntries(names.map((name) => [name, z.string()]));
  return () =>
    defineRoute({
      method: "GET",
      path,
      access: "public",
      parameters: z.object(shape),
    });
};

describe("a path description", () => {
  it.each(["/samples", "/v10/samples"])(
    "refuses %s, without the prefix",
    (path) => {
      expect(definePath(path)).toThrow("the path does not start with /v1/");
    },
  );

  it.each([
    ["a missing", "/v1/samples/:id", []],
    ["an undescribed", "/v1/samples", ["id"]],
    ["a misspelled", "/v1/samples/:id", ["di"]],
    ["a repeated", "/v1/samples/:id/lines/:id", ["id"]],
    ["a cut-short $", "/v1/samples/:id$x", ["id"]],
    ["a cut-short non-ASCII", "/v1/samples/:idé", ["id"]],
  ])("refuses %s parameter", (_name, path, names) => {
    expect(definePath(path, names)).toThrow(
      "the path names differ from the parameters",
    );
  });

  it.each([
    ["several parameters", "/v1/samples/:id/lines/:line", ["line", "id"]],
    ["a wildcard", "/v1/files/*file", ["file"]],
    ["names beyond ASCII", "/v1/samples/:id$x/*idé", ["id$x", "idé"]],
  ])("accepts a path with %s", (_name, path, names) => {
    expect(definePath(path, names)).not.toThrow();
  });

  it("names the route and every problem in its path, query and response", () => {
    const define = () =>
      defineRoute({
        method: "GET",
        path: "/samples/:id",
        access: "public",
        query: z.object({ page: z.coerce.number() }),
        response: z.strictObject({}),
      });

    expect(define).toThrow(
      new Error(
        "GET /samples/:id: the path does not start with /v1/; the path names differ from the parameters; the query ignores unlisted fields; the query uses coercion; the response refuses unlisted fields",
      ),
    );
  });
});
