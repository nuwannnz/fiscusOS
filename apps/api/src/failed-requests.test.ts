import { beforeAll, describe, expect, it, onTestFinished } from "vitest";
import {
  REQUEST_ENDED,
  REQUEST_FAILED,
  SLOW_REQUEST,
} from "./test/constants/log-samples.js";
import { OVERSIZED_BODY_LENGTH } from "./test/constants/request.js";
import { SECRET } from "./test/constants/secret.js";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import {
  type ApiOutput,
  parseEntries,
  waitForEntries,
} from "./test/helpers/read-entries.js";
import { sendAndDisconnect } from "./test/helpers/send-and-disconnect.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("failed and disconnected requests", () => {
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

  const send = (method: string, path: string, value?: unknown) =>
    fetch(`${url}/${path}`, {
      method,
      ...(value !== undefined && { body: JSON.stringify(value) }),
      headers: { "Content-Type": "application/json", "X-Sample": SECRET },
    });

  const readEntriesOf = async (response: Response) => {
    const requestId = response.headers.get("X-Request-Id");
    await waitForEntries(output, { requestId, message: "Request ended" });
    return parseEntries(output).filter(
      (entry) => entry.requestId === requestId,
    );
  };

  // Entries arrive in order, so all earlier ones have arrived before this one.
  const countEntries = async () => {
    await readEntriesOf(await send("GET", "plain"));
    return parseEntries(output).length;
  };

  it.each([
    {
      name: "an error that repeats the whole request",
      method: "POST",
      path: `log-samples/failures/${SECRET}?page=${SECRET}`,
      body: { value: SECRET },
      error: { type: "Error", stack: expect.stringContaining("    at ") },
    },
    {
      name: "a thrown text",
      method: "GET",
      path: "failures/text",
      error: { type: "string" },
    },
    {
      name: "a response that does not match its description",
      method: "GET",
      path: "v1/samples",
      error: {
        type: expect.any(String),
        stack: expect.stringContaining("    at "),
      },
    },
  ])(
    "logs one cleaned error entry for $name",
    async ({ method, path, body, error }) => {
      await send("PUT", "result", { value: SECRET });

      const response = await send(method, path, body);

      expect(response.status).toBe(500);
      const entries = await readEntriesOf(response);
      expect(entries).toStrictEqual([
        {
          ...REQUEST_FAILED,
          time: expect.any(String),
          requestId: response.headers.get("X-Request-Id"),
          error,
        },
        expect.objectContaining({ message: "Request ended", status: 500 }),
      ]);
      expect(output.stdout).not.toContain(SECRET);
    },
  );

  it.each([
    ["an unknown path", 404, "GET", "unknown", undefined],
    ["an invalid request", 400, "PATCH", "v1/samples/one", {}],
    [
      "an oversized body",
      413,
      "POST",
      "v1/samples",
      "a".repeat(OVERSIZED_BODY_LENGTH),
    ],
  ])(
    "logs no error entry for %s",
    async (_name, status, method, path, body) => {
      const response = await send(method, path, body);

      const entries = await readEntriesOf(response);

      expect(entries).toMatchObject([{ ...REQUEST_ENDED, status }]);
    },
  );

  it("logs a response that fails after it has started", async () => {
    const response = await send("GET", "failures/started");
    await expect(response.text()).rejects.toThrow();

    const entries = await readEntriesOf(response);

    expect(entries).toMatchObject([REQUEST_FAILED, REQUEST_ENDED]);
    expect(entries[1]).not.toHaveProperty("status");
  });

  it("logs a caller that disconnects while receiving the response", async () => {
    const response = await send("GET", "log-samples/large");
    await response.body?.cancel();

    const entries = await readEntriesOf(response);

    expect(entries).toMatchObject([REQUEST_ENDED]);
    expect(entries[0]).not.toHaveProperty("status");
  });

  it("logs a caller that disconnects while sending a body", async () => {
    const before = await countEntries();
    const headers =
      "Host: sample\r\nContent-Type: application/json\r\nContent-Length: 100";

    await sendAndDisconnect(
      url,
      `POST /v1/samples HTTP/1.1\r\n${headers}\r\n\r\n{`,
    );
    await expect
      .poll(() => parseEntries(output).length)
      .toBeGreaterThan(before);
    // An error entry that came later would be counted too.
    const after = await countEntries();

    const entries = parseEntries(output).slice(before, after - 1);
    expect(entries).toMatchObject([{ ...REQUEST_ENDED, method: "POST" }]);
    expect(entries[0]).not.toHaveProperty("status");
  });

  it.each([
    ["one request", 1],
    ["two requests on one connection", 2],
  ])(
    "logs a caller that disconnects before the response to %s",
    async (_name, count) => {
      const before = await countEntries();

      await sendAndDisconnect(url, SLOW_REQUEST.repeat(count));
      await expect
        .poll(() => parseEntries(output).length, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(before + count * 2);
      const after = await countEntries();

      const entries = parseEntries(output).slice(before, after - 1);
      expect(entries).toHaveLength(count * 2);
      const requestIds = new Set(entries.map(({ requestId }) => requestId));
      expect(requestIds.size).toBe(count);
      for (const requestId of requestIds) {
        const own = entries.filter((entry) => entry.requestId === requestId);
        expect(own).toMatchObject([
          { ...REQUEST_ENDED, route: "/log-samples/slow" },
          REQUEST_FAILED,
        ]);
        expect(own[0]).not.toHaveProperty("status");
      }
    },
  );

  it("still answers after standard output is closed", async () => {
    const api = await startSampleApi();
    onTestFinished(() => {
      api.child.kill("SIGKILL");
    });
    api.child.stdout.destroy();

    for (const [path, status] of [
      ["plain", 200],
      ["failures/secret", 500],
      ["unknown", 404],
      ["plain", 200],
    ] as const) {
      const response = await fetch(`${api.url}/${path}`);
      expect(response.status).toBe(status);
    }
    expect(api.child.exitCode).toBeNull();
  });
});
