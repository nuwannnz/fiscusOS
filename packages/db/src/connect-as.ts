import pg from "pg";
import {
  APPLICATION_ROLE,
  CONNECTION_TIMEOUT_MS,
  PLATFORM_ROLE,
} from "./constants/database.js";
import { checkRuntimeRole } from "./helpers/check-runtime-role.js";
import { describeError } from "./helpers/describe-error.js";

const connectAs = async (
  role: string,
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
      await checkRuntimeRole(client, role);
    } finally {
      client.release();
    }
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
};

export const connectAsApplication = (connectionString: string) =>
  connectAs(APPLICATION_ROLE, connectionString);

/** For platform administration. It reaches no organisation's data. */
export const connectAsPlatform = (connectionString: string) =>
  connectAs(PLATFORM_ROLE, connectionString);
