import type { PlatformSession } from "../application/find-platform-session.js";
import type {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";

/** The parts of Express's request that this module uses. */
export interface PlatformRequest {
  readonly headers: { readonly cookie?: string | undefined };
  /** The caller's network address, which only a trusted proxy can replace. */
  readonly ip?: string | undefined;
  readonly res: {
    cookie(
      name: typeof PLATFORM_SESSION_COOKIE,
      value: string,
      options: typeof SESSION_COOKIE_OPTIONS,
    ): unknown;
    clearCookie(
      name: typeof PLATFORM_SESSION_COOKIE,
      options: typeof SESSION_COOKIE_OPTIONS,
    ): unknown;
  };
  /** Set by `PlatformAccess` before a method that needs a permission runs. */
  platformSession?: PlatformSession;
}
