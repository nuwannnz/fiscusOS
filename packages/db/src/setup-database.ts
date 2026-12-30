import { DATABASE_NAME, MIGRATION_ROLE } from "./constants/database.js";
import { PRIVILEGES_QUERY } from "./constants/privileges.js";
import { withClient } from "./helpers/with-client.js";

export const setupDatabase = ({
  adminUrl,
  migrationUrl,
}: {
  adminUrl: string;
  migrationUrl: string;
}): Promise<void> =>
  withClient(adminUrl, async (client) => {
    const privileges = await client.query(PRIVILEGES_QUERY, [MIGRATION_ROLE]);
    const excess = Object.entries(privileges.rows[0])
      .filter(([, held]) => held)
      .map(([privilege]) => privilege);
    if (excess.length > 0) {
      throw new Error(
        `The role ${MIGRATION_ROLE} has more privileges than allowed: ${excess.join(", ")}. Setup changed nothing.`,
      );
    }

    const role = await client.query("SELECT FROM pg_roles WHERE rolname = $1", [
      MIGRATION_ROLE,
    ]);
    const password = decodeURIComponent(new URL(migrationUrl).password);
    await client.query(
      `${role.rowCount ? "ALTER" : "CREATE"} ROLE ${MIGRATION_ROLE} LOGIN PASSWORD ${client.escapeLiteral(password)}`,
    );

    const database = await client.query(
      "SELECT FROM pg_database WHERE datname = $1",
      [DATABASE_NAME],
    );
    await client.query(
      database.rowCount
        ? `ALTER DATABASE ${DATABASE_NAME} OWNER TO ${MIGRATION_ROLE}`
        : `CREATE DATABASE ${DATABASE_NAME} OWNER ${MIGRATION_ROLE}`,
    );
  });
