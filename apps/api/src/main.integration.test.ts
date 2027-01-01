import { setTimeout as delay } from "node:timers/promises";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { MAIL_SETTINGS } from "./test/constants/mail.js";
import { UUID } from "./test/constants/request.js";
import {
  CRASH_WINDOW_MS,
  SHUTDOWN_TIMEOUT_MS,
} from "./test/constants/startup.js";
import { assertError } from "./test/helpers/assert-error.js";
import { assertRefused } from "./test/helpers/assert-refused.js";
import { findFreePort } from "./test/helpers/find-free-port.js";
import { occupyPort } from "./test/helpers/occupy-port.js";
import { overrideLogin } from "./test/helpers/override-login.js";
import { parseEntries } from "./test/helpers/read-entries.js";
import { startApi } from "./test/helpers/start-api.js";
import { startHealthyApi } from "./test/helpers/start-healthy-api.js";

type Database = Awaited<ReturnType<typeof startMigratedDatabase>>;

describe("API process with its database", () => {
  let database: Database;

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  const connections = () =>
    queryDatabase(
      database.adminUrl,
      "SELECT pid FROM pg_stat_activity WHERE usename IN ('fiscus_application', 'fiscus_platform')",
    );

  it("starts with valid configuration and returns the health response over real HTTP", async () => {
    const { health } = await startHealthyApi(database);

    expect(health.status).toBe(200);
    expect(health.headers.get("X-Request-Id")).toMatch(UUID);
    expect(await health.json()).toStrictEqual({ status: "ok" });
  });

  it("answers an unknown path in the error format", async () => {
    const { url } = await startHealthyApi(database);

    const response = await fetch(`${url}/unknown`);

    await assertError(response, "not_found");
  });

  it("serves its API document, which lists the described routes and not /health", async () => {
    const { url } = await startHealthyApi(database);

    const response = await fetch(`${url}/v1/openapi.json`);

    expect(response.status).toBe(200);
    const { paths } = (await response.json()) as { paths: object };
    expect(Object.keys(paths)).toStrictEqual([
      "/v1/openapi.json",
      "/v1/status",
      "/v1/platform/sessions",
      "/v1/platform/sessions/current",
      "/v1/platform/sessions/{id}",
      "/v1/platform/password",
      "/v1/platform/password-resets",
      "/v1/platform/password-resets/complete",
      "/v1/platform/users",
      "/v1/platform/users/{id}/invitation",
      "/v1/platform/users/{id}/role",
      "/v1/platform/users/{id}/deactivation",
      "/v1/platform/invitations/accept",
    ]);
  });

  it.each(["SIGTERM", "SIGINT"] as const)(
    "exits cleanly on %s",
    async (stopSignal) => {
      const { child, closed, url } = await startHealthyApi(database);
      const stopped = Date.now();

      child.kill(stopSignal);

      expect(await closed).toEqual({ code: 0, signal: null });
      expect(Date.now() - stopped).toBeLessThan(SHUTDOWN_TIMEOUT_MS);
      await expect(fetch(`${url}/health`)).rejects.toThrow();
      await vi.waitFor(async () => expect(await connections()).toEqual([]));
    },
  );

  it("writes only JSON from start to stop", async () => {
    const { child, closed, output, url } = await startHealthyApi(database);
    await fetch(`${url}/unknown`);

    child.kill("SIGTERM");
    await closed;

    const entries = parseEntries(output);
    for (const entry of entries) {
      expect(entry).toMatchObject({
        time: expect.any(String),
        level: expect.any(String),
        message: expect.any(String),
      });
    }
    expect(entries[0]).toMatchObject({ level: "info", message: "API started" });
    expect(entries.at(-1)).toMatchObject({
      level: "info",
      message: "API stopped",
    });
    expect(entries).toContainEqual(
      expect.objectContaining({ message: "Request ended", route: "/health" }),
    );
    expect(output.stderr).toBe("");
  });

  it("stops with a clear error when the port is in use", async () => {
    const { server, port } = await occupyPort();
    const { output, closed } = startApi({
      PORT: String(port),
      DATABASE_APPLICATION_URL: database.applicationUrl,
      DATABASE_PLATFORM_URL: database.platformUrl,
      ...MAIL_SETTINGS,
    });

    expect(await closed).toEqual({ code: 1, signal: null });
    expect(output.stderr).toContain("address already in use");
    server.close();
  });

  it.each([
    ["administrator", "adminUrl"],
    ["migration", "migrationUrl"],
    ["platform", "platformUrl"],
  ] as const)("refuses the %s role", async (_role, urlName) => {
    await assertRefused(
      overrideLogin(database.applicationUrl, database[urlName]),
      "The API connects only as the role fiscus_application.",
    );
  });

  it("refuses an administrator that switches to the application role", async () => {
    const url = new URL(
      overrideLogin(database.applicationUrl, database.adminUrl),
    );
    url.searchParams.set("options", "-c role=fiscus_application");

    await assertRefused(
      url.href,
      "The API connects only as the role fiscus_application.",
    );
  });

  it("refuses to use the application role for platform administration", async () => {
    await assertRefused(
      database.applicationUrl,
      "The API connects only as the role fiscus_platform.",
      overrideLogin(database.platformUrl, database.applicationUrl),
    );
  });

  it("refuses a wrong password without printing it or the URL", async () => {
    const url = new URL(database.applicationUrl);
    url.password = "wrong-secret";

    await assertRefused(url.href, "password authentication failed");
  });

  it("refuses an unreachable database without printing the password or URL", async () => {
    const url = new URL(database.applicationUrl);
    url.port = String(await findFreePort());

    await assertRefused(url.href, "ECONNREFUSED");
  });

  it("refuses a database that never answers", async () => {
    const { server, port } = await occupyPort();
    const url = new URL(database.applicationUrl);
    url.port = String(port);

    await assertRefused(url.href, "Could not connect to the database: ");

    server.close();
  });

  it("keeps running when Postgres closes an idle connection", async () => {
    const { child, url } = await startHealthyApi(database);

    const terminated = await queryDatabase(
      database.adminUrl,
      "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename IN ('fiscus_application', 'fiscus_platform')",
    );
    expect(terminated).toHaveLength(2);
    await delay(CRASH_WINDOW_MS);

    expect(child.exitCode).toBeNull();
    expect((await fetch(`${url}/health`)).status).toBe(200);
  });
});

