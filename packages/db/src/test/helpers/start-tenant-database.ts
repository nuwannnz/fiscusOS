import {
  CREATE_TENANT_TABLES,
  SEED_TENANT_ROWS,
} from "../constants/tenant-tables.js";
import { queryDatabase } from "./query-database.js";
import { startMigratedDatabase } from "./start-migrated-database.js";

export const startTenantDatabase = async () => {
  const database = await startMigratedDatabase();
  await queryDatabase(database.migrationUrl, CREATE_TENANT_TABLES);
  // A superuser bypasses row-level security, which even the owner does not.
  const reset = async (): Promise<void> => {
    await queryDatabase(database.adminUrl, SEED_TENANT_ROWS);
  };
  return { ...database, reset };
};
