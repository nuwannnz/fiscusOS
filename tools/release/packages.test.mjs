import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { ROOT } from "./constants/release.mjs";

const packages = JSON.parse(
  execFileSync("pnpm", ["list", "--recursive", "--depth", "-1", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
  }),
);

test("every package is marked private and shares one version", () => {
  assert.ok(packages.length > 1);
  assert.deepEqual(
    packages.filter((entry) => entry.private !== true),
    [],
  );
  assert.equal(new Set(packages.map(({ version }) => version)).size, 1);
});
