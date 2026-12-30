import { fileURLToPath } from "node:url";

export const WORKSPACE_ROOT = fileURLToPath(
  new URL("../../../../", import.meta.url),
);

export const INSTALL_COMMAND =
  "pnpm --filter @fiscus-os/e2e exec playwright install chromium";

export const MIGRATE_SERVICE = "migrate";
