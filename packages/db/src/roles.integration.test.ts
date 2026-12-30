import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findExcessPrivileges } from "./helpers/find-excess-privileges.js";
import {
  PRIVILEGES_QUERY,
  RESTRICTIONS_QUERY,
} from "./constants/privileges.js";
import { withClient } from "./helpers/with-client.js";
import { queryDatabase } from "./test/helpers/query-database.js";
import { startMigratedDatabase } from "./test/helpers/start-migrated-database.js";

describe("the runtime roles", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  describe.each([
    ["fiscus_application", "applicationUrl"],
    ["fiscus_platform", "platformUrl"],
  ] as const)("%s", (role, urlName) => {
    const query = (sql: string) => queryDatabase(database[urlName], sql);

    it("has no forbidden privilege, owns nothing and belongs to no role", async () => {
      await withClient(database.adminUrl, async (client) => {
        for (const sql of [PRIVILEGES_QUERY, RESTRICTIONS_QUERY]) {
          expect(await findExcessPrivileges(client, role, sql)).toEqual([]);
        }
      });
    });

    it("cannot create a table or a temporary table", async () => {
      await expect(query("CREATE TABLE public.own (id int)")).rejects.toThrow(
        "permission denied for schema public",
      );
      await expect(
        query("CREATE TEMPORARY TABLE own (id int)"),
      ).rejects.toThrow("permission denied to create temporary tables");
    });

    it("cannot read the migration history", async () => {
      await expect(
        query("SELECT * FROM drizzle.__drizzle_migrations"),
      ).rejects.toThrow("permission denied for schema drizzle");
    });

    it("cannot use a new table or function until it is granted", async () => {
      const table = `${role}_table`;
      const routine = `${role}_function`;
      await queryDatabase(
        database.migrationUrl,
        `CREATE TABLE ${table} (id int);
         CREATE FUNCTION ${routine}() RETURNS int RETURN 1`,
      );

      await expect(query(`SELECT * FROM ${table}`)).rejects.toThrow(
        "permission denied for table",
      );
      await expect(query(`SELECT ${routine}()`)).rejects.toThrow(
        "permission denied for function",
      );

      await queryDatabase(
        database.migrationUrl,
        `GRANT SELECT ON ${table} TO ${role};
         GRANT EXECUTE ON FUNCTION ${routine}() TO ${role}`,
      );

      await expect(query(`SELECT * FROM ${table}`)).resolves.toEqual([]);
      await expect(query(`SELECT ${routine}()`)).resolves.toHaveLength(1);
    });
  });
});
