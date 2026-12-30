import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateDatabase } from "../migrate-database.js";
import { setupDatabase } from "../setup-database.js";
import { MIGRATIONS_PATH } from "./constants/upgrade.js";
import { buildDatabaseUrls } from "./helpers/build-database-urls.js";
import { extractMigrations } from "./helpers/extract-migrations.js";
import { findPreviousRelease } from "./helpers/find-previous-release.js";
import { runGit } from "./helpers/run-git.js";
import { startDatabase } from "./helpers/start-database.js";

export const checkUpgrade = async ({
  folder,
  start = startDatabase,
}: {
  folder: string;
  start?: typeof startDatabase;
}): Promise<string> => {
  const root = await runGit(folder, ["rev-parse", "--show-toplevel"]);
  const tag = await findPreviousRelease(root);
  if (!tag) {
    return "There is no earlier release, so there is nothing to upgrade.";
  }

  const temporary = await mkdtemp(join(tmpdir(), "fiscus-upgrade-"));
  try {
    const released = await extractMigrations(root, tag, temporary);
    const { connectionUri, stop } = await start();
    try {
      const urls = buildDatabaseUrls(connectionUri);
      await setupDatabase({ ...urls, adminUrl: connectionUri });
      if (released) {
        await migrateDatabase({ ...urls, migrationsFolder: released });
      }
      await migrateDatabase({
        ...urls,
        migrationsFolder: join(root, MIGRATIONS_PATH),
      });
    } finally {
      await stop();
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
  return `The current migrations upgrade ${tag}.`;
};
