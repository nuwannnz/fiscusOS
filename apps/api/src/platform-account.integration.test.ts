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
import { ADMIN } from "./test/constants/platform-admin.js";
import {
  GRACE_ID,
  NEW_PASSWORD,
  SECRET,
} from "./test/constants/platform-invitee.js";
import { assertError } from "./test/helpers/assert-error.js";
import {
  createAdmin,
  resetAdminPassword,
} from "./test/helpers/admin-commands.js";
import { lengthenWaits } from "./test/helpers/lengthen-waits.js";
import { waitForEntries } from "./test/helpers/read-entries.js";
import { startHealthyApi } from "./test/helpers/start-healthy-api.js";

interface ListedSession {
  readonly id: string;
  readonly createdAt: string;
  readonly lastUsedAt: string;
  readonly isCurrent: boolean;
}

describe("a platform user's own account", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let api: Awaited<ReturnType<typeof startHealthyApi>>;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const send = (method: string, path: string, Cookie = "", body?: object) =>
    fetch(`${api.url}/v1/platform/${path}`, {
      method,
      headers: {
        ...(Cookie && { Cookie }),
        ...(body && { "Content-Type": "application/json" }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });

  const trySignIn = (password: string, email = ADMIN.email) =>
    send("POST", "sessions", "", { email, password });

  const signIn = async (password = ADMIN.password, email = ADMIN.email) => {
    const response = await trySignIn(password, email);
    expect(response.status).toBe(204);
    return response.headers.getSetCookie()[0]?.split(";")[0] ?? "";
  };

  /** Another active user, with the admin's password. */
  const addGrace = () =>
    query(`INSERT INTO platform_users (id, name, email, status, role, password_hash)
      SELECT '${GRACE_ID}', 'Grace', 'grace@example.com', 'active', 'platform-staff', password_hash
      FROM platform_users`);

  const readStatus = async (cookie: string) =>
    (await send("GET", "sessions/current", cookie)).status;

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  beforeEach(async () => {
    await query(
      "TRUNCATE platform_users, platform_sessions, platform_sign_in_attempts, platform_one_time_links",
    );
    expect(createAdmin(database.platformUrl).status).toBe(0);
    api = await startHealthyApi(database);
  });

  describe("PUT /v1/platform/password", () => {
    const change = (
      cookie: string,
      currentPassword = ADMIN.password,
      newPassword = NEW_PASSWORD,
    ) => send("PUT", "password", cookie, { currentPassword, newPassword });

    it("changes the password, and ends the user's other sessions", async () => {
      const [current, other] = [await signIn(), await signIn()];

      expect((await change(current)).status).toBe(204);

      expect(await readStatus(current)).toBe(200);
      expect(await readStatus(other)).toBe(401);
      await assertError(await trySignIn(ADMIN.password), "sign_in_failed");
      await signIn(NEW_PASSWORD);
      for (const secret of [ADMIN.password, NEW_PASSWORD]) {
        expect(api.output.stdout).not.toContain(secret);
      }
    });

    it("changes nothing without the current password, or with a weak new one", async () => {
      const [current, other] = [await signIn(), await signIn()];

      await assertError(await change(current, "wrong"), "wrong_password");
      await assertError(
        await change(current, ADMIN.password, "short"),
        "invalid_request",
        ["body.newPassword"],
      );
      await assertError(await change(""), "not_signed_in");

      expect(await readStatus(other)).toBe(200);
      await signIn();
    });

    it("slows down guesses of the current password", async () => {
      const cookie = await signIn();
      for (let count = 0; count < 5; count += 1) {
        await assertError(await change(cookie, "wrong"), "wrong_password");
      }
      await lengthenWaits(database.adminUrl);

      await assertError(await change(cookie), "too_many_attempts");
    });
  });

  describe("a forgotten password", () => {
    const request = (email: string) =>
      send("POST", "password-resets", "", { email });

    const complete = (secret = SECRET, password = NEW_PASSWORD) =>
      send("POST", "password-resets/complete", "", { secret, password });

    const countLinks = async () =>
      (await query("SELECT * FROM platform_one_time_links")).length;

    /** Only the email holds the secret, so it is replaced by a known one. */
    const requestKnownLink = async () => {
      expect((await request(ADMIN.email)).status).toBe(204);
      await vi.waitFor(async () => expect(await countLinks()).toBe(1));
      await query(`UPDATE platform_one_time_links
        SET secret_hash = '${createHash("sha256").update(SECRET).digest("hex")}'`);
    };

    it("is replaced with the link, which ends every session and works once", async () => {
      const cookies = [await signIn(), await signIn()];
      await requestKnownLink();
      expect(await readStatus(cookies[0] ?? "")).toBe(200);

      expect((await complete()).status).toBe(204);

      for (const cookie of cookies) expect(await readStatus(cookie)).toBe(401);
      await assertError(await trySignIn(ADMIN.password), "sign_in_failed");
      await signIn(NEW_PASSWORD);
      await assertError(await complete(), "link_not_valid");
      for (const value of [SECRET, NEW_PASSWORD, ADMIN.email]) {
        expect(api.output.stdout).not.toContain(value);
      }
    });

    it("gives every address the same answer, and a link only to active users", async () => {
      await addGrace();
      await query(
        "UPDATE platform_users SET status = 'deactivated' WHERE name = 'Grace'",
      );
      const answers: unknown[] = [];
      for (const email of [
        "nobody@example.com",
        "grace@example.com",
        ADMIN.email,
      ]) {
        const response = await request(email);
        const headers = [...response.headers].filter(
          ([name]) => !["date", "x-request-id"].includes(name),
        );
        answers.push([response.status, headers, await response.text()]);
      }

      expect(answers[0]).toEqual([204, expect.any(Array), ""]);
      expect(answers[1]).toEqual(answers[0]);
      expect(answers[2]).toEqual(answers[0]);
      // Only the admin's email was tried, and no mail server listens.
      await waitForEntries(api.output, { message: "Email was not sent" });
      expect(api.output.stdout.match(/Email was not sent/g)).toHaveLength(1);
      expect(
        await query("SELECT purpose FROM platform_one_time_links"),
      ).toEqual([{ purpose: "password-reset" }]);
    });

    it("answers before the email is sent", async () => {
      // A lock on the user stands for a slow database or mail server.
      const held = query(
        "BEGIN; SELECT id FROM platform_users FOR UPDATE; SELECT pg_sleep(60)",
      ).catch(() => "released");
      const holder = "FROM pg_stat_activity WHERE wait_event = 'PgSleep'";
      await vi.waitFor(async () =>
        expect(await query(`SELECT pid ${holder}`)).toHaveLength(1),
      );

      expect((await request(ADMIN.email)).status).toBe(204);
      expect(await countLinks()).toBe(0);

      await query(`SELECT pg_terminate_backend(pid) ${holder}`);
      expect(await held).toBe("released");
      await vi.waitFor(async () => expect(await countLinks()).toBe(1));
    });

    it("keeps the link after a weak password or a wrong secret", async () => {
      await requestKnownLink();

      await assertError(await complete(SECRET, "short"), "invalid_request", [
        "body.password",
      ]);
      for (const secret of ["", "short", "t".repeat(43)]) {
        await assertError(await complete(secret), "link_not_valid");
      }
      await assertError(await request("not an address"), "invalid_request", [
        "body.email",
      ]);

      expect((await complete()).status).toBe(204);
    });

    it("makes repeated requests wait for any address, but not signing in", async () => {
      for (const email of [ADMIN.email, "nobody@example.com"]) {
        for (let count = 0; count < 5; count += 1) {
          expect((await request(email)).status).toBe(204);
        }
        await lengthenWaits(database.adminUrl);
        await assertError(await request(email), "too_many_attempts");
      }

      await signIn();
    });
  });

  describe("/v1/platform/sessions", () => {
    const list = async (cookie: string) => {
      const response = await send("GET", "sessions", cookie);
      expect(response.status).toBe(200);
      const { sessions } = (await response.json()) as {
        sessions: ListedSession[];
      };
      return sessions;
    };

    it("lists the user's own sessions, and marks the current one", async () => {
      await addGrace();
      await signIn(ADMIN.password, "grace@example.com");
      const other = await signIn();
      const current = await signIn();

      const sessions = await list(current);

      expect(sessions).toHaveLength(2);
      const idOf = (cookie: string) => cookie.split(/[=.]/)[1];
      expect(sessions.find(({ isCurrent }) => isCurrent)?.id).toBe(
        idOf(current),
      );
      expect(sessions.find(({ isCurrent }) => !isCurrent)?.id).toBe(
        idOf(other),
      );
      for (const { createdAt, lastUsedAt } of sessions) {
        expect(Date.parse(lastUsedAt)).toBeGreaterThanOrEqual(
          Date.parse(createdAt),
        );
      }
      await assertError(await send("GET", "sessions"), "not_signed_in");
    });

    it("ends another session at once, and keeps this one", async () => {
      const [current, other] = [await signIn(), await signIn()];
      const found = (await list(current)).find(({ isCurrent }) => !isCurrent);

      const response = await send("DELETE", `sessions/${found?.id}`, current);

      expect(response.status).toBe(204);
      expect(response.headers.getSetCookie()).toEqual([]);
      expect(await readStatus(other)).toBe(401);
      expect(await list(current)).toHaveLength(1);
      await assertError(
        await send("DELETE", `sessions/${found?.id}`, current),
        "not_found",
      );
    });

    it("ends the current session by its ID, and removes its cookie", async () => {
      const current = await signIn();
      const [session] = await list(current);

      const response = await send("DELETE", `sessions/${session?.id}`, current);

      expect(response.status).toBe(204);
      expect(response.headers.getSetCookie()).toEqual([
        expect.stringMatching(/^__Host-fiscus_platform_session=; .*1970/),
      ]);
      expect(await readStatus(current)).toBe(401);
    });

    it("does not find a session of someone else, or an unknown one", async () => {
      await addGrace();
      const grace = await signIn(ADMIN.password, "grace@example.com");
      const current = await signIn();
      const [theirs] = await list(grace);

      for (const id of [theirs?.id, GRACE_ID, "text"]) {
        await assertError(
          await send("DELETE", `sessions/${id}`, current),
          "not_found",
        );
      }

      expect(await readStatus(grace)).toBe(200);
    });
  });

  describe("the command that resets an admin's password", () => {
    it("changes it and signs the admin out, without printing it", async () => {
      const cookie = await signIn();

      const { status, output } = resetAdminPassword(database.platformUrl);

      expect(output).toBe(
        "The password was changed, and the admin was signed out.\n",
      );
      expect(status).toBe(0);
      expect(await readStatus(cookie)).toBe(401);
      await signIn(NEW_PASSWORD);
    });

    it.each([
      [
        "an address that no active admin has",
        { args: ["--email", "grace@example.com"] },
        "No active platform admin has this email address.",
      ],
      [
        "a short password",
        { password: "secret" },
        "Use a password of at least 15 characters.",
      ],
      [
        "a password given as an option",
        { args: ["--email", ADMIN.email, "--password=secret"] },
        "The new password is asked for, and is never an option.",
      ],
      ["a missing address", { args: [] }, "--email"],
    ])("refuses %s, and changes nothing", async (_case, options, reason) => {
      await addGrace();
      const before = await query("SELECT * FROM platform_users");

      const { status, output } = resetAdminPassword(
        database.platformUrl,
        options,
      );

      expect(status).toBe(1);
      expect(output).toContain(reason);
      expect(output).not.toContain("secret");
      expect(await query("SELECT * FROM platform_users")).toEqual(before);
    });
  });
});
