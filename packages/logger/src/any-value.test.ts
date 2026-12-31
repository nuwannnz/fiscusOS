import { describe, expect, it } from "vitest";
import { readFields } from "./test/helpers/read-fields.js";

function fail(): never {
  throw new Error("private");
}

describe("any value", () => {
  it("writes a bigint as text at any depth", () => {
    const large = 9_007_199_254_740_993n;
    const converted = { toJSON: () => large };

    expect(
      readFields({ large, inside: { large, items: [large] }, converted }),
    ).toEqual({
      large: "9007199254740993",
      inside: { large: "9007199254740993", items: ["9007199254740993"] },
      converted: "9007199254740993",
    });
  });

  it("leaves out undefined", () => {
    const fields = { missing: undefined, inside: { missing: undefined } };

    expect(readFields(fields)).toEqual({ inside: {} });
    expect(readFields(fields)).not.toHaveProperty("missing");
  });

  it("replaces a field that throws when read and keeps the others", () => {
    const broken = {
      before: 1,
      get value() {
        return fail();
      },
      after: 2,
    };
    const cleaned = { before: 1, value: "[UNREADABLE]", after: 2 };

    expect(readFields(broken)).toEqual(cleaned);
    expect(readFields({ inside: broken })).toEqual({ inside: cleaned });
  });

  it("replaces a value whose toJSON throws", () => {
    const broken = { toJSON: fail };

    expect(readFields({ broken, date: new Date(NaN), kept: 1 })).toEqual({
      broken: "[UNREADABLE]",
      date: null,
      kept: 1,
    });
  });

  it("replaces only the unreadable item of an array", () => {
    const items = [1, { toJSON: fail }, 3, 4];
    Object.defineProperty(items, 3, { get: fail });

    expect(readFields({ items })).toEqual({
      items: [1, "[UNREADABLE]", 3, "[UNREADABLE]"],
    });
  });

  it("logs an entry whose fields cannot be listed", () => {
    const fields = new Proxy({}, { ownKeys: fail });

    expect(readFields(fields)).toEqual({ fields: "[UNREADABLE]" });
  });

  it("logs a value nested 100,000 levels deep", () => {
    let deep: object = {};
    for (let level = 0; level < 100_000; level += 1) {
      deep = { deep };
    }

    expect(readFields({ deep, kept: 1 })).toMatchObject({
      deep: expect.anything(),
      kept: 1,
    });
  });

  it("does not change the logged object", () => {
    const createFields = () => ({
      email: "jane@example.com",
      inside: { token: "private", items: [{ amount: 1n }] },
    });
    const fields = createFields();

    readFields(fields);

    expect(fields).toEqual(createFields());
  });
});
