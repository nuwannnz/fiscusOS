import type { SessionId } from "../domain/value-objects/session-id.js";
import type { PlatformSessions } from "./platform-sessions.js";

export class EndPlatformSession {
  constructor(private readonly sessions: PlatformSessions) {}

  execute(id: SessionId): Promise<void> {
    return this.sessions.end(id);
  }
}
