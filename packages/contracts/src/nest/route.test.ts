import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "../define-route.js";
import { numberFromText } from "../number-from-text.js";
import { Route, type RouteMethod } from "./index.js";

const described = defineRoute({
  method: "GET",
  path: "/v1/contacts",
  response: z.object({ name: z.string() }),
});

type Described = RouteMethod<typeof described>;
type Bare = RouteMethod<{ method: "DELETE"; path: string }>;

const withInputs = defineRoute({
  method: "PATCH",
  path: "/v1/contacts/:id",
  parameters: z.object({ id: numberFromText }),
  query: z.strictObject({ page: numberFromText }),
  body: z.strictObject({ name: z.string() }),
});

type WithInputs = RouteMethod<typeof withInputs>;
type Parameters = { id: number };
type Query = { page: number };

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
      Route(described)({}, "read", {
        // @ts-expect-error So would an optional or defaulted one.
        value: (id?: string) => ({ name: id ?? "Ada" }),
      });
      Route(described)({}, "read", {
        // @ts-expect-error So would rest parameters.
        value: (...ids: string[]) => ({ name: ids.join() }),
      });
    };

    expect(attach).not.toThrow();
  });
});

describe("the inputs of a described method", () => {
  it("accepts a method that uses all, some or none of them", () => {
    expectTypeOf<
      (inputs: { parameters: Parameters; query: Query }) => undefined
    >().toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { query: Query }) => undefined
    >().toExtend<WithInputs>();
    expectTypeOf<() => undefined>().toExtend<WithInputs>();
  });

  it("refuses a wrong type and an input that is not described", () => {
    expectTypeOf<
      (inputs: { query: { page: string } }) => undefined
    >().not.toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { body: { name: string } }) => undefined
    >().not.toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { query: Query }) => { name: string }
    >().not.toExtend<Described>();
  });

  it("does not compile when attached to a method that expects another type", () => {
    const attach = () =>
      Route(withInputs)({}, "update", {
        // @ts-expect-error The page is a number.
        value: (inputs: { query: { page: string } }): undefined => void inputs,
      });

    expect(attach).not.toThrow();
  });
});
