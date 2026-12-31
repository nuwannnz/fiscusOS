import "reflect-metadata";
import type { PipeTransform } from "@nestjs/common";
import { ROUTE_ARGS_METADATA, RouteParamtypes } from "@nestjs/common/internal";
import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import { defineRoute } from "../define-route.js";
import { numberFromText } from "../number-from-text.js";
import { readAccess, Route, type RouteMethod } from "./index.js";

const described = defineRoute({
  method: "GET",
  path: "/v1/contacts",
  access: "public",
  response: z.object({ name: z.string() }),
});

type Described = RouteMethod<typeof described>;
type Bare = RouteMethod<{ method: "DELETE"; path: string; access: "public" }>;

const withInputs = defineRoute({
  method: "PATCH",
  path: "/v1/contacts/:id",
  access: "public",
  parameters: z.object({ id: numberFromText }),
  query: z.strictObject({ page: numberFromText }),
  body: z.strictObject({ name: z.string() }),
});

type WithInputs = RouteMethod<typeof withInputs>;
type ParameterValues = { id: number };
type BodyValues = { name: string };
type QueryValues = { page: number };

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
      (inputs: {
        parameters: ParameterValues;
        query: QueryValues;
        body: BodyValues;
      }) => undefined
    >().toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { query: QueryValues }) => undefined
    >().toExtend<WithInputs>();
    expectTypeOf<() => undefined>().toExtend<WithInputs>();
  });

  it("refuses a wrong type and an input that is not described", () => {
    expectTypeOf<
      (inputs: { query: { page: string } }) => undefined
    >().not.toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { body: { name: number } }) => undefined
    >().not.toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { headers: object }) => undefined
    >().not.toExtend<WithInputs>();
    expectTypeOf<
      (inputs: { body: BodyValues }) => { name: string }
    >().not.toExtend<Described>();
    expectTypeOf<
      (inputs: { query: QueryValues }) => { name: string }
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

  it("does not compile when attached to a method with a second parameter", () => {
    type Inputs = { query: QueryValues };
    const attach = () => {
      const update = Route(withInputs);
      update({}, "update", {
        // @ts-expect-error A second parameter would take unchecked input.
        value: (inputs: Inputs, body: object): undefined => void [inputs, body],
      });
      // @ts-expect-error So would an optional one.
      update({}, "update", {
        value: (inputs: Inputs, body?: object): undefined =>
          void [inputs, body],
      });
      // @ts-expect-error So would a defaulted one.
      update({}, "update", {
        value: (inputs: Inputs, body = {}): undefined => void [inputs, body],
      });
      // @ts-expect-error So would rest parameters after the inputs.
      update({}, "update", {
        value: (inputs: Inputs, ...rest: object[]): undefined =>
          void [inputs, rest],
      });
      // @ts-expect-error So would rest parameters in place of them.
      update({}, "update", {
        value: (...inputs: Inputs[]): undefined => void inputs,
      });
    };

    expect(attach).not.toThrow();
  });
});

describe("the recorded access of a route", () => {
  it.each(["public", { permission: "contacts.read" }] as const)(
    "is the access of its description: %j",
    (access) => {
      const method = () => ({ name: "Ada" });

      Route({ ...described, access })({}, "read", { value: method });

      expect(readAccess(method)).toStrictEqual(access);
    },
  );
});

describe("the recorded inputs of a route", () => {
  const record = (route: Parameters<typeof Route>[0]) => {
    class Contacts {}
    Route(route)(Contacts.prototype, "update", { value: () => undefined });
    const recorded: Record<
      string,
      { index: number; schema?: unknown; pipes: PipeTransform[] }
    > = Reflect.getMetadata(ROUTE_ARGS_METADATA, Contacts, "update");
    return Object.entries(recorded)
      .filter(([, input]) => input.index > 0)
      .map(([name, input]) => ({ name, ...input }));
  };

  it("records the request schemas with NestJS's own decorators", () => {
    // NestJS names each by its own number for the part, then the position.
    expect(record(withInputs)).toMatchObject([
      { name: `${RouteParamtypes.PARAM}:1`, schema: withInputs.parameters },
      { name: `${RouteParamtypes.QUERY}:2`, schema: withInputs.query },
      { name: `${RouteParamtypes.BODY}:3`, schema: withInputs.body },
    ]);
    expect(record(described)).toStrictEqual([]);
  });

  it("drops the values that those decorators read", () => {
    const pipes = record(withInputs).flatMap((input) => input.pipes);

    expect(pipes).toHaveLength(3);
    for (const pipe of pipes) {
      expect(pipe.transform("unchecked", { type: "query" })).toBeUndefined();
    }
  });
});
