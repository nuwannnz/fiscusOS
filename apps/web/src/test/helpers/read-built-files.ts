import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function readBuiltFiles(): { name: string; text: string }[] {
  const directory = join(import.meta.dirname, "../../../dist/app");
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({
      name: entry.name,
      text: readFileSync(join(entry.parentPath, entry.name), "utf8"),
    }));
}
