import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

describe("public types", () => {
  it("does not mention the logging library", () => {
    const files = globSync("**/*.d.ts", { cwd: dist });

    expect(files).toContain("index.d.ts");
    for (const file of files) {
      expect(readFileSync(`${dist}${file}`, "utf8"), file).not.toMatch(
        /pino|sonic/i,
      );
    }
  });
});
