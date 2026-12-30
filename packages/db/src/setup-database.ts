import {
  APPLICATION_ROLE,
  DATABASE_NAME,
  MIGRATION_ROLE,
  PLATFORM_ROLE,
} from "./constants/database.js";
import {
  PRIVILEGES_QUERY,
  RESTRICTIONS_QUERY,
} from "./constants/privileges.js";
import { findExcessPrivileges } from "./helpers/find-excess-privileges.js";
import { withClient } from "./helpers/with-client.js";

export const setupDatabase = ({
  adminUrl,
  migrationUrl,
  applicationUrl,
  platformUrl,
}: {
  adminUrl: string;
  migrationUrl: string;
  applicationUrl: string;
  platformUrl: string;
}): Promise<void> =>
  withClient(adminUrl, async (client) => {
    // The migration role must own the database, so it has fewer restrictions.
    const runtimeQueries = [PRIVILEGES_QUERY, RESTRICTIONS_QUERY];
    const roles = [
      { name: MIGRATION_ROLE, url: migrationUrl, queries: [PRIVILEGES_QUERY] },
      { name: APPLICATION_ROLE, url: applicationUrl, queries: runtimeQueries },
      { name: PLATFORM_ROLE, url: platformUrl, queries: runtimeQueries },
    ];
    for (const { name, queries } of roles) {
      const excess = [];
      for (const query of queries) {
        excess.push(...(await findExcessPrivileges(client, name, query)));
      }
      if (excess.length > 0) {
        throw new Error(
          `The role ${name} has more privileges than allowed: ${excess.join(", ")}. Setup changed nothing.`,
        );
      }
    }

    for (const { name, url } of roles) {
      const role = await client.query(
        "SELECT FROM pg_roles WHERE rolname = $1",
        [name],
      );
      const password = decodeURIComponent(new URL(url).password);
      await client.query(
        `${role.rowCount ? "ALTER" : "CREATE"} ROLE ${name} LOGIN PASSWORD ${client.escapeLiteral(password)}`,
      );
    }

    const database = await client.query(
      "SELECT FROM pg_database WHERE datname = $1",
      [DATABASE_NAME],
    );
    await client.query(
      database.rowCount
        ? `ALTER DATABASE ${DATABASE_NAME} OWNER TO ${MIGRATION_ROLE}`
        : `CREATE DATABASE ${DATABASE_NAME} OWNER ${MIGRATION_ROLE}`,
    );
    // Also removes the default right to create temporary tables.
    await client.query(`REVOKE ALL ON DATABASE ${DATABASE_NAME} FROM PUBLIC`);
    await client.query(
      `GRANT CONNECT ON DATABASE ${DATABASE_NAME} TO ${APPLICATION_ROLE}, ${PLATFORM_ROLE}`,
    );
  });
