import { expect, test } from "vitest";
import { contrast } from "./contrast.js";

test("measures the known extremes and is the same in either order", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
  expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
  expect(contrast("#777777", "#777777")).toBe(1);
});
