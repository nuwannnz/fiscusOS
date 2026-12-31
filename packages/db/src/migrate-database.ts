import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import {
  MIGRATION_LOCK_KEY,
  MIGRATION_ROLE,
  MIGRATIONS_FOLDER,
} from "./constants/database.js";
import { checkMigrationHistory } from "./helpers/check-migration-history.js";
import { withClient } from "./helpers/with-client.js";

export const migrateDatabase = ({
  migrationUrl,
  migrationsFolder = MIGRATIONS_FOLDER,
}: {
  migrationUrl: string;
  migrationsFolder?: string;
}): Promise<void> =>
  withClient(migrationUrl, async (client) => {
    // The URL's username can be overridden by its parameters, so ask Postgres.
    const { rows } = await client.query("SELECT current_user AS role");
    if (rows[0].role !== MIGRATION_ROLE) {
      throw new Error(`Migrations run only as the role ${MIGRATION_ROLE}.`);
    }
    // Drizzle takes no lock. Closing the connection releases this one.
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await checkMigrationHistory(client, migrationsFolder);
    await migrate(drizzle(client), { migrationsFolder });
  });
