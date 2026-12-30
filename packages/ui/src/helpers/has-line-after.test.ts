import { expect, test } from "vitest";
import { hasLineAfter } from "./has-line-after.js";

test("a total row draws lines only beside its values", () => {
  const ids = ["account", "description", "debit", "credit", "remove"];
  const total = { account: "Total", debit: "1.00", credit: "1.00" };
  expect(ids.map((_id, index) => hasLineAfter(ids, total, index))).toEqual([
    false,
    true,
    true,
    false,
    false,
  ]);
});
