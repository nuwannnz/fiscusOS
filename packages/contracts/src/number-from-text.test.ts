import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import { numberFromText } from "./number-from-text.js";

describe("numberFromText", () => {
  it.each([
    ["12", 12],
    ["-3", -3],
    ["2.5", 2.5],
    ["-0.25", -0.25],
    ["007", 7],
    ["9007199254740991", Number.MAX_SAFE_INTEGER],
    ["9007199254740991.0", Number.MAX_SAFE_INTEGER],
  ])(
    "turns whole, negative and decimal text into a number: %s",
    (text, number) => {
      expect(numberFromText.parse(text)).toBe(number);
    },
  );

  it.each([
    ...["", " ", "abc", "12a", " 1", "1 ", "1\n"],
    ...["1e3", "0x10", "+1", ".5", "1.", "1,000", "NaN", "Infinity"],
    ...["9007199254740993", "-9007199254740993"],
    ...["9007199254740991.4", "-9007199254740991.4"],
    ...["9007199254740990.7", "-9007199254740990.7"],
    ...[1, true, null, undefined, ["1"]],
  ])(
    "refuses empty, blank and non-numeric text, other ways of writing a number, numbers that are too large, and values that are not text: %j",
    (value) => {
      expect(numberFromText.safeParse(value).success).toBe(false);
    },
  );

  it("takes a number from a caller", () => {
    expectTypeOf<z.input<typeof numberFromText>>().toEqualTypeOf<number>();
  });
});
