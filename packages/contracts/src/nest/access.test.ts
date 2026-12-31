import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { Access, readAccess } from "./index.js";

const declare = (decorator: MethodDecorator) => {
  const method = () => undefined;
  decorator({}, "read", { value: method });
  return readAccess(method);
};

describe("Access", () => {
  it.each(["public", { permission: "contacts.read" }] as const)(
    "records %j on a method",
    (access) => {
      expect(declare(Access(access))).toStrictEqual(access);
    },
  );

  it("does not compile on a controller class", () => {
    class Contacts {}
    // @ts-expect-error: only a method declares access
    const attach = () => Access("public")(Contacts);

    expect(attach).not.toThrow();
  });

  it("does not compile with an empty permission", () => {
    // @ts-expect-error: the permission has no name
    expect(declare(Access({ permission: "" }))).toBeUndefined();
  });
});

describe("readAccess", () => {
  it.each([
    ["an unknown word", "everyone"],
    ["an empty permission", { permission: "" }],
    ["a permission that is not text", { permission: 1 }],
    ["null", null],
  ])("reads %s as no access", (_name, access) => {
    expect(declare(Access(access as "public"))).toBeUndefined();
  });

  it("reads missing access as no access", () => {
    expect(readAccess(() => undefined)).toBeUndefined();
  });
});
