import { type DatabasePool, platformSessions } from "@fiscus-os/db";
import { drizzle } from "drizzle-orm/node-postgres";
import type {
  NewPlatformSession,
  PlatformSessions,
} from "../application/platform-sessions.js";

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
}
