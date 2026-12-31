import { beforeAll, describe, expect, it, vi } from "vitest";
import { SAMPLE } from "./test/constants/sample.js";
import { SECRET } from "./test/constants/secret.js";
import { STARTUP_TIMEOUT_MS } from "./test/constants/startup.js";
import { startSampleApi } from "./test/helpers/start-sample-api.js";

describe("responses of described routes", () => {
  let api: Awaited<ReturnType<typeof startSampleApi>>;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    api = await startSampleApi();
    return () => {
      api.child.kill("SIGKILL");
    };
  }, STARTUP_TIMEOUT_MS * 2);

  const answer = async (value: unknown, method = "GET", path = "samples") => {
    await fetch(`${api.url}/result`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    return fetch(`${api.url}/v1/${path}`, { method });
  };

  it.each(["GET", "POST"])(
    "removes unlisted fields from the response, a nested object and a list item of a %s",
    async (method) => {
      const response = await answer(
        {
          ...SAMPLE,
          password: SECRET,
          owner: { ...SAMPLE.owner, password: SECRET },
          tags: SAMPLE.tags.map((tag) => ({ ...tag, password: SECRET })),
        },
        method,
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toStrictEqual(SAMPLE);
    },
  );

  it.each([
    ["a missing field", { name: SECRET, tags: [] }, "samples"],
    ["a wrong type", { ...SAMPLE, name: [SECRET] }, "samples"],
    [
      "a wrong nested type",
      { ...SAMPLE, owner: { name: [SECRET] } },
      "samples",
    ],
    ["text", SECRET, "samples"],
    ["null", null, "samples"],
    ["an array", [{ ...SAMPLE, name: SECRET }], "samples"],
    ["nothing", undefined, "samples"],
    ["nothing where it may be left out", undefined, "drafts"],
  ])(
    "fails with 500, without sending or printing the value, for %s",
    async (_name, value, path) => {
      const printed = api.output.stderr.length;

      const response = await answer(value, "GET", path);

      expect(response.status).toBe(500);
      expect(await response.json()).toStrictEqual({
        statusCode: 500,
        message: "Internal server error",
      });
      await vi.waitFor(() =>
        expect(api.output.stderr.slice(printed)).toContain(
          `GET /v1/${path}: the response does not match its description`,
        ),
      );
      expect(api.output.stdout + api.output.stderr).not.toContain(SECRET);
    },
  );

  it.each(["A <b>note</b>", "", null])(
    "sends the described value %j as JSON",
    async (value) => {
      const response = await answer(value, "GET", "notes");

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );
      expect(await response.text()).toBe(JSON.stringify(value));
    },
  );
});
