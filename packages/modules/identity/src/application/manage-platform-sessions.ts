import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import type {
  ActivePlatformSession,
  PlatformSessions,
} from "./platform-sessions.js";

export { SessionId };

/** A user's own sessions. */
export class ManagePlatformSessions {
  constructor(private readonly sessions: PlatformSessions) {}

  /** Those that still work, the last used first. */
  list(userId: PlatformUserId): Promise<readonly ActivePlatformSession[]> {
    return this.sessions.list(userId);
  }

  /** Returns false if the user has no such session. */
  end(userId: PlatformUserId, id: SessionId): Promise<boolean> {
    return this.sessions.end(userId, id);
  }
}
