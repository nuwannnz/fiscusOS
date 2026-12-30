import type { SQL } from "drizzle-orm";
import type pg from "pg";
import { runForOrganisation } from "../../run-for-organisation.js";

export const executeForOrganisation = (
  pool: pg.Pool,
  organisationId: string,
  statement: SQL,
) =>
  runForOrganisation(
    pool,
    organisationId,
    async (transaction) => (await transaction.execute(statement)).rows,
  );
