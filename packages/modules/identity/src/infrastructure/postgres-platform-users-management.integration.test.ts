import { connectAsPlatform, type DatabasePool } from "@fiscus-os/db";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ManagePlatformUsers } from "../application/manage-platform-users.js";
import type { PlatformUser } from "../domain/platform-user.js";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { PostgresManagedPlatformUsers } from "./postgres-managed-platform-users.js";
import { PostgresPlatformInvitations } from "./postgres-platform-invitations.js";
import { PostgresPlatformSessions } from "./postgres-platform-sessions.js";
import { PostgresPlatformUsers } from "./postgres-platform-users.js";

const PASSWORD_HASH = PasswordHash.from("$argon2id$sample");

const createUser = (
  name: string,
  role: PlatformUser["role"] = "platform-staff",
): PlatformUser => ({
  id: PlatformUserId.generate(),
  name: PlatformUserName.from(name),
  email: EmailAddress.from(`${name}@example.com`),
  status: "invited",
  role,
});

const createHash = () => OneTimeSecretHash.of(OneTimeSecret.generate());

describe("managing platform users in Postgres", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let pool: DatabasePool;
  let invitations: PostgresPlatformInvitations;
  let users: ManagePlatformUsers;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const passHours = (hours: number) =>
    query(
      `UPDATE platform_one_time_links SET expires_at = expires_at - interval '${hours} hours'`,
    );

  const invite = async (user: PlatformUser) => {
    const hash = createHash();
    expect(await invitations.add(user, hash)).toBe(true);
    return hash;
  };

  const addActive = async (name: string, role?: PlatformUser["role"]) => {
    const user = createUser(name, role);
    await invitations.accept(await invite(user), PASSWORD_HASH);
    return user;
  };

  const readUser = async ({ id }: PlatformUser) => {
    const found = (await users.list()).find(
      (user) => user.id.toString() === id.toString(),
    );
    return found && { status: found.status, role: found.role };
  };

  beforeAll(async () => {
    database = await startMigratedDatabase();
    pool = await connectAsPlatform(database.platformUrl);
    invitations = new PostgresPlatformInvitations(pool);
    users = new ManagePlatformUsers(new PostgresManagedPlatformUsers(pool));
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  beforeEach(async () => {
    await query(
      "TRUNCATE platform_users, platform_sessions, platform_one_time_links",
    );
  });

  describe("an invitation", () => {
    it("adds a user who cannot sign in until they choose a password", async () => {
      const grace = createUser("grace");
      const credentials = new PostgresPlatformUsers(pool);
      const hash = await invite(grace);

      expect(await readUser(grace)).toEqual({
        status: "invited",
        role: "platform-staff",
      });
      expect(await credentials.findCredentials(grace.email)).toBeUndefined();

      const accepted = await invitations.accept(hash, PASSWORD_HASH);

      expect(accepted?.toString()).toBe(grace.id.toString());
      expect(await credentials.findCredentials(grace.email)).toMatchObject({
        status: "active",
      });
    });

    it("works once, even when it is used several times together", async () => {
      const hash = await invite(createUser("grace"));

      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          invitations.accept(hash, PASSWORD_HASH),
        ),
      );

      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await invitations.isOpen(hash)).toBe(false);
    });

    it("expires after 72 hours", async () => {
      const hash = await invite(createUser("grace"));
      await passHours(71.9);
      expect(await invitations.isOpen(hash)).toBe(true);
      await passHours(0.1);

      expect(await invitations.isOpen(hash)).toBe(false);
      expect(await invitations.accept(hash, PASSWORD_HASH)).toBeUndefined();
    });

    it("is cancelled by a newer one, which starts its own 72 hours", async () => {
      const grace = createUser("grace");
      const old = await invite(grace);
      await passHours(73);
      const newer = createHash();

      const renewed = await invitations.renew(grace.id, newer);

      expect(renewed).toMatchObject({ status: "invited" });
      expect(await invitations.isOpen(old)).toBe(false);
      expect(await invitations.isOpen(newer)).toBe(true);
    });

    it("cannot be renewed for an active or unknown user", async () => {
      const ada = await addActive("ada");

      expect(await invitations.renew(ada.id, createHash())).toBe("changed");
      expect(
        await invitations.renew(PlatformUserId.generate(), createHash()),
      ).toBe("unknown");
    });

    it("refuses an email address in use, and keeps its user and link", async () => {
      const hash = await invite(createUser("grace"));

      expect(
        await invitations.add(
          createUser("grace", "platform-admin"),
          createHash(),
        ),
      ).toBe(false);
      expect(await users.list()).toHaveLength(1);
      expect(await invitations.isOpen(hash)).toBe(true);
    });

    it("does not work for another purpose", async () => {
      const hash = await invite(createUser("grace"));
      await query(
        "UPDATE platform_one_time_links SET purpose = 'password-reset'",
      );

      expect(await invitations.accept(hash, PASSWORD_HASH)).toBeUndefined();
    });
  });

  it("lists everyone by name", async () => {
    for (const name of ["grace", "Ada", "barbara"]) {
      await invite(createUser(name));
    }

    const names = (await users.list()).map(({ name }) => name.toString());

    expect(names).toEqual(["Ada", "barbara", "grace"]);
  });

  it("changes a role, and only of that user", async () => {
    const [ada, grace] = [
      await addActive("ada", "platform-admin"),
      await addActive("grace"),
    ];

    expect(await users.changeRole(grace.id, "platform-admin")).toBe("saved");

    expect(await readUser(grace)).toMatchObject({ role: "platform-admin" });
    expect(await users.changeRole(ada.id, "platform-staff")).toBe("saved");
    expect(await readUser(ada)).toMatchObject({ role: "platform-staff" });
    expect(await users.deactivate(grace.id)).toBe("last_admin");
    expect(await users.deactivate(PlatformUserId.generate())).toBe("unknown");
  });

  it("ends the sessions of a deactivated user, and no others", async () => {
    const [ada, grace] = [
      await addActive("ada", "platform-admin"),
      await addActive("grace"),
    ];
    for (const { id } of [ada, grace]) {
      await new PostgresPlatformSessions(pool).add({
        id: SessionId.generate(),
        userId: id,
        secretHash: SessionSecretHash.of(SessionSecret.generate()),
        passwordHash: PASSWORD_HASH,
      });
    }

    expect(await users.deactivate(grace.id)).toBe("saved");

    expect(await query("SELECT user_id FROM platform_sessions")).toEqual([
      { user_id: ada.id.toString() },
    ]);
  });

  it("cancels the invitation of a deactivated user", async () => {
    const grace = createUser("grace");
    const hash = await invite(grace);

    expect(await users.deactivate(grace.id)).toBe("saved");

    expect(await invitations.accept(hash, PASSWORD_HASH)).toBeUndefined();
    expect(await readUser(grace)).toMatchObject({ status: "deactivated" });
  });

  it("does not count an invited admin as another admin", async () => {
    const ada = await addActive("ada", "platform-admin");
    await invite(createUser("grace", "platform-admin"));

    expect(await users.deactivate(ada.id)).toBe("last_admin");
  });

  it("keeps an active admin when all of them are removed at the same time", async () => {
    for (let round = 0; round < 5; round += 1) {
      const admins = await Promise.all(
        ["ada", "grace", "edsger", "barbara"].map((name) =>
          addActive(`${name}${round}`, "platform-admin"),
        ),
      );
      // Admins of earlier rounds would otherwise make this one pass.
      const earlier = (await users.list()).filter(
        ({ id, status }) =>
          status === "active" &&
          !admins.some((admin) => admin.id.toString() === id.toString()),
      );
      for (const { id } of earlier) await users.deactivate(id);

      const results = await Promise.all(
        admins.map(({ id }, index) =>
          index % 2 === 0
            ? users.deactivate(id)
            : users.changeRole(id, "platform-staff"),
        ),
      );

      expect(results.filter((result) => result === "saved")).toHaveLength(3);
      expect(results.filter((result) => result === "last_admin")).toHaveLength(
        1,
      );
    }
  });

  it("leaves a user deactivated or active, never both, when they accept meanwhile", async () => {
    for (let round = 0; round < 10; round += 1) {
      const grace = createUser(`grace${round}`);
      const hash = await invite(grace);

      await Promise.all([
        invitations.accept(hash, PASSWORD_HASH),
        users.deactivate(grace.id),
      ]);

      expect(await readUser(grace)).toMatchObject({ status: "deactivated" });
      expect(await invitations.isOpen(hash)).toBe(false);
    }
  });
});
