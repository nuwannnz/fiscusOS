import type { PlatformSession } from "../../application/find-platform-session.js";
import type { PlatformRequest } from "../platform-request.js";

/** For a method that needs a permission. */
export const sessionOf = ({
  platformSession,
}: PlatformRequest): PlatformSession => {
  if (!platformSession) throw new Error("The access was not checked.");
  return platformSession;
};
