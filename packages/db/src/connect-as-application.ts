import pg from "pg";
import { CONNECTION_TIMEOUT_MS } from "./constants/database.js";
import { checkApplicationRole } from "./helpers/check-application-role.js";
import { describeError } from "./helpers/describe-error.js";

export const connectAsApplication = async (
  connectionString: string,
): Promise<pg.Pool> => {
  const pool = new pg.Pool({
    connectionString,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });
  // Unheard, a dropped idle connection ends the process. The pool replaces it.
  pool.on("error", () => {});
  try {
    const client = await pool.connect().catch((error: unknown) => {
      throw new Error(
        `Could not connect to the database: ${describeError(error)}`,
      );
    });
    try {
      await checkApplicationRole(client);
    } finally {
      client.release();
    }
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
};
