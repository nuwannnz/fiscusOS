import { ApiError, readAccess } from "@fiscus-os/contracts/nest";
import { PlatformAccess, type PlatformRequest } from "@fiscus-os/identity/http";
import type {
  CanActivate,
  ExecutionContext,
  INestApplicationContext,
} from "@nestjs/common";
import { isCrossSite, type CheckedRequest } from "./helpers/is-cross-site.js";

export class AccessGuard implements CanActivate {
  constructor(private readonly app: INestApplicationContext) {}

  async canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<PlatformRequest & CheckedRequest>();
    // Public routes too, or another site could sign a user in as someone else.
    if (isCrossSite(request)) throw new ApiError("cross_site_request");

    const access = readAccess(context.getHandler());
    if (access === "public") return true;
    // Signing in would not help where nothing says who may use the route.
    if (!access) throw new ApiError("forbidden");
    // Fails where sign-in is not set up, so that nobody gets through.
    await this.app
      .get(PlatformAccess, { strict: false })
      .check(request, access.permission);
    return true;
  }
}
