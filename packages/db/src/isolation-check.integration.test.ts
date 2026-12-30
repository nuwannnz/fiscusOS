import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CREATE_ACCOUNT,
  CREATE_CURRENCY,
  CREATE_INVOICE,
  CREATE_REPORT,
  DROP_TENANT_POLICY,
} from "./test/constants/isolation-tables.js";
import {
  DIFFERENT_POLICY,
  OWNER_VIEW,
} from "./test/constants/isolation-expectations.js";
import {
  NON_TENANT_TABLES,
  type NonTenantTable,
} from "./test/constants/non-tenant-tables.js";
import { CREATE_TENANT_TABLES } from "./test/constants/tenant-tables.js";
import { findProblemsAfter } from "./test/helpers/find-problems-after.js";
import { startMigratedDatabase } from "./test/helpers/start-migrated-database.js";
import { withClient } from "./helpers/with-client.js";

const listing = (table: string, reason = "Shared by every organisation.") => [
  ...NON_TENANT_TABLES,
  { table, reason },
];

const notEnabled = (table: string) =>
  `${table}: row-level security is not enabled. Call protect_tenant_table() in the migration that creates it.`;

const notForced = (table: string) =>
  `${table}: row-level security is not forced. Call protect_tenant_table() in the migration that creates it.`;

const noPolicy = (table: string) =>
  `${table}: has no tenant_isolation policy. Call protect_tenant_table() in the migration that creates it.`;

const forbidden = (role: string, privilege: string) =>
  `public.invoice: ${role} has the ${privilege} privilege. Revoke it from ${role} and PUBLIC.`;

const foreignKey = (table: string, name: string, referenced: string) =>
  `${table}: foreign key ${name} to ${referenced} does not match org_id to org_id. Put org_id in the same position on both sides of the key.`;

