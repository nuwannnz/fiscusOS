import assert from "node:assert/strict";
import { test } from "node:test";
import { runCheck } from "./helpers/run-check.mjs";

const check = (context, readme, scripts = {}) =>
  runCheck(context, "check-commands.mjs", {
    "README.md": readme,
    "package.json": JSON.stringify({ scripts }),
  });
const missing = (...names) =>
  names
    .map((name) => `README.md: "pnpm ${name}" is not in package.json.\n`)
    .join("");

test("accepts commands that exist in package.json", async (context) => {
  const result = await check(context, "Run `pnpm lint`.", { lint: "x" });
  assert.equal(result.status, 0, result.stderr);
});

test("rejects a command that is missing, and names it", async (context) => {
  const result = await check(context, "`pnpm gone` and `pnpm constructor`");
  assert.equal(result.status, 1);
  assert.equal(result.stderr, missing("gone", "constructor"));
});

test("finds commands in code blocks, tables, chains and after variables", async (context) => {
  const result = await check(
    context,
    "```bash\n  pnpm one && pnpm two\nPORT=1 pnpm three\n```\n| `pnpm four` |\n`pnpm --silent five`",
  );
  assert.equal(
    result.stderr,
    missing("one", "two", "three", "four", "--silent"),
  );
});

test("accepts pnpm's own commands, with or without a project filter", async (context) => {
  const result = await check(
    context,
    "`pnpm install --frozen-lockfile`\n`pnpm --filter @scope/app exec tool`",
  );
  assert.equal(result.status, 0, result.stderr);
});

test("ignores pnpm when it is not followed by a command", async (context) => {
  const result = await check(
    context,
    "Install `pnpm` with `npm install --global pnpm@12.31.0`. Then pnpm works.",
  );
  assert.equal(result.status, 0, result.stderr);
});
