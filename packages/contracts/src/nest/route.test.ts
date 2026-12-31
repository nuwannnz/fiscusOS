import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "../define-route.js";
import { Route, type RouteMethod } from "./index.js";

const described = defineRoute({
  method: "GET",
  path: "/v1/contacts",
  response: z.object({ name: z.string() }),
});

type Described = RouteMethod<typeof described>;
type Bare = RouteMethod<{ method: "DELETE"; path: string }>;

describe("a described method", () => {
  it("accepts a matching result, returned directly or as a promise", () => {
    expectTypeOf<() => { name: string }>().toExtend<Described>();
    expectTypeOf<() => Promise<{ name: string }>>().toExtend<Described>();
    expectTypeOf<() => undefined>().toExtend<Bare>();
    expectTypeOf<() => Promise<undefined>>().toExtend<Bare>();
  });

  it("refuses a missing field and a wrong type", () => {
    expectTypeOf<() => object>().not.toExtend<Described>();
    expectTypeOf<() => { name: number }>().not.toExtend<Described>();
    expectTypeOf<() => Promise<{ name: number }>>().not.toExtend<Described>();
  });

  it("refuses no result where one is described, and a result where none is", () => {
    expectTypeOf<() => void>().not.toExtend<Described>();
    expectTypeOf<() => undefined>().not.toExtend<Described>();
    expectTypeOf<() => string>().not.toExtend<Bare>();
    expectTypeOf<() => void>().not.toExtend<Bare>();
  });

  it("does not compile when attached to a method that it refuses", () => {
    const attach = () =>
      // @ts-expect-error The result does not match the description.
      Route(described)({}, "read", { value: () => "wrong" });

    expect(attach).not.toThrow();
  });

  it("does not compile when attached to a method that takes arguments", () => {
    const attach = () => {
      // @ts-expect-error A required parameter would take unchecked input.
      Route(described)({}, "read", { value: (id: string) => ({ name: id }) });
      // @ts-expect-error So would an optional or defaulted one.
      Route(described)({}, "read", {
        value: (id?: string) => ({ name: id ?? "Ada" }),
      });
      // @ts-expect-error So would rest parameters.
      Route(described)({}, "read", {
        value: (...ids: string[]) => ({ name: ids.join() }),
      });
    };

    expect(attach).not.toThrow();
  });
});
