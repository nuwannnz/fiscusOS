import { DATABASE_NAME, MIGRATION_ROLE } from "../../constants/database.js";

export const buildDatabaseUrls = (
  serverUrl: string,
  password = "it's a secret",
) => {
  const adminUrl = new URL(serverUrl);
  adminUrl.pathname = `/${DATABASE_NAME}`;
  const migrationUrl = new URL(adminUrl);
  migrationUrl.username = MIGRATION_ROLE;
  migrationUrl.password = password;
  return {
    serverUrl,
    adminUrl: adminUrl.href,
    migrationUrl: migrationUrl.href,
  };
};
