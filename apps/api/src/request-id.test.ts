import { beforeAll, describe, expect, it } from "vitest";
import { OVERSIZED_BODY_LENGTH, UUID } from "./test/constants/request.js";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import { type ApiOutput, waitForEntries } from "./test/helpers/read-entries.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("request IDs", () => {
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

  const post = (body: string) => ({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

  const requests: [string, number, string, RequestInit?][] = [
    ["a successful request", 200, "/v1/samples"],
    ["an unknown path", 404, "/unknown"],
    ["unreadable JSON", 400, "/v1/samples", post("{")],
    [
      "an oversized body",
      413,
      "/v1/samples",
      post(JSON.stringify("a".repeat(OVERSIZED_BODY_LENGTH))),
    ],
  ];

  it.each(requests)(
    "gives %s a request ID",
    async (_name, status, path, init) => {
      const response = await fetch(`${url}${path}`, init);

      expect(response.status).toBe(status);
      expect(response.headers.get("X-Request-Id")).toMatch(UUID);
    },
  );

  it("gives two requests different IDs", async () => {
    const first = await fetch(`${url}/v1/samples`);
    const second = await fetch(`${url}/v1/samples`);

    expect(first.headers.get("X-Request-Id")).not.toBe(
      second.headers.get("X-Request-Id"),
    );
  });

  it("keeps the IDs of two overlapping requests apart in the logs", async () => {
    const responses = await Promise.all(
      ["first", "second"].map(async (label) => {
        const { status, headers } = await fetch(
          `${url}/log-samples/overlapping`,
          post(JSON.stringify({ label })),
        );
        return { label, status, requestId: headers.get("X-Request-Id") };
      }),
    );

    expect(responses[0]?.requestId).not.toBe(responses[1]?.requestId);
    for (const { label, status, requestId } of responses) {
      expect(status).toBe(201);
      const entries = await waitForEntries(output, {
        message: "Sample entry",
        label,
      });
      expect(entries).toMatchObject([{ requestId }]);
    }
  });

  it("ignores an ID sent by the caller", async () => {
    const sent = "00000000-0000-4000-8000-000000000000";

    const response = await fetch(`${url}/v1/samples`, {
      headers: { "X-Request-Id": sent },
    });

    expect(response.headers.get("X-Request-Id")).toMatch(UUID);
    expect(response.headers.get("X-Request-Id")).not.toBe(sent);
  });

  it.each(requests)(
    "sends no X-Powered-By header for %s",
    async (_name, _status, path, init) => {
      const response = await fetch(`${url}${path}`, init);

      expect(response.headers.has("X-Powered-By")).toBe(false);
    },
  );
});
