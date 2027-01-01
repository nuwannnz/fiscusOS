import { PERMISSIONS_BY_ROLE } from "./constants/permissions-by-role.js";
import type { PlatformRole } from "./platform-user.js";

/**
 * - `own-platform-account.manage`: see who you are, and manage your sessions and password.
 * - `platform-users.manage`: see and invite platform users, and change their access.
 */
export type PlatformPermission =
  "own-platform-account.manage" | "platform-users.manage";

export const permissionsOf = (
  role: PlatformRole,
): ReadonlySet<PlatformPermission> => PERMISSIONS_BY_ROLE[role];
