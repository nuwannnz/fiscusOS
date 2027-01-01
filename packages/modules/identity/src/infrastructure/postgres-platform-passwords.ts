import {
  type DatabasePool,
  platformOneTimeLinks,
  platformSessions,
  platformUsers as table,
} from "@fiscus-os/db";
import { and, eq, ne, type SQL, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type {
  CheckedPassword,
  PlatformPasswords,
} from "../application/platform-passwords.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import {
  consumeLink,
  findLinkUser,
  replaceLink,
} from "./helpers/one-time-links.js";
import { toPlatformUser, USER_COLUMNS } from "./helpers/platform-user-row.js";

type Transaction = Pick<NodePgDatabase, "select" | "update" | "delete">;

const hasEmail = (email: EmailAddress) =>
  sql`lower(${table.email}) = lower(${email.toString()})`;

const lockActiveUser = async (
  transaction: Transaction,
  condition: SQL | undefined,
): Promise<PlatformUser | undefined> => {
  const [user] = await transaction
    .select(USER_COLUMNS)
    .from(table)
    .where(and(condition, eq(table.status, "active")))
    .for("update");
  return user && toPlatformUser(user);
};

// Every change locks the user first, so that two cannot block each other, and
// nobody signs in with the old password while it is replaced.
export class PostgresPlatformPasswords implements PlatformPasswords {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  change(
    { userId, passwordHash: checkedHash }: CheckedPassword,
    passwordHash: PasswordHash,
    keptSession: SessionId,
  ): Promise<boolean> {
    return this.database.transaction(async (transaction) => {
      const user = await lockActiveUser(
        transaction,
        and(
          eq(table.id, userId.toString()),
          eq(table.passwordHash, checkedHash.reveal()),
        ),
      );
      if (!user) return false;
      await this.replace(transaction, user.id, passwordHash, keptSession);
      return true;
    });
  }

  addResetLink(
    email: EmailAddress,
    secretHash: OneTimeSecretHash,
  ): Promise<PlatformUser | undefined> {
    return this.database.transaction(async (transaction) => {
      const user = await lockActiveUser(transaction, hasEmail(email));
      if (user) {
        await replaceLink(transaction, user.id, "password-reset", secretHash);
      }
      return user;
    });
  }

  async isResetOpen(secretHash: OneTimeSecretHash): Promise<boolean> {
    const userId = await findLinkUser(
      this.database,
      "password-reset",
      secretHash,
    );
    return userId !== undefined;
  }

  reset(
    secretHash: OneTimeSecretHash,
    passwordHash: PasswordHash,
  ): Promise<PlatformUserId | undefined> {
    return this.database.transaction(async (transaction) => {
      const userId = await findLinkUser(
        transaction,
        "password-reset",
        secretHash,
      );
      if (userId === undefined) return undefined;
      const user = await lockActiveUser(transaction, eq(table.id, userId));
      if (
        !user ||
        !(await consumeLink(transaction, "password-reset", secretHash))
      ) {
        return undefined;
      }
      await this.replace(transaction, user.id, passwordHash);
      return user.id;
    });
  }

  resetAdmin(
    email: EmailAddress,
    passwordHash: PasswordHash,
  ): Promise<boolean> {
    return this.database.transaction(async (transaction) => {
      const admin = await lockActiveUser(
        transaction,
        and(hasEmail(email), eq(table.role, "platform-admin")),
      );
      if (!admin) return false;
      await this.replace(transaction, admin.id, passwordHash);
      return true;
    });
  }

  private async replace(
    transaction: Transaction,
    id: PlatformUserId,
    passwordHash: PasswordHash,
    keptSession?: SessionId,
  ): Promise<void> {
    const userId = id.toString();
    await transaction
      .update(table)
      .set({ passwordHash: passwordHash.reveal() })
      .where(eq(table.id, userId));
    // Someone else may have asked for it, and could still use it.
    await transaction
      .delete(platformOneTimeLinks)
      .where(
        and(
          eq(platformOneTimeLinks.userId, userId),
          eq(platformOneTimeLinks.purpose, "password-reset"),
        ),
      );
    await transaction
      .delete(platformSessions)
      .where(
        and(
          eq(platformSessions.userId, userId),
          keptSession && ne(platformSessions.id, keptSession.toString()),
        ),
      );
  }
}
