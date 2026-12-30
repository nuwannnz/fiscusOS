import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT } from "./constants/pr-checks.mjs";

const workflow = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");

test("runs again when the PR title is edited", () => {
  assert.match(
    workflow,
    /pull_request:\n(?: {4}.*\n)*? {4}types: \[.*\bedited\b/,
  );
});

test("the ci job needs the PR checks", () => {
  assert.match(
    workflow,
    /\n {2}ci:\n(?: {4}.*\n)*? {4}needs: \[.*\bpull-request\b/,
  );
});

test("passes the PR title only through an environment variable", () => {
  const uses = workflow
    .split("\n")
    .filter((line) => line.includes("github.event.pull_request.title"));
  assert.equal(uses.length, 1);
  assert.match(uses[0], /^\s+PR_TITLE: \$\{\{ [\w.]+ \}\}$/);
});
