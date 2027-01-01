import {
  platformEndSessionRoute,
  platformSessionRoute,
  platformSessionsRoute,
  platformSignOutRoute,
  type RouteInputs,
  type RouteResult,
} from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import { InvalidValueError } from "../application/find-platform-session.js";
import {
  ManagePlatformSessions,
  SessionId,
} from "../application/manage-platform-sessions.js";
import {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";
import { sessionOf } from "./helpers/session-of.js";
import type { PlatformRequest } from "./platform-request.js";

const readSessionId = (text: string): SessionId => {
  try {
    return SessionId.from(text);
  } catch (error) {
    if (error instanceof InvalidValueError) throw new ApiError("not_found");
    throw error;
  }
};

@Controller()
export class PlatformSessionController {
  constructor(
    @Inject(ManagePlatformSessions)
    private readonly manageSessions: ManagePlatformSessions,
    @Inject(REQUEST) private readonly request: PlatformRequest,
  ) {}

  @Route(platformSessionsRoute)
  async list(): Promise<RouteResult<typeof platformSessionsRoute>> {
    const current = sessionOf(this.request);
    const sessions = await this.manageSessions.list(current.user.id);
    return {
      sessions: sessions.map(({ id, createdAt, lastUsedAt }) => ({
        id: id.toString(),
        createdAt: createdAt.toISOString(),
        lastUsedAt: lastUsedAt.toISOString(),
        isCurrent: id.toString() === current.id.toString(),
      })),
    };
  }

  // Before the route with an ID, which would otherwise read "current" as one.
  @Route(platformSessionRoute)
  read(): RouteResult<typeof platformSessionRoute> {
    const { id, name, role } = sessionOf(this.request).user;
    return { user: { id: id.toString(), name: name.toString(), role } };
  }

  @Route(platformSignOutRoute)
  async signOut(): Promise<undefined> {
    await this.end(sessionOf(this.request).id);
  }

  @Route(platformEndSessionRoute)
  async endSession({
    parameters,
  }: RouteInputs<typeof platformEndSessionRoute>): Promise<undefined> {
    const isEnded = await this.end(readSessionId(parameters.id));
    if (!isEnded) throw new ApiError("not_found");
  }

  private async end(id: SessionId): Promise<boolean> {
    const current = sessionOf(this.request);
    if (id.toString() === current.id.toString()) {
      this.request.res.clearCookie(
        PLATFORM_SESSION_COOKIE,
        SESSION_COOKIE_OPTIONS,
      );
    }
    return this.manageSessions.end(current.user.id, id);
  }
}