describe("isolation check", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let client: pg.Client;

  const after = (sql: string, list?: readonly NonTenantTable[]) =>
    findProblemsAfter(client, sql, list);

  beforeAll(async () => {
    database = await startMigratedDatabase();
    client = new pg.Client({ connectionString: database.migrationUrl });
    await client.connect();
  });

  afterAll(async () => {
    await client.end();
    await database.stop();
  });

  it("passes the real migrations with the real list", async () => {
    expect(await after("SELECT")).toEqual([]);
  });

  it.each([
    ["a correct tenant table", CREATE_INVOICE],
    ["tenant tables joined by a key with org_id", CREATE_TENANT_TABLES],
    [
      "a view with security_invoker",
      `${CREATE_INVOICE}
      CREATE VIEW public.report WITH (security_invoker = on)
        AS SELECT id FROM public.invoice;`,
    ],
  ])("passes %s", async (_case, sql) => {
    expect(await after(sql)).toEqual([]);
  });

  it("passes a listed table without org_id", async () => {
    expect(await after(CREATE_CURRENCY, listing("public.currency"))).toEqual(
      [],
    );
  });

  it("passes a listed materialized view", async () => {
    const sql = `${CREATE_INVOICE} ${CREATE_REPORT}`;

    expect(await after(sql, listing("public.report"))).toEqual([]);
  });

  it("passes a foreign key from a tenant table to a listed table", async () => {
    const sql = `${CREATE_CURRENCY} ${CREATE_INVOICE}
      ALTER TABLE public.invoice
        ADD currency text REFERENCES public.currency (code);`;

    expect(await after(sql, listing("public.currency"))).toEqual([]);
  });

  it.each([
    [
      "org_id that allows nulls",
      "ALTER TABLE public.invoice ALTER org_id DROP NOT NULL",
      "public.invoice: org_id allows nulls. Make it NOT NULL, and validate the constraint.",
    ],
    [
      "org_id with an unvalidated NOT NULL constraint",
      `ALTER TABLE public.invoice ALTER org_id DROP NOT NULL;
      ALTER TABLE public.invoice
        ADD CONSTRAINT org_id_present NOT NULL org_id NOT VALID`,
      "public.invoice: org_id allows nulls. Make it NOT NULL, and validate the constraint.",
    ],
    [
      "row-level security that is not enabled",
      "ALTER TABLE public.invoice DISABLE ROW LEVEL SECURITY",
      notEnabled("public.invoice"),
    ],
    [
      "row-level security that is not forced",
      "ALTER TABLE public.invoice NO FORCE ROW LEVEL SECURITY",
      notForced("public.invoice"),
    ],
    ["a missing policy", DROP_TENANT_POLICY, noPolicy("public.invoice")],
    [
      "a different USING expression",
      `${DROP_TENANT_POLICY}
      CREATE POLICY tenant_isolation ON public.invoice TO fiscus_application
        USING (true) WITH CHECK (org_id = public.current_org_id())`,
      DIFFERENT_POLICY,
    ],
    [
      "a different WITH CHECK expression",
      `${DROP_TENANT_POLICY}
      CREATE POLICY tenant_isolation ON public.invoice TO fiscus_application
        USING (org_id = public.current_org_id()) WITH CHECK (true)`,
      DIFFERENT_POLICY,
    ],
    [
      "a different policy role",
      `${DROP_TENANT_POLICY}
      CREATE POLICY tenant_isolation ON public.invoice TO fiscus_platform
        USING (org_id = public.current_org_id())
        WITH CHECK (org_id = public.current_org_id())`,
      DIFFERENT_POLICY,
    ],
    [
      "a different policy command",
      `${DROP_TENANT_POLICY}
      CREATE POLICY tenant_isolation ON public.invoice FOR UPDATE
        TO fiscus_application
        USING (org_id = public.current_org_id())
        WITH CHECK (org_id = public.current_org_id())`,
      DIFFERENT_POLICY,
    ],
    [
      "a restrictive tenant policy",
      `${DROP_TENANT_POLICY}
      CREATE POLICY tenant_isolation ON public.invoice AS RESTRICTIVE
        TO fiscus_application
        USING (org_id = public.current_org_id())
        WITH CHECK (org_id = public.current_org_id())`,
      DIFFERENT_POLICY,
    ],
    [
      "an extra policy",
      "CREATE POLICY everyone ON public.invoice USING (true)",
      "public.invoice: has the extra policy everyone. Drop it, because tenant_isolation must be the only policy.",
    ],
    [
      "a foreign key to itself without org_id",
      `ALTER TABLE public.invoice
        ADD corrects uuid REFERENCES public.invoice (id)`,
      foreignKey("public.invoice", "invoice_corrects_fkey", "public.invoice"),
    ],
    ...["fiscus_application", "fiscus_platform"].flatMap((role) =>
      ["TRUNCATE", "REFERENCES", "TRIGGER"].map((privilege) => [
        `${privilege} for ${role}`,
        `GRANT ${privilege} ON public.invoice TO ${role}`,
        forbidden(role, privilege),
      ]),
    ),
    [
      "REFERENCES on one column",
      "GRANT REFERENCES (id) ON public.invoice TO fiscus_application",
      forbidden("fiscus_application", "REFERENCES"),
    ],
  ])("reports %s", async (_case, fault, problem) => {
    expect(await after(`${CREATE_INVOICE} ${fault}`)).toEqual([problem]);
  });

  it("reports a missing org_id", async () => {
    const sql = `${CREATE_INVOICE}
      ALTER TABLE public.invoice RENAME org_id TO organisation_id`;

    expect(await after(sql)).toEqual([
      "public.invoice: has no org_id column. Add org_id uuid NOT NULL.",
      DIFFERENT_POLICY,
    ]);
  });

  it("reports org_id that is not a uuid", async () => {
    const sql = `
      CREATE TABLE public.invoice (org_id text NOT NULL);
      ALTER TABLE public.invoice ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.invoice FORCE ROW LEVEL SECURITY`;

    expect(await after(sql)).toContain(
      "public.invoice: org_id is text, not uuid. Make it a uuid column.",
    );
  });

  it("reports a privilege granted to PUBLIC for both roles", async () => {
    const sql = `${CREATE_INVOICE} GRANT TRUNCATE ON public.invoice TO PUBLIC`;

    expect(await after(sql)).toEqual([
      forbidden("fiscus_application", "TRUNCATE"),
      forbidden("fiscus_platform", "TRUNCATE"),
    ]);
  });

  it.each([
    ["without org_id", "account_id uuid REFERENCES public.account (id)"],
    [
      "that pairs org_id with another column",
      `account_id uuid,
      ADD CONSTRAINT invoice_account_id_fkey FOREIGN KEY (org_id, account_id)
        REFERENCES public.account (id, org_id)`,
    ],
  ])("reports a foreign key %s", async (_case, column) => {
    const sql = `${CREATE_ACCOUNT} ${CREATE_INVOICE}
      ALTER TABLE public.invoice ADD ${column}`;

    expect(await after(sql)).toEqual([
      foreignKey("public.invoice", "invoice_account_id_fkey", "public.account"),
    ]);
  });

  it.each([
    ["without security_invoker", ""],
    ["with security_invoker off", "WITH (security_invoker = false)"],
  ])("reports a view %s", async (_case, options) => {
    const sql = `${CREATE_INVOICE}
      CREATE VIEW public.report ${options} AS SELECT id FROM public.invoice`;

    expect(await after(sql)).toEqual([OWNER_VIEW]);
  });

  it("reports a view without security_invoker although listed", async () => {
    const sql = `${CREATE_INVOICE}
      CREATE VIEW public.report AS SELECT id FROM public.invoice`;

    expect(await after(sql, listing("public.report"))).toContain(OWNER_VIEW);
  });

  it("reports a materialized view that is not listed", async () => {
    expect(await after(`${CREATE_INVOICE} ${CREATE_REPORT}`)).toEqual([
      "public.report: row-level security cannot protect a materialized view. Use a view with security_invoker, or list it in non-tenant-tables.ts with a reason.",
    ]);
  });

  it("reports a foreign table that is not listed", async () => {
    // Only a superuser may create a foreign data wrapper.
    const problems = await withClient(database.adminUrl, (admin) =>
      findProblemsAfter(
        admin,
        `CREATE FOREIGN DATA WRAPPER nowhere;
        CREATE SERVER elsewhere FOREIGN DATA WRAPPER nowhere;
        CREATE FOREIGN TABLE public.remote (org_id uuid NOT NULL)
          SERVER elsewhere`,
      ),
    );

    expect(problems).toEqual([
      "public.remote: row-level security cannot protect a foreign table. Remove it, or list it in non-tenant-tables.ts with a reason.",
    ]);
  });

  it("checks a table in another schema", async () => {
    const sql = `
      CREATE SCHEMA ledger;
      CREATE TABLE ledger.entry (org_id uuid NOT NULL);
      SELECT public.protect_tenant_table('ledger.entry');
      ALTER TABLE ledger.entry NO FORCE ROW LEVEL SECURITY`;

    expect(await after(sql)).toEqual([notForced("ledger.entry")]);
  });

  it("reports an unprotected partition of a protected table", async () => {
    const sql = `
      CREATE TABLE public.entry (org_id uuid NOT NULL) PARTITION BY LIST (org_id);
      SELECT public.protect_tenant_table('public.entry');
      CREATE TABLE public.entry_rest PARTITION OF public.entry DEFAULT`;

    expect(await after(sql)).toEqual([
      notEnabled("public.entry_rest"),
      notForced("public.entry_rest"),
      noPolicy("public.entry_rest"),
    ]);
  });

  it("fails for a listed table that does not exist", async () => {
    expect(await after("SELECT", listing("public.missing"))).toEqual([
      "public.missing: is in non-tenant-tables.ts, but no such table exists. Remove the entry or correct its name.",
    ]);
  });

  it.each(["", "  "])("fails for the listed reason '%s'", async (reason) => {
    const list = listing("public.currency", reason);

    expect(await after(CREATE_CURRENCY, list)).toEqual([
      "public.currency: has no reason in non-tenant-tables.ts. Say why it is not a tenant table.",
    ]);
  });

  it("reports every faulty table together", async () => {
    const sql = `${CREATE_ACCOUNT} ${CREATE_INVOICE}
      ALTER TABLE public.invoice NO FORCE ROW LEVEL SECURITY;
      ALTER TABLE public.account NO FORCE ROW LEVEL SECURITY`;

    expect(await after(sql)).toEqual([
      notForced("public.account"),
      notForced("public.invoice"),
    ]);
  });
});
