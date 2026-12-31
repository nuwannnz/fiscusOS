import type { RouteAccess } from "../../route-access.js";

export const needsPermission = (
  access: unknown,
): access is Exclude<RouteAccess, "public"> =>
  typeof access === "object" &&
  access !== null &&
  "permission" in access &&
  typeof access.permission === "string" &&
  access.permission !== "";
