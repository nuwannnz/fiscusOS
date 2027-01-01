import {
  type DatabasePool,
  platformSessions,
  platformUsers,
} from "@fiscus-os/db";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type {
  NewPlatformSession,
  PlatformSessions,
  SessionUser,
} from "../application/platform-sessions.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { SessionSecretHash } from "../domain/value-objects/session-secret.js";

export class PostgresPlatformSessions implements PlatformSessions {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  async add({ id, userId, secretHash }: NewPlatformSession): Promise<void> {
    await this.database.insert(platformSessions).values({
      id: id.toString(),
      userId: userId.toString(),
      secretHash: secretHash.reveal(),
    });
  }

  async findUser(
    id: SessionId,
    secretHash: SessionSecretHash,
  ): Promise<SessionUser | undefined> {
    const [user] = await this.database
      .select({
        id: platformUsers.id,
        name: platformUsers.name,
        status: platformUsers.status,
        role: platformUsers.role,
      })
      .from(platformSessions)
      .innerJoin(platformUsers, eq(platformUsers.id, platformSessions.userId))
      .where(
        and(
          eq(platformSessions.id, id.toString()),
          eq(platformSessions.secretHash, secretHash.reveal()),
        ),
      );
    return (
      user && {
        id: PlatformUserId.from(user.id),
        name: PlatformUserName.from(user.name),
        status: user.status,
        role: user.role,
      }
    );
  }

  async end(id: SessionId): Promise<void> {
    await this.database
      .delete(platformSessions)
      .where(eq(platformSessions.id, id.toString()));
  }
}
