import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type pg from "pg";
import { z } from "zod";
import { ORGANISATION_SETTING } from "./constants/database.js";

export type OrganisationTransaction = Parameters<
  Parameters<NodePgDatabase["transaction"]>[0]
>[0];

export const runForOrganisation = async <Result>(
  pool: pg.Pool,
  organisationId: string,
  work: (transaction: OrganisationTransaction) => Promise<Result>,
): Promise<Result> => {
  if (!z.uuid().safeParse(organisationId).success) {
    throw new Error("The organisation ID is not a UUID.");
  }
  const client = await pool.connect();
  // The pool hears only idle clients. Unheard, a dropped one ends the process.
  const ignoreError = (): void => {};
  client.on("error", ignoreError);
  let workFailure: { error: unknown } | undefined;
  let isBroken = false;
  try {
    return await drizzle(client).transaction(async (transaction) => {
      await transaction.execute(
        sql`SELECT set_config(${ORGANISATION_SETTING}, ${organisationId}, true)`,
      );
      try {
        const result = await work(transaction);
        // Fails if the work caught an error: COMMIT would silently roll back.
        await transaction.execute(sql`SELECT 1`);
        return result;
      } catch (error) {
        workFailure = { error };
        throw error;
      }
    });
  } catch (error) {
    // Anything but the work's own error means the rollback or commit failed.
    isBroken = !workFailure || error !== workFailure.error;
    throw workFailure ? workFailure.error : error;
  } finally {
    client.off("error", ignoreError);
    client.release(isBroken);
  }
};
