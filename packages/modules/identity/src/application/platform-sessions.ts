import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { SessionSecretHash } from "../domain/value-objects/session-secret.js";

export interface NewPlatformSession {
  readonly id: SessionId;
  readonly userId: PlatformUserId;
  readonly secretHash: SessionSecretHash;
}

export interface PlatformSessions {
  add(session: NewPlatformSession): Promise<void>;
}
