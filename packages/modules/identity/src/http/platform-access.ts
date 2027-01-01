import { ApiError } from "@fiscus-os/contracts/nest";
import { addLogContext } from "@fiscus-os/logger";
import type { FindPlatformSession } from "../application/find-platform-session.js";
import { readSessionToken } from "./helpers/read-session-token.js";
import type { PlatformRequest } from "./platform-request.js";

/** Decides whether a request may use a route that needs a permission. */
export class PlatformAccess {
  constructor(private readonly findPlatformSession: FindPlatformSession) {}

  async check(request: PlatformRequest, permission: string): Promise<void> {
    const token = readSessionToken(request);
    const session = token && (await this.findPlatformSession.execute(token));
    if (!session) throw new ApiError("not_signed_in");

    addLogContext({ userId: session.user.id.toString() });
    const permissions: ReadonlySet<string> = session.permissions;
    if (!permissions.has(permission)) throw new ApiError("forbidden");
    request.platformSession = session;
  }
}