describe("API process with a stronger application role", () => {
  let database: Database;

  beforeEach(async () => {
    database = await startMigratedDatabase();
  });

  afterEach(async () => {
    await database.stop();
  });

  it.each([
    {
      description: "BYPASSRLS",
      change: "ALTER ROLE fiscus_application BYPASSRLS",
      reason: "BYPASSRLS",
    },
    {
      description: "a superuser's role",
      change:
        "CREATE ROLE helper SUPERUSER; GRANT helper TO fiscus_application",
      reason: "SUPERUSER",
    },
    {
      description: "pg_read_all_data",
      change: "GRANT pg_read_all_data TO fiscus_application",
      reason: "membership of another role",
    },
    {
      description: "ownership of a table",
      change:
        "CREATE TABLE owned (id int); ALTER TABLE owned OWNER TO fiscus_application",
      reason: "ownership of a database object",
    },
  ])(
    "refuses the application role after it is given $description",
    async ({ change, reason }) => {
      await queryDatabase(database.adminUrl, change);

      await assertRefused(database.applicationUrl, reason);
    },
  );
});

describe("API process whose database stops", () => {
  it("keeps running, and says only that the database is unavailable", async () => {
    const database = await startMigratedDatabase();
    const { child, output, url } = await startHealthyApi(database);
    const readStatus = async () => {
      const response = await fetch(`${url}/v1/status`);
      return { status: response.status, body: await response.json() };
    };
    try {
      expect(await readStatus()).toStrictEqual({
        status: 200,
        body: { database: "available" },
      });
    } finally {
      await database.stop();
    }

    expect(await readStatus()).toStrictEqual({
      status: 200,
      body: { database: "unavailable" },
    });
    expect(child.exitCode).toBeNull();
    expect(parseEntries(output)).toContainEqual(
      expect.objectContaining({
        level: "error",
        message: "Database check failed",
        requestId: expect.stringMatching(UUID),
      }),
    );
  });
});
