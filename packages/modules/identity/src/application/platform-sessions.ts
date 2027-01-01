import type { PlatformUser } from "../domain/platform-user.js";
import type { Session, SessionUse } from "../domain/session.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { SessionSecretHash } from "../domain/value-objects/session-secret.js";

export interface NewPlatformSession {
  readonly id: SessionId;
  readonly userId: PlatformUserId;
  readonly secretHash: SessionSecretHash;
  /** The password that the user signed in with. */
  readonly passwordHash: PasswordHash;
}

export interface ActivePlatformSession {
  readonly id: SessionId;
  readonly createdAt: Date;
  readonly lastUsedAt: Date;
}

export type SessionUser = PlatformUser;

export interface UsedPlatformSession {
  /** The user as they are now. */
  readonly user: SessionUser;
  readonly use: SessionUse;
}

export interface PlatformSessions {
  /**
   * Also forgets sessions that have expired. Returns false, and adds nothing, if
   * the password was replaced in the meantime, which ends every session.
   */
  add(session: NewPlatformSession): Promise<boolean>;
  /** Those of the user that have not expired, the last used first. */
  list(userId: PlatformUserId): Promise<readonly ActivePlatformSession[]>;
  /**
   * Saves what `decide` accepts, and ends a session that expired or was copied.
   * Decides one request of a session at a time, so that parallel ones cannot
   * create competing secrets.
   */
  use(
    id: SessionId,
    decide: (session: Session, now: Date) => SessionUse,
  ): Promise<UsedPlatformSession | undefined>;
  /** Returns false if the user has no such session. */
  end(userId: PlatformUserId, id: SessionId): Promise<boolean>;
}
