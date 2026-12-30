import * as fc from "fast-check";
import { expect, test } from "vitest";
import { reverseItems } from "./reverse-items.js";

test("reverses the order of the items", () => {
  expect(reverseItems(["first", "second", "third"])).toEqual([
    "third",
    "second",
    "first",
  ]);
});

test("returns the original items when reversed twice", async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer()), (items) => {
      expect(reverseItems(reverseItems(items))).toEqual(items);
    }),
  );
});
