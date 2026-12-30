import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

type DatedMigration = { when: number; sql: string; tag?: string };

export type Migration = string | DatedMigration;

export const writeMigrations = async (
  migrations: Migration[],
  target?: string,
): Promise<string> => {
  const folder =
    target ?? (await mkdtemp(join(tmpdir(), "fiscus-migrations-")));
  await rm(folder, { recursive: true, force: true });
  await mkdir(join(folder, "meta"), { recursive: true });
  const files = migrations.map((migration, index) => {
    const item: DatedMigration =
      typeof migration === "string"
        ? { when: index + 1, sql: migration }
        : migration;
    const tag = item.tag ?? `migration_${item.when}`;
    return { idx: index, when: item.when, tag, sql: item.sql };
  });
  await writeFile(
    join(folder, "meta", "_journal.json"),
    JSON.stringify({
      entries: files.map(({ idx, when, tag }) => ({
        idx,
        when,
        tag,
        breakpoints: true,
      })),
    }),
  );
  for (const { tag, sql } of files) {
    await writeFile(join(folder, `${tag}.sql`), sql);
  }
  return folder;
};
