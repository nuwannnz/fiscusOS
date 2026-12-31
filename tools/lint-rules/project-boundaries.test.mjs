import { test } from "node:test";
import {
  API_FILE,
  APPLICATION_FILE,
  CONTRACTS_FILE,
  CORE_FILE,
  RECEIVABLES_FILE,
  UNKNOWN_APP_FILE,
  UNKNOWN_PACKAGE_FILE,
  WEB_FILE,
} from "./constants/sample-paths.mjs";
import { assertBoundaryRejected as rejects } from "./helpers/assert-boundary-rejected.mjs";
import { assertSampleAccepted } from "./helpers/assert-sample.mjs";

test("core rejects another workspace package", () =>
  rejects(CORE_FILE, 'import "@fiscus-os/db";'));

test("contracts rejects core and db", async () => {
  await assertSampleAccepted(CONTRACTS_FILE, "export {};");
  await rejects(
    CONTRACTS_FILE,
    'import "@fiscus-os/core";',
    'import "@fiscus-os/db";',
  );
});

test("web accepts core and rejects db and modules", async () => {
  await assertSampleAccepted(WEB_FILE, 'import "@fiscus-os/core";');
  await rejects(
    WEB_FILE,
    'import "@fiscus-os/db";',
    'import "@fiscus-os/ledger";',
  );
});

test("api accepts db, contracts and logger, and rejects core and modules", async () => {
  await assertSampleAccepted(
    API_FILE,
    'import "@fiscus-os/db";',
    'import "@fiscus-os/contracts";',
    'import "@fiscus-os/contracts/nest";',
    'import "@fiscus-os/logger";',
  );
  await rejects(
    API_FILE,
    'import "@fiscus-os/core";',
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
