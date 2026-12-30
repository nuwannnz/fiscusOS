import assert from "node:assert/strict";
import { test } from "node:test";

test("proof of failure", () => {
  assert.equal(true, false);
});
