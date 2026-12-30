import { readFileSync } from "node:fs";
import { join } from "node:path";

export function readBuiltPage(): Document {
  const path = join(import.meta.dirname, "../../../dist/app/index.html");
  return new DOMParser().parseFromString(
    readFileSync(path, "utf8"),
    "text/html",
  );
}
