import type { RouteAccess } from "../route-access.js";
import { ACCESS_METADATA } from "./constants/access.js";
import { needsPermission } from "./helpers/needs-permission.js";

// Reads the method only, never its class, so that each route says its own.
export const readAccess = (method: object): RouteAccess | undefined => {
  const access: unknown = Reflect.getMetadata(ACCESS_METADATA, method);
  return access === "public" || needsPermission(access) ? access : undefined;
};
