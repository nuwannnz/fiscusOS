import { test } from "node:test";
import { MODULE_LAYERS, RESTRICTED_SYNTAX } from "./constants/rule-ids.mjs";
import {
  API_FILE,
  APPLICATION_FILE,
  DOMAIN_FILE,
  ENTRY_FILE,
  HTTP_FILE,
  INFRASTRUCTURE_FILE,
  LOGGER_FILE,
  RECEIVABLES_FILE,
  UNLAYERED_FILE,
  WEB_FILE,
} from "./constants/sample-paths.mjs";
import {
  assertImportsAccepted as accepts,
  assertImportsRejected as rejects,
} from "./helpers/assert-imports.mjs";
import { assertSampleRejected } from "./helpers/assert-sample.mjs";

test("domain accepts core and rejects db", async () => {
  await accepts(DOMAIN_FILE, "@fiscus-os/core", "./other");
  await rejects(DOMAIN_FILE, "@fiscus-os/db");
});

test("application accepts its own domain and rejects its own infrastructure", async () => {
  await accepts(APPLICATION_FILE, "../domain/entry", "@fiscus-os/core");
  await rejects(
    APPLICATION_FILE,
    "../infrastructure/repository",
    "@fiscus-os/logger",
  );
});

test("infrastructure accepts db and rejects contracts", async () => {
  await accepts(
    INFRASTRUCTURE_FILE,
    "@fiscus-os/db",
    "../application/port",
    "../domain/entry",
  );
  await rejects(INFRASTRUCTURE_FILE, "@fiscus-os/contracts", "../http/route");
});

test("http accepts its own application and rejects its own domain", async () => {
  await accepts(HTTP_FILE, "../application/post-entry");
  await rejects(HTTP_FILE, "../domain/entry", "@fiscus-os/core");
});

test("the entry point accepts application and rejects domain", async () => {
  await accepts(ENTRY_FILE, "./application/post-entry");
  await rejects(ENTRY_FILE, "./domain/entry", "@fiscus-os/core");
});

test("rejects workspace imports from a module file outside the four layers", async () => {
  await accepts(UNLAYERED_FILE, "vitest");
  await rejects(UNLAYERED_FILE, "@fiscus-os/core", "./domain/entry", "#entry");
});

test("domain rejects NestJS, Drizzle and Zod, including subpaths", () =>
  rejects(
    DOMAIN_FILE,
    "@nestjs/common",
    "drizzle-orm",
    "drizzle-orm/pg-core",
    "drizzle-kit",
    "zod",
    "zod/mini",
  ));

test("only application may import another module's entry point", async () => {
  await accepts(RECEIVABLES_FILE, "@fiscus-os/ledger");
  for (const filePath of [
    DOMAIN_FILE,
    INFRASTRUCTURE_FILE,
    HTTP_FILE,
    ENTRY_FILE,
  ]) {
    await rejects(filePath, "@fiscus-os/receivables");
  }
  await rejects(APPLICATION_FILE, "@fiscus-os/ledger");
});

test("rejects a deep import into another module's internals", async () => {
  await rejects(
    APPLICATION_FILE,
    "@fiscus-os/receivables/src/domain/invoice",
    "@fiscus-os/receivables/domain",
  );
  await rejects(WEB_FILE, "@fiscus-os/ledger/src/domain/entry");
});

test("rejects a relative path that crosses a layer", () =>
  rejects(
    DOMAIN_FILE,
    "../application/post-entry",
    "../index",
    "..",
    "../../../receivables/src/domain/invoice",
  ));

test("applies the same rules to type-only imports, re-exports and dynamic imports", () =>
  assertSampleRejected(
    MODULE_LAYERS,
    DOMAIN_FILE,
    'import type { Database } from "@fiscus-os/db";',
    'export { database } from "@fiscus-os/db";',
    'export * from "@fiscus-os/db";',
    'export const load = () => import("@fiscus-os/db");',
  ));

test("rejects inline import types and computed dynamic imports", () =>
  assertSampleRejected(
    RESTRICTED_SYNTAX,
    DOMAIN_FILE,
    'export type Database = import("@fiscus-os/db").Database;',
    "export const load = (name: string) => import(name);",
    "export const load = () => import(`@fiscus-os/db`);",
  ));

test("logger rejects core", () => rejects(LOGGER_FILE, "@fiscus-os/core"));

test("api accepts db and logger and rejects core", async () => {
  await accepts(API_FILE, "@fiscus-os/db", "@fiscus-os/logger");
  await rejects(API_FILE, "@fiscus-os/core");
});

test("web accepts contracts and ui and rejects logger", async () => {
  await accepts(WEB_FILE, "@fiscus-os/contracts", "@fiscus-os/ui");
  await rejects(WEB_FILE, "@fiscus-os/logger");
});

test("api accepts a module's entry point, controllers and adapters, and rejects its other files", async () => {
  await accepts(
    API_FILE,
    "@fiscus-os/ledger",
    "@fiscus-os/ledger/http",
    "@fiscus-os/ledger/infrastructure",
  );
  await rejects(
    API_FILE,
    "@fiscus-os/ledger/domain",
    "@fiscus-os/ledger/application",
    "@fiscus-os/ledger/http/controller",
  );
});

test("only api accepts a module's controllers and adapters", async () => {
  for (const file of [WEB_FILE, HTTP_FILE, INFRASTRUCTURE_FILE]) {
    await rejects(
      file,
      "@fiscus-os/receivables/http",
      "@fiscus-os/receivables/infrastructure",
    );
  }
});
