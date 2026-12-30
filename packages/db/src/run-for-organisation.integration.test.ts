import { sql } from "drizzle-orm";
import pg from "pg";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  runForOrganisation,
  type OrganisationTransaction,
} from "./run-for-organisation.js";
import { BACKEND_PID } from "./test/constants/queries.js";
import {
  NEW_ROW,
  ORGANISATION_A,
  ORGANISATION_B,
  READ_PARENTS,
} from "./test/constants/tenant-tables.js";
import { createBarrier } from "./test/helpers/create-barrier.js";
import { queryDatabase } from "./test/helpers/query-database.js";
import { startTenantDatabase } from "./test/helpers/start-tenant-database.js";

describe("running work for one organisation", () => {
  let database: Awaited<ReturnType<typeof startTenantDatabase>>;
  const pools: pg.Pool[] = [];

  const createPool = (max: number) => {
    const pool = new pg.Pool({
      connectionString: database.applicationUrl,
      max,
    });
    pool.on("error", () => {});
    pools.push(pool);
    return pool;
  };
  const parents = () => queryDatabase(database.adminUrl, READ_PARENTS);
  const insertParent = (transaction: OrganisationTransaction) =>
    transaction.execute(
      sql`INSERT INTO parent VALUES (${ORGANISATION_A}, ${NEW_ROW}, 'new')`,
    );

  beforeAll(async () => {
    database = await startTenantDatabase();
  });

  beforeEach(async () => {
    await database.reset();
  });

  afterAll(async () => {
    await Promise.all(pools.map((pool) => pool.end()));
    await database.stop();
  });

  it("returns the result of the work and commits it", async () => {
    const result = await runForOrganisation(
      createPool(1),
      ORGANISATION_A,
      async (transaction) => {
        await insertParent(transaction);
        return "done";
      },
    );

    expect(result).toBe("done");
    expect(await parents()).toEqual([
      { name: "A" },
      { name: "B" },
      { name: "new" },
    ]);
  });

  it.each([
    {
      ending: "a commit",
      work: async (transaction: OrganisationTransaction) => {
        await transaction.execute(sql.raw(READ_PARENTS));
      },
    },
    {
      ending: "a rollback",
      work: async (transaction: OrganisationTransaction) => {
        transaction.rollback();
      },
    },
    {
      ending: "an error",
      work: async (transaction: OrganisationTransaction) => {
        await transaction.execute(sql`SELECT 1 / 0`);
      },
    },
  ])(
    "leaves no organisation on the connection after $ending",
    async ({ work }) => {
      const pool = createPool(1);
      let pid: unknown;

      await runForOrganisation(pool, ORGANISATION_A, async (transaction) => {
        pid = (await transaction.execute(sql.raw(BACKEND_PID))).rows[0]?.pid;
        await work(transaction);
      }).catch(() => {});

      const { rows } = await pool.query(
        `SELECT pg_backend_pid() AS pid, public.current_org_id() AS organisation`,
      );
      expect(rows).toEqual([{ pid, organisation: null }]);
      expect((await pool.query(READ_PARENTS)).rows).toEqual([]);
    },
  );

  it("overlapping transactions for two organisations see only their own rows", async () => {
    const pool = createPool(4);
    const bothHaveWritten = createBarrier(2);
    const writeThenRead = (organisationId: string, name: string) =>
      runForOrganisation(pool, organisationId, async (transaction) => {
        await transaction.execute(
          sql`INSERT INTO parent VALUES (${organisationId}, ${NEW_ROW}, ${name})`,
        );
        await bothHaveWritten();
        const { rows } = await transaction.execute(sql.raw(READ_PARENTS));
        const backend = await transaction.execute(sql.raw(BACKEND_PID));
        return { rows, pid: backend.rows[0]?.pid };
      });

    const [first, second] = await Promise.all([
      writeThenRead(ORGANISATION_A, "new A"),
      writeThenRead(ORGANISATION_B, "new B"),
    ]);

    expect(first.pid).not.toBe(second.pid);
    expect(first.rows).toEqual([{ name: "A" }, { name: "new A" }]);
    expect(second.rows).toEqual([{ name: "B" }, { name: "new B" }]);
  });

  it("a failure after a write leaves nothing behind and returns the original error", async () => {
    const failure = new Error("The work failed.");

    await expect(
      runForOrganisation(createPool(1), ORGANISATION_A, async (transaction) => {
        await insertParent(transaction);
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(await parents()).toEqual([{ name: "A" }, { name: "B" }]);
  });

  it("rejects work that caught a failed statement, as nothing was committed", async () => {
    const pool = createPool(1);

    await expect(
      runForOrganisation(pool, ORGANISATION_A, async (transaction) => {
        await insertParent(transaction);
        await transaction.execute(sql`SELECT 1 / 0`).catch(() => {});
        return "done";
      }),
    ).rejects.toMatchObject({ cause: { code: "25P02" } });
    expect(await parents()).toEqual([{ name: "A" }, { name: "B" }]);
    expect(pool.totalCount).toBe(1);
  });

  it("a lost connection returns the original error and the pool recovers", async () => {
    const pool = createPool(1);

    await expect(
      runForOrganisation(pool, ORGANISATION_A, async (transaction) => {
        await insertParent(transaction);
        await transaction.execute(
          sql`SELECT pg_terminate_backend(pg_backend_pid())`,
        );
      }),
    ).rejects.toMatchObject({ cause: { code: "57P01" } });

    expect(
      await runForOrganisation(
        pool,
        ORGANISATION_A,
        async (transaction) =>
          (await transaction.execute(sql.raw(READ_PARENTS))).rows,
      ),
    ).toEqual([{ name: "A" }]);
  });

  it.each(["", "not-a-uuid", `${ORGANISATION_A}'; DROP TABLE parent; --`])(
    "refuses the organisation ID %j before using a connection",
    async (organisationId) => {
      const pool = createPool(1);
      const work = vi.fn();

      await expect(
        runForOrganisation(pool, organisationId, work),
      ).rejects.toThrow(new Error("The organisation ID is not a UUID."));
      expect(work).not.toHaveBeenCalled();
      expect(pool.totalCount).toBe(0);
    },
  );
});
