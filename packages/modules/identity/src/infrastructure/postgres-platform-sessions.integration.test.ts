import { connectAsPlatform, type DatabasePool } from "@fiscus-os/db";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { presentSecret, type SessionUse } from "../domain/session.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { PostgresPlatformSessions } from "./postgres-platform-sessions.js";

const USER_ID = PlatformUserId.generate();
const OTHER_ID = PlatformUserId.generate();
const PASSWORD_HASH = PasswordHash.from("$argon2id$sample");

interface Created {
  readonly id: SessionId;
  readonly secret: SessionSecret;
}

const nextSecretOf = (use: SessionUse | undefined) => {
  if (use?.outcome !== "accepted" || !use.nextSecret) {
    throw new Error("No new secret was sent.");
  }
  return use.nextSecret;
};

describe("platform sessions in Postgres", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let pool: DatabasePool;
  let sessions: PostgresPlatformSessions;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const passTime = (minutes: number) =>
    query(`UPDATE platform_sessions SET
      created_at = created_at - interval '${minutes} minutes',
      last_used_at = last_used_at - interval '${minutes} minutes',
      secret_started_at = secret_started_at - interval '${minutes} minutes'`);

  const create = async (userId = USER_ID): Promise<Created> => {
    const id = SessionId.generate();
    const secret = SessionSecret.generate();
    const secretHash = SessionSecretHash.of(secret);
    const session = { id, userId, secretHash, passwordHash: PASSWORD_HASH };
    expect(await sessions.add(session)).toBe(true);
    return { id, secret };
  };

  const present = (id: SessionId, secret: SessionSecret) =>
    sessions.use(id, (session, now) => presentSecret(session, secret, now));

  const outcomeOf = async (id: SessionId, secret: SessionSecret) =>
    (await present(id, secret))?.use.outcome;

  const readIds = async () =>
    (await query("SELECT id FROM platform_sessions")).map(({ id }) => id);

  beforeAll(async () => {
    database = await startMigratedDatabase();
    pool = await connectAsPlatform(database.platformUrl);
    sessions = new PostgresPlatformSessions(pool);
    await query(`INSERT INTO platform_users
      (id, name, email, status, role, password_hash) VALUES
      ('${USER_ID}', 'Ada', 'ada@example.com', 'active', 'platform-admin', '$argon2id$sample'),
      ('${OTHER_ID}', 'Grace', 'grace@example.com', 'active', 'platform-staff', '$argon2id$sample')`);
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  beforeEach(async () => {
    await query("TRUNCATE platform_sessions");
  });

  it("finds a session's user only with its own secret, until it ends", async () => {
    const [first, second] = [await create(), await create()];

    const found = await present(first.id, first.secret);
    expect(found?.use.outcome).toBe("accepted");
    expect(found?.user.id.toString()).toBe(USER_ID.toString());
    expect(found?.user.name.toString()).toBe("Ada");
    expect(found?.user).toMatchObject({
      status: "active",
      role: "platform-admin",
    });
    expect(await outcomeOf(first.id, second.secret)).toBe("refused");

    expect(await sessions.end(USER_ID, first.id)).toBe(true);

    expect(await present(first.id, first.secret)).toBeUndefined();
    expect(await outcomeOf(second.id, second.secret)).toBe("accepted");
  });

  it("lists only the user's own sessions, the last used first", async () => {
    const earlier = await create();
    await passTime(30);
    const later = await create();
    await create(OTHER_ID);
    const readList = async () =>
      (await sessions.list(USER_ID)).map(({ id }) => id.toString());
    expect(await readList()).toEqual([
      later.id.toString(),
      earlier.id.toString(),
    ]);

    await present(earlier.id, earlier.secret);

    expect(await readList()).toEqual([
      earlier.id.toString(),
      later.id.toString(),
    ]);
    const [first] = await sessions.list(USER_ID);
    const age = Number(first?.lastUsedAt) - Number(first?.createdAt);
    expect(age).toBeGreaterThan(29 * 60_000);
  });

  it.each([
    ["2 hours without use", "last_used_at = now() - interval '2 hours'"],
    ["12 hours in total", "created_at = now() - interval '12 hours'"],
  ])("does not list a session after %s", async (_limit, change) => {
    await create();
    await query(`UPDATE platform_sessions SET ${change}`);

    expect(await sessions.list(USER_ID)).toEqual([]);
  });

  it("does not end a session of someone else", async () => {
    const { id, secret } = await create(OTHER_ID);

    expect(await sessions.end(USER_ID, id)).toBe(false);

    expect(await outcomeOf(id, secret)).toBe("accepted");
  });

  it("starts no session with a password that was replaced", async () => {
    const isAdded = await sessions.add({
      id: SessionId.generate(),
      userId: USER_ID,
      secretHash: SessionSecretHash.of(SessionSecret.generate()),
      passwordHash: PasswordHash.from("$argon2id$replaced"),
    });

    expect(isAdded).toBe(false);
    expect(await readIds()).toEqual([]);
  });

  it("ends a session after 2 hours without use, and keeps one in use", async () => {
    const [used, idle] = [await create(), await create()];
    await passTime(119);
    expect(await outcomeOf(used.id, used.secret)).toBe("accepted");
    await passTime(2);

    expect(await outcomeOf(used.id, used.secret)).toBe("accepted");
    expect(await outcomeOf(idle.id, idle.secret)).toBe("expired");
    expect(await readIds()).toEqual([used.id.toString()]);
  });

  it("ends a session after 12 hours, even when it is in use", async () => {
    const { id, secret } = await create();
    for (let hour = 1; hour < 12; hour += 1) {
      await passTime(60);
      expect(await outcomeOf(id, secret)).toBe("accepted");
    }
    await passTime(60);

    expect(await outcomeOf(id, secret)).toBe("expired");
    expect(await readIds()).toEqual([]);
  });

  it("does not count a request with an unknown secret as use", async () => {
    const { id, secret } = await create();
    await passTime(119);
    await present(id, SessionSecret.generate());
    await passTime(2);

    expect(await outcomeOf(id, secret)).toBe("expired");
  });

  it("forgets expired sessions when someone signs in", async () => {
    await create();
    await passTime(121);

    const { id } = await create();

    expect(await readIds()).toEqual([id.toString()]);
  });

  it("gives parallel requests the same new secret, and stores only its hash", async () => {
    const { id, secret } = await create();
    await passTime(10);

    const found = await Promise.all(
      Array.from({ length: 20 }, () => present(id, secret)),
    );

    const secrets = found.map((each) => nextSecretOf(each?.use).reveal());
    expect(new Set(secrets).size).toBe(1);
    const rows = JSON.stringify(await query("SELECT * FROM platform_sessions"));
    expect(rows).not.toContain(secrets[0]);
  });

  it("accepts the old and the new secret in parallel, and replaces the old one once", async () => {
    const { id, secret } = await create();
    await passTime(10);
    const next = nextSecretOf((await present(id, secret))?.use);

    const outcomes = await Promise.all(
      Array.from({ length: 20 }, (_value, index) =>
        outcomeOf(id, index % 2 === 0 ? next : secret),
      ),
    );

    expect(new Set(outcomes)).toEqual(new Set(["accepted"]));
    expect(
      await query(
        "SELECT secret_hash, old_secret_hashes, next_secret_hash FROM platform_sessions",
      ),
    ).toEqual([
      {
        secret_hash: SessionSecretHash.of(next).reveal(),
        old_secret_hashes: [SessionSecretHash.of(secret).reveal()],
        next_secret_hash: null,
      },
    ]);
  });

  it("repeats the new secret when the response with it was lost", async () => {
    const { id, secret } = await create();
    await passTime(10);
    const lost = nextSecretOf((await present(id, secret))?.use);
    await passTime(30);

    const repeated = nextSecretOf((await present(id, secret))?.use);

    expect(repeated.reveal()).toBe(lost.reveal());
  });

  it("ends only the session whose old secret is used after the grace period", async () => {
    const [copied, other] = [await create(), await create()];
    await passTime(10);
    const next = nextSecretOf((await present(copied.id, copied.secret))?.use);
    await present(copied.id, next);
    expect(await outcomeOf(copied.id, copied.secret)).toBe("accepted");
    await passTime(1);

    expect(await outcomeOf(copied.id, copied.secret)).toBe("copied");

    expect(await present(copied.id, next)).toBeUndefined();
    expect(await outcomeOf(other.id, other.secret)).toBe("accepted");
  });
});
