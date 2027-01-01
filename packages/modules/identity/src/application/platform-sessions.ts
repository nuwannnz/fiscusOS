import type { PlatformUser } from "../domain/platform-user.js";
import type { Session, SessionUse } from "../domain/session.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { SessionSecretHash } from "../domain/value-objects/session-secret.js";

export interface NewPlatformSession {
  readonly id: SessionId;
  readonly userId: PlatformUserId;
  readonly secretHash: SessionSecretHash;
}

export type SessionUser = Pick<PlatformUser, "id" | "name" | "status" | "role">;

export interface UsedPlatformSession {
  /** The user as they are now. */
  readonly user: SessionUser;
  readonly use: SessionUse;
}

export interface PlatformSessions {
  /** Also forgets sessions that have expired. */
  add(session: NewPlatformSession): Promise<void>;
  /**
   * Saves what `decide` accepts, and ends a session that expired or was copied.
   * Decides one request of a session at a time, so that parallel ones cannot
   * create competing secrets.
   */
  use(
    id: SessionId,
    decide: (session: Session, now: Date) => SessionUse,
  ): Promise<UsedPlatformSession | undefined>;
  end(id: SessionId): Promise<void>;
}
