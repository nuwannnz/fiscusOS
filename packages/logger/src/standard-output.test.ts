import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const fixture = fileURLToPath(
  new URL("../dist/test/fixtures/log-entries.js", import.meta.url),
);

describe("standard output", () => {
  it("receives one line of JSON for each entry", () => {
    const { stdout } = spawnSync(process.execPath, [fixture], {
      encoding: "utf8",
    });

    const lines = stdout.trimEnd().split("\n");
    expect(lines.map((line) => JSON.parse(line).message)).toEqual([
      "first",
      "second",
    ]);
  });
});
