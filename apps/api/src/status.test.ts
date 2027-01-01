import type { Availability } from "@fiscus-os/system";
import { describe, expect, it, onTestFinished } from "vitest";
import { createTestAppModule } from "./test/helpers/create-test-app-module.js";
import { startApp } from "./test/helpers/start-app.js";

const readStatus = async (check: () => Promise<Availability>) => {
  const { app, url } = await startApp(createTestAppModule({ check }));
  onTestFinished(() => app.close());
  return fetch(`${url}/v1/status`);
};

describe("GET /v1/status", () => {
  it.each(["available", "unavailable"] as const)(
    "says without signing in that the database is %s, and nothing else",
    async (database) => {
      const response = await readStatus(async () => database);

      expect(response.status).toBe(200);
      expect(await response.json()).toStrictEqual({ database });
    },
  );
});
