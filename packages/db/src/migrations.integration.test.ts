import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { describe, expect, it } from "vitest";
import { MIGRATIONS_FOLDER } from "./constants/database.js";
import { migrateDatabase } from "./migrate-database.js";
import { setupDatabase } from "./setup-database.js";
import * as queries from "./test/constants/queries.js";
import { VALID_SETTINGS } from "./test/constants/settings.js";
import { buildDatabaseUrls } from "./test/helpers/build-database-urls.js";
import { queryDatabase } from "./test/helpers/query-database.js";
import { runBuiltCommand } from "./test/helpers/run-built-command.js";
import { startDatabase } from "./test/helpers/start-database.js";
import { startMigratedDatabase } from "./test/helpers/start-migrated-database.js";
import {
  type Migration,
  writeMigrations,
} from "./test/helpers/write-migrations.js";

describe("a migrated database", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  const snapshot = async () => {
    const results = [];
    for (const sql of [
      queries.APPLIED,
      queries.ROLE_ATTRIBUTES,
      queries.OWNERS,
      queries.PUBLIC_PRIVILEGES,
      queries.DATABASE_PRIVILEGES,
    ]) {
      results.push(await queryDatabase(database.adminUrl, sql));
    }
    return results;
  };

  it("setup and migrate bring an empty database to the current schema", async () => {
    const journal = JSON.parse(
      await readFile(join(MIGRATIONS_FOLDER, "meta/_journal.json"), "utf8"),
    );
    const applied = await queryDatabase(database.adminUrl, queries.APPLIED);
    const [owners] = await queryDatabase(database.adminUrl, queries.OWNERS);

    expect(applied).toHaveLength(journal.entries.length);
    expect(owners).toEqual({
      database: "fiscus_migration",
      schema: "fiscus_migration",
      history: "fiscus_migration",
    });
  });

  it("the migration role has none of the forbidden privileges", async () => {
    const rows = await queryDatabase(
      database.adminUrl,
      queries.ROLE_ATTRIBUTES,
    );

    expect(rows).toEqual(
      ["fiscus_application", "fiscus_migration", "fiscus_platform"].map(
        (rolname) => ({
          rolname,
          rolsuper: false,
          rolbypassrls: false,
          rolcreaterole: false,
          rolcreatedb: false,
          rolreplication: false,
        }),
      ),
    );
  });

  it("running setup and migrate twice changes nothing", async () => {
    const before = await snapshot();

    await setupDatabase(database);
    await migrateDatabase(database);

    expect(await snapshot()).toEqual(before);
  });

  it("a role with no grants cannot create or use objects in public", async () => {
    const stranger = new URL(database.adminUrl);
    stranger.username = "stranger";
    stranger.password = "stranger";
    await queryDatabase(
      database.adminUrl,
      `CREATE ROLE stranger LOGIN PASSWORD 'stranger';
       GRANT CONNECT ON DATABASE fiscus_os TO stranger`,
    );
    await queryDatabase(
      database.migrationUrl,
      "CREATE TABLE public.ledger (id int); GRANT SELECT ON public.ledger TO stranger",
    );

    for (const sql of [
      "CREATE TABLE public.intruder (id int)",
      "SELECT * FROM public.ledger",
    ]) {
      await expect(queryDatabase(stranger.href, sql)).rejects.toThrow(
        "permission denied for schema public",
      );
    }
  });

  it("migrate refuses the administrator role", async () => {
    const admin = new URL(database.adminUrl);
    const overridden = new URL(database.migrationUrl);
    overridden.searchParams.set("user", admin.username);
    overridden.searchParams.set("password", admin.password);

    for (const migrationUrl of [admin.href, overridden.href]) {
      await expect(migrateDatabase({ migrationUrl })).rejects.toThrow(
        "only as the role fiscus_migration",
      );
    }
  });

  it("a wrong password fails without printing the password or URL", () => {
    const wrong = buildDatabaseUrls(database.adminUrl, "wrong-secret");
    const admin = new URL(database.adminUrl);
    admin.password = "wrong-secret";

    for (const file of ["setup.js", "migrate.js"]) {
      const { status, output } = runBuiltCommand(file, {
        DATABASE_ADMIN_URL: admin.href,
        DATABASE_MIGRATION_URL: wrong.migrationUrl,
        DATABASE_APPLICATION_URL: VALID_SETTINGS.DATABASE_APPLICATION_URL,
        DATABASE_PLATFORM_URL: VALID_SETTINGS.DATABASE_PLATFORM_URL,
      });

      expect(status).not.toBe(0);
      expect(output).toContain("password authentication failed");
      expect(output).not.toMatch(/wrong-secret|postgres(ql)?:\/\//);
    }
  });
});

