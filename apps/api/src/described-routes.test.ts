import { beforeAll, describe, expect, it } from "vitest";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import { SAMPLE } from "./test/constants/sample.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("described routes", () => {
  let url: string;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const api = await startSampleApi();
    url = api.url;
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const request = (method: string, path = "/v1/samples") =>
    fetch(`${url}${path}`, { method });

  it.each(["GET", "POST"])(
    "answers a described %s with 200",
    async (method) => {
      const response = await request(method);

      expect(response.status).toBe(200);
      expect(await response.json()).toStrictEqual(SAMPLE);
    },
  );

  it("answers a route without a response with 204 and no body", async () => {
    const response = await request("DELETE");

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("returns 404 for a method that is not described", async () => {
    const response = await request("PUT");

    expect(response.status).toBe(404);
  });

  it("leaves a route without a description unchanged", async () => {
    const response = await request("GET", "/plain");

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual(SAMPLE);
  });

  it("keeps 201 for a POST without a description", async () => {
    const response = await request("POST", "/plain");

    expect(response.status).toBe(201);
    expect(await response.json()).toStrictEqual(SAMPLE);
  });
});
