import {
  type DatabasePool,
  platformSessions as table,
  platformUsers,
} from "@fiscus-os/db";
import { and, desc, eq, gt, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type {
  ActivePlatformSession,
  NewPlatformSession,
  PlatformSessions,
  UsedPlatformSession,
} from "../application/platform-sessions.js";
import {
  SESSION_IDLE_LIMIT_MS,
  SESSION_TOTAL_LIMIT_MS,
} from "../domain/constants/session-limits.js";
import type { Session, SessionUse } from "../domain/session.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import { toPlatformUser, USER_COLUMNS } from "./helpers/platform-user-row.js";
import { toSession, toSessionRow } from "./helpers/session-row.js";

const timeBefore = (duration: number) =>
  sql`now() - ${duration} * interval '1 millisecond'`;

export class PostgresPlatformSessions implements PlatformSessions {
  private readonly database;

  constructor(pool: DatabasePool) {
    this.database = drizzle(pool);
  }

  async add({
    id,
    userId,
    secretHash,
    passwordHash,
  }: NewPlatformSession): Promise<boolean> {
    await this.database
      .delete(table)
      .where(
        or(
          lte(table.lastUsedAt, timeBefore(SESSION_IDLE_LIMIT_MS)),
          lte(table.createdAt, timeBefore(SESSION_TOTAL_LIMIT_MS)),
        ),
      );
    return this.database.transaction(async (transaction) => {
      // Replacing the password locks the user too, and then ends their sessions.
      const [user] = await transaction
        .select({ id: platformUsers.id })
        .from(platformUsers)
        .where(
          and(
            eq(platformUsers.id, userId.toString()),
            eq(platformUsers.passwordHash, passwordHash.reveal()),
          ),
        )
        .for("share");
      if (!user) return false;
      await transaction.insert(table).values({
        id: id.toString(),
        userId: user.id,
        secretHash: secretHash.reveal(),
      });
      return true;
    });
  }

  async list(
    userId: PlatformUserId,
  ): Promise<readonly ActivePlatformSession[]> {
    const sessions = await this.database
      .select({
        id: table.id,
        createdAt: table.createdAt,
        lastUsedAt: table.lastUsedAt,
      })
      .from(table)
      .where(
        and(
          eq(table.userId, userId.toString()),
          gt(table.lastUsedAt, timeBefore(SESSION_IDLE_LIMIT_MS)),
          gt(table.createdAt, timeBefore(SESSION_TOTAL_LIMIT_MS)),
        ),
      )
      .orderBy(desc(table.lastUsedAt), table.id);
    return sessions.map(({ id, ...times }) => ({
      id: SessionId.from(id),
      ...times,
    }));
  }

  use(
    id: SessionId,
    decide: (session: Session, now: Date) => SessionUse,
  ): Promise<UsedPlatformSession | undefined> {
    const isSession = eq(table.id, id.toString());
    return this.database.transaction(async (transaction) => {
      const locked = transaction
        .$with("locked")
        .as(transaction.select().from(table).where(isSession).for("update"));
      const [found] = await transaction
        .with(locked)
        .select({
          session: locked._.selectedFields,
          user: USER_COLUMNS,
          // Read once the lock is held, unlike now(), which is the time before
          // waiting for it. Every API server shares the database's clock.
          now: sql`clock_timestamp()`.mapWith(table.lastUsedAt),
        })
        .from(locked)
        .innerJoin(platformUsers, eq(platformUsers.id, locked.userId));
      if (!found) return undefined;

      const use = decide(toSession(found.session), found.now);
      if (use.outcome === "accepted") {
        await transaction
          .update(table)
          .set(toSessionRow(use.session))
          .where(isSession);
      } else if (use.outcome !== "refused") {
        await transaction.delete(table).where(isSession);
      }
      return { use, user: toPlatformUser(found.user) };
    });
  }

  async end(userId: PlatformUserId, id: SessionId): Promise<boolean> {
    const ended = await this.database
      .delete(table)
      .where(
        and(eq(table.id, id.toString()), eq(table.userId, userId.toString())),
      )
      .returning({ id: table.id });
    return ended.length > 0;
  }
}
