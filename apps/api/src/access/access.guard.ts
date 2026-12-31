import { ApiError, readAccess } from "@fiscus-os/contracts/nest";
import type { CanActivate, ExecutionContext } from "@nestjs/common";

export class AccessGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const access = readAccess(context.getHandler());
    if (access === "public") return true;
    // Signing in would not help where nothing says who may use the route.
    throw new ApiError(access ? "not_signed_in" : "forbidden");
  }
}
