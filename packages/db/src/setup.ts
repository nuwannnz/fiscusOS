import { runCommand } from "./helpers/run-command.js";
import { readSettings, setupSettings } from "./settings.js";
import { setupDatabase } from "./setup-database.js";

await runCommand("db:setup", async () => {
  const settings = readSettings(setupSettings, process.env);
  await setupDatabase({
    adminUrl: settings.DATABASE_ADMIN_URL,
    migrationUrl: settings.DATABASE_MIGRATION_URL,
    applicationUrl: settings.DATABASE_APPLICATION_URL,
    platformUrl: settings.DATABASE_PLATFORM_URL,
  });
});
