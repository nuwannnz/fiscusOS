import { afterEach, describe, expect, it, vi } from "vitest";
import { DOCKER_NOT_RUNNING } from "./constants/docker.js";
import { setup } from "./global-setup.js";

describe("integration test setup", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("fails with a clear message when Docker is not running", async () => {
    vi.stubEnv("DOCKER_HOST", "unix:///missing/docker.sock");

    await expect(setup()).rejects.toThrow(DOCKER_NOT_RUNNING);
  });
});
