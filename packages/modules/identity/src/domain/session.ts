import {
  SECRET_GRACE_MS,
  SECRET_ROTATION_MS,
  SESSION_IDLE_LIMIT_MS,
  SESSION_TOTAL_LIMIT_MS,
} from "./constants/session-limits.js";
import { RotationSalt } from "./value-objects/rotation-salt.js";
import {
  type SessionSecret,
  SessionSecretHash,
} from "./value-objects/session-secret.js";

export interface Session {
  readonly createdAt: Date;
  readonly lastUsedAt: Date;
  readonly secretHash: SessionSecretHash;
  /** When the current secret was first used. */
  readonly secretStartedAt: Date;
  /** Sent to the browser, but not used yet. The current secret still works. */
  readonly next?:
    | { readonly hash: SessionSecretHash; readonly salt: RotationSalt }
    | undefined;
  /** Oldest first. */
  readonly oldSecretHashes: readonly SessionSecretHash[];
}

export type SessionUse =
  | {
      readonly outcome: "accepted";
      readonly session: Session;
      /** For the browser to use from now on. */
      readonly nextSecret?: SessionSecret;
    }
  /** The secret was replaced too long ago, so two browsers hold the session. */
  | { readonly outcome: "copied" }
  | { readonly outcome: "expired" }
  | { readonly outcome: "refused" };

const hasPassed = (since: Date, limit: number, now: Date) =>
  now.getTime() - since.getTime() >= limit;

/** Decides what using a session with this secret does to it. */
export const presentSecret = (
  session: Session,
  secret: SessionSecret,
  now: Date,
): SessionUse => {
  if (
    hasPassed(session.lastUsedAt, SESSION_IDLE_LIMIT_MS, now) ||
    hasPassed(session.createdAt, SESSION_TOTAL_LIMIT_MS, now)
  ) {
    return { outcome: "expired" };
  }

  const { secretHash, secretStartedAt, oldSecretHashes } = session;
  const hash = SessionSecretHash.of(secret);
  const used = { ...session, lastUsedAt: now };
  if (hash.equals(secretHash)) {
    if (!hasPassed(secretStartedAt, SECRET_ROTATION_MS, now)) {
      return { outcome: "accepted", session: used };
    }
    const salt = session.next?.salt ?? RotationSalt.generate();
    const nextSecret = secret.next(salt);
    const next = { salt, hash: SessionSecretHash.of(nextSecret) };
    return { outcome: "accepted", session: { ...used, next }, nextSecret };
  }
  if (session.next && hash.equals(session.next.hash)) {
    return {
      outcome: "accepted",
      session: {
        ...used,
        secretHash: hash,
        secretStartedAt: now,
        next: undefined,
        oldSecretHashes: [...oldSecretHashes, secretHash],
      },
    };
  }
  if (!oldSecretHashes.some((old) => old.equals(hash))) {
    return { outcome: "refused" };
  }
  const isLatest = oldSecretHashes.at(-1)?.equals(hash);
  return isLatest && !hasPassed(secretStartedAt, SECRET_GRACE_MS, now)
    ? { outcome: "accepted", session: used }
    : { outcome: "copied" };
};
