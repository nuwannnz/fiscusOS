import { runCommand } from "./helpers/run-command.js";
import { migrateDatabase } from "./migrate-database.js";
import { migrateSettings, readSettings } from "./settings.js";

await runCommand("db:migrate", async () => {
  const settings = readSettings(migrateSettings, process.env);
  await migrateDatabase({ migrationUrl: settings.DATABASE_MIGRATION_URL });
});
