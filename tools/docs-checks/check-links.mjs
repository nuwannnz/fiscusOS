import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LINKED_DOCUMENTS } from "./constants/docs-checks.mjs";
import { findRelativeLinks } from "./helpers/find-relative-links.mjs";

for (const document of LINKED_DOCUMENTS) {
  for (const target of findRelativeLinks(readFileSync(document, "utf8"))) {
    if (existsSync(join(process.cwd(), target))) {
      continue;
    }
    console.error(`${document}: ${target} does not exist.`);
    process.exitCode = 1;
  }
}
