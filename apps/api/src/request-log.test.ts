import { beforeAll, describe, expect, it } from "vitest";
import { ORGANISATION_ID, USER_ID } from "./test/constants/log-samples.js";
import { OVERSIZED_BODY_LENGTH } from "./test/constants/request.js";
import { SECRET } from "./test/constants/secret.js";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import { type ApiOutput, waitForEntries } from "./test/helpers/read-entries.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("request entries", () => {
  let url: string;
  let output: ApiOutput;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const api = await startSampleApi();
    ({ url, output } = api);
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const send = async (
    method: string,
    path: string,
    body?: string,
    headers: Record<string, string> = {},
  ) => {
    const response = await fetch(`${url}/${path}`, {
      method,
      ...(body !== undefined && { body }),
      headers: { "Content-Type": "application/json", ...headers },
    });
    const requestId = response.headers.get("X-Request-Id");
    const entries = await waitForEntries(output, {
      requestId,
      message: "Request ended",
    });
    return { status: response.status, requestId, entries };
  };

  it("writes one entry with the right fields and nothing else", async () => {
    const { requestId, entries } = await send(
      "POST",
      `log-samples/links/${SECRET}`,
    );

    expect(entries).toStrictEqual([
      {
        time: expect.any(String),
        level: "info",
        message: "Request ended",
        requestId,
        method: "POST",
        route: "/log-samples/links/:token",
        status: 201,
        durationMs: expect.any(Number),
      },
    ]);
    expect(entries[0]?.durationMs).toSatisfy(Number.isInteger);
  });

  const secretBody = JSON.stringify({ value: SECRET, [SECRET]: "value" });

  it.each([
    ["a success", 201, "POST", "log-samples/links", secretBody],
    ["an invalid request", 400, "PATCH", "v1/samples", secretBody],
    ["unreadable JSON", 400, "POST", "log-samples/links", `{"${SECRET}`],
    ["an unknown path", 404, "POST", "unknown", secretBody],
  ])(
    "logs no secret for %s",
    async (_name, expectedStatus, method, path, body) => {
      const { status, entries } = await send(
        method,
        `${path}/${SECRET}?page=${SECRET}&${SECRET}=1`,
        body,
        {
          Authorization: `Bearer ${SECRET}`,
          Cookie: `session=${SECRET}`,
          "User-Agent": SECRET,
          "X-Request-Id": SECRET,
        },
      );

      expect(status).toBe(expectedStatus);
      expect(entries).toHaveLength(1);
      expect(output.stdout).not.toContain(SECRET);
    },
  );

  it.each([
    {
      name: "an unknown path",
      method: "GET",
      path: "unknown",
      expected: { status: 404, level: "info" },
    },
    {
      name: "a path that cannot be decoded",
      method: "PUT",
      path: "v1/samples/%FF",
      expected: { status: 400, level: "info" },
    },
    {
      name: "a HEAD request to a path that has only a POST route",
      method: "HEAD",
      path: "log-samples/overlapping",
      expected: { status: 404, level: "info" },
    },
    {
      name: "an oversized body",
      method: "POST",
      path: "v1/samples",
      body: JSON.stringify("a".repeat(OVERSIZED_BODY_LENGTH)),
      expected: { status: 413, level: "info" },
    },
    {
      name: "an unexpected error",
      method: "GET",
      path: "failures/secret",
      expected: { status: 500, level: "error", route: "/failures/secret" },
    },
  ])(
    "logs the status, route and level of $name",
    async ({ method, path, body, expected }) => {
      const { status, entries } = await send(method, path, body);

      expect(status).toBe(expected.status);
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({ method, ...expected });
      expect(entries[0]?.route).toBe(expected.route);
    },
  );

  it("includes the user and organisation once they are set", async () => {
    const { entries } = await send("GET", "log-samples/identified");

    expect(entries).toMatchObject([
      { userId: USER_ID, organisationId: ORGANISATION_ID },
    ]);
  });
});
