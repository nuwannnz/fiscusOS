import { describe, expect, it } from "vitest";
import { PORT_EXPECTATION } from "./configuration/constants/port.js";
import { occupyPort } from "./test/helpers/occupy-port.js";
import { startApi } from "./test/helpers/start-api.js";
import { startHealthyApi } from "./test/helpers/start-healthy-api.js";

describe("API process", () => {
  it("starts with valid configuration and returns the health response over real HTTP", async () => {
    const { health } = await startHealthyApi();

    expect(health.status).toBe(200);
    expect(await health.json()).toStrictEqual({ status: "ok" });
  });

  it("returns 404 for an unknown route", async () => {
    const { url } = await startHealthyApi();

    const response = await fetch(`${url}/unknown`);

    expect(response.status).toBe(404);
  });

  it.each([
    { description: "missing", environment: {} },
    { description: "empty", environment: { PORT: "" } },
    { description: "not a number", environment: { PORT: "not-a-port" } },
    { description: "zero", environment: { PORT: "0" } },
    { description: "out of range", environment: { PORT: "70000" } },
  ])(
    "refuses a port that is $description without printing it",
    async ({ environment }) => {
      const { output, closed } = startApi(environment);

      expect(await closed).toEqual({ code: 1, signal: null });
      expect(output.stderr).toContain(`- PORT: ${PORT_EXPECTATION}`);
      expect(output.stdout).toBe("");
      if (environment.PORT) {
        expect(output.stderr).not.toContain(environment.PORT);
      }
    },
  );

  it.each(["SIGTERM", "SIGINT"] as const)(
    "exits cleanly on %s",
    async (stopSignal) => {
      const { child, closed, url } = await startHealthyApi();

      child.kill(stopSignal);

      expect(await closed).toEqual({ code: 0, signal: null });
      await expect(fetch(`${url}/health`)).rejects.toThrow();
    },
  );

  it("stops with a clear error when the port is in use", async () => {
    const { server, port } = await occupyPort();
    const { output, closed } = startApi({ PORT: String(port) });

    expect(await closed).toEqual({ code: 1, signal: null });
    expect(output.stderr).toContain("address already in use");
    server.close();
  });
});
