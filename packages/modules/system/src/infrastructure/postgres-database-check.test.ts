import { logger } from "@fiscus-os/logger";
import { afterEach, expect, it, vi } from "vitest";
import { PostgresDatabaseCheck } from "./postgres-database-check.js";

afterEach(() => {
  vi.restoreAllMocks();
});

it("shares one query between callers, and checks again afterwards", async () => {
  const query = vi.fn().mockResolvedValue({});
  const databaseCheck = new PostgresDatabaseCheck({ query });

  const checks = [databaseCheck.check(), databaseCheck.check()];

  expect(await Promise.all(checks)).toEqual(["available", "available"]);
  expect(query).toHaveBeenCalledTimes(1);
  await databaseCheck.check();
  expect(query).toHaveBeenCalledTimes(2);
});

it("logs a failure, and recovers when the database does", async () => {
  const log = vi.spyOn(logger, "error").mockImplementation(() => {});
  const error = new Error("Connection refused");
  const query = vi.fn().mockRejectedValueOnce(error).mockResolvedValue({});
  const databaseCheck = new PostgresDatabaseCheck({ query });

  expect(await databaseCheck.check()).toBe("unavailable");
  expect(log).toHaveBeenCalledExactlyOnceWith("Database check failed", {
    error,
  });
  expect(await databaseCheck.check()).toBe("available");
});
