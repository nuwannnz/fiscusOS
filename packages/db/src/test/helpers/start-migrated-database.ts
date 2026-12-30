import { migrateDatabase } from "../../migrate-database.js";
import { setupDatabase } from "../../setup-database.js";
import { buildDatabaseUrls } from "./build-database-urls.js";
import { startDatabase } from "./start-database.js";

export const startMigratedDatabase = async () => {
  const { connectionUri, stop } = await startDatabase();
  const { adminUrl, migrationUrl } = buildDatabaseUrls(connectionUri);
  await setupDatabase({ adminUrl: connectionUri, migrationUrl });
  await migrateDatabase({ migrationUrl });
  return { adminUrl, migrationUrl, stop };
};
