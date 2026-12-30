import { describe, expect, it } from "vitest";
import { readPostgresImage } from "./read-postgres-image.js";

describe("Postgres image", () => {
  it("reads the exact Postgres 19 image from compose.yaml", async () => {
    expect(await readPostgresImage()).toMatch(/^postgres:19\.\d+/);
  });
});
