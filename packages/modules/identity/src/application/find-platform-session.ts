import {
  permissionsOf,
  type PlatformPermission,
} from "../domain/platform-permission.js";
import { InvalidValueError } from "../domain/value-objects/invalid-value-error.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import { SessionSecretHash } from "../domain/value-objects/session-secret.js";
import { SessionToken } from "../domain/value-objects/session-token.js";
import type { PlatformSessions, SessionUser } from "./platform-sessions.js";

export { InvalidValueError, SessionToken };

export interface PlatformSession {
  readonly id: SessionId;
  readonly user: SessionUser;
  readonly permissions: ReadonlySet<PlatformPermission>;
}

/** Reads everything again each time, so that a change applies to the next request. */
export class FindPlatformSession {
  constructor(private readonly sessions: PlatformSessions) {}

  async execute({
    id,
    secret,
  }: SessionToken): Promise<PlatformSession | undefined> {
    const user = await this.sessions.findUser(id, SessionSecretHash.of(secret));
    if (user?.status !== "active") return undefined;
    return { id, user, permissions: permissionsOf(user.role) };
  }
}
