import { ApiError } from "@fiscus-os/contracts/nest";
import { addLogContext, logger } from "@fiscus-os/logger";
import type { FindPlatformSession } from "../application/find-platform-session.js";
import {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";
import { readSessionToken } from "./helpers/read-session-token.js";
import type { PlatformRequest } from "./platform-request.js";

/** Decides whether a request may use a route that needs a permission. */
export class PlatformAccess {
  constructor(private readonly findPlatformSession: FindPlatformSession) {}

  async check(request: PlatformRequest, permission: string): Promise<void> {
    const token = readSessionToken(request);
    const session = token && (await this.findPlatformSession.execute(token));
    if (!session) throw new ApiError("not_signed_in");
    if ("copiedFrom" in session) {
      addLogContext({ userId: session.copiedFrom.toString() });
      logger.warn("Session ended because an old secret was used");
      throw new ApiError("not_signed_in");
    }

    addLogContext({ userId: session.user.id.toString() });
    if (session.nextToken) {
      request.res.cookie(
        PLATFORM_SESSION_COOKIE,
        session.nextToken.reveal(),
        SESSION_COOKIE_OPTIONS,
      );
    }
    const permissions: ReadonlySet<string> = session.permissions;
    if (!permissions.has(permission)) throw new ApiError("forbidden");
    request.platformSession = session;
  }
}
