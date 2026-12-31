import { sql, type SQL } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  CHILD_A,
  CHILD_B,
  NEW_ROW,
  ORGANISATION_A,
  ORGANISATION_B,
  PARENT_A,
  PARENT_B,
  READ_CHILDREN,
  READ_PARENTS,
} from "./test/constants/tenant-tables.js";
import { executeForOrganisation } from "./test/helpers/execute-for-organisation.js";
import { queryDatabase } from "./test/helpers/query-database.js";
import { startTenantDatabase } from "./test/helpers/start-tenant-database.js";

describe("tenant isolation", () => {
  let database: Awaited<ReturnType<typeof startTenantDatabase>>;
  let pool: pg.Pool;

  const asA = (statement: SQL) =>
    executeForOrganisation(pool, ORGANISATION_A, statement);
  const parents = () => queryDatabase(database.adminUrl, READ_PARENTS);
  const children = () => queryDatabase(database.adminUrl, READ_CHILDREN);

  const seededParents = [{ name: "A" }, { name: "B" }];
  const seededChildren = [
    { id: CHILD_A, parent_id: PARENT_A },
    { id: CHILD_B, parent_id: PARENT_B },
  ];

  beforeAll(async () => {
    database = await startTenantDatabase();
    pool = new pg.Pool({ connectionString: database.applicationUrl });
  });

  beforeEach(async () => {
    await database.reset();
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  it("reads only its own organisation's rows without a filter", async () => {
    expect(await asA(sql.raw(READ_PARENTS))).toEqual([{ name: "A" }]);
    expect(await asA(sql.raw(READ_CHILDREN))).toEqual([seededChildren[0]]);
  });

  it("cannot insert a row for another organisation", async () => {
    await expect(
      asA(
        sql`INSERT INTO parent VALUES (${ORGANISATION_B}, ${NEW_ROW}, 'new')`,
      ),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    expect(await parents()).toEqual(seededParents);
  });

  it("cannot move its own row to another organisation", async () => {
    await expect(
      asA(sql`UPDATE child SET org_id = ${ORGANISATION_B}`),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(
      asA(sql`UPDATE parent SET org_id = ${ORGANISATION_B}`),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    expect(await parents()).toEqual(seededParents);
  });

  it("an update aimed at another organisation's row changes nothing", async () => {
    await asA(sql`UPDATE parent SET name = 'changed' WHERE id = ${PARENT_B}`);

    expect(await parents()).toEqual(seededParents);
  });

  it("a delete aimed at another organisation's row removes nothing", async () => {
    await asA(sql`DELETE FROM child WHERE id = ${CHILD_B}`);

    expect(await children()).toEqual(seededChildren);
  });

  it("cannot insert a row that refers to another organisation's row", async () => {
    await expect(
      asA(
        sql`INSERT INTO child VALUES (${ORGANISATION_A}, ${NEW_ROW}, ${PARENT_B})`,
      ),
    ).rejects.toMatchObject({ cause: { code: "23503" } });
    expect(await children()).toEqual(seededChildren);
  });

  it("cannot change a row to refer to another organisation's row", async () => {
    await expect(
      asA(sql`UPDATE child SET parent_id = ${PARENT_B}`),
    ).rejects.toMatchObject({ cause: { code: "23503" } });
    expect(await children()).toEqual(seededChildren);
  });

  it("reads no rows with no organisation set", async () => {
    expect((await pool.query(READ_PARENTS)).rows).toEqual([]);
    expect((await pool.query(READ_CHILDREN)).rows).toEqual([]);
  });

  it("refuses an insert with no organisation set", async () => {
    await expect(
      pool.query("INSERT INTO parent VALUES ($1, $2, 'new')", [
        ORGANISATION_A,
        NEW_ROW,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    expect(await parents()).toEqual(seededParents);
  });

  it("an update or delete with no organisation set changes nothing", async () => {
    await pool.query("UPDATE parent SET name = 'changed'");
    await pool.query("DELETE FROM child");

    expect(await parents()).toEqual(seededParents);
    expect(await children()).toEqual(seededChildren);
  });

  it("the table owner sees no rows", async () => {
    expect(await queryDatabase(database.migrationUrl, READ_PARENTS)).toEqual(
      [],
    );
  });

  it("the platform role sees no rows after a grant", async () => {
    await queryDatabase(
      database.migrationUrl,
      "GRANT SELECT ON parent TO fiscus_platform",
    );

    expect(await queryDatabase(database.platformUrl, READ_PARENTS)).toEqual([]);
  });
});
