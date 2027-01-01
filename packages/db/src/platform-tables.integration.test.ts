import pg from "pg";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  PLATFORM_LINK,
  PLATFORM_SESSION,
  PLATFORM_USER,
} from "./test/constants/platform-rows.js";
import { queryDatabase } from "./test/helpers/query-database.js";
import { startMigratedDatabase } from "./test/helpers/start-migrated-database.js";

describe("the platform tables", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let client: pg.Client;

  const insert = (table: string, row: Record<string, string>) =>
    client.query(
      `INSERT INTO ${table} (${Object.keys(row).join(", ")})
       VALUES (${Object.keys(row).map((_column, index) => `$${index + 1}`)})`,
      Object.values(row),
    );

  beforeAll(async () => {
    database = await startMigratedDatabase();
    client = new pg.Client({ connectionString: database.platformUrl });
    await client.connect();
  });

  afterAll(async () => {
    await client.end();
    await database.stop();
  });

  beforeEach(async () => {
    await client.query("BEGIN");
  });

  afterEach(async () => {
    await client.query("ROLLBACK");
  });

  it("accept a user and their session from the platform role", async () => {
    await insert("platform_users", PLATFORM_USER);
    await insert("platform_sessions", PLATFORM_SESSION);

    const { rows } = await client.query("SELECT email FROM platform_users");
    expect(rows).toEqual([{ email: PLATFORM_USER.email }]);
  });

  it.each([
    ["status", "suspended", "platform_users_status_check"],
    ["role", "owner", "platform_users_role_check"],
    ["password_hash", "a plain password", "platform_users_password_hash_check"],
  ])("refuse a user whose %s is '%s'", async (column, value, constraint) => {
    await expect(
      insert("platform_users", { ...PLATFORM_USER, [column]: value }),
    ).rejects.toMatchObject({ constraint });
  });

  it("accept a user without a password only until they are active", async () => {
    const { id, name, email, role } = PLATFORM_USER;
    await insert("platform_users", {
      ...{ id, name, email, role },
      status: "invited",
    });

    await expect(
      client.query("UPDATE platform_users SET status = 'active'"),
    ).rejects.toMatchObject({ constraint: "platform_users_active_check" });
  });

  it.each([
    ["purpose", "other", "platform_one_time_links_purpose_check"],
    [
      "secret_hash",
      "a plain secret",
      "platform_one_time_links_secret_hash_check",
    ],
  ])("refuse a link whose %s is '%s'", async (column, value, constraint) => {
    await insert("platform_users", PLATFORM_USER);

    await expect(
      insert("platform_one_time_links", { ...PLATFORM_LINK, [column]: value }),
    ).rejects.toMatchObject({ constraint });
  });

  it("refuse a second link for the same user and purpose", async () => {
    await insert("platform_users", PLATFORM_USER);
    await insert("platform_one_time_links", PLATFORM_LINK);

    await expect(
      insert("platform_one_time_links", {
        ...PLATFORM_LINK,
        secret_hash: "b".repeat(64),
      }),
    ).rejects.toMatchObject({
      constraint: "platform_one_time_links_user_id_purpose_pk",
    });
  });

  it("refuse the same email address in another case", async () => {
    await insert("platform_users", PLATFORM_USER);

    await expect(
      insert("platform_users", {
        ...PLATFORM_USER,
        id: PLATFORM_SESSION.id,
        email: "ADA@example.com",
      }),
    ).rejects.toMatchObject({ constraint: "platform_users_email_key" });
  });

  it.each<[string, string, string, Record<string, string>?]>([
    ["secret_hash", "a plain secret", "platform_sessions_secret_hash_check"],
    [
      "next_secret_hash",
      "a plain secret",
      "platform_sessions_next_secret_hash_check",
      { next_secret_salt: "a salt" },
    ],
    [
      "next_secret_hash",
      PLATFORM_SESSION.secret_hash,
      "platform_sessions_next_secret_check",
    ],
    [
      "old_secret_hashes",
      `{${PLATFORM_SESSION.secret_hash},a plain secret}`,
      "platform_sessions_old_secret_hashes_check",
    ],
    [
      "old_secret_hashes",
      `{${PLATFORM_SESSION.secret_hash},NULL}`,
      "platform_sessions_old_secret_hashes_check",
    ],
  ])(
    "refuse a session whose %s is '%s'",
    async (column, value, constraint, others = {}) => {
      await insert("platform_users", PLATFORM_USER);

      await expect(
        insert("platform_sessions", {
          ...PLATFORM_SESSION,
          ...others,
          [column]: value,
        }),
      ).rejects.toMatchObject({ constraint });
    },
  );

  it("accept the hashes of a session's old secrets", async () => {
    const { secret_hash: hash } = PLATFORM_SESSION;
    await insert("platform_users", PLATFORM_USER);
    const row = { ...PLATFORM_SESSION, old_secret_hashes: `{${hash},${hash}}` };

    await insert("platform_sessions", row);
  });

  it("refuse a sign-in attempt whose subject is not hashed", async () => {
    await expect(
      insert("platform_sign_in_attempts", {
        subject_hash: PLATFORM_USER.email,
        attempts: "1",
        next_attempt_at: "now",
        forget_at: "now",
      }),
    ).rejects.toMatchObject({
      constraint: "platform_sign_in_attempts_subject_hash_check",
    });
  });

  it("refuse a session of an unknown user", async () => {
    await expect(
      insert("platform_sessions", PLATFORM_SESSION),
    ).rejects.toMatchObject({
      constraint: "platform_sessions_user_id_platform_users_id_fk",
    });
  });

  it.each([
    "UPDATE platform_users SET email = 'grace@example.com'",
    "UPDATE platform_users SET created_at = now()",
    "DELETE FROM platform_users",
    "TRUNCATE platform_users CASCADE",
    "UPDATE platform_sessions SET created_at = now()",
    "UPDATE platform_sessions SET user_id = id",
    "TRUNCATE platform_sessions",
    "TRUNCATE platform_sign_in_attempts",
    "TRUNCATE platform_one_time_links",
  ])("refuse the platform role: %s", async (sql) => {
    await expect(client.query(sql)).rejects.toThrow("permission denied");
  });

  it.each([
    "platform_users",
    "platform_sessions",
    "platform_sign_in_attempts",
    "platform_one_time_links",
  ])("do not let the application role read or add to %s", async (table) => {
    for (const sql of [
      `SELECT * FROM ${table}`,
      `INSERT INTO ${table} DEFAULT VALUES`,
    ]) {
      await expect(queryDatabase(database.applicationUrl, sql)).rejects.toThrow(
        "permission denied",
      );
    }
  });
});
