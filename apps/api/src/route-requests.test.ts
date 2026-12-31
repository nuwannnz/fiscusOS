import { request } from "node:http";
import { beforeAll, describe, expect, it } from "vitest";
import { SAMPLE } from "./test/constants/sample.js";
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

  const send = (
    method: string,
    path: string,
    body?: string,
    type = "application/json",
  ) =>
    fetch(`${url}/v1/${path}`, {
      method,
      ...(body !== undefined && {
        body,
        headers: { "Content-Type": type },
      }),
    });

  const valid = JSON.stringify(SAMPLE);

  const countRuns = async () => (await fetch(`${url}/runs`)).json();

  it("runs a method that uses no input when the request matches", async () => {
    const response = await send("PUT", "samples/1?page=2", valid);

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

    const response = await send("PUT", path, valid);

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

  it.each([
    ["a wrong body field", { name: 1 }, "body.name"],
    ["an unlisted body field", { extra: 1 }, "body"],
    ["an unlisted nested field", { owner: { name: "a", extra: 1 } }, "owner"],
    ["an unlisted list item field", { tags: [{ name: "a", extra: 1 }] }, "0"],
  ])("refuses %s without running the method", async (_name, change, named) => {
    const before = await countRuns();
    const body = JSON.stringify({ ...SAMPLE, ...change });

    const response = await send("PUT", "samples/1?page=2", body);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: [expect.stringContaining(named)],
    });
    expect(await countRuns()).toStrictEqual(before);
  });

  it.each([
    ["without a content type", undefined],
    ["with a JSON content type", ""],
  ])("refuses a missing body %s", async (_name, body) => {
    const before = await countRuns();

    const response = await send("PUT", "samples/1?page=2", body);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: [expect.stringMatching(/^body: /)],
    });
    expect(await countRuns()).toStrictEqual(before);
  });

  it("refuses a plain text body without running the method", async () => {
    const before = await countRuns();

    const response = await send("PUT", "samples/1", valid, "text/plain");

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: "The body is in a format that cannot be read",
    });
    expect(await countRuns()).toStrictEqual(before);
  });

  it.each(["application/json", "text/plain"])(
    "refuses a %s body on a route that describes none",
    async (type) => {
      const response = await send("DELETE", "samples", "{}", type);

      expect(response.status).toBe(400);
    },
  );

  it("accepts an empty JSON body on a route that describes none", async () => {
    const response = await send("DELETE", "samples", "");

    expect(response.status).toBe(204);
  });

  // fetch would send a length of 0 instead of chunks.
  it("accepts an empty JSON body that is sent in chunks", async () => {
    const status = await new Promise((resolve, reject) => {
      const headers = {
        "Content-Type": "application/json",
        "Transfer-Encoding": "chunked",
      };
      request(`${url}/v1/samples`, { method: "DELETE", headers })
        .on("response", (response) => resolve(response.resume().statusCode))
        .on("error", reject)
        .end();
    });

    expect(status).toBe(204);
  });

  it("reports problems in all parts of a request together", async () => {
    const response = await send("PATCH", "samples/one?page=two", "{}");

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      message: [
        expect.stringMatching(/^params\.id: /),
        expect.stringMatching(/^query\.page: /),
        expect.stringMatching(/^body\.name: /),
        expect.stringMatching(/^body\.owner: /),
        expect.stringMatching(/^body\.tags: /),
      ],
    });
  });

  it("passes converted and checked values to the method", async () => {
    const response = await send("PATCH", "samples/1?page=2", valid);

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      parameters: { id: 1 },
      query: { page: 2 },
      body: SAMPLE,
    });
  });
});
