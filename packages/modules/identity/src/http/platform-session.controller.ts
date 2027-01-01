import {
  platformSessionRoute,
  platformSignOutRoute,
  type RouteResult,
} from "@fiscus-os/contracts";
import { Route } from "@fiscus-os/contracts/nest";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import { EndPlatformSession } from "../application/end-platform-session.js";
import {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";
import { sessionOf } from "./helpers/session-of.js";
import type { PlatformRequest } from "./platform-request.js";

@Controller()
export class PlatformSessionController {
  constructor(
    @Inject(EndPlatformSession)
    private readonly endPlatformSession: EndPlatformSession,
    @Inject(REQUEST) private readonly request: PlatformRequest,
  ) {}

  @Route(platformSessionRoute)
  read(): RouteResult<typeof platformSessionRoute> {
    const { id, name, role } = sessionOf(this.request).user;
    return { user: { id: id.toString(), name: name.toString(), role } };
  }

  @Route(platformSignOutRoute)
  async signOut(): Promise<undefined> {
    await this.endPlatformSession.execute(sessionOf(this.request).id);
    this.request.res.clearCookie(
      PLATFORM_SESSION_COOKIE,
      SESSION_COOKIE_OPTIONS,
    );
  }
}
