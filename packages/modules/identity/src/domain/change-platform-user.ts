import type { PlatformRole, PlatformUser } from "./platform-user.js";

/** `changed`: someone else changed the user first, so this no longer fits. */
export type PlatformUserRefusal = "last_admin" | "changed";

const isActiveAdmin = ({ status, role }: PlatformUser) =>
  status === "active" && role === "platform-admin";

// Without an active admin, nobody could manage the platform's users again.
const unlessLastAdmin = (
  before: PlatformUser,
  after: PlatformUser,
  hasOtherAdmin: boolean,
): PlatformUser | PlatformUserRefusal =>
  isActiveAdmin(before) && !isActiveAdmin(after) && !hasOtherAdmin
    ? "last_admin"
    : after;

/** `hasOtherAdmin`: whether someone else is an active admin. */
export const changeRole = (
  user: PlatformUser,
  role: PlatformRole,
  hasOtherAdmin: boolean,
): PlatformUser | PlatformUserRefusal =>
  user.status === "deactivated"
    ? "changed"
    : unlessLastAdmin(user, { ...user, role }, hasOtherAdmin);

export const deactivate = (
  user: PlatformUser,
  hasOtherAdmin: boolean,
): PlatformUser | PlatformUserRefusal =>
  user.status === "deactivated"
    ? "changed"
    : unlessLastAdmin(user, { ...user, status: "deactivated" }, hasOtherAdmin);
