import assert from "node:assert/strict";
import { test } from "node:test";
import { PROJECT_BOUNDARIES } from "./constants/rule-ids.mjs";
import { CORE_FILE } from "./constants/sample-paths.mjs";
import { lintSample } from "./helpers/lint-sample.mjs";

test("fails lint when Nx has no project graph", async () => {
  const ruleIds = await lintSample("export {};", CORE_FILE, { graph: false });
  assert.deepEqual(ruleIds, [PROJECT_BOUNDARIES]);
});
