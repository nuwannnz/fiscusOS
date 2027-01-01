import { platformOneTimeLinks as table } from "@fiscus-os/db";
import { and, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { LINK_LIFETIME_HOURS } from "../../domain/constants/link-limits.js";
import type { OneTimeLinkPurpose } from "../../domain/one-time-link.js";
import type { OneTimeSecretHash } from "../../domain/value-objects/one-time-secret.js";
import type { PlatformUserId } from "../../domain/value-objects/platform-user-id.js";

type Database = Pick<NodePgDatabase, "select" | "insert" | "delete">;

// Unlike now(), this moves on while a transaction waits for a lock.
const currentTime = sql`clock_timestamp()`;

const isOpen = (purpose: OneTimeLinkPurpose, secretHash: OneTimeSecretHash) =>
  and(
    eq(table.secretHash, secretHash.reveal()),
    eq(table.purpose, purpose),
    gt(table.expiresAt, currentTime),
  );

/** Cancels the user's earlier link for the same purpose. */
export const replaceLink = async (
  database: Database,
  userId: PlatformUserId,
  purpose: OneTimeLinkPurpose,
  secretHash: OneTimeSecretHash,
): Promise<void> => {
  const link = {
    secretHash: secretHash.reveal(),
    expiresAt: sql`${currentTime} + ${LINK_LIFETIME_HOURS[purpose]} * interval '1 hour'`,
  };
  await database
    .insert(table)
    .values({ userId: userId.toString(), purpose, ...link })
    .onConflictDoUpdate({ target: [table.userId, table.purpose], set: link });
};

/** The ID of the user an open link belongs to. */
export const findLinkUser = async (
  database: Database,
  purpose: OneTimeLinkPurpose,
  secretHash: OneTimeSecretHash,
): Promise<string | undefined> => {
  const [link] = await database
    .select({ userId: table.userId })
    .from(table)
    .where(isOpen(purpose, secretHash));
  return link?.userId;
};

/** Returns false if the link is not open. Of several at once, only one succeeds. */
export const consumeLink = async (
  database: Database,
  purpose: OneTimeLinkPurpose,
  secretHash: OneTimeSecretHash,
): Promise<boolean> => {
  const consumed = await database
    .delete(table)
    .where(isOpen(purpose, secretHash))
    .returning({ userId: table.userId });
  return consumed.length > 0;
};
