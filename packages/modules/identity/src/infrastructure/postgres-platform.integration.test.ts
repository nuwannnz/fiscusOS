import { connectAsPlatform, type DatabasePool } from "@fiscus-os/db";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PlatformUser } from "../domain/platform-user.js";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { PostgresPlatformSessions } from "./postgres-platform-sessions.js";
import { PostgresPlatformUsers } from "./postgres-platform-users.js";

const createAdmin = (email: string): PlatformUser => ({
  id: PlatformUserId.generate(),
  name: PlatformUserName.from("Ada"),
  email: EmailAddress.from(email),
  status: "active",
  role: "platform-admin",
});

describe("platform identity in Postgres", () => {
  const hash = PasswordHash.from("$argon2id$sample");
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let pool: DatabasePool;
  let users: PostgresPlatformUsers;

  beforeAll(async () => {
    database = await startMigratedDatabase();
    pool = await connectAsPlatform(database.platformUrl);
    users = new PostgresPlatformUsers(pool);
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  beforeEach(async () => {
    await queryDatabase(
      database.adminUrl,
      "TRUNCATE platform_users, platform_sessions",
    );
  });

  const readUsers = () =>
    queryDatabase(
      database.adminUrl,
      "SELECT id, name, email, status, role FROM platform_users",
    );

  it("stores the first admin, and finds their credentials in any case", async () => {
    const admin = createAdmin("ada@example.com");

    expect(await users.addFirstAdmin(admin, hash)).toBe(true);

    const id = admin.id.toString();
    expect(await readUsers()).toEqual([
      {
        id,
        name: "Ada",
        email: "ada@example.com",
        status: "active",
        role: "platform-admin",
      },
    ]);
    const found = await users.findCredentials(
      EmailAddress.from("ADA@example.com"),
    );
    expect(found?.userId.toString()).toBe(id);
    expect(found?.status).toBe("active");
    expect(found?.passwordHash.reveal()).toBe(hash.reveal());
  });

  it("finds nothing for an unknown email address", async () => {
    const email = EmailAddress.from("nobody@example.com");

    expect(await users.findCredentials(email)).toBeUndefined();
  });

  it("adds only one admin when several are added at the same time", async () => {
    const added = await Promise.all(
      ["ada", "grace", "edsger", "barbara"].map((name) =>
        users.addFirstAdmin(createAdmin(`${name}@example.com`), hash),
      ),
    );

    expect(added.filter(Boolean)).toHaveLength(1);
    expect(await readUsers()).toHaveLength(1);
  });

  it("refuses another admin even when the first is deactivated", async () => {
    await users.addFirstAdmin(createAdmin("ada@example.com"), hash);
    await queryDatabase(
      database.adminUrl,
      "UPDATE platform_users SET status = 'deactivated'",
    );

    expect(
      await users.addFirstAdmin(createAdmin("grace@example.com"), hash),
    ).toBe(false);
  });

  it("stores a session with only the hash of its secret", async () => {
    const admin = createAdmin("ada@example.com");
    await users.addFirstAdmin(admin, hash);
    const id = SessionId.generate();
    const secret = SessionSecret.generate();
    const secretHash = SessionSecretHash.of(secret);

    await new PostgresPlatformSessions(pool).add({
      id,
      userId: admin.id,
      secretHash,
    });

    const rows = await queryDatabase(
      database.adminUrl,
      "SELECT * FROM platform_sessions",
    );
    expect(rows).toEqual([
      {
        id: id.toString(),
        user_id: admin.id.toString(),
        secret_hash: secretHash.reveal(),
        created_at: expect.any(Date),
      },
    ]);
    expect(JSON.stringify(rows)).not.toContain(secret.reveal());
  });

  it("finds a session's user only with its own secret, until it ends", async () => {
    const admin = createAdmin("ada@example.com");
    await users.addFirstAdmin(admin, hash);
    const sessions = new PostgresPlatformSessions(pool);
    const create = async () => {
      const id = SessionId.generate();
      const secretHash = SessionSecretHash.of(SessionSecret.generate());
      await sessions.add({ id, userId: admin.id, secretHash });
      return { id, secretHash };
    };
    const [first, second] = [await create(), await create()];

    const found = await sessions.findUser(first.id, first.secretHash);
    expect(found?.id.toString()).toBe(admin.id.toString());
    expect(found?.name.toString()).toBe("Ada");
    expect(found).toMatchObject({ status: "active", role: "platform-admin" });
    expect(
      await sessions.findUser(first.id, second.secretHash),
    ).toBeUndefined();

    await sessions.end(first.id);

    expect(await sessions.findUser(first.id, first.secretHash)).toBeUndefined();
    expect(await sessions.findUser(second.id, second.secretHash)).toBeDefined();
  });
});
