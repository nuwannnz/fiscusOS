import { migrateDatabase } from "../../migrate-database.js";
import { setupDatabase } from "../../setup-database.js";
import { buildDatabaseUrls } from "./build-database-urls.js";
import { startDatabase } from "./start-database.js";

export const startMigratedDatabase = async () => {
  const { connectionUri, stop } = await startDatabase();
  const urls = buildDatabaseUrls(connectionUri);
  await setupDatabase({ ...urls, adminUrl: connectionUri });
  await migrateDatabase(urls);
  const { adminUrl, migrationUrl, applicationUrl, platformUrl } = urls;
  return { adminUrl, migrationUrl, applicationUrl, platformUrl, stop };
};
