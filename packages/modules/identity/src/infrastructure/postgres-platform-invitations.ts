import { type DatabasePool, platformUsers as table } from "@fiscus-os/db";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PlatformInvitations } from "../application/platform-invitations.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import {
  consumeLink,
  findLinkUser,
  replaceLink,
} from "./helpers/one-time-links.js";
import {
  toPlatformUser,
  toPlatformUserRow,
  USER_COLUMNS,
} from "./helpers/platform-user-row.js";

// Every change locks the user before their link, so that two cannot block each other.
export class PostgresPlatformInvitations implements PlatformInvitations {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  add(user: PlatformUser, secretHash: OneTimeSecretHash): Promise<boolean> {
    return this.database.transaction(async (transaction) => {
      const added = await transaction
        .insert(table)
        .values(toPlatformUserRow(user))
        .onConflictDoNothing()
        .returning({ id: table.id });
      if (added.length === 0) return false;
      await replaceLink(transaction, user.id, "invitation", secretHash);
      return true;
    });
  }

  renew(
    id: PlatformUserId,
    secretHash: OneTimeSecretHash,
  ): Promise<PlatformUser | "unknown" | "changed"> {
    return this.database.transaction(async (transaction) => {
      const [user] = await transaction
        .select(USER_COLUMNS)
        .from(table)
        .where(eq(table.id, id.toString()))
        .for("update");
      if (!user) return "unknown";
      if (user.status !== "invited") return "changed";
      await replaceLink(transaction, id, "invitation", secretHash);
      return toPlatformUser(user);
    });
  }

  async isOpen(secretHash: OneTimeSecretHash): Promise<boolean> {
    const userId = await findLinkUser(this.database, "invitation", secretHash);
    return userId !== undefined;
  }

  accept(
    secretHash: OneTimeSecretHash,
    passwordHash: PasswordHash,
  ): Promise<PlatformUserId | undefined> {
    return this.database.transaction(async (transaction) => {
      const userId = await findLinkUser(transaction, "invitation", secretHash);
      if (userId === undefined) return undefined;
      const isUser = eq(table.id, userId);
      const [user] = await transaction
        .select({ status: table.status })
        .from(table)
        .where(isUser)
        .for("update");
      if (
        user?.status !== "invited" ||
        !(await consumeLink(transaction, "invitation", secretHash))
      ) {
        return undefined;
      }
      await transaction
        .update(table)
        .set({ status: "active", passwordHash: passwordHash.reveal() })
        .where(isUser);
      return PlatformUserId.from(userId);
    });
  }
}
