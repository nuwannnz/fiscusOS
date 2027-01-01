import { type DatabasePool, platformUsers } from "@fiscus-os/db";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type {
  PlatformCredentials,
  PlatformUsers,
} from "../application/platform-users.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { FIRST_ADMIN_LOCK_KEY } from "./constants/locks.js";

export class PostgresPlatformUsers implements PlatformUsers {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  addFirstAdmin(
    { id, name, email, status, role }: PlatformUser,
    passwordHash: PasswordHash,
  ): Promise<boolean> {
    return this.database.transaction(async (transaction) => {
      // Two installations at once would otherwise both find no admin.
      await transaction.execute(
        sql`SELECT pg_advisory_xact_lock(${FIRST_ADMIN_LOCK_KEY})`,
      );
      const admins = await transaction
        .select({ id: platformUsers.id })
        .from(platformUsers)
        .where(eq(platformUsers.role, "platform-admin"))
        .limit(1);
      if (admins.length > 0) return false;
      await transaction.insert(platformUsers).values({
        id: id.toString(),
        name: name.toString(),
        email: email.toString(),
        status,
        role,
        passwordHash: passwordHash.reveal(),
      });
      return true;
    });
  }

  async findCredentials(
    email: EmailAddress,
  ): Promise<PlatformCredentials | undefined> {
    const [user] = await this.database
      .select({
        id: platformUsers.id,
        status: platformUsers.status,
        passwordHash: platformUsers.passwordHash,
      })
      .from(platformUsers)
      .where(sql`lower(${platformUsers.email}) = lower(${email.toString()})`);
    return (
      user && {
        userId: PlatformUserId.from(user.id),
        status: user.status,
        passwordHash: PasswordHash.from(user.passwordHash),
      }
    );
  }
}
