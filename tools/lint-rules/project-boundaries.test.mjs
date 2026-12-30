import { test } from "node:test";
import { PROJECT_BOUNDARIES } from "./constants/rule-ids.mjs";
import {
  APPLICATION_FILE,
  CORE_FILE,
  RECEIVABLES_FILE,
  UNKNOWN_APP_FILE,
  UNKNOWN_PACKAGE_FILE,
  WEB_FILE,
} from "./constants/sample-paths.mjs";
import {
  assertSampleAccepted,
  assertSampleRejected,
} from "./helpers/assert-sample.mjs";

const rejects = (filePath, ...samples) =>
  assertSampleRejected(PROJECT_BOUNDARIES, filePath, ...samples);

test("core rejects another workspace package", () =>
  rejects(CORE_FILE, 'import "@fiscus-os/db";'));

test("web accepts core and rejects db and modules", async () => {
  await assertSampleAccepted(WEB_FILE, 'import "@fiscus-os/core";');
  await rejects(
    WEB_FILE,
    'import "@fiscus-os/db";',
    'import "@fiscus-os/ledger";',
  );
});

test("rejects a relative path that crosses a project", () =>
  rejects(CORE_FILE, 'import "../../db/src/index";'));

test("rejects a type-only import across a boundary", () =>
  rejects(CORE_FILE, 'import type { Database } from "@fiscus-os/db";'));

test("rejects a cycle between two modules", () =>
  rejects(APPLICATION_FILE, 'import "@fiscus-os/receivables";'));

test("accepts a one-way import between modules", () =>
  assertSampleAccepted(RECEIVABLES_FILE, 'import "@fiscus-os/ledger";'));

test("rejects a source file that belongs to no project", async () => {
  await rejects(UNKNOWN_APP_FILE, "export {};");
  await rejects(UNKNOWN_PACKAGE_FILE, 'import "../../db/src/index";');
});
