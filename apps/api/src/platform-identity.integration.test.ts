import { createHash } from "node:crypto";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { ADMIN, ADMIN_CREDENTIALS } from "./test/constants/platform-admin.js";
import { assertError } from "./test/helpers/assert-error.js";
import { createAdmin } from "./test/helpers/create-admin.js";
import { parseEntries } from "./test/helpers/read-entries.js";
import { startHealthyApi } from "./test/helpers/start-healthy-api.js";

describe("platform identity", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  beforeEach(async () => {
    await queryDatabase(
      database.adminUrl,
      "TRUNCATE platform_users, platform_sessions",
    );
  });

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  describe("the command that creates the first admin", () => {
    it("creates an active admin, and prints neither the password nor its hash", async () => {
      const { status, output } = createAdmin(database.platformUrl);

      expect(output).toBe("The first platform admin was created.\n");
      expect(status).toBe(0);
      expect(
        await query("SELECT name, email, status, role FROM platform_users"),
      ).toEqual([
        {
          name: ADMIN.name,
          email: ADMIN.email,
          status: "active",
          role: "platform-admin",
        },
      ]);
    });

    it("refuses when an admin exists, and changes nothing", async () => {
      createAdmin(database.platformUrl);
      const before = await query("SELECT * FROM platform_users");

      const { status, output } = createAdmin(database.platformUrl, {
        args: ["--name", "Grace", "--email", "grace@example.com"],
      });

      expect(status).toBe(1);
      expect(output).toContain("A platform admin already exists.");
      expect(await query("SELECT * FROM platform_users")).toEqual(before);
    });

    it.each([
      [
        "a short password",
        { password: "secret" },
        "Use a password of at least 15 characters.",
      ],
      [
        "a password given as an option",
        {
          args: ["--name", "Ada", "--email", ADMIN.email, "--password=secret"],
        },
        "The password is asked for, and is never an option.",
      ],
      [
        "a password given as an argument",
        { args: ["--name", "Ada", "--email", ADMIN.email, "secret"] },
        "The password is asked for, and is never an option.",
      ],
      ["a missing name", { args: ["--email", ADMIN.email] }, "--name"],
      [
        "an invalid email address",
        { args: ["--name", "Ada", "--email", "ada"] },
        "Use a valid email address",
      ],
    ])("refuses %s without repeating it", async (_case, options, reason) => {
      const { status, output } = createAdmin(database.platformUrl, options);

      expect(status).toBe(1);
      expect(output).toContain(reason);
      expect(output).not.toContain("secret");
      expect(await query("SELECT * FROM platform_users")).toEqual([]);
    });
  });

  describe("POST /v1/platform/sessions", () => {
    beforeEach(() => {
      expect(createAdmin(database.platformUrl).status).toBe(0);
    });

    const signIn = (url: string, body: object) =>
      fetch(`${url}/v1/platform/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

    it("gives the first admin a session cookie, and stores only a hash of its secret", async () => {
      const { url } = await startHealthyApi(database);

      const response = await signIn(url, {
        email: "ADA@example.com",
        password: ADMIN.password,
      });

      expect(response.status).toBe(204);
      const [cookie = "", ...others] = response.headers.getSetCookie();
      expect(others).toEqual([]);
      const [pair = "", ...attributes] = cookie.split("; ");
      expect(attributes.sort()).toEqual([
        "HttpOnly",
        "Path=/",
        "SameSite=Strict",
        "Secure",
      ]);
      const [name, token = ""] = pair.split("=");
      expect(name).toBe("__Host-fiscus_platform_session");
      const [id, secret = ""] = token.split(".");
      expect(
        await query("SELECT id, secret_hash FROM platform_sessions"),
      ).toEqual([
        { id, secret_hash: createHash("sha256").update(secret).digest("hex") },
      ]);
    });

    it("refuses every wrong sign-in in the same way, without a session", async () => {
      const { url } = await startHealthyApi(database);
      const refuse = async (email: string, password: string) => {
        const response = await signIn(url, { email, password });
        expect(response.headers.getSetCookie()).toEqual([]);
        await assertError(response, "sign_in_failed");
      };

      await refuse(ADMIN.email, "wrong");
      await refuse("nobody@example.com", ADMIN.password);
      await refuse("not an address", ADMIN.password);
      await refuse("ada\0@example.com", ADMIN.password);
      await query("UPDATE platform_users SET status = 'deactivated'");
      await refuse(ADMIN.email, ADMIN.password);

      expect(await query("SELECT * FROM platform_sessions")).toEqual([]);
    });

    it("logs the user's ID, and no credentials", async () => {
      const { output, url } = await startHealthyApi(database);

      const response = await signIn(url, ADMIN_CREDENTIALS);
      await signIn(url, { ...ADMIN_CREDENTIALS, password: "a wrong secret" });

      const [user] = await query("SELECT id FROM platform_users");
      await vi.waitFor(() => {
        const entries = parseEntries(output).filter(
          ({ route }) => route === "/v1/platform/sessions",
        );
        expect(entries).toEqual([
          expect.objectContaining({ status: 204, userId: user.id }),
          expect.not.objectContaining({ userId: expect.anything() }),
        ]);
      });
      const [, secret = ""] =
        response.headers.getSetCookie()[0]?.split(/[.;]/) ?? [];
      expect(secret).not.toBe("");
      for (const value of [
        ADMIN.email,
        ADMIN.password,
        "a wrong secret",
        secret,
      ]) {
        expect(output.stdout).not.toContain(value);
      }
    });

    it("keeps simultaneous sign-ins apart", async () => {
      const { url } = await startHealthyApi(database);

      const responses = await Promise.all(
        Array.from({ length: 5 }, () => signIn(url, ADMIN_CREDENTIALS)),
      );

      const cookies = responses.map((response) =>
        response.headers.getSetCookie().join(),
      );
      expect(new Set(cookies).size).toBe(5);
      expect(await query("SELECT * FROM platform_sessions")).toHaveLength(5);
    });
  });
});
