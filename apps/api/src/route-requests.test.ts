import { beforeAll, describe, expect, it } from "vitest";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("requests to described routes", () => {
  let url: string;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const api = await startSampleApi();
    url = api.url;
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const send = (method: string, path: string) =>
    fetch(`${url}/v1/${path}`, { method });

  const countRuns = async () => (await fetch(`${url}/runs`)).json();

  it("runs a method that uses no input when the request matches", async () => {
    const response = await send("PUT", "samples/1?page=2");

    expect(response.status).toBe(204);
    expect(await countRuns()).toStrictEqual({ runs: 1 });
  });

  it.each([
    ["an invalid parameter", "samples/one?page=2", "params.id"],
    ["a missing query field", "samples/1", "query.page"],
    ["an invalid query field", "samples/1?page=two", "query.page"],
    ["a repeated query field", "samples/1?page=2&page=3", "query.page"],
    ["an unlisted query field", "samples/1?page=2&extra=3", '"extra"'],
    ["a field named __proto__", "samples/1?page=2&__proto__=3", '"__proto__"'],
  ])("refuses %s without running the method", async (_name, path, named) => {
    const before = await countRuns();

    const response = await send("PUT", path);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: [expect.stringContaining(named)],
    });
    expect(await countRuns()).toStrictEqual(before);
  });

  it("refuses any query on a route that describes none", async () => {
    const response = await send("GET", "samples?page=2");

    expect(response.status).toBe(400);
  });

  it("reports problems in the parameters and query together", async () => {
    const response = await send("PATCH", "samples/one?page=two");

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: [
        expect.stringMatching(/^params\.id: /),
        expect.stringMatching(/^query\.page: /),
      ],
    });
  });

  it("passes converted values to the method", async () => {
    const response = await send("PATCH", "samples/1?page=2");

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      parameters: { id: 1 },
      query: { page: 2 },
    });
  });
});
