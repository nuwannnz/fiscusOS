import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { readMigrationFiles } from "drizzle-orm/migrator";
import type pg from "pg";

// Drizzle compares only dates, so it skips and overlooks migrations silently.
export const checkMigrationHistory = async (
  client: pg.Client,
  migrationsFolder: string,
): Promise<void> => {
  const files = readMigrationFiles({ migrationsFolder });
  const journal: { entries: { tag: string; when: number }[] } = JSON.parse(
    await readFile(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  );
  const history = await client.query(
    "SELECT to_regclass('drizzle.__drizzle_migrations') AS found",
  );
  if (history.rows[0].found === null) return;
  const { rows } = await client.query(
    "SELECT hash, created_at FROM drizzle.__drizzle_migrations ORDER BY created_at",
  );

  const pending = new Set(
    journal.entries.map((entry, index) => ({
      ...entry,
      hash: files[index]?.hash,
    })),
  );
  let latest = -Infinity;
  for (const row of rows) {
    latest = Number(row.created_at);
    const sameDate = [...pending].filter((entry) => entry.when === latest);
    const applied = sameDate.find((entry) => entry.hash === row.hash);
    if (applied) {
      pending.delete(applied);
    } else if (sameDate[0]) {
      throw new Error(
        `Migration ${sameDate[0].tag} was changed after it was applied. Restore its file, and make the change in a new migration. Nothing was changed.`,
      );
    } else {
      throw new Error(
        `The migration dated ${new Date(latest).toISOString()} was applied, but its file was removed. Restore it. Nothing was changed.`,
      );
    }
  }

  const late = [...pending].find((entry) => entry.when <= latest);
  if (late) {
    throw new Error(
      `Migration ${late.tag} is dated earlier than one already applied. Generate it again on the latest develop. Nothing was changed.`,
    );
  }
};
