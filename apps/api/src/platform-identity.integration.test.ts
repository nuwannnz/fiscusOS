import { createHash, randomUUID } from "node:crypto";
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
import { createAdmin } from "./test/helpers/admin-commands.js";
import { parseEntries, waitForEntries } from "./test/helpers/read-entries.js";
import { lengthenWaits } from "./test/helpers/lengthen-waits.js";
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
      "TRUNCATE platform_users, platform_sessions, platform_one_time_links, platform_sign_in_attempts",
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

  const signIn = (url: string, body: object, headers = {}) =>
    fetch(`${url}/v1/platform/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  describe("POST /v1/platform/sessions", () => {
    beforeEach(() => {
      expect(createAdmin(database.platformUrl).status).toBe(0);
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

    it("slows down repeated attempts for a known and an unknown account alike", async () => {
      const { url } = await startHealthyApi(database);

      for (const email of [ADMIN.email, "nobody@example.com"]) {
        const attempt = () => signIn(url, { email, password: "wrong" });
        for (let count = 0; count < 5; count += 1) {
          await assertError(await attempt(), "sign_in_failed");
        }
        await lengthenWaits(database.adminUrl);
        await assertError(await attempt(), "too_many_attempts");
      }
      const response = await signIn(url, ADMIN_CREDENTIALS);
      await assertError(response, "too_many_attempts");

      await query(
        "UPDATE platform_sign_in_attempts SET next_attempt_at = now()",
      );
      expect((await signIn(url, ADMIN_CREDENTIALS)).status).toBe(204);
    });

    it("counts by the address that a trusted proxy names, and by no other", async () => {
      const countAddresses = async (settings: NodeJS.ProcessEnv) => {
        await query("TRUNCATE platform_sign_in_attempts");
        const { url } = await startHealthyApi(database, settings);
        for (const address of ["192.0.2.1", "192.0.2.2"]) {
          const headers = { "X-Forwarded-For": address };
          await signIn(url, { email: ADMIN.email, password: "wrong" }, headers);
        }
        const rows = await query("SELECT * FROM platform_sign_in_attempts");
        // One row is the account's.
        return rows.length - 1;
      };

      expect(await countAddresses({})).toBe(1);
      expect(await countAddresses({ TRUSTED_PROXIES: "127.0.0.1" })).toBe(2);
    });
  });

  describe("/v1/platform/sessions/current", () => {
    let api: Awaited<ReturnType<typeof startHealthyApi>>;
    let cookie: string;

    beforeEach(async () => {
      expect(createAdmin(database.platformUrl).status).toBe(0);
      api = await startHealthyApi(database);
      cookie = await createCookie();
    });

    const createCookie = async () => {
      const response = await signIn(api.url, ADMIN_CREDENTIALS);
      return response.headers.getSetCookie()[0]?.split(";")[0] ?? "";
    };

    const send = (method: string, headers: Record<string, string>) =>
      fetch(`${api.url}/v1/platform/sessions/current`, { method, headers });

    it("says who is signed in, and logs their ID", async () => {
      const response = await send("GET", { Cookie: `theme=dark; ${cookie}` });

      expect(response.status).toBe(200);
      const [user] = await query("SELECT id FROM platform_users");
      expect(await response.json()).toStrictEqual({
        user: { id: user.id, name: ADMIN.name, role: "platform-admin" },
      });
      await waitForEntries(api.output, {
        route: "/v1/platform/sessions/current",
        status: 200,
        userId: user.id,
      });
    });

    it("refuses a missing, changed or unknown cookie", async () => {
      const [name] = cookie.split("=");
      const other = `${name}=${randomUUID()}.${cookie.split(".")[1]}`;
      const changed = cookie.slice(0, -4) + "AAAA";

      for (const Cookie of ["", `${name}=`, `${name}=text`, other, changed]) {
        await assertError(await send("GET", { Cookie }), "not_signed_in");
      }
    });

    it("applies a changed role and a deactivation to the next request", async () => {
      await query("UPDATE platform_users SET role = 'platform-staff'");
      const response = await send("GET", { Cookie: cookie });
      expect(await response.json()).toMatchObject({
        user: { role: "platform-staff" },
      });

      await query("UPDATE platform_users SET status = 'deactivated'");

      await assertError(await send("GET", { Cookie: cookie }), "not_signed_in");
    });

    it("signs out on the server, so that a copied cookie stops working", async () => {
      const otherCookie = await createCookie();

      const response = await send("DELETE", { Cookie: cookie });

      expect(response.status).toBe(204);
      expect(response.headers.getSetCookie()).toEqual([
        expect.stringMatching(
          /^__Host-fiscus_platform_session=; Path=\/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict$/,
        ),
      ]);
      for (const method of ["GET", "DELETE"]) {
        await assertError(
          await send(method, { Cookie: cookie }),
          "not_signed_in",
        );
      }
      expect((await send("GET", { Cookie: otherCookie })).status).toBe(200);
    });

    const passTime = (minutes: number) =>
      query(`UPDATE platform_sessions SET
        last_used_at = last_used_at - interval '${minutes} minutes',
        secret_started_at = secret_started_at - interval '${minutes} minutes'`);

    it("refuses a session that was not used for 2 hours", async () => {
      await passTime(120);

      await assertError(await send("GET", { Cookie: cookie }), "not_signed_in");
      expect(await query("SELECT * FROM platform_sessions")).toEqual([]);
    });

    it("sends a new cookie when one is due, and ends the session when the old one is used later", async () => {
      await passTime(10);

      const response = await send("GET", { Cookie: cookie });

      expect(response.status).toBe(200);
      const [sent = ""] = response.headers.getSetCookie();
      expect(sent).toMatch(
        /^__Host-fiscus_platform_session=[^;]+; Path=\/; HttpOnly; Secure; SameSite=Strict$/,
      );
      const [newCookie = ""] = sent.split(";");
      expect(newCookie).not.toBe(cookie);
      for (const Cookie of [newCookie, cookie]) {
        const accepted = await send("GET", { Cookie });
        expect(accepted.status).toBe(200);
        expect(accepted.headers.getSetCookie()).toEqual([]);
      }

      await passTime(1);

      await assertError(await send("GET", { Cookie: cookie }), "not_signed_in");
      await assertError(
        await send("GET", { Cookie: newCookie }),
        "not_signed_in",
      );
      const [user] = await query("SELECT id FROM platform_users");
      await waitForEntries(api.output, {
        level: "warn",
        message: "Session ended because an old secret was used",
        userId: user.id,
      });
      for (const value of [cookie, newCookie]) {
        const [, secret = ""] = value.split(".");
        expect(api.output.stdout).not.toContain(secret);
      }
    });

    it("leaves no cookie after signing out when a new one is due", async () => {
      await passTime(10);

      const response = await send("DELETE", { Cookie: cookie });

      expect(response.status).toBe(204);
      expect(response.headers.getSetCookie().at(-1)).toMatch(
        /^__Host-fiscus_platform_session=; Path=\/; Expires=Thu, 01 Jan 1970/,
      );
    });

    it("refuses to sign out for another site, and keeps the session", async () => {
      const response = await send("DELETE", {
        Cookie: cookie,
        "Sec-Fetch-Site": "cross-site",
      });

      await assertError(response, "cross_site_request");
      expect((await send("GET", { Cookie: cookie })).status).toBe(200);
    });
  });
});
