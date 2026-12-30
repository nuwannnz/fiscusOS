import assert from "node:assert/strict";
import { test } from "node:test";
import { nextVersion } from "./helpers/next-version.mjs";

const assertVersions = (cases) => {
  for (const [previousVersion, commits, expected] of cases) {
    assert.equal(
      nextVersion(previousVersion, commits),
      expected,
      `${previousVersion}: ${commits.join(" | ")}`,
    );
  }
};

test("the first release is 0.1.0, whatever its commits are", () => {
  assertVersions([
    [null, ["fix: reject empty port"], "0.1.0"],
    [null, ["feat: add sign-in"], "0.1.0"],
    [null, ["feat!: replace sign-in"], "0.1.0"],
  ]);
});

test("a fix raises the patch version", () => {
  assertVersions([
    ["0.1.0", ["fix: reject empty port"], "0.1.1"],
    ["1.2.3", ["fix(api): reject empty port", "chore: tidy"], "1.2.4"],
  ]);
});

test("a feature raises the minor version", () => {
  assertVersions([
    ["0.1.1", ["fix: reject empty port", "feat: add sign-in"], "0.2.0"],
    ["1.2.3", ["feat(web): add sign-in"], "1.3.0"],
  ]);
});

test("a breaking change before 1.0.0 raises the minor version", () => {
  assertVersions([
    ["0.1.1", ["feat!: replace sign-in"], "0.2.0"],
    ["0.1.1", ["fix(api)!: rename the port setting"], "0.2.0"],
    ["0.1.1", ["fix: rename\n\nBREAKING CHANGE: new name"], "0.2.0"],
    ["0.1.1", ["chore: rename\n\nBREAKING-CHANGE: new name"], "0.2.0"],
  ]);
});

test("a breaking change from 1.0.0 raises the major version", () => {
  assertVersions([
    ["1.0.0", ["feat!: replace sign-in"], "2.0.0"],
    ["1.2.3", ["fix: rename\n\nBREAKING CHANGE: new name"], "2.0.0"],
  ]);
});

test("a breaking change of any type counts", () => {
  assertVersions([
    ["0.1.0", ["refactor!: rename the ledger"], "0.2.0"],
    ["1.0.0", ["refactor(core)!: rename the ledger"], "2.0.0"],
  ]);
});

test("other commits give no version", () => {
  assertVersions([
    ["0.1.0", [], null],
    ["0.1.0", ["chore: tidy", "docs: explain", "add sign-in"], null],
    [null, ["docs: add project brief"], null],
  ]);
});
