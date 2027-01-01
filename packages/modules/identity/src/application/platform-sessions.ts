import type { PlatformUser } from "../domain/platform-user.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { SessionSecretHash } from "../domain/value-objects/session-secret.js";

export interface NewPlatformSession {
  readonly id: SessionId;
  readonly userId: PlatformUserId;
  readonly secretHash: SessionSecretHash;
}

export type SessionUser = Pick<PlatformUser, "id" | "name" | "status" | "role">;

export interface PlatformSessions {
  add(session: NewPlatformSession): Promise<void>;
  /** Finds the user as they are now, and only if the secret matches. */
  findUser(
    id: SessionId,
    secretHash: SessionSecretHash,
  ): Promise<SessionUser | undefined>;
  end(id: SessionId): Promise<void>;
}
