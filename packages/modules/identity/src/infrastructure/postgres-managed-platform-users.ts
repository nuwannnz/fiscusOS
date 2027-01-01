import {
  type DatabasePool,
  platformOneTimeLinks,
  platformSessions,
  platformUsers as table,
} from "@fiscus-os/db";
import { and, eq, ne, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { ManagedPlatformUsers } from "../application/managed-platform-users.js";
import type { PlatformUserRefusal } from "../domain/change-platform-user.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { USER_CHANGE_LOCK_KEY } from "./constants/locks.js";
import { toPlatformUser, USER_COLUMNS } from "./helpers/platform-user-row.js";

export class PostgresManagedPlatformUsers implements ManagedPlatformUsers {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  async list(): Promise<readonly PlatformUser[]> {
    const users = await this.database
      .select(USER_COLUMNS)
      .from(table)
      .orderBy(sql`lower(${table.name})`, table.email);
    return users.map(toPlatformUser);
  }

  change(
    id: PlatformUserId,
    decide: (
      user: PlatformUser,
      hasOtherAdmin: boolean,
    ) => PlatformUser | PlatformUserRefusal,
  ): Promise<"saved" | "unknown" | PlatformUserRefusal> {
    const userId = id.toString();
    return this.database.transaction(async (transaction) => {
      // Two admins could otherwise each count on the other, and both be removed.
      await transaction.execute(
        sql`SELECT pg_advisory_xact_lock(${USER_CHANGE_LOCK_KEY})`,
      );
      const [found] = await transaction
        .select(USER_COLUMNS)
        .from(table)
        .where(eq(table.id, userId))
        .for("update");
      if (!found) return "unknown";
      const otherAdmins = await transaction
        .select({ id: table.id })
        .from(table)
        .where(
          and(
            ne(table.id, userId),
            eq(table.status, "active"),
            eq(table.role, "platform-admin"),
          ),
        )
        .limit(1);

      const decided = decide(toPlatformUser(found), otherAdmins.length > 0);
      if (typeof decided === "string") return decided;
      const { status, role } = decided;
      await transaction
        .update(table)
        .set({ status, role })
        .where(eq(table.id, userId));
      if (status === "deactivated") {
        await transaction
          .delete(platformOneTimeLinks)
          .where(eq(platformOneTimeLinks.userId, userId));
        await transaction
          .delete(platformSessions)
          .where(eq(platformSessions.userId, userId));
      }
      return "saved";
    });
  }
}
