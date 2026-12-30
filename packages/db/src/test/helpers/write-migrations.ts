import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const writeMigrations = async (
  statements: string[],
): Promise<string> => {
  const folder = await mkdtemp(join(tmpdir(), "fiscus-migrations-"));
  const entries = statements.map((statement, index) => ({
    idx: index,
    when: index + 1,
    tag: `${index}`,
    breakpoints: true,
  }));
  await mkdir(join(folder, "meta"));
  await writeFile(
    join(folder, "meta", "_journal.json"),
    JSON.stringify({ entries }),
  );
  for (const [index, statement] of statements.entries()) {
    await writeFile(join(folder, `${index}.sql`), statement);
  }
  return folder;
};
