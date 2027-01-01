import { connectAsPlatform, type DatabasePool } from "@fiscus-os/db";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { PostgresPlatformPasswords } from "./postgres-platform-passwords.js";
import { PostgresPlatformSessions } from "./postgres-platform-sessions.js";

const ADA = {
  userId: PlatformUserId.generate(),
  email: EmailAddress.from("ada@example.com"),
  passwordHash: PasswordHash.from("$argon2id$ada"),
};
const GRACE = {
  userId: PlatformUserId.generate(),
  email: EmailAddress.from("grace@example.com"),
  passwordHash: PasswordHash.from("$argon2id$grace"),
};
const NEW_HASH = PasswordHash.from("$argon2id$new");

const createHash = () => OneTimeSecretHash.of(OneTimeSecret.generate());

describe("platform passwords in Postgres", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let pool: DatabasePool;
  let passwords: PostgresPlatformPasswords;
  let sessions: PostgresPlatformSessions;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const signIn = async ({ userId, passwordHash }: typeof ADA) => {
    const id = SessionId.generate();
    const secretHash = SessionSecretHash.of(SessionSecret.generate());
    const isAdded = await sessions.add({
      ...{ id, userId, secretHash, passwordHash },
    });
    return { id, isAdded };
  };

  const readSessions = async ({ userId }: typeof ADA) =>
    (await sessions.list(userId)).map(({ id }) => id.toString());

  const readHash = async ({ userId }: typeof ADA) => {
    const [user] = await query(
      `SELECT password_hash FROM platform_users WHERE id = '${userId}'`,
    );
    return user.password_hash;
  };

  const requestLink = async ({ email } = ADA) => {
    const hash = createHash();
    expect(await passwords.addResetLink(email, hash)).toBeDefined();
    return hash;
  };

  const passMinutes = (minutes: number) =>
    query(
      `UPDATE platform_one_time_links SET expires_at = expires_at - interval '${minutes} minutes'`,
    );

  const setStatus = (status: string) =>
    query(
      `UPDATE platform_users SET status = '${status}' WHERE id = '${ADA.userId}'`,
    );

  beforeAll(async () => {
    database = await startMigratedDatabase();
    pool = await connectAsPlatform(database.platformUrl);
    passwords = new PostgresPlatformPasswords(pool);
    sessions = new PostgresPlatformSessions(pool);
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  beforeEach(async () => {
    await query(
      "TRUNCATE platform_users, platform_sessions, platform_one_time_links",
    );
    await query(`INSERT INTO platform_users
      (id, name, email, status, role, password_hash) VALUES
      ('${ADA.userId}', 'Ada', '${ADA.email}', 'active', 'platform-admin', '${ADA.passwordHash.reveal()}'),
      ('${GRACE.userId}', 'Grace', '${GRACE.email}', 'active', 'platform-staff', '${GRACE.passwordHash.reveal()}')`);
  });

  describe("changing a password", () => {
    it("ends the user's other sessions and reset link, and nobody else's", async () => {
      const [kept] = [await signIn(ADA), await signIn(ADA)];
      const other = await signIn(GRACE);
      const [link, otherLink] = [await requestLink(), await requestLink(GRACE)];

      expect(await passwords.change(ADA, NEW_HASH, kept.id)).toBe(true);

      expect(await readHash(ADA)).toBe(NEW_HASH.reveal());
      expect(await readSessions(ADA)).toEqual([kept.id.toString()]);
      expect(await passwords.isResetOpen(link)).toBe(false);
      expect(await readHash(GRACE)).toBe(GRACE.passwordHash.reveal());
      expect(await readSessions(GRACE)).toEqual([other.id.toString()]);
      expect(await passwords.isResetOpen(otherLink)).toBe(true);
    });

    it("changes nothing when the checked password was replaced, or the user deactivated", async () => {
      const { id } = await signIn(ADA);
      const old = { ...ADA, passwordHash: GRACE.passwordHash };

      expect(await passwords.change(old, NEW_HASH, id)).toBe(false);
      await setStatus("deactivated");
      expect(await passwords.change(ADA, NEW_HASH, id)).toBe(false);

      expect(await readHash(ADA)).toBe(ADA.passwordHash.reveal());
    });

    it("leaves no session that was started with the old password meanwhile", async () => {
      for (let round = 0; round < 10; round += 1) {
        const before = {
          ...ADA,
          passwordHash: PasswordHash.from(`$argon2id$${round}`),
        };
        await query(
          `UPDATE platform_users SET password_hash = '$argon2id$${round}' WHERE id = '${ADA.userId}'`,
        );
        const kept = await signIn(before);

        const [isChanged] = await Promise.all([
          passwords.change(before, NEW_HASH, kept.id),
          ...Array.from({ length: 5 }, () => signIn(before)),
        ]);

        expect(isChanged).toBe(true);
        expect(await readSessions(ADA)).toEqual([kept.id.toString()]);
      }
    });
  });

  describe("a reset link", () => {
    it("sets the password once, and ends all sessions of its user", async () => {
      await signIn(ADA);
      const other = await signIn(GRACE);
      const link = await requestLink();
      expect(await readSessions(ADA)).toHaveLength(1);

      const results = await Promise.all(
        Array.from({ length: 10 }, () => passwords.reset(link, NEW_HASH)),
      );

      expect(results.filter(Boolean).map(String)).toEqual([
        ADA.userId.toString(),
      ]);
      expect(await readHash(ADA)).toBe(NEW_HASH.reveal());
      expect(await readSessions(ADA)).toEqual([]);
      expect(await readSessions(GRACE)).toEqual([other.id.toString()]);
      expect(await passwords.isResetOpen(link)).toBe(false);
    });

    it("expires after 1 hour", async () => {
      const link = await requestLink();
      await passMinutes(59);
      expect(await passwords.isResetOpen(link)).toBe(true);
      await passMinutes(1);

      expect(await passwords.isResetOpen(link)).toBe(false);
      expect(await passwords.reset(link, NEW_HASH)).toBeUndefined();
      expect(await readHash(ADA)).toBe(ADA.passwordHash.reveal());
    });

    it("is cancelled by a newer one", async () => {
      const [old, newer] = [await requestLink(), await requestLink()];

      expect(await passwords.reset(old, NEW_HASH)).toBeUndefined();
      expect(await passwords.reset(newer, NEW_HASH)).toBeDefined();
    });

    it("finds the user by their address in any case", async () => {
      const found = await passwords.addResetLink(
        EmailAddress.from("ADA@example.com"),
        createHash(),
      );

      expect(found?.id.toString()).toBe(ADA.userId.toString());
    });

    it.each(["invited", "deactivated"])(
      "is not made, and does not work, for a user who is %s",
      async (status) => {
        const link = await requestLink();
        await setStatus(status);

        expect(await passwords.reset(link, NEW_HASH)).toBeUndefined();
        expect(
          await passwords.addResetLink(ADA.email, createHash()),
        ).toBeUndefined();
        expect(await readHash(ADA)).toBe(ADA.passwordHash.reveal());
      },
    );

    it("is not made for an unknown address", async () => {
      const nobody = EmailAddress.from("nobody@example.com");

      expect(await passwords.addResetLink(nobody, createHash())).toBe(
        undefined,
      );
      expect(await query("SELECT * FROM platform_one_time_links")).toEqual([]);
    });

    it("does not accept an invitation", async () => {
      const link = await requestLink();
      await query("UPDATE platform_one_time_links SET purpose = 'invitation'");

      expect(await passwords.isResetOpen(link)).toBe(false);
      expect(await passwords.reset(link, NEW_HASH)).toBeUndefined();
    });
  });

  describe("resetting an admin's password", () => {
    it("replaces it, and ends their sessions and reset link", async () => {
      await signIn(ADA);
      const link = await requestLink();

      expect(await passwords.resetAdmin(ADA.email, NEW_HASH)).toBe(true);

      expect(await readHash(ADA)).toBe(NEW_HASH.reveal());
      expect(await readSessions(ADA)).toEqual([]);
      expect(await passwords.isResetOpen(link)).toBe(false);
    });

    it("refuses staff, an unknown address and a deactivated admin", async () => {
      const nobody = EmailAddress.from("nobody@example.com");
      expect(await passwords.resetAdmin(GRACE.email, NEW_HASH)).toBe(false);
      expect(await passwords.resetAdmin(nobody, NEW_HASH)).toBe(false);
      await setStatus("deactivated");
      expect(await passwords.resetAdmin(ADA.email, NEW_HASH)).toBe(false);

      expect(await readHash(ADA)).toBe(ADA.passwordHash.reveal());
      expect(await readHash(GRACE)).toBe(GRACE.passwordHash.reveal());
    });
  });
});
