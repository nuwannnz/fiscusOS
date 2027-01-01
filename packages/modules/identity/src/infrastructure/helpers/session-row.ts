import type { platformSessions } from "@fiscus-os/db";
import type { Session } from "../../domain/session.js";
import { RotationSalt } from "../../domain/value-objects/rotation-salt.js";
import { SessionSecretHash } from "../../domain/value-objects/session-secret.js";

type SessionRow = Omit<typeof platformSessions.$inferSelect, "id" | "userId">;

export const toSession = ({
  createdAt,
  lastUsedAt,
  secretHash,
  secretStartedAt,
  nextSecretHash,
  nextSecretSalt,
  oldSecretHashes,
}: SessionRow): Session => ({
  createdAt,
  lastUsedAt,
  secretHash: SessionSecretHash.from(secretHash),
  secretStartedAt,
  ...(nextSecretHash &&
    nextSecretSalt && {
      next: {
        hash: SessionSecretHash.from(nextSecretHash),
        salt: RotationSalt.from(nextSecretSalt),
      },
    }),
  oldSecretHashes: oldSecretHashes.map((hash) => SessionSecretHash.from(hash)),
});

/** What using a session can change. */
export const toSessionRow = ({
  lastUsedAt,
  secretHash,
  secretStartedAt,
  next,
  oldSecretHashes,
}: Session): Omit<SessionRow, "createdAt"> => ({
  lastUsedAt,
  secretHash: secretHash.reveal(),
  secretStartedAt,
  nextSecretHash: next?.hash.reveal() ?? null,
  nextSecretSalt: next?.salt.reveal() ?? null,
  oldSecretHashes: oldSecretHashes.map((hash) => hash.reveal()),
});
