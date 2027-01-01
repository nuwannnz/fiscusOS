import {
  permissionsOf,
  type PlatformPermission,
} from "../domain/platform-permission.js";
import { presentSecret } from "../domain/session.js";
import { InvalidValueError } from "../domain/value-objects/invalid-value-error.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import { SessionToken } from "../domain/value-objects/session-token.js";
import type { PlatformSessions, SessionUser } from "./platform-sessions.js";

export { InvalidValueError, SessionToken };

export interface PlatformSession {
  readonly id: SessionId;
  readonly user: SessionUser;
  readonly permissions: ReadonlySet<PlatformPermission>;
  /** Replaces the browser's token, when a new one is due. */
  readonly nextToken?: SessionToken;
}

/** A session that was ended, because someone else seems to have a copy of it. */
export interface CopiedSession {
  readonly copiedFrom: PlatformUserId;
}

/** Reads everything again each time, so that a change applies to the next request. */
export class FindPlatformSession {
  constructor(private readonly sessions: PlatformSessions) {}

  async execute({
    id,
    secret,
  }: SessionToken): Promise<PlatformSession | CopiedSession | undefined> {
    const found = await this.sessions.use(id, (session, now) =>
      presentSecret(session, secret, now),
    );
    if (!found) return undefined;
    const { user, use } = found;
    if (use.outcome === "copied") return { copiedFrom: user.id };
    if (use.outcome !== "accepted" || user.status !== "active") {
      return undefined;
    }
    return {
      id,
      user,
      permissions: permissionsOf(user.role),
      ...(use.nextSecret && { nextToken: SessionToken.of(id, use.nextSecret) }),
    };
  }
}
