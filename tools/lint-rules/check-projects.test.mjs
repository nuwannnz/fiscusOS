import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PRIVATE_TAG } from "./constants/sample-tags.mjs";
import { findProjectProblems } from "./helpers/find-project-problems.mjs";

const problemsFor = (root, tags, manifest = {}) =>
  findProjectProblems({
    root,
    tags: [PRIVATE_TAG, ...tags],
    manifest: { name: `@fiscus-os/${root.split("/").at(-1)}`, ...manifest },
  });

test("rejects an untagged project", () => {
  const { status, stderr } = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("check-projects.mjs", import.meta.url))],
    {
      cwd: fileURLToPath(new URL("samples/workspace", import.meta.url)),
      env: {
        ...process.env,
        NX_WORKSPACE_DATA_DIRECTORY: mkdtempSync(join(tmpdir(), "nx-check-")),
      },
      encoding: "utf8",
    },
  );
  assert.equal(status, 1, stderr);
  assert.match(stderr, /^apps\/e2e: /m);
  assert.doesNotMatch(stderr, /^(apps\/web|packages\/)/m);
});

test("rejects tags that do not match the project's folder", () => {
  assert.deepEqual(problemsFor("packages/core", ["type:core"]), []);
  assert.equal(problemsFor("packages/core", ["type:db"]).length, 1);
  assert.equal(problemsFor("apps/web", ["type:web", "type:core"]).length, 1);
});

test("rejects a module without its module tag", () => {
  const root = "packages/modules/ledger";
  assert.deepEqual(problemsFor(root, ["type:module", "module:ledger"]), []);
  assert.equal(problemsFor(root, ["type:module"]).length, 1);
  assert.equal(
    problemsFor(root, ["type:module", "module:receivables"]).length,
    1,
  );
});

test("rejects a project in an unknown location", () => {
  for (const root of [
    "packages/shared",
    "apps/core",
    "libs/ledger",
    "packages/modules/db",
  ]) {
    assert.equal(problemsFor(root, []).length, 1, root);
  }
});

test("rejects a package name that does not match its folder", () => {
  const problems = problemsFor("packages/core", ["type:core"], {
    name: "@fiscus-os/engine",
  });
  assert.equal(problems.length, 1);
});

test("rejects a runtime dependency in core", () => {
  for (const field of [
    "dependencies",
    "peerDependencies",
    "optionalDependencies",
  ]) {
    const problems = problemsFor("packages/core", ["type:core"], {
      [field]: { "decimal.js": "1.0.0" },
    });
    assert.equal(problems.length, 1, field);
  }
});

test("accepts a development dependency in core", () => {
  const manifest = { devDependencies: { vitest: "5.1.2" } };
  assert.deepEqual(problemsFor("packages/core", ["type:core"], manifest), []);
});
