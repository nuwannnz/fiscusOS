import {
  APPLICATION_ROLE,
  DATABASE_NAME,
  MIGRATION_ROLE,
  PLATFORM_ROLE,
} from "../../constants/database.js";

export const buildDatabaseUrls = (
  serverUrl: string,
  password = "it's a secret",
) => {
  const adminUrl = new URL(serverUrl);
  adminUrl.pathname = `/${DATABASE_NAME}`;
  const roleUrl = (role: string) => {
    const url = new URL(adminUrl);
    url.username = role;
    url.password = password;
    return url.href;
  };
  return {
    serverUrl,
    adminUrl: adminUrl.href,
    migrationUrl: roleUrl(MIGRATION_ROLE),
    applicationUrl: roleUrl(APPLICATION_ROLE),
    platformUrl: roleUrl(PLATFORM_ROLE),
  };
};
