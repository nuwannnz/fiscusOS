import { expect, test } from "vitest";
import {
  DECORATIVE_COLORS,
  MARK_PAIRS,
  TEXT_PAIRS,
} from "../test/constants/contrast-pairs.js";
import { contrast } from "../test/helpers/contrast.js";
import { readColors } from "../test/helpers/read-colors.js";
import tokens from "./tokens.css?raw";

const colors = readColors(tokens);
const cases = [
  ...TEXT_PAIRS.map(([front, back]) => ({ front, back, least: 4.5 })),
  ...MARK_PAIRS.map(([front, back]) => ({ front, back, least: 3 })),
];

test.each(cases)(
  "$front on $back holds $least:1 in both themes",
  ({ front, back, least }) => {
    const [ahead, behind] = [colors.get(front), colors.get(back)];
    if (!ahead || !behind) throw new Error(`Missing ${front} or ${back}`);
    expect(contrast(ahead.light, behind.light)).toBeGreaterThanOrEqual(least);
    expect(contrast(ahead.dark, behind.dark)).toBeGreaterThanOrEqual(least);
  },
);

test("every colour is checked for contrast or listed as decorative", () => {
  const checked = [...TEXT_PAIRS, ...MARK_PAIRS].flat();
  const known = new Set<string>([
    ...checked,
    ...Object.keys(DECORATIVE_COLORS),
  ]);
  expect([...colors.keys()].filter((name) => !known.has(name))).toEqual([]);
});
