import { fileURLToPath } from "node:url";

export const MIGRATION_ROLE = "fiscus_migration";

export const APPLICATION_ROLE = "fiscus_application";

export const PLATFORM_ROLE = "fiscus_platform";

// The default waits forever for a server that accepts but never answers.
export const CONNECTION_TIMEOUT_MS = 10_000;

export const DATABASE_NAME = "fiscus_os";

export const MIGRATION_LOCK_KEY = 7_162_534;

// The same relative path from src/constants and dist/constants.
export const MIGRATIONS_FOLDER = fileURLToPath(
  new URL("../../migrations", import.meta.url),
);

// The migrations repeat this name, because their text never changes.
export const ORGANISATION_SETTING = "fiscus.org_id";
