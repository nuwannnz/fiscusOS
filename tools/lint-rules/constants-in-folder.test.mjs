import assert from "node:assert/strict";
import { test } from "node:test";
import { ORDINARY_FILE } from "./constants/sample-files.mjs";
import { findViolations } from "./helpers/find-violations.mjs";

const assertRejected = async (filePath, ...samples) => {
  for (const code of samples) {
    assert.deepEqual(
      await findViolations(code, filePath),
      ["fiscus-os/constants-in-folder"],
      `${filePath}: ${code}`,
    );
  }
};

const assertAccepted = async (filePath, ...samples) => {
  for (const code of samples) {
    assert.deepEqual(
      await findViolations(code, filePath),
      [],
      `${filePath}: ${code}`,
    );
  }
};

test("rejects a module-level literal constant in an ordinary file", () =>
  assertRejected(
    ORDINARY_FILE,
    'const name = "ledger";',
    "export const limit = 5;",
    "const offset = -1;",
    "export const pattern = /ledger/;",
    "const label = `ledger`;",
  ));

test("rejects arrays and objects of literals, including as const", () =>
  assertRejected(
    ORDINARY_FILE,
    "const sizes = [1, 2];",
    'export const codes = ["GBP"] as const;',
    "const limits = { low: 1, high: [2, { top: 3 }] };",
    'const names = { ["first"]: null } satisfies Names;',
  ));

test("accepts the same constant inside a constants/ folder", () =>
  assertAccepted(
    "packages/core/src/constants/sample.ts",
    "export const limit = 5;",
  ));

test("accepts module-level functions, classes, schemas and other computed values", () =>
  assertAccepted(
    ORDINARY_FILE,
    "const run = () => 1;",
    "const Ledger = class {};",
    "const schema = z.object({ name: z.string() });",
    "const cache = new Map();",
    "const options = { id: createId() };",
    "const label = `ledger ${name}`;",
    "const entries = [];",
  ));

test("accepts local const variables inside functions", () =>
  assertAccepted(ORDINARY_FILE, "function run() { const limit = 5; }"));

test("exempts tool configuration files and workflow scripts", async () => {
  await assertAccepted("eslint.config.mjs", "const limit = 5;");
  await assertAccepted(".claude/workflows/sample.js", "const limit = 5;");
});

test("still checks other files in .claude and tools", async () => {
  await assertRejected(".claude/hooks/sample.mjs", "const limit = 5;");
  await assertRejected("tools/factory/sample.mjs", "const limit = 5;");
});
