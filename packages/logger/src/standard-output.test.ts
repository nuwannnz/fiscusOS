import { once } from "node:events";
import { closeSync, openSync } from "node:fs";
import { text } from "node:stream/consumers";
import { describe, expect, it } from "vitest";
import { startFixture } from "./test/helpers/start-fixture.js";

describe("standard output", () => {
  it("receives one line of JSON for each entry", async () => {
    const { input, output } = startFixture("pipe");
    input.end();

    const lines = (await text(output!)).trimEnd().split("\n");

    expect(lines.map((line) => JSON.parse(line).message)).toEqual([
      "first",
      "second",
      "third",
    ]);
  });

  it("can be closed without ending the process", async () => {
    const { input, output, errors, exited } = startFixture("pipe");
    await once(output!, "data");
    output!.destroy();
    await once(output!, "close");
    input.end();

    expect(await text(errors)).toBe("still running");
    expect(await exited).toEqual([0, null]);
  });

  it("can fail without ending the process", async () => {
    const readOnly = openSync(import.meta.filename, "r");
    const { input, errors, exited } = startFixture(readOnly);
    closeSync(readOnly);
    input.end();

    expect(await text(errors)).toBe("still running");
    expect(await exited).toEqual([0, null]);
  });
});
