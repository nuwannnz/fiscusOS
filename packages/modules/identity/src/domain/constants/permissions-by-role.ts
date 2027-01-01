import type { PlatformPermission } from "../platform-permission.js";
import type { PlatformRole } from "../platform-user.js";

export const PERMISSIONS_BY_ROLE: Readonly<
  Record<PlatformRole, ReadonlySet<PlatformPermission>>
> = {
  "platform-admin": new Set([
    "own-platform-account.manage",
    "platform-users.manage",
  ]),
  "platform-staff": new Set(["own-platform-account.manage"]),
};
