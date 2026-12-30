import { fileURLToPath } from "node:url";

export const MIGRATION_ROLE = "fiscus_migration";

export const DATABASE_NAME = "fiscus_os";

export const MIGRATION_LOCK_KEY = 7_162_534;

// The same relative path from src/constants and dist/constants.
export const MIGRATIONS_FOLDER = fileURLToPath(
  new URL("../../migrations", import.meta.url),
);
