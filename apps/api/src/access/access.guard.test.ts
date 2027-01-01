import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AccessSamplesModule,
  run,
} from "../test/access-samples/access-samples.module.js";
import { assertError } from "../test/helpers/assert-error.js";
import { startApp } from "../test/helpers/start-app.js";

describe("access to the real application's routes", () => {
  let url: string;

  beforeAll(async () => {
    const started = await startApp(AccessSamplesModule);
    url = started.url;
    return () => started.app.close();
  });

  beforeEach(() => {
    run.mockClear();
  });

  const send = (method: string, path: string, body: string) =>
    fetch(`${url}${path}`, {
      method,
      body,
      headers: { "Content-Type": "application/json" },
    });

  it.each([
    ["without a description", "/public", 200],
    ["with a description", "/v1/public", 204],
  ])("answers a public route %s", async (_name, path, status) => {
    const response = await fetch(`${url}${path}`);

    expect(response.status).toBe(status);
    expect(run).toHaveBeenCalledOnce();
  });

  it.each([
    ["needs a permission", "/protected", "not_signed_in"],
    ["declares nothing", "/undeclared", "forbidden"],
  ] as const)(
    "refuses a route that %s without running the method",
    async (_name, path, code) => {
      await assertError(await fetch(`${url}${path}`), code);
      expect(run).not.toHaveBeenCalled();
    },
  );

  it("refuses access before checking the parameters, query and body", async () => {
    const response = await send(
      "PUT",
      "/v1/protected/one?page=two",
      JSON.stringify({ name: 1 }),
    );

    await assertError(response, "not_signed_in");
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    ["/protected", 401],
    ["/undeclared", 403],
  ])("refuses a HEAD request to %s", async (path, status) => {
    const response = await fetch(`${url}${path}`, { method: "HEAD" });

    expect(response.status).toBe(status);
    expect(run).not.toHaveBeenCalled();
  });

  it.each(["/v1/protected/one", "/undeclared", "/v1/platform/sessions"])(
    "refuses a change sent by another site to %s",
    async (path) => {
      const response = await fetch(`${url}${path}`, {
        method: path.includes("protected") ? "PUT" : "POST",
        headers: { Origin: "https://evil.example" },
      });

      await assertError(response, "cross_site_request");
      expect(run).not.toHaveBeenCalled();
    },
  );

  it("returns not_found for an unknown path", async () => {
    await assertError(await fetch(`${url}/unknown`), "not_found");
  });

  it("returns invalid_request for unreadable JSON on a refused route", async () => {
    const response = await send("POST", "/undeclared", "{");

    await assertError(response, "invalid_request", []);
    expect(run).not.toHaveBeenCalled();
  });
});
