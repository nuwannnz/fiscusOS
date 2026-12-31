import { beforeAll, describe, expect, it } from "vitest";
import { SAMPLE } from "../test/constants/sample.js";
import { SECRET } from "../test/constants/secret.js";
import { STARTUP_TIMEOUT_MS } from "../test/constants/startup.js";
import { assertError } from "../test/helpers/assert-error.js";
import { startSampleApi } from "../test/helpers/start-sample-api.js";

describe("invalid requests", () => {
  let url: string;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const api = await startSampleApi();
    url = api.url;
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const send = (method: string, path: string, body?: unknown) =>
    fetch(`${url}/v1/${path}`, {
      method,
      ...(body !== undefined && {
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      }),
    });

  it("lists every invalid field in the parameters, query and body", async () => {
    const body = { ...SAMPLE, name: 1, tags: [{ name: 2 }] };

    const response = await send("PATCH", "samples/one?page=two", body);

    await assertError(response, "invalid_request", [
      "params.id",
      "query.page",
      "body.name",
      "body.tags.0.name",
    ]);
  });

  it("lists each unlisted field in a query, a body and a nested object", async () => {
    const body = {
      ...SAMPLE,
      owner: { ...SAMPLE.owner, third: 1, fourth: 1 },
      fifth: 1,
    };

    const response = await send(
      "PATCH",
      "samples/1?page=2&first=1&second=1",
      body,
    );

    await assertError(response, "invalid_request", [
      "query.first",
      "query.second",
      "body.owner.third",
      "body.owner.fourth",
      "body.fifth",
    ]);
  });

  it.each([
    ["a missing body", "PUT", "samples/1?page=2", undefined],
    ["a body that is not described", "DELETE", "samples", {}],
  ])("reports %s as body", async (_name, method, path, body) => {
    const response = await send(method, path, body);

    await assertError(response, "invalid_request", ["body"]);
  });

  it("does not repeat any submitted value", async () => {
    const body = {
      name: [SECRET],
      owner: SECRET,
      tags: [{ name: "first", extra: SECRET }],
      extra: SECRET,
    };
    const path = `samples/${SECRET}?page=${SECRET}&extra=${SECRET}`;

    const response = await send("PATCH", path, body);

    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain(SECRET);
  });

  it("returns the status and message of the code that a controller fails with", async () => {
    const response = await fetch(`${url}/coded-failure`);

    await assertError(response, "not_found");
  });
});
