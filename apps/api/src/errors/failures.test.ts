import { beforeAll, describe, expect, it } from "vitest";
import { OVERSIZED_BODY_LENGTH, UUID } from "../test/constants/request.js";
import { SECRET } from "../test/constants/secret.js";
import { STARTUP_TIMEOUT_MS } from "../test/constants/startup.js";
import { assertError } from "../test/helpers/assert-error.js";
import { startSampleApi } from "../test/helpers/start-sample-api.js";

describe("failures", () => {
  let url: string;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const api = await startSampleApi();
    url = api.url;
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const send = (method: string, path: string, body: string, type: string) =>
    fetch(`${url}/${path}`, {
      method,
      body,
      headers: { "Content-Type": type },
    });

  // assertError compares the whole body, so nothing else can be in it.
  it.each([
    ["an unknown path", `unknown/${SECRET}?token=${SECRET}`],
    ["text that no route decodes", `unknown/%FF${SECRET}`],
  ])("answers %s without repeating it", async (_name, path) => {
    await assertError(await fetch(`${url}/${path}`), "not_found");
  });

  it("answers a path that cannot be decoded without repeating it", async () => {
    const response = await send(
      "PUT",
      `v1/samples/%FF${SECRET}`,
      "{}",
      "application/json",
    );

    await assertError(response, "invalid_request", []);
  });

  it.each([
    ["unreadable JSON", `{"${SECRET}`, "application/json"],
    ["a plain text body", SECRET, "text/plain"],
  ])("answers %s without repeating it", async (_name, body, type) => {
    const response = await send("PUT", "v1/samples/1?page=2", body, type);

    await assertError(response, "invalid_request", []);
  });

  it("answers an oversized body", async () => {
    const body = JSON.stringify("a".repeat(OVERSIZED_BODY_LENGTH));

    const response = await send("POST", "v1/samples", body, "application/json");

    await assertError(response, "request_too_large");
  });

  it.each([
    ["an error with a secret", "secret"],
    ["an error with database details", "database"],
    ["a thrown text", "text"],
    ["an error that only looks like an HTTP one", "lookalike"],
  ])("gives the same answer to %s", async (_name, path) => {
    const response = await fetch(`${url}/failures/${path}`);

    await assertError(response, "internal_error");
  });

  it("returns internal_error for a response that does not match its description", async () => {
    await send(
      "PUT",
      "result",
      JSON.stringify({ value: SECRET }),
      "application/json",
    );

    await assertError(await fetch(`${url}/v1/samples`), "internal_error");
  });

  it("returns invalid_request for another NestJS client error, without its message", async () => {
    const response = await fetch(`${url}/failures/teapot`);

    await assertError(response, "invalid_request", []);
  });

  it.each([
    ["401", "unauthorised", "not_signed_in"],
    ["403", "forbidden", "forbidden"],
  ] as const)(
    "reports a NestJS %s error by its own code, without its message",
    async (_status, path, code) => {
      await assertError(await fetch(`${url}/failures/${path}`), code);
    },
  );

  it("answers a failed HEAD request with the status and headers only", async () => {
    const response = await fetch(`${url}/failures/secret`, { method: "HEAD" });

    expect(response.status).toBe(500);
    expect(response.headers.get("X-Request-Id")).toMatch(UUID);
    expect(await response.text()).toBe("");
  });

  it("cuts off a response that fails after it has started", async () => {
    const response = await fetch(`${url}/failures/started`);

    expect(response.status).toBe(200);
    await expect(response.text()).rejects.toThrow();
  });
});