describe("a new server", () => {
  let server: Awaited<ReturnType<typeof startDatabase>>;
  let urls: ReturnType<typeof buildDatabaseUrls>;

  const setup = (roleUrls = urls) =>
    setupDatabase({ ...roleUrls, adminUrl: urls.serverUrl });

  beforeEach(async () => {
    server = await startDatabase();
    urls = buildDatabaseUrls(server.connectionUri);
  });

  afterEach(async () => {
    await server.stop();
  });

  it("a failing second migration also undoes the first one from the same run", async () => {
    await setup();
    const migrationsFolder = await writeMigrations([
      "CREATE TABLE first (id int)",
      "INSERT INTO missing VALUES (1)",
    ]);

    await expect(
      migrateDatabase({ ...urls, migrationsFolder }),
    ).rejects.toMatchObject({
      cause: { message: expect.stringContaining('"missing"') },
    });
    expect(await queryDatabase(urls.adminUrl, queries.APPLIED)).toEqual([]);
    expect(
      await queryDatabase(
        urls.adminUrl,
        "SELECT to_regclass('first') AS found",
      ),
    ).toEqual([{ found: null }]);
  });

  const applyMigrations = async (migrations: Migration[]) => {
    await setup();
    const migrationsFolder = await writeMigrations(migrations);
    await migrateDatabase({ ...urls, migrationsFolder });
    return migrationsFolder;
  };

  const expectRefusal = async (migrationsFolder: string, message: string) => {
    const before = await queryDatabase(urls.adminUrl, queries.APPLIED);

    await expect(
      migrateDatabase({ ...urls, migrationsFolder }),
    ).rejects.toThrow(message);
    expect(await queryDatabase(urls.adminUrl, queries.APPLIED)).toEqual(before);
    expect(
      await queryDatabase(
        urls.adminUrl,
        "SELECT to_regclass('added') AS found",
      ),
    ).toEqual([{ found: null }]);
  };

  const first = { when: 1000, sql: "CREATE TABLE first (id int)" };
  const second = { when: 2000, sql: "CREATE TABLE second (id int)" };
  const added = { when: 3000, sql: "CREATE TABLE added (id int)" };

  it("migrate refuses a changed migration and changes nothing", async () => {
    const folder = await applyMigrations([first, second]);
    await writeMigrations(
      [{ ...first, sql: "CREATE TABLE first (id bigint)" }, second, added],
      folder,
    );

    await expectRefusal(
      folder,
      "Migration migration_1000 was changed after it was applied. Restore its file, and make the change in a new migration. Nothing was changed.",
    );
  });

  it("migrate refuses a removed migration and changes nothing", async () => {
    const folder = await applyMigrations([first, second]);
    await writeMigrations([second, added], folder);

    await expectRefusal(
      folder,
      "The migration dated 1970-01-01T00:00:01.000Z was applied, but its file was removed. Restore it. Nothing was changed.",
    );

    await writeMigrations([first, second, added], folder);
    await rm(join(folder, "migration_1000.sql"));

    await expectRefusal(folder, join(folder, "migration_1000.sql"));
  });

  it("migrate refuses a migration dated earlier than an applied one and changes nothing", async () => {
    const folder = await applyMigrations([first, second]);

    for (const when of [1500, second.when]) {
      const late = { when, tag: "late", sql: "CREATE TABLE late (id int)" };
      await writeMigrations([first, second, added, late], folder);

      await expectRefusal(
        folder,
        "Migration late is dated earlier than one already applied. Generate it again on the latest develop. Nothing was changed.",
      );
    }
  });

  it("migrate accepts new migrations added after the applied ones", async () => {
    const folder = await applyMigrations([first, second]);
    await writeMigrations([first, second, added], folder);

    await migrateDatabase({ ...urls, migrationsFolder: folder });

    expect(await queryDatabase(urls.adminUrl, queries.APPLIED)).toHaveLength(3);
  });

  it("two simultaneous runs apply each migration once", async () => {
    await setup();
    const migrationsFolder = await writeMigrations([
      "CREATE TABLE first (id int); SELECT pg_sleep(0.5)",
      "CREATE TABLE second (id int)",
    ]);

    await Promise.all([
      migrateDatabase({ ...urls, migrationsFolder }),
      migrateDatabase({ ...urls, migrationsFolder }),
    ]);

    expect(await queryDatabase(urls.adminUrl, queries.APPLIED)).toHaveLength(2);
  });

  it("setup stops when the role has more privileges than allowed", async () => {
    await setup();
    await queryDatabase(
      urls.serverUrl,
      `ALTER ROLE fiscus_migration CREATEDB;
       CREATE ROLE helper CREATEROLE; GRANT helper TO fiscus_migration`,
    );
    const state = async () => [
      await queryDatabase(urls.adminUrl, queries.ROLE_ATTRIBUTES),
      await queryDatabase(urls.adminUrl, queries.PASSWORD_HASH),
    ];
    const before = await state();

    await expect(
      setup(buildDatabaseUrls(urls.serverUrl, "other")),
    ).rejects.toThrow(
      "fiscus_migration has more privileges than allowed: CREATEROLE, CREATEDB",
    );
    expect(await state()).toEqual(before);
  });

  it("setup stops when the application role belongs to another role", async () => {
    await setup();
    await queryDatabase(
      urls.serverUrl,
      "CREATE ROLE helper; GRANT helper TO fiscus_application",
    );
    const state = async () => [
      await queryDatabase(urls.adminUrl, queries.ROLE_ATTRIBUTES),
      await queryDatabase(urls.adminUrl, queries.PASSWORD_HASH),
      await queryDatabase(urls.adminUrl, queries.DATABASE_PRIVILEGES),
    ];
    const before = await state();

    await expect(
      setup(buildDatabaseUrls(urls.serverUrl, "other")),
    ).rejects.toThrow(
      "fiscus_application has more privileges than allowed: membership of another role",
    );
    expect(await state()).toEqual(before);
  });

  it("setup with a new password changes the password", async () => {
    await setup();
    const changed = buildDatabaseUrls(urls.serverUrl, "new secret");

    await setup(changed);

    await expect(
      queryDatabase(changed.migrationUrl, "SELECT 1"),
    ).resolves.toHaveLength(1);
    await expect(queryDatabase(urls.migrationUrl, "SELECT 1")).rejects.toThrow(
      "password authentication failed",
    );
  });
});
